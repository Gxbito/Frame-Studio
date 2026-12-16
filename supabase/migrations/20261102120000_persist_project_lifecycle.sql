-- Keep project status changes inside an explicit, authorized lifecycle action.

revoke update (status, updated_at) on public.projects from authenticated;

create or replace function private.touch_project_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  new.updated_at := pg_catalog.now();
  return new;
end;
$function$;

revoke all on function private.touch_project_updated_at() from public, anon, authenticated;

create trigger projects_touch_updated_at
before update on public.projects
for each row
execute function private.touch_project_updated_at();

create or replace function public.create_project(
  p_name text,
  p_description text default null,
  p_category text default null,
  p_due_date date default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := (select auth.uid());
  v_workspace_id uuid;
  v_workspace_role text;
  v_project_id uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication is required.' using errcode = '42501';
  end if;

  if p_name is null or pg_catalog.btrim(p_name) = '' then
    raise exception 'Project name is required.' using errcode = '22023';
  end if;

  select membership.workspace_id, membership.role
  into v_workspace_id, v_workspace_role
  from public.workspace_members as membership
  where membership.user_id = v_user_id
    and membership.role in ('owner', 'member')
  order by membership.created_at asc
  limit 1;

  if not found then
    raise exception 'No eligible Workspace membership was found.' using errcode = '42501';
  end if;

  insert into public.projects (
    workspace_id,
    name,
    description,
    category,
    due_date,
    created_by
  ) values (
    v_workspace_id,
    pg_catalog.btrim(p_name),
    nullif(pg_catalog.btrim(coalesce(p_description, '')), ''),
    p_category,
    p_due_date,
    v_user_id
  ) returning id into v_project_id;

  insert into public.project_members (project_id, user_id, role)
  values (
    v_project_id,
    v_user_id,
    case when v_workspace_role = 'owner' then 'owner' else 'creative' end
  );

  return v_project_id;
end;
$function$;

revoke all on function public.create_project(text, text, text, date) from public, anon;
grant execute on function public.create_project(text, text, text, date) to authenticated;

create or replace function public.transition_project_status(
  p_project_id uuid,
  p_target_status text
)
returns text
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_current_status text;
begin
  if not private.can_manage_project(p_project_id) then
    raise exception 'Not authorized to manage this Project.' using errcode = '42501';
  end if;

  select project.status
  into v_current_status
  from public.projects as project
  where project.id = p_project_id
  for update;

  if not found then
    raise exception 'Project not found.' using errcode = 'P0002';
  end if;

  if not (
    (v_current_status = 'active' and p_target_status = 'completed')
    or (v_current_status in ('active', 'completed') and p_target_status = 'archived')
  ) then
    raise exception 'Project status transition is not allowed.' using errcode = '22023';
  end if;

  update public.projects
  set status = p_target_status
  where id = p_project_id;

  return p_target_status;
end;
$function$;

revoke all on function public.transition_project_status(uuid, text) from public, anon;
grant execute on function public.transition_project_status(uuid, text) to authenticated;
