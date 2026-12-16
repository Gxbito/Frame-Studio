-- Core Frame Studio domain schema.
-- RLS policies and Storage buckets are intentionally handled in a later issue.

create table public.profiles (
  id uuid primary key references auth.users (id),
  full_name text not null,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  created_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now()
);

create table public.workspace_members (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id),
  user_id uuid not null references public.profiles (id),
  role text not null check (role in ('owner', 'member', 'client')),
  created_at timestamptz not null default now(),
  constraint workspace_members_workspace_user_key unique (workspace_id, user_id)
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id),
  name text not null,
  description text,
  category text check (
    category is null or category in (
      'campaign',
      'branding',
      'social_media',
      'web',
      'packaging',
      'photography',
      'other'
    )
  ),
  status text not null default 'active' check (status in ('active', 'completed', 'archived')),
  due_date date,
  created_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.project_members (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id),
  user_id uuid not null references public.profiles (id),
  role text not null check (role in ('owner', 'creative', 'reviewer', 'client')),
  created_at timestamptz not null default now(),
  constraint project_members_project_user_key unique (project_id, user_id)
);

create table public.assets (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id),
  name text not null,
  description text,
  category text,
  status text not null default 'draft' check (
    status in ('draft', 'ready_for_review', 'in_review', 'changes_requested', 'approved')
  ),
  current_version_id uuid,
  created_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.asset_reviewers (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid not null references public.assets (id),
  user_id uuid not null references public.profiles (id),
  created_at timestamptz not null default now(),
  constraint asset_reviewers_asset_user_key unique (asset_id, user_id)
);

create table public.asset_versions (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid not null references public.assets (id),
  version_number integer not null check (version_number > 0),
  file_name text not null,
  storage_path text not null,
  mime_type text not null,
  file_size bigint not null check (file_size >= 0),
  width integer check (width is null or width > 0),
  height integer check (height is null or height > 0),
  version_note text,
  uploaded_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now(),
  constraint asset_versions_asset_number_key unique (asset_id, version_number),
  constraint asset_versions_id_asset_key unique (id, asset_id)
);

-- A current version must belong to the same asset. Deferral allows the asset,
-- its first version, and current_version_id to be created in one transaction.
alter table public.assets
  add constraint assets_current_version_belongs_to_asset_fkey
  foreign key (current_version_id, id)
  references public.asset_versions (id, asset_id)
  deferrable initially deferred;

create table public.annotations (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid not null,
  version_id uuid not null,
  created_by uuid not null references public.profiles (id),
  x numeric not null check (x between 0 and 1),
  y numeric not null check (y between 0 and 1),
  status text not null default 'open' check (status in ('open', 'resolved')),
  resolved_by uuid references public.profiles (id),
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint annotations_version_belongs_to_asset_fkey
    foreign key (version_id, asset_id)
    references public.asset_versions (id, asset_id)
);

create table public.annotation_comments (
  id uuid primary key default gen_random_uuid(),
  annotation_id uuid not null references public.annotations (id),
  author_id uuid not null references public.profiles (id),
  body text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.review_decisions (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid not null references public.assets (id),
  version_id uuid not null,
  user_id uuid not null references public.profiles (id),
  decision text not null check (decision in ('approved', 'changes_requested')),
  note text,
  created_at timestamptz not null default now(),
  constraint review_decisions_version_belongs_to_asset_fkey
    foreign key (version_id, asset_id)
    references public.asset_versions (id, asset_id)
);

create table public.activity_events (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id),
  project_id uuid references public.projects (id),
  asset_id uuid references public.assets (id),
  version_id uuid references public.asset_versions (id),
  actor_id uuid not null references public.profiles (id),
  type text not null check (
    type in (
      'project_created',
      'asset_created',
      'asset_sent_for_review',
      'version_uploaded',
      'annotation_created',
      'annotation_resolved',
      'changes_requested',
      'asset_approved'
    )
  ),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index projects_workspace_status_idx on public.projects (workspace_id, status);
create index projects_workspace_updated_at_idx on public.projects (workspace_id, updated_at desc);
create index workspace_members_user_id_idx on public.workspace_members (user_id);
create index project_members_user_id_idx on public.project_members (user_id);
create index assets_project_status_idx on public.assets (project_id, status);
create index assets_project_updated_at_idx on public.assets (project_id, updated_at desc);
create index annotations_version_status_idx on public.annotations (version_id, status);
create index annotation_comments_annotation_created_at_idx
  on public.annotation_comments (annotation_id, created_at);
create index asset_reviewers_user_asset_idx on public.asset_reviewers (user_id, asset_id);
create index activity_events_workspace_created_at_idx
  on public.activity_events (workspace_id, created_at desc);
