-- Conversations, messages, notifications.
-- Internal vs customer-facing is a property of the conversation kind and cannot be changed after creation.

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations(id) on delete cascade,
  project_id uuid references public.projects(id) on delete cascade,
  crew_id uuid references public.crews(id) on delete cascade,
  kind text not null check (kind in ('org_channel', 'project_channel', 'crew_channel', 'direct', 'customer')),
  is_internal boolean generated always as (kind <> 'customer') stored,
  name text,
  created_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  check (kind <> 'project_channel' or project_id is not null),
  check (kind <> 'customer' or project_id is not null),
  check (kind <> 'crew_channel' or crew_id is not null),
  check (kind = 'customer' or organization_id is not null)
);
create index conversations_project_idx on public.conversations(project_id);

create or replace function public.lock_conversation_kind() returns trigger
language plpgsql as $$
begin
  if new.kind is distinct from old.kind or new.project_id is distinct from old.project_id
     or new.organization_id is distinct from old.organization_id then
    raise exception 'conversation scope is immutable' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger conversations_scope_lock before update on public.conversations
  for each row execute function public.lock_conversation_kind();

create table public.conversation_members (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  last_read_at timestamptz,
  muted boolean not null default false,
  joined_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);
create index conversation_members_user_idx on public.conversation_members(user_id);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid references public.users(id) on delete set null,
  kind text not null default 'text' check (kind in ('text', 'image', 'document', 'voice', 'system')),
  body text check (length(body) <= 8000),
  attachment_path text,
  reply_to_id uuid references public.messages(id) on delete set null,
  mentions uuid[] not null default '{}',
  translated jsonb,
  search tsvector generated always as (to_tsvector('english', coalesce(body, ''))) stored,
  created_at timestamptz not null default now(),
  edited_at timestamptz,
  deleted_at timestamptz
);
create index messages_conversation_idx on public.messages(conversation_id, created_at desc);
create index messages_search_idx on public.messages using gin(search);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  organization_id uuid references public.organizations(id) on delete cascade,
  project_id uuid references public.projects(id) on delete cascade,
  kind text not null,
  title text not null,
  body text,
  link text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications(user_id, created_at desc) where read_at is null;

create or replace function public.can_access_conversation(p_conversation uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.conversations c
    where c.id = p_conversation and (
      -- explicit membership is required for every kind, plus a scope check
      exists (select 1 from public.conversation_members cm where cm.conversation_id = c.id and cm.user_id = auth.uid())
      and (
        (c.kind = 'customer' and public.can_view_project(c.project_id))
        or (c.kind = 'project_channel' and public.can_view_project_internal(c.project_id))
        or (c.kind in ('org_channel', 'crew_channel', 'direct') and public.is_org_member(c.organization_id))
      )
    )
  );
$$;
grant execute on function public.can_access_conversation to authenticated;
