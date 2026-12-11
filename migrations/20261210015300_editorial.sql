create schema cumulo_private;
revoke all on schema cumulo_private from public, anon, authenticated;

create table public.admins (
  user_id text primary key references auth."user"(id) on delete cascade
);
alter table public.admins enable row level security;
revoke all on public.admins from public, anon, authenticated;
grant select on public.admins to authenticated;
create policy admins_see_self on public.admins for select to authenticated
  using (user_id = (select auth.uid()));

create table cumulo_private.drafts (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('event', 'project')),
  version integer not null check (version >= 1),
  data jsonb not null check (jsonb_typeof(data) = 'object'),
  updated_at timestamptz not null,
  updated_by text not null,
  unique (id, kind)
);

create table cumulo_private.published (
  id uuid primary key,
  kind text not null check (kind in ('event', 'project')),
  version integer not null check (version >= 1),
  data jsonb not null check (jsonb_typeof(data) = 'object'),
  published_at timestamptz not null,
  starts_at timestamptz,
  ends_at timestamptz,
  project_order integer,
  foreign key (id, kind) references cumulo_private.drafts (id, kind),
  check ((kind = 'event' and starts_at is not null and ends_at > starts_at
         and ends_at is not null and project_order is null)
      or (kind = 'project' and starts_at is null and ends_at is null
         and project_order is not null and project_order between 0 and 10000))
);
create unique index editorial_public_repo_key on cumulo_private.published
  (lower(data->>'repo')) where kind = 'project';
create index editorial_public_upcoming on cumulo_private.published (starts_at, id) where kind = 'event';
create index editorial_public_past on cumulo_private.published (ends_at desc, id) where kind = 'event';
create index editorial_public_projects on cumulo_private.published (project_order, id) where kind = 'project';

create table cumulo_private.publication_log (
  id uuid not null references cumulo_private.drafts(id),
  version integer not null check (version >= 1),
  action text not null check (action in ('publish', 'withdraw')),
  changed_at timestamptz not null,
  actor text not null,
  primary key (id, version)
);
create index editorial_publication_log_time on cumulo_private.publication_log (changed_at desc);

create table cumulo_private.feed_state (
  singleton boolean primary key default true check (singleton),
  published_at timestamptz not null default statement_timestamp()
);
insert into cumulo_private.feed_state default values;

alter table cumulo_private.drafts enable row level security;
alter table cumulo_private.published enable row level security;
alter table cumulo_private.publication_log enable row level security;
alter table cumulo_private.feed_state enable row level security;
revoke all on all tables in schema cumulo_private from public, anon, authenticated;
grant usage on schema cumulo_private to anon, authenticated;
grant select on cumulo_private.published, cumulo_private.feed_state to anon, authenticated;
-- These two relations contain public fields only; the schema is not served by the Data API.
create policy read_public_projection on cumulo_private.published for select to anon, authenticated using (true);
create policy read_public_feed_state on cumulo_private.feed_state for select to anon, authenticated using (true);

create function cumulo_private.text_field(p_data jsonb, p_key text, p_limit integer, p_required boolean)
returns text language plpgsql immutable set search_path = '' as $$
declare
  field text := nullif(regexp_replace(p_data->>p_key, '^[[:space:]]+|[[:space:]]+$', '', 'g'), '');
begin
  if coalesce(jsonb_typeof(p_data->p_key), 'null') not in ('string', 'null')
      or (p_required and field is null) or length(field) > p_limit then
    raise exception using errcode = '22023', message = 'Invalid field: ' || p_key;
  end if;
  return field;
end;
$$;

create function cumulo_private.public_url(p_data jsonb, p_key text)
returns text language plpgsql immutable set search_path = '' as $$
declare
  url text := cumulo_private.text_field(p_data, p_key, 2048, false);
  is_image boolean := p_key in ('image', 'imagen');
