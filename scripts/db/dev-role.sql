-- Creates the dev-only login role sv_dev on the Neon "dev" branch and makes it the owner of everything in public,
-- so it can run the app, seeds and migrations there. The role does not exist on production: its credentials can't
-- open the production database.
--
-- Run on the DEV branch only, as neondb_owner (the dev branch's direct URL, from the Neon console), in one transaction:
--
--   psql -1 -v ON_ERROR_STOP=1 -v password=<new random password> -f scripts/db/dev-role.sql "<dev neondb_owner direct URL>"
--
-- Use a long random password (>= 60 bits of entropy, Neon's minimum), then put it in .env as
--   DATABASE_URL / DIRECT_URL = postgresql://sv_dev:<password>@<dev host>/gaadihub?sslmode=require
-- Needed again after `neon branches reset dev --parent` (the reset brings back production's roles and owners).
-- Why not GRANT neondb_owner TO sv_dev: on Postgres 16+ only Neon's admin holds ADMIN on neondb_owner.

\if :{?password}
\else
  \echo 'Pass the password with -v password=...'
  \quit
\endif

SELECT current_user AS connected_as, current_database() AS db;

-- The creator gets ADMIN on the new role; SET + INHERIT let neondb_owner hand objects over and keep using them.
SET LOCAL createrole_self_grant = 'set, inherit';
CREATE ROLE sv_dev LOGIN CREATEDB PASSWORD :'password';

GRANT USAGE, CREATE ON SCHEMA public TO sv_dev;

DO $$
DECLARE r record;
BEGIN
  -- Tables and views (owned sequences and indexes follow their table)
  FOR r IN
    SELECT c.relname, c.relkind FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p', 'v', 'm') AND pg_get_userbyid(c.relowner) = 'neondb_owner'
  LOOP
    EXECUTE format('ALTER %s public.%I OWNER TO sv_dev',
      CASE r.relkind WHEN 'v' THEN 'VIEW' WHEN 'm' THEN 'MATERIALIZED VIEW' ELSE 'TABLE' END, r.relname);
  END LOOP;
  -- Stand-alone sequences
  FOR r IN
    SELECT c.relname FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relkind = 'S' AND pg_get_userbyid(c.relowner) = 'neondb_owner'
  LOOP
    EXECUTE format('ALTER SEQUENCE public.%I OWNER TO sv_dev', r.relname);
  END LOOP;
  -- Enums and domains
  FOR r IN
    SELECT t.typname FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE n.nspname = 'public' AND t.typtype IN ('e', 'd') AND pg_get_userbyid(t.typowner) = 'neondb_owner'
  LOOP
    EXECUTE format('ALTER TYPE public.%I OWNER TO sv_dev', r.typname);
  END LOOP;
  -- Functions and procedures
  FOR r IN
    SELECT p.oid::regprocedure AS sig FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND pg_get_userbyid(p.proowner) = 'neondb_owner'
  LOOP
    EXECUTE format('ALTER ROUTINE %s OWNER TO sv_dev', r.sig);
  END LOOP;
END $$;

SELECT pg_get_userbyid(c.relowner) AS owner, count(*) AS relations
FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p', 'v', 'm', 'S') GROUP BY 1;
