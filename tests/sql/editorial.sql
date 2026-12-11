-- Disposable PostgreSQL only. Run after gen3-bootstrap.sql and all migrations in the same session.
reset role;
begin;
set local time zone 'UTC';
set local plpgsql.check_asserts = on;
set local role amplify_admin;
insert into public.admins values ('editor-a'), ('editor-b');

set local role anon;
do $$
begin
  assert public.public_feed()->'events' = '[]'::jsonb;
  assert public.public_feed()->'past' = '[]'::jsonb;
  assert public.public_feed()->'projects' = '[]'::jsonb;
  assert (public.public_feed()->>'published_at')::timestamptz is not null;
  begin
    perform public.editorial_list();
    raise exception 'Anonymous list was allowed';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.editorial_mutate('save', 'event', null, null, null);
    raise exception 'Anonymous mutation was allowed';
  exception when insufficient_privilege then null;
  end;
  begin
    perform user_id from public.admins;
    raise exception 'Anonymous admin lookup was allowed';
  exception when insufficient_privilege then null;
  end;
end;
$$;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"reader"}', true);
do $$
begin
  assert (select count(*) from public.admins) = 0;
  assert public.public_feed()->'events' = '[]'::jsonb;
  begin
    perform public.editorial_list();
    raise exception 'Non-admin list was allowed';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.editorial_mutate('save', 'event', null, null, null);
    raise exception 'Non-admin mutation was allowed';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.admins values ('reader');
    raise exception 'Non-admin elevation was allowed';
  exception when insufficient_privilege then null;
  end;
  begin
    perform cumulo_private.export_content();
    raise exception 'Private backup export was allowed';
  exception when insufficient_privilege then null;
  end;
end;
$$;

select set_config('request.jwt.claims', '{"sub":"editor-a"}', true);
do $$
declare
  event jsonb := jsonb_build_object('title', 'Workshop', 'description', 'A public event',
    'start', statement_timestamp() - interval '1 hour', 'end', statement_timestamp() + interval '1 hour',
    'online', false, 'location', 'Cochabamba', 'image', '/assets/photo.png',
    'lumaId', 'evt-abc123', 'url', 'https://luma.com/event/evt-abc123', 'mode', 'embed');
  project jsonb := '{"nombre":"Project","descripcion":"Open source","repo":"https://github.com/Owner/Repo","orden":9}';
  d jsonb;
  v jsonb;
  id uuid;
  bad jsonb;
