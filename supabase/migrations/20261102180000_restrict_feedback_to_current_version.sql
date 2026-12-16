create or replace function public.create_annotation_with_comment(
  p_asset_id uuid,
  p_version_id uuid,
  p_x numeric,
  p_y numeric,
  p_body text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_project_id uuid;
  v_workspace_id uuid;
  v_asset_status text;
  v_project_status text;
  v_current_version_id uuid;
  v_annotation_id uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;
  if p_x is null or p_x < 0 or p_x > 1 or p_y is null or p_y < 0 or p_y > 1 then
    raise exception 'Annotation coordinates must be between zero and one.' using errcode = '22023';
  end if;
  if nullif(btrim(p_body), '') is null then
    raise exception 'Comment body is required.' using errcode = '22023';
  end if;

  select asset.project_id, project.workspace_id, asset.status, project.status, asset.current_version_id
    into v_project_id, v_workspace_id, v_asset_status, v_project_status, v_current_version_id
  from public.assets as asset
  join public.projects as project on project.id = asset.project_id
  where asset.id = p_asset_id
  for update of asset;

  if not found or not (private.can_review_asset(p_asset_id) or private.can_manage_asset(p_asset_id)) then
    raise exception 'Not authorized to review this Asset.' using errcode = '42501';
  end if;
  if v_asset_status not in ('ready_for_review', 'in_review') or v_project_status <> 'active' then
    raise exception 'Asset is not available for review.' using errcode = '55000';
  end if;
  if p_version_id is distinct from v_current_version_id then
    raise exception 'Feedback can only be created on the current Asset version.' using errcode = '55000';
  end if;
  if not exists (select 1 from public.asset_versions where id = p_version_id and asset_id = p_asset_id) then
    raise exception 'Version does not belong to this Asset.' using errcode = '23503';
  end if;

  insert into public.annotations (asset_id, version_id, created_by, x, y)
  values (p_asset_id, p_version_id, v_user_id, p_x, p_y)
  returning id into v_annotation_id;
  insert into public.annotation_comments (annotation_id, author_id, body)
  values (v_annotation_id, v_user_id, btrim(p_body));

  if v_asset_status = 'ready_for_review' then
    update public.assets set status = 'in_review', updated_at = pg_catalog.now() where id = p_asset_id;
  end if;
  insert into public.activity_events (workspace_id, project_id, asset_id, version_id, actor_id, type)
  values (v_workspace_id, v_project_id, p_asset_id, p_version_id, v_user_id, 'annotation_created');
  return v_annotation_id;
end;
$function$;

create or replace function public.add_annotation_comment(p_annotation_id uuid, p_body text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_asset_id uuid;
  v_asset_status text;
  v_project_status text;
  v_annotation_version_id uuid;
  v_current_version_id uuid;
  v_comment_id uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;
  if nullif(btrim(p_body), '') is null then
    raise exception 'Comment body is required.' using errcode = '22023';
  end if;

  select asset.id, asset.status, project.status, annotation.version_id, asset.current_version_id
    into v_asset_id, v_asset_status, v_project_status, v_annotation_version_id, v_current_version_id
  from public.annotations as annotation
  join public.assets as asset on asset.id = annotation.asset_id
  join public.projects as project on project.id = asset.project_id
  where annotation.id = p_annotation_id
  for update of asset, annotation;

  if not found or not (private.can_review_asset(v_asset_id) or private.can_manage_asset(v_asset_id)) then
    raise exception 'Not authorized to comment on this Annotation.' using errcode = '42501';
  end if;
  if v_asset_status not in ('ready_for_review', 'in_review') or v_project_status <> 'active' then
    raise exception 'Asset is not available for review.' using errcode = '55000';
  end if;
  if v_annotation_version_id is distinct from v_current_version_id then
    raise exception 'Replies can only be added to the current Asset version.' using errcode = '55000';
  end if;

  insert into public.annotation_comments (annotation_id, author_id, body)
  values (p_annotation_id, v_user_id, btrim(p_body)) returning id into v_comment_id;
  if v_asset_status = 'ready_for_review' then
    update public.assets set status = 'in_review', updated_at = pg_catalog.now() where id = v_asset_id;
  end if;
  return v_comment_id;
end;
$function$;

create or replace function public.set_annotation_status(p_annotation_id uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_asset_id uuid;
  v_project_id uuid;
  v_workspace_id uuid;
  v_annotation_version_id uuid;
  v_current_version_id uuid;
  v_asset_status text;
  v_project_status text;
  v_old_status text;
begin
  if v_user_id is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;
  if p_status is null or p_status not in ('open', 'resolved') then
    raise exception 'Unsupported annotation status.' using errcode = '22023';
  end if;

  select asset.id, asset.project_id, project.workspace_id, annotation.version_id,
         asset.current_version_id, asset.status, project.status, annotation.status
    into v_asset_id, v_project_id, v_workspace_id, v_annotation_version_id,
         v_current_version_id, v_asset_status, v_project_status, v_old_status
  from public.annotations as annotation
  join public.assets as asset on asset.id = annotation.asset_id
  join public.projects as project on project.id = asset.project_id
  where annotation.id = p_annotation_id
  for update of asset, annotation;

  if not found or not (private.can_manage_asset(v_asset_id) or private.can_review_asset(v_asset_id)) then
    raise exception 'Not authorized to update this Annotation.' using errcode = '42501';
  end if;
  if v_project_status <> 'active' or v_asset_status not in ('ready_for_review', 'in_review') then
    raise exception 'Asset is not available for review.' using errcode = '55000';
  end if;
  if v_annotation_version_id is distinct from v_current_version_id then
    raise exception 'Only feedback on the current Asset version can be updated.' using errcode = '55000';
  end if;

  update public.annotations
  set status = p_status,
      resolved_by = case when p_status = 'resolved' then v_user_id else null end,
      resolved_at = case when p_status = 'resolved' then pg_catalog.now() else null end,
      updated_at = pg_catalog.now()
  where id = p_annotation_id;

  if p_status = 'resolved' and v_old_status <> 'resolved' then
    insert into public.activity_events (workspace_id, project_id, asset_id, version_id, actor_id, type)
    values (v_workspace_id, v_project_id, v_asset_id, v_annotation_version_id, v_user_id, 'annotation_resolved');
  end if;
end;
$function$;

revoke all on function public.create_annotation_with_comment(uuid, uuid, numeric, numeric, text) from public, anon;
revoke all on function public.add_annotation_comment(uuid, text) from public, anon;
revoke all on function public.set_annotation_status(uuid, text) from public, anon;
grant execute on function public.create_annotation_with_comment(uuid, uuid, numeric, numeric, text) to authenticated;
grant execute on function public.add_annotation_comment(uuid, text) to authenticated;
grant execute on function public.set_annotation_status(uuid, text) to authenticated;
