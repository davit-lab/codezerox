-- 1. Support chat: only admins may flag a message as coming from staff
DROP POLICY IF EXISTS "Users can send messages in their room" ON public.chat_messages;
CREATE POLICY "Users can send messages in their room" ON public.chat_messages
FOR INSERT TO authenticated
WITH CHECK (
  (select auth.uid()) = sender_id
  AND (NOT is_admin OR (select public.has_role((select auth.uid()), 'admin'::public.app_role)))
  AND EXISTS (
    SELECT 1 FROM public.chat_rooms r
    WHERE r.id = chat_messages.room_id
      AND (r.user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin'::public.app_role)))
  )
);

-- 2. Friends: no direct updates; only the recipient accepts
DROP POLICY IF EXISTS friends_update ON public.friends;
DROP POLICY IF EXISTS friends_insert ON public.friends;
CREATE POLICY friends_insert ON public.friends
FOR INSERT TO authenticated
WITH CHECK (
  (select auth.uid()) = user_a
  AND status = 'pending'::public.friendship_status
  AND initiator_id = (select auth.uid())
);

CREATE OR REPLACE FUNCTION public.accept_friend_request(_friendship_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  UPDATE public.friends
  SET status = 'accepted', updated_at = now()
  WHERE id = _friendship_id
    AND (user_a = auth.uid() OR user_b = auth.uid())
    AND initiator_id IS DISTINCT FROM auth.uid()
    AND status = 'pending';
  RETURN FOUND;
END $function$;

-- 3. Mentoring friendships: only the addressee responds
CREATE OR REPLACE FUNCTION public.guard_mentoring_friendship_update()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NULL OR public.has_role(auth.uid(), 'admin') THEN RETURN NEW; END IF;
  IF NEW.requester_id IS DISTINCT FROM OLD.requester_id
     OR NEW.addressee_id IS DISTINCT FROM OLD.addressee_id
     OR NEW.course_id IS DISTINCT FROM OLD.course_id THEN
    RAISE EXCEPTION 'forbidden';
  END IF;
  IF NEW.status IS DISTINCT FROM OLD.status AND auth.uid() IS DISTINCT FROM OLD.addressee_id THEN
    RAISE EXCEPTION 'only the recipient can respond to a friend request';
  END IF;
  RETURN NEW;
END $function$;
REVOKE EXECUTE ON FUNCTION public.guard_mentoring_friendship_update() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_guard_mentoring_friendship_update ON public.mentoring_friendships;
CREATE TRIGGER trg_guard_mentoring_friendship_update
BEFORE UPDATE ON public.mentoring_friendships
FOR EACH ROW EXECUTE FUNCTION public.guard_mentoring_friendship_update();

DROP POLICY IF EXISTS friendships_insert ON public.mentoring_friendships;
CREATE POLICY friendships_insert ON public.mentoring_friendships
FOR INSERT TO authenticated
WITH CHECK (
  (select auth.uid()) = requester_id
  AND status::text = 'pending'
  AND public.can_access_mentoring_hub((select auth.uid()), course_id)
);

-- 4. Mentoring assignment submissions: grades come only from mentors/admins
CREATE OR REPLACE FUNCTION public.guard_mentoring_submission_review()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NULL
     OR public.has_role(auth.uid(), 'admin')
     OR public.is_course_mentor(auth.uid(), NEW.course_id) THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'INSERT' THEN
    NEW.grade := NULL;
    NEW.feedback := NULL;
    NEW.reviewed_by := NULL;
    NEW.reviewed_at := NULL;
  ELSE
    NEW.grade := OLD.grade;
    NEW.feedback := OLD.feedback;
    NEW.reviewed_by := OLD.reviewed_by;
    NEW.reviewed_at := OLD.reviewed_at;
    NEW.user_id := OLD.user_id;
    NEW.course_id := OLD.course_id;
    NEW.assignment_id := OLD.assignment_id;
  END IF;
  RETURN NEW;
END $function$;
REVOKE EXECUTE ON FUNCTION public.guard_mentoring_submission_review() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_guard_mentoring_submission_review ON public.mentoring_assignment_submissions;
CREATE TRIGGER trg_guard_mentoring_submission_review
BEFORE INSERT OR UPDATE ON public.mentoring_assignment_submissions
FOR EACH ROW EXECUTE FUNCTION public.guard_mentoring_submission_review();

DROP POLICY IF EXISTS "Students view own submission" ON public.mentoring_assignment_submissions;
CREATE POLICY "Students view own submission" ON public.mentoring_assignment_submissions
FOR SELECT TO authenticated
USING (user_id = (select auth.uid()) AND public.can_access_mentoring_hub((select auth.uid()), course_id));

DROP POLICY IF EXISTS "Students update own submission before review" ON public.mentoring_assignment_submissions;
CREATE POLICY "Students update own submission before review" ON public.mentoring_assignment_submissions
FOR UPDATE TO authenticated
USING (user_id = (select auth.uid()) AND reviewed_at IS NULL AND public.can_access_mentoring_hub((select auth.uid()), course_id))
WITH CHECK (user_id = (select auth.uid()) AND public.can_access_mentoring_hub((select auth.uid()), course_id));

-- 5. Mentoring private conversations: current course access is required
DROP POLICY IF EXISTS dms_select ON public.mentoring_dms;
CREATE POLICY dms_select ON public.mentoring_dms
FOR SELECT TO authenticated
USING (
  (((select auth.uid()) = user_a OR (select auth.uid()) = user_b)
    AND public.can_access_mentoring_hub((select auth.uid()), course_id))
  OR (select public.has_role((select auth.uid()), 'admin'::public.app_role))
);

DROP POLICY IF EXISTS dm_messages_select ON public.mentoring_dm_messages;
CREATE POLICY dm_messages_select ON public.mentoring_dm_messages
FOR SELECT TO authenticated
USING (
  (select public.has_role((select auth.uid()), 'admin'::public.app_role))
  OR EXISTS (
    SELECT 1 FROM public.mentoring_dms d
    WHERE d.id = mentoring_dm_messages.dm_id
      AND ((select auth.uid()) = d.user_a OR (select auth.uid()) = d.user_b)
      AND public.can_access_mentoring_hub((select auth.uid()), d.course_id)
  )
);

DROP POLICY IF EXISTS dm_messages_insert ON public.mentoring_dm_messages;
CREATE POLICY dm_messages_insert ON public.mentoring_dm_messages
FOR INSERT TO authenticated
WITH CHECK (
  (select auth.uid()) = sender_id
  AND EXISTS (
    SELECT 1 FROM public.mentoring_dms d
    WHERE d.id = mentoring_dm_messages.dm_id
      AND ((select auth.uid()) = d.user_a OR (select auth.uid()) = d.user_b)
      AND public.can_access_mentoring_hub((select auth.uid()), d.course_id)
  )
);

DROP POLICY IF EXISTS dm_messages_update_own ON public.mentoring_dm_messages;
CREATE POLICY dm_messages_update_own ON public.mentoring_dm_messages
FOR UPDATE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.mentoring_dms d
    WHERE d.id = mentoring_dm_messages.dm_id
      AND ((select auth.uid()) = d.user_a OR (select auth.uid()) = d.user_b)
      AND public.can_access_mentoring_hub((select auth.uid()), d.course_id)
  )
);

