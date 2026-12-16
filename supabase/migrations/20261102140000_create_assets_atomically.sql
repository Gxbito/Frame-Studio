-- Initial Asset creation must happen only after an authorized Storage upload.
-- Keep the row, v1, current-version pointer and activity event in one transaction.

drop policy if exists assets_create_creatives on public.assets;
drop policy if exists asset_versions_create_for_asset on public.asset_versions;
revoke insert on public.assets from authenticated;
revoke insert on public.asset_versions from authenticated;
revoke insert (id, project_id, name, description, category, created_by)
  on public.assets from authenticated;
revoke insert (
  id, asset_id, version_number, file_name, storage_path, mime_type,
  file_size, width, height, version_note, uploaded_by
) on public.asset_versions from authenticated;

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
        select 1 from public.assets as asset
        where asset.id = path.asset_id and asset.project_id = project.id
      )
      and not exists (
        select 1 from public.asset_versions as version
        where version.storage_path = p_object_name
      )
  );
$function$;

revoke all on function private.can_cleanup_asset_upload(text) from public, anon, authenticated;
grant execute on function private.can_cleanup_asset_upload(text) to authenticated;

create policy frame_assets_cleanup_unregistered_objects
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'frame-assets'
    and (select private.can_cleanup_asset_upload(name))
  );

create policy frame_assets_read_unregistered_objects_for_cleanup
  on storage.objects for select to authenticated
  using (
    bucket_id = 'frame-assets'
    and (select private.can_cleanup_asset_upload(name))
  );

grant delete on table storage.objects to authenticated;

create or replace function public.create_asset_with_initial_version(
  p_project_id uuid,
  p_asset_id uuid,
  p_name text,
  p_description text,
  p_category text,
  p_file_name text,
  p_storage_path text,
  p_mime_type text,
  p_file_size bigint,
  p_width integer,
  p_height integer
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := (select auth.uid());
  v_workspace_id uuid;
  v_version_id uuid;
begin
  if v_user_id is null or not private.can_manage_project(p_project_id) then
    raise exception 'Not authorized to add an Asset to this Project.' using errcode = '42501';
  end if;

  select workspace_id into v_workspace_id
  from public.projects
  where id = p_project_id and status = 'active';

  if not found then
    raise exception 'Assets can only be added to an active Project.' using errcode = '22023';
  end if;

  if p_name is null or pg_catalog.btrim(p_name) = ''
    or pg_catalog.char_length(p_name) > 160
    or p_file_name is null or p_file_name = ''
    or p_file_size < 1 or p_file_size > 26214400
    or p_width < 1 or p_height < 1
    or p_mime_type not in ('image/jpeg', 'image/png', 'image/webp', 'image/avif')
  then
    raise exception 'Asset metadata is invalid.' using errcode = '22023';
  end if;

  if not exists (
    select 1
    from private.parse_asset_storage_path(p_storage_path) as path
    join storage.objects as object
      on object.bucket_id = 'frame-assets' and object.name = p_storage_path
    where path.workspace_id = v_workspace_id
      and path.project_id = p_project_id
      and path.asset_id = p_asset_id
      and path.version_segment = 'v1'
      and storage.filename(p_storage_path) = p_file_name
      and object.metadata ->> 'mimetype' = p_mime_type
      and (object.metadata ->> 'size')::bigint = p_file_size
  ) then
    raise exception 'Uploaded file was not found at its expected private path.' using errcode = '22023';
  end if;

  insert into public.assets (id, project_id, name, description, category, status, created_by)
  values (
    p_asset_id, p_project_id, pg_catalog.btrim(p_name),
    nullif(pg_catalog.btrim(coalesce(p_description, '')), ''),
    nullif(pg_catalog.btrim(coalesce(p_category, '')), ''), 'draft', v_user_id
  );

  insert into public.asset_versions (
    asset_id, version_number, file_name, storage_path, mime_type,
    file_size, width, height, uploaded_by
  ) values (
    p_asset_id, 1, p_file_name, p_storage_path, p_mime_type,
    p_file_size, p_width, p_height, v_user_id
  ) returning id into v_version_id;

  update public.assets set current_version_id = v_version_id where id = p_asset_id;

  insert into public.activity_events (
    workspace_id, project_id, asset_id, version_id, actor_id, type, metadata
  ) values (
    v_workspace_id, p_project_id, p_asset_id, v_version_id, v_user_id,
    'asset_created', pg_catalog.jsonb_build_object('version_number', 1)
  );

  return p_asset_id;
end;
$function$;

revoke all on function public.create_asset_with_initial_version(
  uuid, uuid, text, text, text, text, text, text, bigint, integer, integer
) from public, anon;
grant execute on function public.create_asset_with_initial_version(
  uuid, uuid, text, text, text, text, text, text, bigint, integer, integer
) to authenticated;