begin
  assert (select array_agg(user_id) from public.admins) = array['editor-a'];
  assert public.editorial_list() = '[]'::jsonb;
  assert not has_table_privilege('cumulo_private.drafts', 'SELECT');
  assert not has_table_privilege('cumulo_private.publication_log', 'SELECT');
  assert not has_table_privilege('cumulo_private.published', 'UPDATE');

  foreach bad in array array[
    '{"end":"2026-01-01T10:00:00Z","start":"2026-01-01T11:00:00Z"}'::jsonb,
    '{"end":"2026-02-30T10:00:00Z"}', '{"start":"2026-12-10T20:00:00"}',
    '{"url":"https://luma.com.evil.example/event/evt-abc123"}',
    '{"url":"https://luma.com/event/evt-other"}', '{"url":"https://luma.com/login"}',
    '{"lumaId":null}', '{"image":"//other.example/photo.png"}',
    '{"image":"/assets/%2e%2e/admin"}', '{"image":"/admin"}',
    '{"resourcesUrl":"https://example.com\\evil"}', '{"showcaseUrl":"javascript:alert(1)"}',
    '{"html":"<iframe></iframe>"}', '{"online":"false"}', '{"location":" \t\n"}', '{"title":123}'
  ] loop
    begin
      perform public.editorial_mutate('save', 'event', null, null, event || bad);
      raise exception 'Invalid event accepted: %', bad;
    exception when invalid_parameter_value then null;
    end;
  end loop;

  d := public.editorial_mutate('save', 'event', null, null, event);
  id := (d->>'id')::uuid;
  assert (d->>'version')::int = 1 and not (d->>'published')::boolean;
  assert d->'data'->'resourcesUrl' = 'null'::jsonb and not d ? 'updated_by';
  assert public.public_feed()->'events' = '[]'::jsonb;
  d := public.editorial_mutate('publish', 'event', id, 1, null);
  assert (d->>'version')::int = 2 and (d->>'published')::boolean;
  assert public.public_feed()->'events'->0->>'title' = 'Workshop';
  assert not (public.public_feed()->'events'->0 ?| array['data','kind','updated_by','updated_at']);
  d := public.editorial_mutate('save', 'event', id, 2, event || '{"title":"Revised draft"}');
  assert (d->>'version')::int = 3 and (d->>'published_version')::int = 2;
  assert public.public_feed()->'events'->0->>'title' = 'Workshop';
  perform set_config('test.event_id', id::text, true);

  d := public.editorial_mutate('save', 'event', null, null, event || jsonb_build_object(
    'title', 'Past event', 'start', statement_timestamp() - interval '2 days',
    'end', statement_timestamp() - interval '1 day',
    'mode', 'link', 'url', 'https://lu.ma/my-event', 'lumaId', null));
  perform public.editorial_mutate('publish', 'event', (d->>'id')::uuid, 1, null);
  assert public.public_feed()->'past'->0->>'title' = 'Past event';

  d := public.editorial_mutate('save', 'project', null, null, project);
  id := (d->>'id')::uuid;
  begin
    perform public.editorial_mutate('publish', 'project', id, 1, '{"confirmPublicRepo":"true"}');
    raise exception 'Unconfirmed GitHub repo was published';
  exception when invalid_parameter_value then null;
  end;
  d := public.editorial_mutate('publish', 'project', id, 1, '{"confirmPublicRepo":true}');
  assert public.public_feed()->'projects'->0->>'repo' = 'https://github.com/Owner/Repo';
  v := public.editorial_mutate('save', 'project', null, null,
    project || '{"repo":"https://github.com/owner/repo"}');
  begin
    perform public.editorial_mutate('publish', 'project', (v->>'id')::uuid, 1, '{"confirmPublicRepo":true}');
    raise exception 'Duplicate GitHub repo was published';
  exception when sqlstate 'PT409' then null;
  end;
  assert jsonb_array_length(public.public_feed()->'projects') = 1;
  foreach bad in array array['{"repo":"https://github.com/owner/repo/extra"}'::jsonb,
    '{"repo":"https://github.com/owner/.."}', '{"orden":"1"}', '{"orden":1.1}', '{"orden":-1}'] loop
    begin
      perform public.editorial_mutate('save', 'project', null, null, project || bad);
      raise exception 'Invalid project accepted: %', bad;
    exception when invalid_parameter_value then null;
    end;
  end loop;
end;
$$;

select set_config('request.jwt.claims', '{"sub":"editor-b"}', true);
do $$
declare
  id uuid := current_setting('test.event_id')::uuid;
  d jsonb;
begin
  assert (select array_agg(user_id) from public.admins) = array['editor-b'];
  begin
    perform public.editorial_mutate('publish', 'event', id, 2, null);
    raise exception 'Stale write was allowed';
  exception when sqlstate 'PT409' then null;
  end;
  assert public.public_feed()->'events'->0->>'title' = 'Workshop';
  d := public.editorial_mutate('withdraw', 'event', id, 3, null);
  assert (d->>'version')::int = 4 and not (d->>'published')::boolean;
  assert d->'data'->>'title' = 'Revised draft';
  assert public.public_feed()->'events' = '[]'::jsonb;
  assert public.public_feed()->'past'->0->>'title' = 'Past event';
end;
$$;

