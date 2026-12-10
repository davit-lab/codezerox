ALTER TABLE public.reading_progress ADD COLUMN IF NOT EXISTS highest_page_read integer NOT NULL DEFAULT 0;
ALTER TABLE public.reading_progress ADD COLUMN IF NOT EXISTS completed_at timestamptz;
COMMENT ON COLUMN public.reading_progress.last_page IS 'Resume position only; never use to infer reading completion.';
CREATE OR REPLACE FUNCTION public.save_book_reading_progress(p_book_id uuid, p_last_page integer, p_verified_page integer DEFAULT NULL, p_complete boolean DEFAULT false)
RETURNS public.reading_progress
LANGUAGE plpgsql SECURITY INVOKER SET search_path = public
AS $$
DECLARE result public.reading_progress;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
 IF p_last_page < 1 OR p_last_page > 100000 OR (p_verified_page IS NOT NULL AND (p_verified_page < 1 OR p_verified_page > 100000)) THEN RAISE EXCEPTION 'Invalid page'; END IF;
 INSERT INTO public.reading_progress(user_id,book_id,last_page,highest_page_read,completed_at,last_read_at)
 VALUES(auth.uid(),p_book_id,p_last_page,CASE WHEN p_verified_page = 1 THEN 1 ELSE 0 END,CASE WHEN p_complete THEN now() ELSE NULL END,now())
 ON CONFLICT (user_id,book_id) DO UPDATE SET
 last_page = EXCLUDED.last_page,
 highest_page_read = CASE WHEN p_verified_page = reading_progress.highest_page_read + 1 THEN p_verified_page ELSE reading_progress.highest_page_read END,
 completed_at = CASE WHEN p_complete THEN coalesce(reading_progress.completed_at,now()) ELSE reading_progress.completed_at END,
 last_read_at = now()
 RETURNING * INTO result;
 RETURN result;
END;
$$;
REVOKE ALL ON FUNCTION public.save_book_reading_progress(uuid,integer,integer,boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_book_reading_progress(uuid,integer,integer,boolean) TO authenticated;