DROP FUNCTION IF EXISTS public.pick_challenge_winner(uuid, integer, text);
DROP FUNCTION IF EXISTS public.award_xp_safe(uuid, integer, text, text);
DROP FUNCTION IF EXISTS public.get_all_users_with_roles();

DROP POLICY IF EXISTS "System can insert XP" ON public.user_xp;
DROP POLICY IF EXISTS "System can update XP" ON public.user_xp;
REVOKE INSERT, UPDATE, DELETE ON public.user_xp FROM anon, authenticated;

ALTER TABLE public.password_reset_codes ADD COLUMN IF NOT EXISTS attempts integer NOT NULL DEFAULT 0;

CREATE OR REPLACE FUNCTION public.consume_password_reset_code(_email text, _code text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE r record;
BEGIN
  IF _email IS NULL OR _code IS NULL THEN RETURN false; END IF;
  SELECT id, code, attempts INTO r FROM public.password_reset_codes
  WHERE lower(email) = lower(trim(_email)) AND used = false AND expires_at > now()
  ORDER BY created_at DESC LIMIT 1 FOR UPDATE;
  IF NOT FOUND THEN RETURN false; END IF;
  IF r.code = trim(_code) THEN
    UPDATE public.password_reset_codes SET used = true WHERE lower(email) = lower(trim(_email)) AND used = false;
    RETURN true;
  END IF;
  UPDATE public.password_reset_codes SET attempts = r.attempts + 1, used = (r.attempts + 1 >= 5) WHERE id = r.id;
  RETURN false;
END $$;
REVOKE EXECUTE ON FUNCTION public.consume_password_reset_code(text, text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_password_reset_code(text, text) TO service_role;

CREATE OR REPLACE FUNCTION public.set_vacancy_package_tier(p_vacancy_id uuid, p_tier text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  IF p_tier IS NULL OR p_tier NOT IN ('basic','normal','featured','premium','depremium') THEN RAISE EXCEPTION 'invalid tier'; END IF;
  IF NOT public.has_role(auth.uid(),'admin') THEN
    IF NOT EXISTS (SELECT 1 FROM public.vacancies WHERE id=p_vacancy_id AND user_id=auth.uid()) THEN RAISE EXCEPTION 'forbidden'; END IF;
    IF NOT EXISTS (
      SELECT 1 FROM public.bank_transactions t, jsonb_array_elements(coalesce(t.items,'[]'::jsonb)) it
      WHERE t.user_id=auth.uid() AND t.status='completed' AND t.created_at > now() - interval '1 day'
        AND it->>'type'='vacancy_package'
        AND it->>'pricing_key' IN ('pkg_' || p_tier, 'vacancy_' || p_tier)
    ) THEN RAISE EXCEPTION 'payment required'; END IF;
  END IF;
  PERFORM set_config('app.allow_tier','1',true);
  UPDATE public.vacancies SET package_tier = p_tier WHERE id = p_vacancy_id;
  PERFORM set_config('app.allow_tier','0',true);
END $$;