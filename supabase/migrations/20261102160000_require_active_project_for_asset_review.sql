create or replace function public.submit_asset_for_review(p_asset_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_project_id uuid;
  v_workspace_id uuid;
  v_project_status text;
  v_status text;
  v_current_version_id uuid;
begin
  if not private.can_manage_asset(p_asset_id) then
    raise exception 'Not authorized to submit this Asset.' using errcode = '42501';
  end if;

  select asset.project_id, project.workspace_id, project.status, asset.status, asset.current_version_id
  into v_project_id, v_workspace_id, v_project_status, v_status, v_current_version_id
  from public.assets as asset
  join public.projects as project on project.id = asset.project_id
  where asset.id = p_asset_id
  for update of asset;

  if not found then
    raise exception 'Asset not found.' using errcode = 'P0002';
  end if;

  if v_project_status <> 'active' then
    raise exception 'Only an active Project Asset can be submitted for review.' using errcode = '22023';
  end if;

  if v_status <> 'draft' or v_current_version_id is null then
    raise exception 'Only a draft Asset with a current version can be submitted for review.'
      using errcode = '22023';
  end if;

  update public.assets
  set status = 'ready_for_review', updated_at = pg_catalog.now()
  where id = p_asset_id;

  insert into public.activity_events (
    workspace_id, project_id, asset_id, version_id, actor_id, type, metadata
  ) values (
    v_workspace_id, v_project_id, p_asset_id, v_current_version_id,
    (select auth.uid()), 'asset_sent_for_review', '{}'::jsonb
  );
end;
$function$;

revoke all on function public.submit_asset_for_review(uuid) from public, anon;
grant execute on function public.submit_asset_for_review(uuid) to authenticated;
