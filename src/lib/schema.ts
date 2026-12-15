export const SCHEMA_SQL = `
create table if not exists issues (
  id serial primary key,
  category text not null,
  district text not null,
  lat double precision not null,
  lng double precision not null,
  title_uz text not null,
  title_ru text not null,
  summary text not null default '',
  priority text not null default 'normal',
  status text not null default 'new',
  report_count int not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  due_at timestamptz not null,
  resolved_at timestamptz,
  is_demo boolean not null default false
);

create table if not exists reports (
  id serial primary key,
  code text not null unique,
  issue_id int not null references issues(id) on delete cascade,
  text text not null,
  lang text not null default 'uz',
  photo text,
  lat double precision not null,
  lng double precision not null,
  address text,
  contact text,
  ai_source text not null default 'rules',
  ai_confidence real,
  rating int,
  rating_comment text,
  created_at timestamptz not null default now(),
  is_demo boolean not null default false
);

create table if not exists events (
  id serial primary key,
  issue_id int not null references issues(id) on delete cascade,
  status text,
  note text,
  actor text not null default 'system',
  created_at timestamptz not null default now()
);

alter table issues add column if not exists supporters int not null default 0;
alter table issues add column if not exists after_photo text;
alter table issues add column if not exists escalated_at timestamptz;
alter table issues add column if not exists needs_review boolean not null default false;
alter table issues add column if not exists ai_model text;
alter table issues add column if not exists channel text not null default 'web';
alter table issues add column if not exists after_media_id text;
alter table issues add column if not exists secondary_category text;
alter table issues add column if not exists verification_status text;
alter table issues add column if not exists verification_note text;

alter table reports add column if not exists channel text not null default 'web';
alter table reports add column if not exists media_id text;
alter table reports add column if not exists ai_model text;
alter table reports add column if not exists verified_oneid boolean not null default false;
alter table reports add column if not exists oneid_hash text;

create table if not exists media (
  id text primary key,
  mime text not null,
  size_bytes int not null,
  data_base64 text not null,
  created_at timestamptz not null default now()
);

create table if not exists escalation_outbox (
  id serial primary key,
  issue_id int not null references issues(id) on delete cascade,
  channel text not null default 'telegram',
  status text not null,
  payload jsonb not null default '{}'::jsonb,
  error text,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);

create table if not exists ai_usage (
  day text primary key,
  count int not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists digest_cache (
  lang text primary key,
  lines jsonb not null,
  source text not null,
  model text not null default 'rules/local',
  generated_at timestamptz not null default now()
);

create index if not exists issues_status_idx on issues(status);
create index if not exists issues_category_idx on issues(category);
create index if not exists issues_district_idx on issues(district);
create index if not exists issues_needs_review_idx on issues(needs_review);
create index if not exists issues_due_at_idx on issues(due_at);
create index if not exists reports_issue_idx on reports(issue_id);
create index if not exists events_issue_idx on events(issue_id);
create index if not exists escalation_outbox_issue_idx on escalation_outbox(issue_id);
create index if not exists escalation_outbox_created_idx on escalation_outbox(created_at desc);
`;
