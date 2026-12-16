-- Tenant isolation for the Frame Studio domain and private asset storage.
-- Security-definer helpers are kept outside the API-exposed public schema.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

create or replace function private.is_workspace_member(p_workspace_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.workspace_members as membership
    where membership.workspace_id = p_workspace_id
      and membership.user_id = (select auth.uid())
  );
$function$;

create or replace function private.has_workspace_role(
  p_workspace_id uuid,
  p_roles text[]
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.workspace_members as membership
    where membership.workspace_id = p_workspace_id
      and membership.user_id = (select auth.uid())
      and membership.role = any (p_roles)
  );
$function$;

create or replace function private.can_view_profile(p_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select p_profile_id = (select auth.uid())
    or exists (
      select 1
      from public.workspace_members as viewer_membership
      join public.workspace_members as profile_membership
        on profile_membership.workspace_id = viewer_membership.workspace_id
      where viewer_membership.user_id = (select auth.uid())
        and profile_membership.user_id = p_profile_id
    );
$function$;

create or replace function private.can_access_project(p_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.projects as project
    join public.workspace_members as membership
      on membership.workspace_id = project.workspace_id
    where project.id = p_project_id
      and membership.user_id = (select auth.uid())
  );
$function$;

create or replace function private.can_manage_project(p_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.projects as project
    join public.workspace_members as membership
      on membership.workspace_id = project.workspace_id
    where project.id = p_project_id
      and membership.user_id = (select auth.uid())
      and membership.role in ('owner', 'member')
  ) or exists (
    select 1
    from public.project_members as project_membership
    join public.projects as project
      on project.id = project_membership.project_id
    join public.workspace_members as workspace_membership
      on workspace_membership.workspace_id = project.workspace_id
     and workspace_membership.user_id = project_membership.user_id
    where project_membership.project_id = p_project_id
      and project_membership.user_id = (select auth.uid())
      and project_membership.role in ('owner', 'creative')
  );
$function$;

create or replace function private.can_add_project_member(
  p_project_id uuid,
  p_user_id uuid,
  p_role text
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select private.can_manage_project(p_project_id)
    and exists (
      select 1
      from public.projects as project
      join public.workspace_members as target_membership
        on target_membership.workspace_id = project.workspace_id
      where project.id = p_project_id
        and target_membership.user_id = p_user_id
        and (
          p_role <> 'owner'
          or private.has_workspace_role(project.workspace_id, array['owner']::text[])
        )
    );
$function$;

create or replace function private.can_access_asset(p_asset_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.assets as asset
    join public.projects as project on project.id = asset.project_id
    join public.workspace_members as membership
      on membership.workspace_id = project.workspace_id
    where asset.id = p_asset_id
      and membership.user_id = (select auth.uid())
  );
$function$;

create or replace function private.can_manage_asset(p_asset_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.assets as asset
    where asset.id = p_asset_id
      and private.can_manage_project(asset.project_id)
  );
$function$;

create or replace function private.can_review_asset(p_asset_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.assets as asset
    join public.projects as project on project.id = asset.project_id
    join public.workspace_members as membership
      on membership.workspace_id = project.workspace_id
    where asset.id = p_asset_id
      and membership.user_id = (select auth.uid())
      and (
        exists (
          select 1
          from public.asset_reviewers as reviewer
          where reviewer.asset_id = asset.id
            and reviewer.user_id = (select auth.uid())
        )
        or exists (
          select 1
          from public.project_members as project_reviewer
          where project_reviewer.project_id = project.id
            and project_reviewer.user_id = (select auth.uid())
            and project_reviewer.role in ('reviewer', 'client')
        )
      )
  );
$function$;

create or replace function private.can_assign_asset_reviewer(
  p_asset_id uuid,
  p_user_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.assets as asset
    join public.projects as project on project.id = asset.project_id
    join public.workspace_members as target_membership
      on target_membership.workspace_id = project.workspace_id
    where asset.id = p_asset_id
      and target_membership.user_id = p_user_id
      and private.can_manage_project(project.id)
  );
$function$;

create or replace function private.can_access_annotation(p_annotation_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.annotations as annotation
    join public.assets as asset on asset.id = annotation.asset_id
    join public.projects as project on project.id = asset.project_id
    join public.workspace_members as membership
      on membership.workspace_id = project.workspace_id
    where annotation.id = p_annotation_id
      and membership.user_id = (select auth.uid())
  );
$function$;

create or replace function private.parse_asset_storage_path(p_object_name text)
returns table (
  workspace_id uuid,
  project_id uuid,
  asset_id uuid,
  version_segment text
)
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  v_folders text[];
  v_workspace_id uuid;
  v_project_id uuid;
  v_asset_id uuid;
begin
  v_folders := storage.foldername(p_object_name);

  if v_folders is null
    or pg_catalog.cardinality(v_folders) <> 7
    or storage.filename(p_object_name) is null
    or storage.filename(p_object_name) = ''
    or v_folders[1] <> 'workspace'
    or v_folders[3] <> 'project'
    or v_folders[5] <> 'asset'
    or v_folders[7] !~ '^v[1-9][0-9]*$'
  then
    return;
  end if;

  begin
    v_workspace_id := v_folders[2]::uuid;
    v_project_id := v_folders[4]::uuid;
    v_asset_id := v_folders[6]::uuid;
  exception when invalid_text_representation then
    return;
  end;

  workspace_id := v_workspace_id;
  project_id := v_project_id;
  asset_id := v_asset_id;
  version_segment := v_folders[7];
  return next;
end;
$function$;

create or replace function private.can_read_asset_storage_path(p_object_name text)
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
    join public.assets as asset
      on asset.id = path.asset_id
     and asset.project_id = project.id
    join public.asset_versions as asset_version
      on asset_version.asset_id = asset.id
     and path.version_segment = 'v' || asset_version.version_number::text
     and asset_version.storage_path = p_object_name
    join public.workspace_members as membership
      on membership.workspace_id = project.workspace_id
    where membership.user_id = (select auth.uid())
  );
$function$;

create or replace function private.can_upload_asset_storage_path(p_object_name text)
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
  );
