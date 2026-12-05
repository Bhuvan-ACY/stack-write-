-- SmartWrite Supabase PostgreSQL Schema & Row Level Security (RLS)
-- Strictly keeps persistent document, version, branch, checkpoint, history,
-- and crash recovery records separate from C/WASM active Stack memory.

create extension if not exists "pgcrypto";

-- 1. Profiles
create table if not exists public.profiles (
    id uuid primary key references auth.users(id) on delete cascade,
    email text,
    display_name text not null default 'SmartWrite Author',
    avatar_url text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
    on public.profiles for select
    using (auth.uid() = id);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
    on public.profiles for insert
    with check (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
    on public.profiles for update
    using (auth.uid() = id)
    with check (auth.uid() = id);

-- 2. Documents
create table if not exists public.documents (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users(id) on delete cascade,
    title text not null default 'Untitled Document',
    content_text text not null default '',
    content_json jsonb not null default '{"type":"doc","content":[{"type":"paragraph"}]}'::jsonb,
    active_branch_key text not null default 'main',
    word_count integer not null default 0,
    char_count integer not null default 0,
    total_operations integer not null default 0,
    total_undos integer not null default 0,
    total_redos integer not null default 0,
    is_archived boolean not null default false,
    last_saved_at timestamptz not null default now(),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create index if not exists idx_documents_user_updated on public.documents(user_id, updated_at desc);

alter table public.documents enable row level security;

drop policy if exists "Users can manage own documents" on public.documents;
create policy "Users can manage own documents"
    on public.documents for all
    using (auth.uid() = user_id)
    with check (auth.uid() = user_id);

-- 3. Document Versions
create table if not exists public.document_versions (
    id uuid primary key default gen_random_uuid(),
    document_id uuid not null references public.documents(id) on delete cascade,
    user_id uuid not null references auth.users(id) on delete cascade,
    branch_key text not null default 'main',
    version_number bigint not null default 1,
    content_text text not null default '',
    content_json jsonb not null default '{}'::jsonb,
    created_at timestamptz not null default now()
);

create index if not exists idx_doc_versions_doc on public.document_versions(document_id, version_number desc);

alter table public.document_versions enable row level security;

drop policy if exists "Users can manage own document versions" on public.document_versions;
create policy "Users can manage own document versions"
    on public.document_versions for all
    using (auth.uid() = user_id)
    with check (auth.uid() = user_id);

-- 4. Time Branches
create table if not exists public.branches (
    id uuid primary key default gen_random_uuid(),
    document_id uuid not null references public.documents(id) on delete cascade,
    user_id uuid not null references auth.users(id) on delete cascade,
    branch_key text not null,
    branch_name text not null,
    parent_branch_key text,
    parent_version bigint not null default 0,
    snapshot_text text not null default '',
    snapshot_json jsonb not null default '{}'::jsonb,
    operation_count integer not null default 0,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    unique (document_id, branch_key)
);

create index if not exists idx_branches_doc on public.branches(document_id);

alter table public.branches enable row level security;

drop policy if exists "Users can manage own branches" on public.branches;
create policy "Users can manage own branches"
    on public.branches for all
    using (auth.uid() = user_id)
    with check (auth.uid() = user_id);

-- 5. Named Checkpoints
create table if not exists public.checkpoints (
    id uuid primary key default gen_random_uuid(),
    document_id uuid not null references public.documents(id) on delete cascade,
    user_id uuid not null references auth.users(id) on delete cascade,
    branch_key text not null default 'main',
    name text not null,
    description text not null default '',
    version_number bigint not null default 0,
    snapshot_text text not null default '',
    snapshot_json jsonb not null default '{}'::jsonb,
    is_favorite boolean not null default false,
    is_automatic boolean not null default false,
    created_at timestamptz not null default now()
);

create index if not exists idx_checkpoints_doc on public.checkpoints(document_id, created_at desc);

alter table public.checkpoints enable row level security;

drop policy if exists "Users can manage own checkpoints" on public.checkpoints;
create policy "Users can manage own checkpoints"
    on public.checkpoints for all
    using (auth.uid() = user_id)
    with check (auth.uid() = user_id);

-- 6. Chronological Edit History
create table if not exists public.edit_history (
    id uuid primary key default gen_random_uuid(),
    document_id uuid not null references public.documents(id) on delete cascade,
    user_id uuid not null references auth.users(id) on delete cascade,
    branch_key text not null default 'main',
    sequence_number bigint not null,
    action_kind text not null check (action_kind in ('EDIT', 'UNDO', 'REDO', 'CHECKPOINT', 'BRANCH')),
    operation_id text not null,
    operation_type text not null check (operation_type in ('INSERT', 'DELETE', 'REPLACE', 'FORMAT', 'PASTE')),
    position integer not null default 0,
    length integer not null default 0,
    before_content text not null default '',
    after_content text not null default '',
    before_attributes jsonb not null default '{}'::jsonb,
    after_attributes jsonb not null default '{}'::jsonb,
    selection_before_start integer not null default 0,
    selection_before_end integer not null default 0,
    selection_after_start integer not null default 0,
    selection_after_end integer not null default 0,
    group_id text not null default '',
    occurred_at timestamptz not null default now(),
    created_at timestamptz not null default now()
);

create index if not exists idx_edit_history_doc_seq on public.edit_history(document_id, branch_key, sequence_number asc);

alter table public.edit_history enable row level security;

drop policy if exists "Users can manage own edit history" on public.edit_history;
create policy "Users can manage own edit history"
    on public.edit_history for all
    using (auth.uid() = user_id)
    with check (auth.uid() = user_id);

-- 7. Recovery Sessions
create table if not exists public.recovery_sessions (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users(id) on delete cascade,
    document_id uuid references public.documents(id) on delete cascade,
    session_token text not null unique,
    status text not null default 'active' check (status in ('active', 'clean_exit', 'interrupted', 'recovered', 'discarded')),
    last_heartbeat timestamptz not null default now(),
    created_at timestamptz not null default now(),
    closed_at timestamptz
);

alter table public.recovery_sessions enable row level security;

drop policy if exists "Users can manage own recovery sessions" on public.recovery_sessions;
create policy "Users can manage own recovery sessions"
    on public.recovery_sessions for all
    using (auth.uid() = user_id)
    with check (auth.uid() = user_id);

-- 8. Recovery Snapshots
create table if not exists public.recovery_snapshots (
    id uuid primary key default gen_random_uuid(),
    session_id uuid references public.recovery_sessions(id) on delete cascade,
    document_id uuid references public.documents(id) on delete cascade,
    user_id uuid not null references auth.users(id) on delete cascade,
    branch_key text not null default 'main',
    content_text text not null default '',
    content_json jsonb not null default '{}'::jsonb,
    checksum text not null,
    op_count integer not null default 0,
    last_saved_at timestamptz not null default now(),
    created_at timestamptz not null default now()
);

create index if not exists idx_recovery_snapshots_user on public.recovery_snapshots(user_id, created_at desc);

alter table public.recovery_snapshots enable row level security;

drop policy if exists "Users can manage own recovery snapshots" on public.recovery_snapshots;
create policy "Users can manage own recovery snapshots"
    on public.recovery_snapshots for all
    using (auth.uid() = user_id)
    with check (auth.uid() = user_id);

-- 9. User Settings
create table if not exists public.user_settings (
    user_id uuid primary key references auth.users(id) on delete cascade,
    theme text not null default 'light' check (theme in ('light', 'dark')),
    font_family text not null default 'Inter',
    font_size integer not null default 16,
    editor_width text not null default 'standard' check (editor_width in ('narrow', 'standard', 'wide')),
    line_spacing numeric(3, 2) not null default 1.60,
    autosave_interval_sec integer not null default 10,
    recovery_interval_sec integer not null default 5,
    grouping_interval_ms integer not null default 0,
    stack_max_capacity integer not null default 512,
    show_stack_details boolean not null default true,
    updated_at timestamptz not null default now()
);

alter table public.user_settings enable row level security;

drop policy if exists "Users can manage own settings" on public.user_settings;
create policy "Users can manage own settings"
    on public.user_settings for all
    using (auth.uid() = user_id)
    with check (auth.uid() = user_id);

-- Trigger to auto-create profile and user_settings on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
    insert into public.profiles (id, email, display_name)
    values (
        new.id,
        new.email,
        coalesce(new.raw_user_meta_data->>'full_name', split_part(coalesce(new.email, 'Author'), '@', 1))
    )
    on conflict (id) do nothing;

    insert into public.user_settings (user_id)
    values (new.id)
    on conflict (user_id) do nothing;

    return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
    after insert on auth.users
    for each row execute function public.handle_new_user();

-- Explicit schema & table grants for Supabase roles (RLS enforces row ownership)
grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;

