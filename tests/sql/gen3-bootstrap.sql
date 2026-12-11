-- Disposable PostgreSQL only. Apply this once before the two migrations, as a local superuser.
-- psql -X -v ON_ERROR_STOP=1 -d <local-empty-db> -f tests/sql/gen3-bootstrap.sql
--   -f migrations/20261210015300_editorial.sql -f migrations/20261210015400_editorial_recovery.sql
--   -f tests/sql/editorial.sql
create role anon nologin;
create role authenticated nologin;
create role amplify_admin nologin nocreaterole;
create schema auth;
create table auth."user" (id text primary key);
insert into auth."user" values ('editor-a'), ('editor-b'), ('reader');
create function auth.uid() returns text language sql stable set search_path = '' as $$
  select nullif(current_setting('request.jwt.claims', true), '')::jsonb->>'sub';
$$;
grant usage on schema auth to authenticated, amplify_admin;
grant references (id) on auth."user" to amplify_admin;
do $$ begin
  execute format('grant create on database %I to amplify_admin', current_database());
end $$;
grant create on schema public to amplify_admin;
set role amplify_admin;