$function$;

create or replace function private.asset_version_path_matches(
  p_asset_id uuid,
  p_version_number integer,
  p_file_name text,
  p_storage_path text
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from private.parse_asset_storage_path(p_storage_path) as path
    join public.assets as asset
      on asset.id = path.asset_id
     and asset.id = p_asset_id
    join public.projects as project
      on project.id = asset.project_id
     and project.id = path.project_id
     and project.workspace_id = path.workspace_id
    join storage.objects as storage_object
      on storage_object.bucket_id = 'frame-assets'
     and storage_object.name = p_storage_path
    where path.version_segment = 'v' || p_version_number::text
      and storage.filename(p_storage_path) = p_file_name
  );
$function$;

revoke all on all functions in schema private from public, anon, authenticated;
grant execute on all functions in schema private to authenticated;

alter table public.profiles enable row level security;
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.projects enable row level security;
alter table public.project_members enable row level security;
alter table public.assets enable row level security;
alter table public.asset_reviewers enable row level security;
alter table public.asset_versions enable row level security;
alter table public.annotations enable row level security;
alter table public.annotation_comments enable row level security;
alter table public.review_decisions enable row level security;
alter table public.activity_events enable row level security;

revoke all on table
  public.profiles,
  public.workspaces,
  public.workspace_members,
  public.projects,
  public.project_members,
  public.assets,
  public.asset_reviewers,
  public.asset_versions,
  public.annotations,
  public.annotation_comments,
  public.review_decisions,
  public.activity_events
from anon, authenticated;

grant select on table
  public.profiles,
  public.workspaces,
  public.workspace_members,
  public.projects,
  public.project_members,
  public.assets,
  public.asset_reviewers,
  public.asset_versions,
  public.annotations,
  public.annotation_comments,
  public.review_decisions,
  public.activity_events
to authenticated;

grant update (name, slug) on public.workspaces to authenticated;
grant insert (id, workspace_id, name, description, category, due_date, created_by)
  on public.projects to authenticated;
grant update (name, description, category, status, due_date, updated_at)
  on public.projects to authenticated;
grant insert (id, project_id, user_id, role)
  on public.project_members to authenticated;
grant delete on public.project_members to authenticated;
grant insert (id, project_id, name, description, category, created_by)
  on public.assets to authenticated;
grant update (name, description, category, updated_at)
  on public.assets to authenticated;
grant insert (id, asset_id, user_id) on public.asset_reviewers to authenticated;
grant delete on public.asset_reviewers to authenticated;
grant insert (
  id,
  asset_id,
  version_number,
  file_name,
  storage_path,
  mime_type,
  file_size,
  width,
  height,
  version_note,
  uploaded_by
) on public.asset_versions to authenticated;
grant insert (id, asset_id, version_id, created_by, x, y)
  on public.annotations to authenticated;
