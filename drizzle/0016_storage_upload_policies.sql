-- Tighten jk-media storage policies.
-- Applied to Supabase (jk-sports / ulkppopxilhyyydfdowz storage schema).
--
-- Uploads are now server-mediated via POST /api/uploads (type/size/folder
-- validated server-side), and no app code performs Storage UPDATE/DELETE
-- calls (gallery deletion removes only the DB row), so the blanket anon
-- UPDATE/DELETE policies are dropped. The anon INSERT policy stays until
-- SUPABASE_SERVICE_ROLE_KEY is set server-side (service role bypasses RLS),
-- at which point it can be dropped too:
--   DROP POLICY IF EXISTS "jk_media_anon_upload" ON storage.objects;
DROP POLICY IF EXISTS "jk_media_anon_update" ON storage.objects;
DROP POLICY IF EXISTS "jk_media_anon_delete" ON storage.objects;
