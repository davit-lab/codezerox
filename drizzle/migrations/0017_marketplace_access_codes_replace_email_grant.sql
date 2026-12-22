CREATE TABLE public.marketplace_access_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.marketplace_projects(id) ON DELETE CASCADE,
  seller_id uuid NOT NULL,
  code text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '7 days'),
  redeemed_by uuid,
  redeemed_at timestamptz
);
CREATE INDEX marketplace_access_codes_project_idx ON public.marketplace_access_codes (project_id);
CREATE INDEX marketplace_access_codes_seller_idx ON public.marketplace_access_codes (seller_id);

GRANT SELECT ON public.marketplace_access_codes TO authenticated;
GRANT ALL ON public.marketplace_access_codes TO service_role;
ALTER TABLE public.marketplace_access_codes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Seller reads own access codes" ON public.marketplace_access_codes
  FOR SELECT TO authenticated USING ((select auth.uid()) = seller_id);

CREATE OR REPLACE FUNCTION public.create_marketplace_access_code(_project_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_code text;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.marketplace_projects WHERE id = _project_id AND user_id = v_uid) THEN
    RAISE EXCEPTION 'not the project owner';
  END IF;
  -- keep the list short: unused codes of this project are replaced by the new one
  DELETE FROM public.marketplace_access_codes
   WHERE project_id = _project_id AND seller_id = v_uid AND redeemed_at IS NULL;
  v_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));
  INSERT INTO public.marketplace_access_codes (project_id, seller_id, code)
  VALUES (_project_id, v_uid, v_code);
  RETURN v_code;
END;
$$;

CREATE OR REPLACE FUNCTION public.redeem_marketplace_access_code(_project_id uuid, _code text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_id uuid;
  v_seller uuid;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  IF _code IS NULL OR length(trim(_code)) = 0 OR length(_code) > 64 THEN RETURN false; END IF;

  SELECT c.id, c.seller_id INTO v_id, v_seller
    FROM public.marketplace_access_codes c
   WHERE c.project_id = _project_id
     AND c.code = upper(trim(_code))
     AND c.redeemed_at IS NULL
     AND c.expires_at > now()
   FOR UPDATE;

  IF v_id IS NULL OR v_seller = v_uid THEN RETURN false; END IF;

  UPDATE public.marketplace_access_codes
     SET redeemed_by = v_uid, redeemed_at = now()
   WHERE id = v_id;

  INSERT INTO public.marketplace_sales (project_id, seller_id, buyer_id, status)
  VALUES (_project_id, v_seller, v_uid, 'access_given')
  ON CONFLICT (project_id, buyer_id) DO NOTHING;

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.create_marketplace_access_code(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.redeem_marketplace_access_code(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_marketplace_access_code(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.redeem_marketplace_access_code(uuid, text) TO authenticated;

-- Access records are now written only by the redeem function; confirmation stays in confirm_marketplace_sale.
DROP POLICY IF EXISTS "Seller insert" ON public.marketplace_sales;
DROP POLICY IF EXISTS "Buyer/seller update" ON public.marketplace_sales;

-- Email lookup no longer serves the marketplace: admins only.
CREATE OR REPLACE FUNCTION public.find_user_by_email(search_email text)
RETURNS TABLE(user_id uuid, full_name text, email text)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT p.user_id, p.full_name, p.email
  FROM public.profiles p
  WHERE public.has_role(auth.uid(), 'admin')
    AND lower(p.email) = lower(trim(search_email))
  LIMIT 1;
$$;