grant insert (id, annotation_id, author_id, body)
  on public.annotation_comments to authenticated;

revoke all on table storage.objects from anon, authenticated;
grant select, insert on table storage.objects to authenticated;

create policy profiles_read_workspace_members
  on public.profiles for select to authenticated
  using ((select private.can_view_profile(id)));

create policy workspaces_read_members
  on public.workspaces for select to authenticated
  using ((select private.is_workspace_member(id)));

create policy workspaces_update_owners
  on public.workspaces for update to authenticated
  using ((select private.has_workspace_role(id, array['owner']::text[])))
  with check ((select private.has_workspace_role(id, array['owner']::text[])));

create policy workspace_members_read_workspace
  on public.workspace_members for select to authenticated
  using ((select private.is_workspace_member(workspace_id)));

create policy projects_read_workspace_members
  on public.projects for select to authenticated
  using ((select private.is_workspace_member(workspace_id)));

create policy projects_create_workspace_members
  on public.projects for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and (select private.has_workspace_role(workspace_id, array['owner', 'member']::text[]))
  );

create policy projects_update_creatives
  on public.projects for update to authenticated
  using ((select private.can_manage_project(id)))
  with check ((select private.can_manage_project(id)));

create policy project_members_read_project
  on public.project_members for select to authenticated
  using ((select private.can_access_project(project_id)));

-- Workspace owners can grant project ownership. Other project managers can
-- assign creative/reviewer/client roles, but cannot promote another owner.
create policy project_members_create_workspace_member
  on public.project_members for insert to authenticated
  with check ((select private.can_add_project_member(project_id, user_id, role)));

create policy project_members_remove_workspace_member
  on public.project_members for delete to authenticated
  using ((select private.can_add_project_member(project_id, user_id, 'member')));

create policy assets_read_workspace_members
  on public.assets for select to authenticated
  using ((select private.can_access_project(project_id)));

create policy assets_create_creatives
  on public.assets for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and status = 'draft'
    and current_version_id is null
    and (select private.can_manage_project(project_id))
  );

create policy assets_update_creatives
  on public.assets for update to authenticated
  using ((select private.can_manage_asset(id)))
  with check ((select private.can_manage_asset(id)));

create policy asset_reviewers_read_asset
  on public.asset_reviewers for select to authenticated
  using ((select private.can_access_asset(asset_id)));

create policy asset_reviewers_assign_workspace_member
  on public.asset_reviewers for insert to authenticated
  with check ((select private.can_assign_asset_reviewer(asset_id, user_id)));

create policy asset_reviewers_remove_workspace_member
  on public.asset_reviewers for delete to authenticated
  using ((select private.can_assign_asset_reviewer(asset_id, user_id)));

create policy asset_versions_read_workspace_members
  on public.asset_versions for select to authenticated
  using ((select private.can_access_asset(asset_id)));

create policy asset_versions_create_for_asset
  on public.asset_versions for insert to authenticated
  with check (
    uploaded_by = (select auth.uid())
    and (select private.can_manage_asset(asset_id))
    and (select private.asset_version_path_matches(asset_id, version_number, file_name, storage_path))
  );

create policy annotations_read_workspace_members
  on public.annotations for select to authenticated
  using ((select private.can_access_asset(asset_id)));

create policy annotations_create_review_feedback
  on public.annotations for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and status = 'open'
    and resolved_by is null
    and resolved_at is null
    and (
      (select private.can_review_asset(asset_id))
      or (select private.can_manage_asset(asset_id))
    )
  );

create policy annotation_comments_read_workspace_members
  on public.annotation_comments for select to authenticated
  using ((select private.can_access_annotation(annotation_id)));

create policy annotation_comments_create_workspace_member
  on public.annotation_comments for insert to authenticated
  with check (
    author_id = (select auth.uid())
    and (select private.can_access_annotation(annotation_id))
  );

create policy review_decisions_read_workspace_members
  on public.review_decisions for select to authenticated
  using ((select private.can_access_asset(asset_id)));

create policy activity_events_read_workspace_members
  on public.activity_events for select to authenticated
  using ((select private.is_workspace_member(workspace_id)));

