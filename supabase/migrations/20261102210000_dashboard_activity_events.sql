create or replace function private.log_project_created_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  insert into public.activity_events (workspace_id, project_id, actor_id, type)
  values (new.workspace_id, new.id, new.created_by, 'project_created');
  return new;
end;
$function$;

revoke all on function private.log_project_created_activity() from public, anon, authenticated;

drop trigger if exists projects_log_created_activity on public.projects;
create trigger projects_log_created_activity
after insert on public.projects
for each row
execute function private.log_project_created_activity();

create or replace function public.submit_review_decision(
  p_asset_id uuid,
  p_version_id uuid,
  p_decision text,
  p_note text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_asset_status text;
  v_project_status text;
  v_project_id uuid;
  v_workspace_id uuid;
  v_current_version_id uuid;
  v_user_id uuid := (select auth.uid());
  v_event_type text;
begin
  if not private.can_review_asset(p_asset_id) then
    raise exception 'Not authorized to review this asset.' using errcode = '42501';
  end if;

  if p_decision is null or p_decision not in ('approved', 'changes_requested') then
    raise exception 'Unsupported review decision.' using errcode = '22023';
  end if;

  select asset.status, asset.current_version_id, asset.project_id, project.workspace_id, project.status
    into v_asset_status, v_current_version_id, v_project_id, v_workspace_id, v_project_status
  from public.assets as asset
  join public.projects as project on project.id = asset.project_id
  where asset.id = p_asset_id
  for update of asset;

  if not found then
    raise exception 'Asset not found.' using errcode = 'P0002';
  end if;

  if v_project_status <> 'active'
    or v_asset_status not in ('ready_for_review', 'in_review')
    or v_current_version_id is distinct from p_version_id
  then
    raise exception 'The decision must apply to the current version of an active Project under review.'
      using errcode = '22023';
  end if;

  insert into public.review_decisions (asset_id, version_id, user_id, decision, note)
  values (p_asset_id, p_version_id, v_user_id, p_decision, nullif(pg_catalog.btrim(coalesce(p_note, '')), ''));

  update public.assets
  set status = p_decision,
      updated_at = pg_catalog.now()
  where id = p_asset_id;

  v_event_type := case p_decision
    when 'approved' then 'asset_approved'
    else 'changes_requested'
  end;
  insert into public.activity_events (workspace_id, project_id, asset_id, version_id, actor_id, type)
  values (v_workspace_id, v_project_id, p_asset_id, p_version_id, v_user_id, v_event_type);
end;
$function$;

revoke all on function public.submit_review_decision(uuid, uuid, text, text) from public, anon;
grant execute on function public.submit_review_decision(uuid, uuid, text, text) to authenticated;
