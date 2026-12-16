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
  v_current_version_id uuid;
begin
  if not private.can_review_asset(p_asset_id) then
    raise exception 'Not authorized to review this asset.' using errcode = '42501';
  end if;

  if p_decision is null or p_decision not in ('approved', 'changes_requested') then
    raise exception 'Unsupported review decision.' using errcode = '22023';
  end if;

  select asset.status, asset.current_version_id, project.status
    into v_asset_status, v_current_version_id, v_project_status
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
  values (p_asset_id, p_version_id, (select auth.uid()), p_decision, nullif(pg_catalog.btrim(coalesce(p_note, '')), ''));

  update public.assets
  set status = p_decision,
      updated_at = pg_catalog.now()
  where id = p_asset_id;
end;
$function$;

revoke all on function public.submit_review_decision(uuid, uuid, text, text) from public, anon;
grant execute on function public.submit_review_decision(uuid, uuid, text, text) to authenticated;