-- 6. Exam attempts are written only by the server
DROP POLICY IF EXISTS "Users can create attempts" ON public.exam_attempts;
DROP POLICY IF EXISTS "Users can update own attempts" ON public.exam_attempts;

-- 7. Code snippets: view counter cannot be set by the owner
CREATE OR REPLACE FUNCTION public.guard_code_snippet_views()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NULL
     OR public.has_role(auth.uid(), 'admin')
     OR current_setting('app.allow_snippet_views', true) = '1' THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'INSERT' THEN
    NEW.views := 0;
  ELSE
    NEW.views := OLD.views;
  END IF;
  RETURN NEW;
END $function$;
REVOKE EXECUTE ON FUNCTION public.guard_code_snippet_views() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_guard_code_snippet_views ON public.code_snippets;
CREATE TRIGGER trg_guard_code_snippet_views
BEFORE INSERT OR UPDATE ON public.code_snippets
FOR EACH ROW EXECUTE FUNCTION public.guard_code_snippet_views();

CREATE OR REPLACE FUNCTION public.increment_snippet_views(_snippet_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  PERFORM set_config('app.allow_snippet_views', '1', true);
  UPDATE public.code_snippets
  SET views = views + 1
  WHERE id = _snippet_id
    AND is_public = true
    AND (auth.uid() IS NULL OR user_id IS DISTINCT FROM auth.uid());
  PERFORM set_config('app.allow_snippet_views', '0', true);
END $function$;
REVOKE EXECUTE ON FUNCTION public.increment_snippet_views(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.increment_snippet_views(uuid) TO anon, authenticated, service_role;

-- 8. Email lookup: admins and marketplace project owners only
CREATE OR REPLACE FUNCTION public.find_user_by_email(search_email text)
 RETURNS TABLE(user_id uuid, full_name text, email text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT p.user_id, p.full_name,
         CASE WHEN public.has_role(auth.uid(),'admin') THEN p.email ELSE NULL END
  FROM public.profiles p
  WHERE auth.uid() IS NOT NULL
    AND (
      public.has_role(auth.uid(),'admin')
      OR EXISTS (SELECT 1 FROM public.marketplace_projects mp WHERE mp.user_id = auth.uid())
    )
    AND lower(p.email) = lower(trim(search_email))
  LIMIT 1;
$function$;