set local role amplify_admin;
delete from public.admins where user_id = 'editor-b';
set local role authenticated;
do $$
begin
  assert (select count(*) from public.admins) = 0;
  begin
    perform public.editorial_list();
    raise exception 'Revoked session could list';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.editorial_mutate('publish', 'event', current_setting('test.event_id')::uuid, 4, null);
    raise exception 'Revoked session could publish';
  exception when insufficient_privilege then null;
  end;
  assert public.public_feed()->'past'->0->>'title' = 'Past event';
end;
$$;

set local role amplify_admin;
do $$
declare
  backup jsonb := cumulo_private.export_content();
  before_feed jsonb := public.public_feed() - 'published_at';
begin
  assert (select array_agg(action order by version) from cumulo_private.publication_log
    where id = current_setting('test.event_id')::uuid) = array['publish','withdraw'];
  assert (select actor from cumulo_private.publication_log where action = 'withdraw') = 'editor-b';
  assert backup->'format_version' = '1'::jsonb;
  begin
    update cumulo_private.drafts set data = data || '{"title":""}'
      where id = current_setting('test.event_id')::uuid;
    raise exception 'Invalid draft bypassed table validation';
  exception when invalid_parameter_value then null;
  end;
  assert cumulo_private.restore_content(backup, true) = '{"inserted":0,"skipped":4,"published":0}';
  assert public.public_feed() - 'published_at' = before_feed;

  delete from cumulo_private.publication_log;
  delete from cumulo_private.published;
  delete from cumulo_private.drafts;
  assert cumulo_private.restore_content(backup) = '{"inserted":4,"skipped":0,"published":0}';
  assert public.public_feed()->'projects' = '[]'::jsonb;
  assert cumulo_private.restore_content(backup, true) = '{"inserted":0,"skipped":4,"published":0}';
  delete from cumulo_private.drafts;
  assert cumulo_private.restore_content(backup, true) = '{"inserted":4,"skipped":0,"published":2}';
  assert public.public_feed() - 'published_at' = before_feed;
  assert cumulo_private.export_content()->'items' = backup->'items';
end;
$$;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"editor-a"}', true);
do $$
declare
  template jsonb := (public.public_feed()->'past'->0) - array['id','version','published_at'];
  base_time timestamptz := statement_timestamp();
  d jsonb;
  feed jsonb;
begin
  for i in reverse 21..1 loop
    d := public.editorial_mutate('save', 'event', null, null, template || jsonb_build_object(
      'title', 'Upcoming ' || i, 'start', base_time + i * interval '1 hour',
      'end', base_time + (i + 1) * interval '1 hour'));
    perform public.editorial_mutate('publish', 'event', (d->>'id')::uuid, 1, null);
    d := public.editorial_mutate('save', 'event', null, null, template || jsonb_build_object(
      'title', 'Past ' || i, 'start', base_time - (i + 1) * interval '1 hour',
      'end', base_time - i * interval '1 hour'));
    perform public.editorial_mutate('publish', 'event', (d->>'id')::uuid, 1, null);
  end loop;
  for i in reverse 101..1 loop
    d := public.editorial_mutate('save', 'project', null, null, jsonb_build_object(
      'nombre', 'Extra ' || i, 'descripcion', 'Public repo',
      'repo', 'https://github.com/Owner/Extra' || i, 'orden', i * 10));
    perform public.editorial_mutate('publish', 'project', (d->>'id')::uuid, 1, '{"confirmPublicRepo":true}');
  end loop;
  feed := public.public_feed();
  assert jsonb_array_length(feed->'events') = 20 and feed->'events'->0->>'title' = 'Upcoming 1'
    and feed->'events'->19->>'title' = 'Upcoming 20';
  assert jsonb_array_length(feed->'past') = 20 and feed->'past'->0->>'title' = 'Past 1'
    and feed->'past'->19->>'title' = 'Past 20';
  assert jsonb_array_length(feed->'projects') = 100 and feed->'projects'->0->>'nombre' = 'Project'
    and feed->'projects'->99->>'nombre' = 'Extra 99';
end;
$$;

rollback;
