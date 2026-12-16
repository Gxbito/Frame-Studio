create or replace function private.apply_project_member_assignments(
  p_project_id uuid,
  p_assignments jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_workspace_id uuid;
  v_creator_id uuid;
  v_total integer;
  v_distinct_users integer;
  v_invalid_users integer;
begin
  if p_assignments is null or jsonb_typeof(p_assignments) <> 'array' then
    raise exception 'Project member assignments must be an array.' using errcode = '22023';
  end if;

  select project.workspace_id, project.created_by
    into v_workspace_id, v_creator_id
  from public.projects as project
  where project.id = p_project_id;
  if not found then
    raise exception 'Project not found.' using errcode = 'P0002';
  end if;

  select count(*), count(distinct (entry.value ->> 'userId')::uuid)
    into v_total, v_distinct_users
  from jsonb_array_elements(p_assignments) as entry(value);
  if v_total <> v_distinct_users or exists (
    select 1 from jsonb_array_elements(p_assignments) as entry(value)
    where jsonb_typeof(entry.value) <> 'object'
      or coalesce(entry.value ->> 'userId', '') = ''
      or coalesce(entry.value ->> 'role', '') not in ('creative', 'reviewer', 'client')
  ) then
    raise exception 'Project member assignments are invalid or duplicated.' using errcode = '22023';
  end if;

  if exists (
    select 1 from jsonb_array_elements(p_assignments) as entry(value)
    where (entry.value ->> 'userId')::uuid = v_creator_id
  ) then
    raise exception 'The Project creator is assigned automatically.' using errcode = '22023';
  end if;

  select count(*) into v_invalid_users
  from jsonb_array_elements(p_assignments) as entry(value)
  where not exists (
    select 1 from public.workspace_members as membership
    where membership.workspace_id = v_workspace_id
      and membership.user_id = (entry.value ->> 'userId')::uuid
  );
  if v_invalid_users > 0 then
    raise exception 'Every Project member must belong to its Workspace.' using errcode = '42501';
  end if;

  if exists (
    select 1 from jsonb_array_elements(p_assignments) as entry(value)
    join public.project_members as current_member
      on current_member.project_id = p_project_id
     and current_member.user_id = (entry.value ->> 'userId')::uuid
     and current_member.role = 'owner'
  ) then
    raise exception 'Project owner assignments cannot be changed here.' using errcode = '42501';
  end if;

  delete from public.project_members as member
  where member.project_id = p_project_id
    and member.user_id <> v_creator_id
    and member.role <> 'owner';

  insert into public.project_members (project_id, user_id, role)
  select p_project_id, (entry.value ->> 'userId')::uuid, entry.value ->> 'role'
  from jsonb_array_elements(p_assignments) as entry(value);
end;
$function$;

create or replace function public.create_project_with_members(
  p_name text,
  p_description text default null,
  p_category text default null,
  p_due_date date default null,
  p_member_assignments jsonb default '[]'::jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_project_id uuid;
begin
  v_project_id := public.create_project(p_name, p_description, p_category, p_due_date);
  perform private.apply_project_member_assignments(v_project_id, p_member_assignments);
  return v_project_id;
end;
$function$;

create or replace function public.update_project_with_members(
  p_project_id uuid,
  p_name text,
  p_description text,
  p_category text,
  p_due_date date,
  p_member_assignments jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if not private.can_manage_project(p_project_id) then
    raise exception 'Not authorized to manage this Project.' using errcode = '42501';
  end if;
  if p_name is null or pg_catalog.btrim(p_name) = '' then
    raise exception 'Project name is required.' using errcode = '22023';
  end if;

  update public.projects
  set name = pg_catalog.btrim(p_name),
      description = nullif(pg_catalog.btrim(coalesce(p_description, '')), ''),
      category = p_category,
      due_date = p_due_date
  where id = p_project_id;

  perform private.apply_project_member_assignments(p_project_id, p_member_assignments);
end;
$function$;

create or replace function public.set_asset_reviewers(p_asset_id uuid, p_user_ids uuid[])
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_workspace_id uuid;
  v_total integer;
  v_distinct_users integer;
  v_invalid_users integer;
begin
  if auth.uid() is null then
    raise exception 'Authentication is required.' using errcode = '42501';
  end if;
  if not private.can_manage_asset(p_asset_id) then
    raise exception 'Not authorized to assign reviewers to this Asset.' using errcode = '42501';
  end if;
  select project.workspace_id into v_workspace_id
  from public.assets as asset
  join public.projects as project on project.id = asset.project_id
  where asset.id = p_asset_id;
  if not found then
    raise exception 'Asset not found.' using errcode = 'P0002';
  end if;

  select count(*), count(distinct reviewer_id)
    into v_total, v_distinct_users
  from unnest(coalesce(p_user_ids, array[]::uuid[])) as assigned(reviewer_id);
  if v_total <> v_distinct_users then
    raise exception 'Reviewer assignments cannot contain duplicates.' using errcode = '22023';
  end if;
  select count(*) into v_invalid_users
  from unnest(coalesce(p_user_ids, array[]::uuid[])) as assigned(reviewer_id)
  where reviewer_id is null or not exists (
    select 1 from public.workspace_members as membership
    where membership.workspace_id = v_workspace_id
      and membership.user_id = assigned.reviewer_id
  );
  if v_invalid_users > 0 then
    raise exception 'Every Asset reviewer must belong to its Workspace.' using errcode = '42501';
  end if;

  delete from public.asset_reviewers where asset_id = p_asset_id;
  insert into public.asset_reviewers (asset_id, user_id)
  select p_asset_id, assigned.reviewer_id
  from unnest(coalesce(p_user_ids, array[]::uuid[])) as assigned(reviewer_id);
end;
$function$;

revoke all on function private.apply_project_member_assignments(uuid, jsonb) from public, anon, authenticated;
revoke all on function public.create_project_with_members(text, text, text, date, jsonb) from public, anon;
revoke all on function public.update_project_with_members(uuid, text, text, text, date, jsonb) from public, anon;
revoke all on function public.set_asset_reviewers(uuid, uuid[]) from public, anon;
grant execute on function public.create_project_with_members(text, text, text, date, jsonb) to authenticated;
grant execute on function public.update_project_with_members(uuid, text, text, text, date, jsonb) to authenticated;
grant execute on function public.set_asset_reviewers(uuid, uuid[]) to authenticated;
