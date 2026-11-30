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

create index if not exists issues_status_idx on issues(status);
create index if not exists issues_category_idx on issues(category);
create index if not exists reports_issue_idx on reports(issue_id);
create index if not exists events_issue_idx on events(issue_id);
`;