create or replace function public.set_asset_current_version(
  p_asset_id uuid,
  p_version_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_current_version_id uuid;
begin
  if not private.can_manage_asset(p_asset_id) then
    raise exception 'Not authorized to update this asset.' using errcode = '42501';
  end if;

  select current_version_id
  into v_current_version_id
  from public.assets
  where id = p_asset_id;

  if not found then
    raise exception 'Asset not found.' using errcode = 'P0002';
  end if;

  if v_current_version_id is not distinct from p_version_id then
    raise exception 'A new version is required to reset this asset to draft.'
      using errcode = '22023';
  end if;

  if not exists (
    select 1
    from public.asset_versions as asset_version
    where asset_version.id = p_version_id
      and asset_version.asset_id = p_asset_id
  ) then
    raise exception 'The version does not belong to this asset.' using errcode = '23503';
  end if;

  update public.assets
  set current_version_id = p_version_id,
      status = 'draft',
      updated_at = pg_catalog.now()
  where id = p_asset_id;
end;
$function$;

create or replace function public.submit_asset_for_review(p_asset_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_status text;
  v_current_version_id uuid;
begin
  if not private.can_manage_asset(p_asset_id) then
    raise exception 'Not authorized to submit this asset.' using errcode = '42501';
  end if;

  select status, current_version_id
  into v_status, v_current_version_id
  from public.assets
  where id = p_asset_id;

  if not found then
    raise exception 'Asset not found.' using errcode = 'P0002';
  end if;

  if v_status <> 'draft' or v_current_version_id is null then
    raise exception 'Only a draft asset with a version can be submitted for review.'
      using errcode = '22023';
  end if;

  update public.assets
  set status = 'ready_for_review',
      updated_at = pg_catalog.now()
  where id = p_asset_id;
end;
$function$;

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
  v_status text;
  v_current_version_id uuid;
begin
  if not private.can_review_asset(p_asset_id) then
    raise exception 'Not authorized to review this asset.' using errcode = '42501';
  end if;

  if p_decision is null or p_decision not in ('approved', 'changes_requested') then
    raise exception 'Unsupported review decision.' using errcode = '22023';
  end if;

  select status, current_version_id
  into v_status, v_current_version_id
  from public.assets
  where id = p_asset_id;

  if not found then
    raise exception 'Asset not found.' using errcode = 'P0002';
  end if;

  if v_status not in ('ready_for_review', 'in_review')
    or v_current_version_id is distinct from p_version_id
  then
    raise exception 'The decision must apply to the current version under review.'
      using errcode = '22023';
  end if;

  insert into public.review_decisions (asset_id, version_id, user_id, decision, note)
  values (p_asset_id, p_version_id, (select auth.uid()), p_decision, p_note);

  update public.assets
  set status = p_decision,
      updated_at = pg_catalog.now()
  where id = p_asset_id;
end;
$function$;

create or replace function public.set_annotation_status(
  p_annotation_id uuid,
  p_status text
)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_asset_id uuid;
begin
  if p_status is null or p_status not in ('open', 'resolved') then
    raise exception 'Unsupported annotation status.' using errcode = '22023';
  end if;

  select asset_id
  into v_asset_id
  from public.annotations
  where id = p_annotation_id;

  if not found
    or not (
      private.can_manage_asset(v_asset_id)
      or private.can_review_asset(v_asset_id)
    )
  then
    raise exception 'Not authorized to update this annotation.' using errcode = '42501';
  end if;

  update public.annotations
  set status = p_status,
      resolved_by = case when p_status = 'resolved' then (select auth.uid()) else null end,
      resolved_at = case when p_status = 'resolved' then pg_catalog.now() else null end,
      updated_at = pg_catalog.now()
  where id = p_annotation_id;
end;
$function$;

revoke all on function public.set_asset_current_version(uuid, uuid) from public, anon;
revoke all on function public.submit_asset_for_review(uuid) from public, anon;
revoke all on function public.submit_review_decision(uuid, uuid, text, text) from public, anon;
revoke all on function public.set_annotation_status(uuid, text) from public, anon;
grant execute on function public.set_asset_current_version(uuid, uuid) to authenticated;
grant execute on function public.submit_asset_for_review(uuid) to authenticated;
grant execute on function public.submit_review_decision(uuid, uuid, text, text) to authenticated;
grant execute on function public.set_annotation_status(uuid, text) to authenticated;

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'frame-assets',
  'frame-assets',
  false,
  26214400,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif']::text[]
)
on conflict (id) do update
set name = excluded.name,
    public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy frame_assets_read_workspace_objects
  on storage.objects for select to authenticated
  using (
    bucket_id = 'frame-assets'
    and (select private.can_read_asset_storage_path(name))
  );

create policy frame_assets_upload_project_objects
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'frame-assets'
    and (select private.can_upload_asset_storage_path(name))
  );