begin
  if url is not null and (
      url ~ '[[:space:][:cntrl:]<>"''\\]'
      or (url !~ (case when is_image then '^/assets/[A-Za-z0-9._/-]+$' else '^/[A-Za-z0-9._/-]+$' end)
          and url !~ '^https://([A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?\.)+[A-Za-z]([A-Za-z0-9-]*[A-Za-z0-9])?([/?#].*)?$')
      or (left(url, 1) = '/' and strpos(url, '//') > 0)
      or (is_image and strpos(url, '#') > 0)
      or split_part(split_part(url, '#', 1), '?', 1) ~* '(^|/)(\.|%2e)(\.|%2e)?(/|$)'
  ) then
    raise exception using errcode = '22023', message = 'Invalid URL: ' || p_key;
  end if;
  return url;
end;
$$;

create function cumulo_private.validate_content(p_kind text, p_data jsonb)
returns jsonb language plpgsql stable set search_path = '' set timezone = 'UTC' as $$
declare
  start_text text;
  end_text text;
  starts timestamptz;
  ends timestamptz;
  luma_id text;
  luma_url text;
  mode text;
  location text;
  is_online boolean;
  repo text;
  sort_order numeric;
begin
  if jsonb_typeof(p_data) is distinct from 'object' or octet_length(p_data::text) > 16384 then
    raise exception using errcode = '22023', message = 'Invalid content object';
  end if;

  if p_kind = 'event' then
    if p_data - array['title','description','start','end','location','online','instructions',
                     'image','resourcesUrl','showcaseUrl','lumaId','url','mode'] <> '{}'::jsonb
        or jsonb_typeof(p_data->'online') is distinct from 'boolean' then
      raise exception using errcode = '22023', message = 'Invalid event fields';
    end if;
    start_text := cumulo_private.text_field(p_data, 'start', 40, true);
    end_text := cumulo_private.text_field(p_data, 'end', 40, true);
    if start_text !~ '^\d{4}-\d\d-\d\dT([01]\d|2[0-3]):[0-5]\d(:[0-5]\d(\.\d{1,6})?)?(Z|[+-](0\d|1[0-4]):[0-5]\d)$'
        or end_text !~ '^\d{4}-\d\d-\d\dT([01]\d|2[0-3]):[0-5]\d(:[0-5]\d(\.\d{1,6})?)?(Z|[+-](0\d|1[0-4]):[0-5]\d)$' then
      raise exception using errcode = '22023', message = 'Event dates must include an ISO 8601 time zone';
    end if;
    begin
      starts := start_text::timestamptz;
      ends := end_text::timestamptz;
    exception when datetime_field_overflow or invalid_datetime_format then
      raise exception using errcode = '22023', message = 'Invalid event date';
    end;
    if ends <= starts or extract(year from starts) not between 1 and 9999
        or extract(year from ends) not between 1 and 9999 then
      raise exception using errcode = '22023', message = 'Event end must be after start, within years 1-9999';
    end if;

    is_online := (p_data->>'online')::boolean;
    location := cumulo_private.text_field(p_data, 'location', 200, not is_online);
    luma_id := cumulo_private.text_field(p_data, 'lumaId', 80, false);
    luma_url := cumulo_private.text_field(p_data, 'url', 2048, true);
    mode := cumulo_private.text_field(p_data, 'mode', 5, true);
    if mode not in ('embed', 'link') or (mode = 'embed' and luma_id is null)
        or (luma_id is not null and luma_id !~ '^evt-[A-Za-z0-9]+$')
        or luma_url !~ '^https://(luma\.com|lu\.ma)/([A-Za-z0-9][A-Za-z0-9_-]*|event/evt-[A-Za-z0-9]+)$'
        or luma_url ~* '^https://[^/]+/(event|embed|discover|home|signin|signup|login|calendar|events|settings|pricing)$'
        or substring(luma_url from '/(?:event/)?(evt-[A-Za-z0-9]+)$') is distinct from luma_id then
      raise exception using errcode = '22023', message = 'Invalid Luma URL, event ID or mode';
    end if;

    return jsonb_build_object(
      'title', cumulo_private.text_field(p_data, 'title', 120, true),
      'description', cumulo_private.text_field(p_data, 'description', 600, true),
      'start', starts, 'end', ends, 'location', location, 'online', is_online,
      'instructions', cumulo_private.text_field(p_data, 'instructions', 600, false),
      'image', cumulo_private.public_url(p_data, 'image'),
      'resourcesUrl', cumulo_private.public_url(p_data, 'resourcesUrl'),
      'showcaseUrl', cumulo_private.public_url(p_data, 'showcaseUrl'),
      'lumaId', luma_id, 'url', luma_url, 'mode', mode);
  end if;

  if p_kind = 'project' then
    if p_data - array['nombre','descripcion','repo','imagen','orden'] <> '{}'::jsonb
        or jsonb_typeof(p_data->'orden') is distinct from 'number' then
      raise exception using errcode = '22023', message = 'Invalid project fields';
    end if;
    sort_order := (p_data->>'orden')::numeric;
    repo := cumulo_private.text_field(p_data, 'repo', 160, true);
    if sort_order not between 0 and 10000 or sort_order <> trunc(sort_order) then
      raise exception using errcode = '22023', message = 'Invalid project order';
    end if;
    if repo !~ '^https://github\.com/[A-Za-z0-9]([A-Za-z0-9-]{0,37}[A-Za-z0-9])?/[A-Za-z0-9_.-]{1,100}$'
        or repo ~* '/(\.|\.\.)$|\.git$' then
      raise exception using errcode = '22023', message = 'Expected a canonical GitHub repository URL';
    end if;
    return jsonb_build_object(
      'nombre', cumulo_private.text_field(p_data, 'nombre', 120, true),
      'descripcion', cumulo_private.text_field(p_data, 'descripcion', 300, true),
      'repo', repo, 'imagen', cumulo_private.public_url(p_data, 'imagen'), 'orden', sort_order::integer);
  end if;

  raise exception using errcode = '22023', message = 'Invalid editorial kind';
