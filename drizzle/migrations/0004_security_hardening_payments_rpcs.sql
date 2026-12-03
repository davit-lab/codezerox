-- Course subscriptions: no self-insert; updates cannot change access dates
DROP POLICY IF EXISTS "Users can create own subscriptions" ON public.course_subscriptions;
CREATE OR REPLACE FUNCTION public.guard_course_subscription_update()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL OR public.has_role(auth.uid(),'admin') THEN RETURN NEW; END IF;
  IF NEW.user_id IS DISTINCT FROM OLD.user_id OR NEW.course_id IS DISTINCT FROM OLD.course_id
     OR NEW.expires_at IS DISTINCT FROM OLD.expires_at OR NEW.starts_at IS DISTINCT FROM OLD.starts_at THEN
    RAISE EXCEPTION 'forbidden';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_guard_course_subscription_update ON public.course_subscriptions;
CREATE TRIGGER trg_guard_course_subscription_update BEFORE UPDATE ON public.course_subscriptions
FOR EACH ROW EXECUTE FUNCTION public.guard_course_subscription_update();

-- Purchases: users may only add free books themselves
DROP POLICY IF EXISTS "Users can create purchases" ON public.purchases;
DROP POLICY IF EXISTS "Users can create their own purchases" ON public.purchases;
DROP POLICY IF EXISTS "Users can insert own purchases" ON public.purchases;
DO $$ DECLARE r record; BEGIN
  FOR r IN SELECT policyname FROM pg_policies WHERE schemaname='public' AND tablename='purchases' AND cmd='INSERT'
           AND coalesce(with_check,'') NOT ILIKE '%has_role%' LOOP
    EXECUTE format('DROP POLICY %I ON public.purchases', r.policyname);
  END LOOP;
END $$;
CREATE POLICY "Users can claim free books" ON public.purchases FOR INSERT TO authenticated
WITH CHECK ((select auth.uid()) = user_id AND EXISTS (SELECT 1 FROM public.books b WHERE b.id = book_id AND (b.is_free = true OR coalesce(b.price,0) = 0)));

-- Course purchases: only free courses
DROP POLICY IF EXISTS "Users can create purchases" ON public.course_purchases;
CREATE POLICY "Users can claim free courses" ON public.course_purchases FOR INSERT TO authenticated
WITH CHECK ((select auth.uid()) = user_id AND EXISTS (SELECT 1 FROM public.courses c WHERE c.id = course_id AND coalesce(c.price,0) = 0 AND coalesce(c.monthly_price,0) = 0));

