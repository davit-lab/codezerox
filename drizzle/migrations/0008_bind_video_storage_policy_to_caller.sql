DROP POLICY IF EXISTS "enrolled_read_videos" ON storage.objects;
CREATE POLICY "enrolled_read_videos" ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'videos' AND (SELECT auth.uid()) IS NOT NULL AND (
    public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
    OR EXISTS (
      SELECT 1 FROM public.video_lectures l
      JOIN public.video_enrollments e ON e.course_id = l.course_id
      WHERE l.video_storage_path = storage.objects.name
        AND e.user_id = (SELECT auth.uid())
        AND (e.expires_at IS NULL OR e.expires_at > now())
    )
    OR EXISTS (
      SELECT 1 FROM public.video_lectures l
      WHERE l.video_storage_path = storage.objects.name AND l.is_free_preview = true
        AND owner_id IS DISTINCT FROM NULL AND (SELECT auth.uid()) IS NOT NULL
    )
  )
);