end;
$$;

alter table cumulo_private.drafts add constraint canonical_draft_content
  check (data = cumulo_private.validate_content(kind, data));
alter table cumulo_private.published add constraint canonical_published_content
  check (data = cumulo_private.validate_content(kind, data)
    and starts_at is not distinct from (data->>'start')::timestamptz
    and ends_at is not distinct from (data->>'end')::timestamptz
    and project_order is not distinct from (data->>'orden')::integer);

create function cumulo_private.editorial_row(d cumulo_private.drafts, s cumulo_private.published)
returns jsonb language sql stable set search_path = '' set timezone = 'UTC' as $$
  select jsonb_build_object('id', d.id, 'kind', d.kind, 'version', d.version, 'data', d.data,
    'published', s.id is not null, 'published_version', s.version,
    'published_at', s.published_at, 'updated_at', d.updated_at);
$$;

create function public.editorial_list() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.admins where user_id = (select auth.uid())) then
    raise exception using errcode = '42501', message = 'Editorial access required';
  end if;
  return coalesce((select jsonb_agg(cumulo_private.editorial_row(d, s) order by d.updated_at desc, d.id)
    from cumulo_private.drafts d left join cumulo_private.published s using (id)), '[]'::jsonb);
end;
$$;

create function public.editorial_mutate(p_action text, p_kind text, p_id uuid, p_version integer, p_data jsonb)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  actor text := (select auth.uid());
  changed_at timestamptz;
  d cumulo_private.drafts;
  s cumulo_private.published;
  content jsonb;
  violated_constraint text;