-- Cyber challenge purchases: server-side only
DROP POLICY IF EXISTS "own purchases insert" ON public.cyberrange_purchases;
CREATE OR REPLACE FUNCTION public.purchase_cyber_challenge_with_credits(_challenge_id uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _cost integer; _bal integer;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  IF EXISTS (SELECT 1 FROM public.cyberrange_purchases WHERE user_id=auth.uid() AND challenge_id=_challenge_id) THEN RETURN true; END IF;
  SELECT coalesce(price_credits,0) INTO _cost FROM public.cyberrange_challenges WHERE id=_challenge_id;
  IF _cost IS NULL OR _cost <= 0 THEN RAISE EXCEPTION 'not purchasable with credits'; END IF;
  SELECT credits INTO _bal FROM public.user_credits WHERE user_id=auth.uid() FOR UPDATE;
  IF _bal IS NULL OR _bal < _cost THEN RETURN false; END IF;
  UPDATE public.user_credits SET credits = credits - _cost, updated_at = now() WHERE user_id = auth.uid();
  INSERT INTO public.cyberrange_purchases(user_id, challenge_id, credits_used) VALUES (auth.uid(), _challenge_id, _cost);
  RETURN true;
END $$;
REVOKE EXECUTE ON FUNCTION public.purchase_cyber_challenge_with_credits(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.purchase_cyber_challenge_with_credits(uuid) TO authenticated, service_role;

-- Certificates: only issued by server
DROP POLICY IF EXISTS "System can create certificates" ON public.certificates;

-- Vacancies: package tier only via paid RPC
CREATE OR REPLACE FUNCTION public.guard_vacancy_tier()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL OR public.has_role(auth.uid(),'admin') OR current_setting('app.allow_tier', true) = '1' THEN RETURN NEW; END IF;
  IF TG_OP = 'INSERT' THEN NEW.package_tier := NULL;
  ELSIF NEW.package_tier IS DISTINCT FROM OLD.package_tier THEN NEW.package_tier := OLD.package_tier; END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_guard_vacancy_tier ON public.vacancies;
CREATE TRIGGER trg_guard_vacancy_tier BEFORE INSERT OR UPDATE ON public.vacancies
FOR EACH ROW EXECUTE FUNCTION public.guard_vacancy_tier();

CREATE OR REPLACE FUNCTION public.set_vacancy_package_tier(p_vacancy_id uuid, p_tier text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  IF NOT public.has_role(auth.uid(),'admin') THEN
    IF NOT EXISTS (SELECT 1 FROM public.vacancies WHERE id=p_vacancy_id AND user_id=auth.uid()) THEN RAISE EXCEPTION 'forbidden'; END IF;
    IF NOT EXISTS (
      SELECT 1 FROM public.bank_transactions t, jsonb_array_elements(coalesce(t.items,'[]'::jsonb)) it
      WHERE t.user_id=auth.uid() AND t.status='completed' AND t.created_at > now() - interval '1 day'
        AND it->>'type'='vacancy_package'
        AND (it->>'package_id' = p_tier OR it->>'pricing_key' ILIKE '%' || p_tier || '%')
    ) THEN RAISE EXCEPTION 'payment required'; END IF;
  END IF;
  PERFORM set_config('app.allow_tier','1',true);
  UPDATE public.vacancies SET package_tier = p_tier WHERE id = p_vacancy_id;
  PERFORM set_config('app.allow_tier','0',true);
END $$;
REVOKE EXECUTE ON FUNCTION public.set_vacancy_package_tier(uuid,text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.set_vacancy_package_tier(uuid,text) TO authenticated, service_role;

-- Credits deduction: own account, positive amount
CREATE OR REPLACE FUNCTION public.deduct_user_credits(_user_id uuid, _amount integer)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE current_credits integer;
BEGIN
  IF _amount IS NULL OR _amount <= 0 THEN RETURN false; END IF;
  IF auth.uid() IS NOT NULL AND auth.uid() <> _user_id AND NOT public.has_role(auth.uid(),'admin') THEN RETURN false; END IF;
  SELECT credits INTO current_credits FROM public.user_credits WHERE user_id = _user_id FOR UPDATE;
  IF current_credits IS NULL OR current_credits < _amount THEN RETURN false; END IF;
  UPDATE public.user_credits SET credits = credits - _amount, updated_at = now() WHERE user_id = _user_id;
  RETURN true;
END $$;
REVOKE EXECUTE ON FUNCTION public.deduct_user_credits(uuid,integer) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.deduct_user_credits(uuid,integer) TO authenticated, service_role;

-- Email lookup: signed-in only, exact match
CREATE OR REPLACE FUNCTION public.find_user_by_email(search_email text)
RETURNS TABLE(user_id uuid, full_name text, email text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p.user_id, p.full_name, p.email FROM public.profiles p
  WHERE auth.uid() IS NOT NULL AND lower(p.email) = lower(trim(search_email))
    AND position('%' in search_email) = 0 AND position('_' in replace(search_email,'_','')) = 0
  LIMIT 1;
$$;
REVOKE EXECUTE ON FUNCTION public.find_user_by_email(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.find_user_by_email(text) TO authenticated, service_role;

-- Cyberrange access check: only own account or admin
CREATE OR REPLACE FUNCTION public.cyberrange_has_access(_user_id uuid, _challenge_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT (auth.uid() IS NULL OR auth.uid() = _user_id OR public.has_role(auth.uid(),'admin')) AND (
    EXISTS (SELECT 1 FROM public.cyberrange_challenges c WHERE c.id = _challenge_id AND (c.is_free = true OR c.price_gel = 0))
    OR EXISTS (SELECT 1 FROM public.cyberrange_purchases p WHERE p.user_id = _user_id AND p.challenge_id = _challenge_id)
    OR EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = _user_id AND r.role = 'admin'));
$$;
REVOKE EXECUTE ON FUNCTION public.cyberrange_has_access(uuid,uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.cyberrange_has_access(uuid,uuid) TO authenticated, service_role;

-- XP
CREATE OR REPLACE FUNCTION public.admin_award_xp(_user_id uuid, _amount integer, _reason text DEFAULT 'admin_award'::text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'forbidden'; END IF;
  INSERT INTO public.user_xp (user_id, total_xp, level)
  VALUES (_user_id, _amount, LEAST(100, GREATEST(1, (_amount / 200) + 1)))
  ON CONFLICT (user_id) DO UPDATE
  SET total_xp = user_xp.total_xp + _amount,
      level = LEAST(100, GREATEST(1, ((user_xp.total_xp + _amount) / 200) + 1)),
      updated_at = now();
  INSERT INTO public.xp_transactions (user_id, amount, action_type, reference_id)
  VALUES (_user_id, _amount, _reason, 'admin_' || gen_random_uuid()::text);
END $$;
REVOKE EXECUTE ON FUNCTION public.admin_award_xp(uuid,integer,text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_award_xp(uuid,integer,text) TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.award_xp(uuid,integer,text,text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.award_xp(uuid,integer,text,text) TO service_role;

-- Submission stats: mentor/admin only
CREATE OR REPLACE FUNCTION public.get_assignment_submission_stats(_assignment_id uuid)
RETURNS TABLE(submitted bigint, total bigint) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT (SELECT count(*) FROM public.mentoring_assignment_submissions s WHERE s.assignment_id = _assignment_id),
         (SELECT count(*) FROM public.mentoring_hub_members m JOIN public.mentoring_assignments a ON a.course_id = m.course_id
           WHERE a.id = _assignment_id AND m.banned = false AND m.package_tier >= a.min_tier)
  WHERE EXISTS (SELECT 1 FROM public.mentoring_assignments a WHERE a.id = _assignment_id
                AND (public.has_role(auth.uid(),'admin') OR public.is_course_mentor(auth.uid(), a.course_id)));
$$;
REVOKE EXECUTE ON FUNCTION public.get_assignment_submission_stats(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.get_assignment_submission_stats(uuid) TO authenticated, service_role;

-- Fixed search paths
ALTER FUNCTION public.move_to_dlq(text,text,bigint,jsonb) SET search_path = public;
ALTER FUNCTION public.read_email_batch(text,integer,integer) SET search_path = public;
ALTER FUNCTION public.increment_forum_views(uuid) SET search_path = public;
ALTER FUNCTION public.voice_message_path(uuid,uuid) SET search_path = public;
ALTER FUNCTION public.enqueue_email(text,jsonb) SET search_path = public;
ALTER FUNCTION public.delete_email(text,bigint) SET search_path = public;

-- Code snippets: owner only insert
DROP POLICY IF EXISTS "Authenticated users can create snippets" ON public.code_snippets;
CREATE POLICY "Authenticated users can create snippets" ON public.code_snippets FOR INSERT TO authenticated
WITH CHECK ((select auth.uid()) = user_id);

-- Storage uploads bound to own folder
DROP POLICY IF EXISTS "Auth users can upload project images" ON storage.objects;
CREATE POLICY "Auth users can upload project images" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'project-images' AND (storage.foldername(name))[1] = (select auth.uid())::text);
DROP POLICY IF EXISTS "Authenticated users can upload CVs" ON storage.objects;
CREATE POLICY "Authenticated users can upload CVs" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'vacancy-cvs' AND (storage.foldername(name))[1] = (select auth.uid())::text);

-- Videos: enrollment must match the video's course and not be expired
DROP POLICY IF EXISTS enrolled_read_videos ON storage.objects;
CREATE POLICY enrolled_read_videos ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'videos' AND (
  public.has_role((select auth.uid()),'admin')
  OR EXISTS (
    SELECT 1 FROM public.video_lectures l
    JOIN public.video_enrollments e ON e.course_id = l.course_id
    WHERE l.video_storage_path = storage.objects.name
      AND e.user_id = (select auth.uid())
      AND (e.expires_at IS NULL OR e.expires_at > now()))
  OR EXISTS (SELECT 1 FROM public.video_lectures l WHERE l.video_storage_path = storage.objects.name AND l.is_free_preview = true)
));