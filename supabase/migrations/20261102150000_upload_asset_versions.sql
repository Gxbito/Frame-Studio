-- Assign each version number while holding the Asset row lock so concurrent
-- uploads cannot create duplicate or out-of-order version numbers.

revoke all on function public.set_asset_current_version(uuid, uuid)
  from public, anon, authenticated;

-- A manager may remove an uploaded object that was not recorded as a version,
-- including a failed replacement upload belonging to an existing Asset.
create or replace function private.can_cleanup_asset_upload(p_object_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from private.parse_asset_storage_path(p_object_name) as path
    join public.projects as project
      on project.id = path.project_id
     and project.workspace_id = path.workspace_id
    where private.can_manage_project(project.id)
      and not exists (
        select 1 from public.asset_versions as version
        where version.storage_path = p_object_name
      )
  );
$function$;

revoke all on function private.can_cleanup_asset_upload(text) from public, anon, authenticated;
grant execute on function private.can_cleanup_asset_upload(text) to authenticated;

create or replace function public.create_asset_version(
  p_asset_id uuid,
  p_expected_version_number integer,
  p_file_name text,
  p_storage_path text,
  p_mime_type text,
  p_file_size bigint,
  p_width integer,
  p_height integer,
  p_version_note text default null
)
returns integer
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := (select auth.uid());
  v_project_id uuid;
  v_workspace_id uuid;
  v_next_version_number integer;
  v_version_id uuid;
begin
  if v_user_id is null or not private.can_manage_asset(p_asset_id) then
    raise exception 'Not authorized to add a version to this Asset.' using errcode = '42501';
  end if;

  select asset.project_id, project.workspace_id
  into v_project_id, v_workspace_id
  from public.assets as asset
  join public.projects as project on project.id = asset.project_id
  where asset.id = p_asset_id
    and project.status = 'active'
  for update of asset;

  if not found then
    raise exception 'The Asset Project is not active.' using errcode = '22023';
  end if;

  select coalesce(pg_catalog.max(version.version_number), 0) + 1
  into v_next_version_number
  from public.asset_versions as version
  where version.asset_id = p_asset_id;

  if p_expected_version_number is distinct from v_next_version_number then
    raise exception 'A newer version was uploaded while this request was in progress.'
      using errcode = '40001';
  end if;

  if p_file_name is null or p_file_name = ''
    or p_file_size < 1 or p_file_size > 26214400
    or p_width < 1 or p_height < 1
    or p_mime_type not in ('image/jpeg', 'image/png', 'image/webp', 'image/avif')
  then
    raise exception 'Version metadata is invalid.' using errcode = '22023';
  end if;

  if not exists (
    select 1
    from private.parse_asset_storage_path(p_storage_path) as path
    join storage.objects as object
      on object.bucket_id = 'frame-assets'
     and object.name = p_storage_path
    where path.workspace_id = v_workspace_id
      and path.project_id = v_project_id
      and path.asset_id = p_asset_id
      and path.version_segment = 'v' || v_next_version_number::text
      and object.metadata ->> 'mimetype' = p_mime_type
      and (object.metadata ->> 'size')::bigint = p_file_size
  ) then
    raise exception 'Uploaded file was not found at its expected private path.' using errcode = '22023';
  end if;

  insert into public.asset_versions (
    asset_id, version_number, file_name, storage_path, mime_type,
    file_size, width, height, version_note, uploaded_by
  ) values (
    p_asset_id, v_next_version_number, p_file_name, p_storage_path, p_mime_type,
    p_file_size, p_width, p_height,
    nullif(pg_catalog.btrim(coalesce(p_version_note, '')), ''), v_user_id
  ) returning id into v_version_id;

  update public.assets
  set current_version_id = v_version_id,
      status = 'draft',
      updated_at = pg_catalog.now()
  where id = p_asset_id;

  insert into public.activity_events (
    workspace_id, project_id, asset_id, version_id, actor_id, type, metadata
  ) values (
    v_workspace_id, v_project_id, p_asset_id, v_version_id, v_user_id,
    'version_uploaded', pg_catalog.jsonb_build_object(
      'version_number', v_next_version_number,
      'version_note', nullif(pg_catalog.btrim(coalesce(p_version_note, '')), '')
    )
  );

  return v_next_version_number;
end;
$function$;

revoke all on function public.create_asset_version(
  uuid, integer, text, text, text, bigint, integer, integer, text
) from public, anon;
grant execute on function public.create_asset_version(
  uuid, integer, text, text, text, bigint, integer, integer, text
) to authenticated;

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