begin
  -- Serialize writes with removal of the caller's admin membership.
  perform 1 from public.admins a where a.user_id = actor for key share;
  if not found then
    raise exception using errcode = '42501', message = 'Editorial access required';
  end if;
  if p_action is null or p_action not in ('save', 'publish', 'withdraw')
      or p_kind is null or p_kind not in ('event', 'project') then
    raise exception using errcode = '22023', message = 'Invalid editorial action or kind';
  end if;

  if p_action = 'save' and p_id is null and p_version is null then
    insert into cumulo_private.drafts (kind, version, data, updated_at, updated_by)
    values (p_kind, 1, cumulo_private.validate_content(p_kind, p_data), clock_timestamp(), actor)
    returning * into d;
    return cumulo_private.editorial_row(d, s);
  end if;
  if p_id is null or p_version is null or p_version < 1 then
    raise exception using errcode = '22023', message = 'ID and expected version required';
  end if;

  select * into d from cumulo_private.drafts where id = p_id for update;
  if not found or d.version <> p_version or d.kind <> p_kind then
    raise exception using errcode = 'PT409', message = 'Editorial version conflict';
  end if;

  changed_at := greatest(clock_timestamp(), d.updated_at);
  if p_action = 'save' then
    d.data := cumulo_private.validate_content(p_kind, p_data);
  elsif p_action = 'publish' then
    if p_kind = 'project' and p_data is distinct from '{"confirmPublicRepo":true}'::jsonb then
      raise exception using errcode = '22023', message = 'Public GitHub repository confirmation required';
    elsif p_kind = 'event' and p_data is not null and p_data <> 'null'::jsonb then
      raise exception using errcode = '22023', message = 'Publish only the saved event';
    end if;
    content := cumulo_private.validate_content(p_kind, d.data);
    insert into cumulo_private.published (id, kind, version, data, published_at, starts_at, ends_at, project_order)
    values (d.id, d.kind, d.version + 1, content, changed_at,
            (content->>'start')::timestamptz, (content->>'end')::timestamptz, (content->>'orden')::integer)
    on conflict (id) do update set version = excluded.version, data = excluded.data,
      published_at = excluded.published_at, starts_at = excluded.starts_at, ends_at = excluded.ends_at,
      project_order = excluded.project_order;
  else
    if p_data is not null and p_data <> 'null'::jsonb then
      raise exception using errcode = '22023', message = 'Withdrawal does not accept content';
    end if;
    delete from cumulo_private.published where id = p_id;
    if not found then
      raise exception using errcode = 'PT409', message = 'Content is not published';
    end if;
  end if;

  update cumulo_private.drafts set version = p_version + 1, data = d.data,
    updated_by = actor, updated_at = changed_at where id = p_id returning * into d;
  if p_action <> 'save' then
    insert into cumulo_private.publication_log values (p_id, d.version, p_action, changed_at, actor);
    update cumulo_private.feed_state set published_at = greatest(published_at, changed_at);
  end if;
  select * into s from cumulo_private.published where id = p_id;
  return cumulo_private.editorial_row(d, s);
exception when unique_violation then
  get stacked diagnostics violated_constraint = constraint_name;
  if violated_constraint = 'editorial_public_repo_key' then
    raise exception using errcode = 'PT409', message = 'GitHub repository already published';
  end if;
  raise;
end;
$$;

create function public.public_feed() returns jsonb
language sql stable set search_path = '' set timezone = 'UTC' as $$
  select jsonb_build_object(
    'events', coalesce((select jsonb_agg(data || jsonb_build_object('id', id, 'version', version,
        'published_at', published_at) order by starts_at, id)
      from (select * from cumulo_private.published where kind = 'event' and ends_at > statement_timestamp()
        order by starts_at, id limit 20) upcoming), '[]'::jsonb),
    'past', coalesce((select jsonb_agg(data || jsonb_build_object('id', id, 'version', version,
        'published_at', published_at) order by ends_at desc, id)
      from (select * from cumulo_private.published where kind = 'event' and ends_at <= statement_timestamp()
        order by ends_at desc, id limit 20) past), '[]'::jsonb),
    'projects', coalesce((select jsonb_agg(data || jsonb_build_object('id', id, 'version', version,
        'published_at', published_at) order by project_order, id)
      from (select * from cumulo_private.published where kind = 'project'
        order by project_order, id limit 100) projects), '[]'::jsonb),
    'published_at', (select published_at from cumulo_private.feed_state));
$$;

-- Gen 3 owns migrations and app tables with its managed DDL role. No custom role creation
-- or changes to AWS-managed roles are required. Definer RPCs are limited to fixed SQL.
revoke all on all functions in schema cumulo_private from public, anon, authenticated;
revoke all on function public.editorial_list(),
  public.editorial_mutate(text, text, uuid, integer, jsonb), public.public_feed()
  from public, anon, authenticated;
grant execute on function public.editorial_list(), public.editorial_mutate(text, text, uuid, integer, jsonb)
  to authenticated;
grant execute on function public.public_feed() to anon, authenticated;
