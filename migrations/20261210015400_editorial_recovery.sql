-- Export privately from the operator SQL connection; export public_feed() separately
-- for the portable public snapshot. No users, memberships or audit trail in this format.
create function cumulo_private.export_content() returns jsonb
language sql stable set search_path = '' set timezone = 'UTC' as $$
  select jsonb_build_object('format_version', 1, 'exported_at', statement_timestamp(),
    'items', coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'kind', d.kind, 'version', d.version,
      'data', d.data, 'updated_at', d.updated_at, 'published', case when s.id is not null
        then jsonb_build_object('version', s.version, 'data', s.data, 'published_at', s.published_at)
      end) order by d.id), '[]'::jsonb))
  from cumulo_private.drafts d left join cumulo_private.published s using (id);
$$;

-- Restore only to unused IDs. Run with p_restore_public=true only for a trusted
-- backup whose public snapshots are approved for the destination environment.
create function cumulo_private.restore_content(p_backup jsonb, p_restore_public boolean default false)
returns jsonb language plpgsql volatile set search_path = '' as $$
declare
  item record;
  snapshot record;
  draft_data jsonb;
  snapshot_data jsonb;
  inserted integer := 0;
  skipped integer := 0;
  published integer := 0;
begin
  if p_backup->'format_version' is distinct from '1'::jsonb
      or jsonb_typeof(p_backup->'items') is distinct from 'array' then
    raise exception using errcode = '22023', message = 'Expected a format version 1 content backup';
  end if;

  for item in select * from jsonb_to_recordset(p_backup->'items') as i(
    id uuid, kind text, version integer, data jsonb, updated_at timestamptz, published jsonb)
  loop
    draft_data := cumulo_private.validate_content(item.kind, item.data);
    if item.id is null or item.version is null or item.version < 1
        or item.updated_at is null or not isfinite(item.updated_at) then
      raise exception using errcode = '22023', message = 'Invalid backup draft metadata';
    end if;

    insert into cumulo_private.drafts (id, kind, version, data, updated_at, updated_by)
    values (item.id, item.kind, item.version, draft_data, item.updated_at, session_user)
    on conflict (id) do nothing;
    if not found then
      skipped := skipped + 1;
      continue;
    end if;
    inserted := inserted + 1;

    if p_restore_public and item.published is not null then
      select * into snapshot from jsonb_to_record(item.published) as s(
        version integer, data jsonb, published_at timestamptz);
      snapshot_data := cumulo_private.validate_content(item.kind, snapshot.data);
      if snapshot.version is null or snapshot.version not between 2 and item.version
          or snapshot.published_at is null or not isfinite(snapshot.published_at)
          or snapshot.published_at > item.updated_at then
        raise exception using errcode = '22023', message = 'Invalid backup publication metadata';
      end if;
      insert into cumulo_private.published (id, kind, version, data, published_at, starts_at, ends_at, project_order)
      values (item.id, item.kind, snapshot.version, snapshot_data, snapshot.published_at,
        (snapshot_data->>'start')::timestamptz, (snapshot_data->>'end')::timestamptz,
        (snapshot_data->>'orden')::integer);
      published := published + 1;
    end if;
  end loop;

  if published > 0 then
    update cumulo_private.feed_state set published_at = greatest(published_at, clock_timestamp());
  end if;
  return jsonb_build_object('inserted', inserted, 'skipped', skipped, 'published', published);
end;
$$;

revoke all on function cumulo_private.export_content(), cumulo_private.restore_content(jsonb, boolean)
  from public, anon, authenticated;
