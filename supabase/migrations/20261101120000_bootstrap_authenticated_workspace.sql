-- Create the public profile and one initial owner workspace for a signed-in user.
-- Called by the app after authentication; signup remains disabled in the UI.

create or replace function public.ensure_user_workspace()
returns table (full_name text, workspace_role text)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_auth_user auth.users%rowtype;
  v_full_name text;
  v_avatar_url text;
  v_workspace_id uuid;
  v_workspace_role text;
  v_slug_base text;
begin
  if v_user_id is null then
    raise exception 'Authentication is required to initialize a workspace.'
      using errcode = '28000';
  end if;

  -- Serialize first-login requests for this user so parallel requests cannot
  -- create duplicate initial workspaces.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(v_user_id::text, 0)
  );

  select *
  into v_auth_user
  from auth.users
  where id = v_user_id;

  if not found then
    raise exception 'Authenticated user was not found.' using errcode = '28000';
  end if;

  v_full_name := coalesce(
    nullif(pg_catalog.btrim(v_auth_user.raw_user_meta_data ->> 'full_name'), ''),
    nullif(pg_catalog.btrim(v_auth_user.raw_user_meta_data ->> 'name'), ''),
    nullif(pg_catalog.split_part(coalesce(v_auth_user.email, ''), '@', 1), ''),
    'Frame Studio user'
  );
  v_avatar_url := coalesce(
    nullif(v_auth_user.raw_user_meta_data ->> 'avatar_url', ''),
    nullif(v_auth_user.raw_user_meta_data ->> 'picture', '')
  );

  insert into public.profiles (id, full_name, avatar_url)
  values (v_user_id, v_full_name, v_avatar_url)
  on conflict (id) do update
    set full_name = excluded.full_name,
        avatar_url = excluded.avatar_url,
        updated_at = pg_catalog.now()
    where profiles.full_name is distinct from excluded.full_name
       or profiles.avatar_url is distinct from excluded.avatar_url;

  select workspace_members.workspace_id, workspace_members.role
  into v_workspace_id, v_workspace_role
  from public.workspace_members
  where workspace_members.user_id = v_user_id
  order by workspace_members.created_at, workspace_members.id
  limit 1;

  if v_workspace_id is null then
    v_slug_base := pg_catalog.btrim(
      pg_catalog.regexp_replace(pg_catalog.lower(v_full_name), '[^a-z0-9]+', '-', 'g'),
      '-'
    );
    v_slug_base := coalesce(nullif(v_slug_base, ''), 'workspace');

    insert into public.workspaces (name, slug, created_by)
    values (
      v_full_name || ' Workspace',
      v_slug_base || '-' || pg_catalog.replace(v_user_id::text, '-', ''),
      v_user_id
    )
    returning id into v_workspace_id;

    insert into public.workspace_members (workspace_id, user_id, role)
    values (v_workspace_id, v_user_id, 'owner')
    on conflict (workspace_id, user_id) do nothing;
    v_workspace_role := 'owner';
  end if;

  return query select v_full_name, v_workspace_role;
end;
$function$;

revoke all on function public.ensure_user_workspace() from public;
revoke all on function public.ensure_user_workspace() from anon;
grant execute on function public.ensure_user_workspace() to authenticated;
