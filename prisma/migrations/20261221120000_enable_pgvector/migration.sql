-- Vector search (pgvector). On Neon "dev" the owner runs this once first: sv_dev may not create extensions.
-- Guard with pg_available_extensions so vanilla CI Postgres (without pgvector installed) does not fail the build.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_available_extensions WHERE name = 'vector') THEN
    CREATE EXTENSION IF NOT EXISTS vector;
  END IF;
END $$;
