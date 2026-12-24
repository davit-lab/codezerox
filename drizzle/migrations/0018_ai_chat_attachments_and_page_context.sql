ALTER TABLE public.ai_chat_messages
  ADD COLUMN IF NOT EXISTS attachments jsonb,
  ADD COLUMN IF NOT EXISTS page_number integer;

ALTER TABLE public.ai_chat_messages
  ADD CONSTRAINT ai_chat_messages_attachments_size
  CHECK (attachments IS NULL OR octet_length(attachments::text) <= 120000);

ALTER TABLE public.ai_conversations
  ADD COLUMN IF NOT EXISTS book_id uuid REFERENCES public.books(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS page_number integer;

CREATE INDEX IF NOT EXISTS ai_conversations_book_id_idx ON public.ai_conversations (book_id);
CREATE INDEX IF NOT EXISTS ai_conversations_user_updated_idx ON public.ai_conversations (user_id, updated_at DESC);

CREATE POLICY "ai_attachments_owner_read" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'ai-attachments' AND (storage.foldername(name))[1] = (select auth.uid())::text);

CREATE POLICY "ai_attachments_owner_upload" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'ai-attachments' AND (storage.foldername(name))[1] = (select auth.uid())::text);

CREATE POLICY "ai_attachments_owner_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'ai-attachments' AND (storage.foldername(name))[1] = (select auth.uid())::text);