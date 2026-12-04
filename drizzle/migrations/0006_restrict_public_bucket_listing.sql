DROP POLICY IF EXISTS "avatars_public_read" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view avatars" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view book covers" ON storage.objects;
DROP POLICY IF EXISTS "Course content is publicly readable" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view project images" ON storage.objects;
DROP POLICY IF EXISTS "forum_media_public_read" ON storage.objects;
DROP POLICY IF EXISTS "Chat attachments are publicly viewable" ON storage.objects;
CREATE POLICY "Owners and admins read public bucket objects" ON storage.objects
FOR SELECT TO authenticated
USING (
  bucket_id IN ('avatars','book-covers','course-content','project-images','forum-media','chat-attachments')
  AND (owner_id = (select auth.uid())::text OR (select public.has_role((select auth.uid()), 'admin')))
);