-- New public tables are no longer exposed to the Data API automatically.
-- Grant authenticated access explicitly; RLS still decides which rows are visible.
-- anon gets no table grants.

GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO authenticated;
