-- Your network, messages and notifications, as on the live product (trulinqid.com/network, /messages,
-- /notifications). Connections are mutual and need both members verified; follows are one-way; messages are
-- private, one to one, and only between verified members; notifications record what happened to a member, in order.

create table connections (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references members (id) on delete cascade,
  addressee_id uuid not null references members (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  check (requester_id <> addressee_id)
);
-- one connection (or request) per pair, whoever asked first
create unique index connections_pair_idx on connections (least(requester_id, addressee_id), greatest(requester_id, addressee_id));
create index connections_addressee_idx on connections (addressee_id, status);
create index connections_requester_idx on connections (requester_id, status);

create table follows (
  follower_id uuid not null references members (id) on delete cascade,
  followee_id uuid not null references members (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, followee_id),
  check (follower_id <> followee_id)
);
create index follows_followee_idx on follows (followee_id, created_at desc);

create table direct_messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references members (id) on delete cascade,
  recipient_id uuid not null references members (id) on delete cascade,
  body text not null check (length(body) between 1 and 2000),
  created_at timestamptz not null default now(),
  read_at timestamptz,
  check (sender_id <> recipient_id)
);
create index direct_messages_pair_idx on direct_messages (least(sender_id, recipient_id), greatest(sender_id, recipient_id), created_at);
create index direct_messages_unread_idx on direct_messages (recipient_id) where read_at is null;

create table notifications (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references members (id) on delete cascade,
  kind text not null check (kind in ('verification', 'endorsement', 'connection_request', 'connection_accepted', 'follow', 'message')),
  actor_id uuid references members (id) on delete set null,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index notifications_member_idx on notifications (member_id, created_at desc);
