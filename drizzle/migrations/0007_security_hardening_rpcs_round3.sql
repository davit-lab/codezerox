REVOKE EXECUTE ON FUNCTION public.enqueue_email(text,jsonb) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.delete_email(text,bigint) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.move_to_dlq(text,text,bigint,jsonb) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.read_email_batch(text,integer,integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.enqueue_email(text,jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION public.delete_email(text,bigint) TO service_role;
GRANT EXECUTE ON FUNCTION public.move_to_dlq(text,text,bigint,jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION public.read_email_batch(text,integer,integer) TO service_role;

CREATE OR REPLACE FUNCTION public.spend_site_credits(_user_id uuid, _amount numeric, _reason text, _ref_id text DEFAULT NULL::text)
 RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE current_bal numeric;
BEGIN
  IF auth.uid() IS NULL AND coalesce(auth.role(),'') <> 'service_role' THEN RETURN false; END IF;
  IF auth.uid() IS NOT NULL AND auth.uid() <> _user_id AND NOT public.has_role(auth.uid(),'admin') THEN RETURN false; END IF;
  IF _amount IS NULL OR _amount <= 0 THEN RETURN false; END IF;
  SELECT balance INTO current_bal FROM public.site_credits_wallet WHERE user_id = _user_id FOR UPDATE;
  IF current_bal IS NULL OR current_bal < _amount THEN RETURN false; END IF;
  UPDATE public.site_credits_wallet SET balance = balance - _amount, updated_at = now() WHERE user_id = _user_id;
  INSERT INTO public.site_credits_transactions (user_id, amount, type, reason, ref_id, created_by)
  VALUES (_user_id, -_amount, 'spend', _reason, _ref_id, COALESCE(auth.uid(), _user_id));
  RETURN true;
END $function$;
REVOKE EXECUTE ON FUNCTION public.spend_site_credits(uuid,numeric,text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.spend_site_credits(uuid,numeric,text,text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.redeem_promo_code(_code text, _user_id uuid, _discount numeric, _total numeric, _ref text)
 RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NULL AND coalesce(auth.role(),'') <> 'service_role' THEN RAISE EXCEPTION 'forbidden'; END IF;
  IF auth.uid() IS NOT NULL AND auth.uid() <> _user_id AND NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'forbidden'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.promo_codes WHERE code = upper(trim(_code))) THEN RETURN false; END IF;
  INSERT INTO public.promo_code_redemptions(code,user_id,discount_amount,order_total,ref_id)
  VALUES (upper(trim(_code)),_user_id,COALESCE(_discount,0),_total,_ref)
  ON CONFLICT (ref_id) DO NOTHING;
  IF FOUND THEN
    UPDATE public.promo_codes SET current_uses = current_uses + 1, updated_at = now() WHERE code = upper(trim(_code));
  END IF;
  RETURN FOUND;
END $function$;
REVOKE EXECUTE ON FUNCTION public.redeem_promo_code(text,uuid,numeric,numeric,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.redeem_promo_code(text,uuid,numeric,numeric,text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT (
      auth.uid() IS NULL OR _user_id = auth.uid()
      OR EXISTS (SELECT 1 FROM public.user_roles a WHERE a.user_id = auth.uid() AND a.role = 'admin')
    )
    AND EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$function$;

CREATE OR REPLACE FUNCTION public.is_banned(_user_id uuid)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT COALESCE((SELECT is_banned FROM public.profiles WHERE user_id = _user_id
    AND (auth.uid() IS NULL OR _user_id = auth.uid() OR public.has_role(auth.uid(),'admin'))), false)
$function$;

CREATE OR REPLACE FUNCTION public.get_pending_requests(_user_id uuid)
 RETURNS TABLE(requester_id uuid, friendship_id uuid, created_at timestamp with time zone)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT initiator_id, id, created_at FROM public.friends
  WHERE _user_id = auth.uid() AND (user_a = _user_id OR user_b = _user_id)
    AND status = 'pending' AND initiator_id IS NOT NULL AND initiator_id != _user_id
  ORDER BY created_at DESC;
$function$;

CREATE OR REPLACE FUNCTION public.get_sent_requests(_user_id uuid)
 RETURNS TABLE(target_user_id uuid, friendship_id uuid, created_at timestamp with time zone)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT CASE WHEN user_a = _user_id THEN user_b ELSE user_a END, id, created_at
  FROM public.friends
  WHERE _user_id = auth.uid() AND (user_a = _user_id OR user_b = _user_id)
    AND status = 'pending' AND initiator_id = _user_id
  ORDER BY created_at DESC;
$function$;

CREATE OR REPLACE FUNCTION public.get_user_friends(_user_id uuid)
 RETURNS TABLE(friend_id uuid, status friendship_status, created_at timestamp with time zone)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT CASE WHEN user_a = _user_id THEN user_b ELSE user_a END, status, created_at
  FROM public.friends
  WHERE _user_id = auth.uid() AND (user_a = _user_id OR user_b = _user_id) AND status = 'accepted'
  ORDER BY created_at DESC;
$function$;

REVOKE EXECUTE ON FUNCTION public.get_pending_requests(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_sent_requests(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_user_friends(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_pending_requests(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_sent_requests(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_user_friends(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.find_user_by_email(search_email text)
 RETURNS TABLE(user_id uuid, full_name text, email text)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT p.user_id, p.full_name,
         CASE WHEN public.has_role(auth.uid(),'admin') THEN p.email ELSE NULL END
  FROM public.profiles p
  WHERE auth.uid() IS NOT NULL AND lower(p.email) = lower(trim(search_email))
  LIMIT 1;
$function$;
REVOKE EXECUTE ON FUNCTION public.find_user_by_email(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.find_user_by_email(text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.initiate_call(_receiver_id uuid, _conversation_id uuid, _call_type call_type DEFAULT 'audio'::call_type)
 RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE _call_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.direct_conversations c WHERE c.id = _conversation_id
     AND ((c.participant_one = auth.uid() AND c.participant_two = _receiver_id)
       OR (c.participant_two = auth.uid() AND c.participant_one = _receiver_id))) THEN
    RAISE EXCEPTION 'forbidden';
  END IF;
  INSERT INTO public.calls (caller_id, receiver_id, conversation_id, call_type, status)
  VALUES (auth.uid(), _receiver_id, _conversation_id, _call_type, 'initiated')
  RETURNING id INTO _call_id;
  RETURN _call_id;
END $function$;
REVOKE EXECUTE ON FUNCTION public.initiate_call(uuid,uuid,call_type) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.initiate_call(uuid,uuid,call_type) TO authenticated, service_role;

DROP POLICY IF EXISTS "Users can create bank transactions" ON public.bank_transactions;
DROP POLICY IF EXISTS "User updates own" ON public.freelancer_subscriptions;
CREATE POLICY "Admins update freelancer subs" ON public.freelancer_subscriptions FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

DROP POLICY IF EXISTS "Users create registrations" ON public.mentoring_registrations;
CREATE POLICY "Users create pending registrations" ON public.mentoring_registrations FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND status NOT IN ('paid','granted'));

CREATE OR REPLACE FUNCTION public.guard_course_subscription_update()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NULL OR public.has_role(auth.uid(),'admin') THEN RETURN NEW; END IF;
  IF NEW.user_id IS DISTINCT FROM OLD.user_id OR NEW.course_id IS DISTINCT FROM OLD.course_id
     OR NEW.expires_at IS DISTINCT FROM OLD.expires_at OR NEW.starts_at IS DISTINCT FROM OLD.starts_at
     OR NEW.last_chapter_generated_at IS DISTINCT FROM OLD.last_chapter_generated_at THEN
    RAISE EXCEPTION 'forbidden';
  END IF;
  RETURN NEW;
END $function$;

CREATE OR REPLACE FUNCTION public.can_access_mentoring_hub(_user_id uuid, _course_id uuid)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT public.has_role(_user_id, 'admin'::app_role)
      OR public.is_course_mentor(_user_id, _course_id)
      OR EXISTS (
        SELECT 1 FROM public.mentoring_hub_members m
        WHERE m.user_id = _user_id AND m.course_id = _course_id AND m.banned = false
          AND (m.role <> 'student' OR public.has_paid_mentoring(_user_id, _course_id))
      )
$function$;