CREATE TABLE public.hacklingo_subscriptions (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'active',
  started_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  amount_gel numeric NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.hacklingo_subscriptions TO authenticated;
GRANT ALL ON public.hacklingo_subscriptions TO service_role;
ALTER TABLE public.hacklingo_subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own hacklingo sub" ON public.hacklingo_subscriptions FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'::public.app_role));

INSERT INTO public.pricing_config(key,label,amount_gel,description)
VALUES ('hacklingo_pro','ჰაკლინგო Pro (თვიური)',30,'ჰაკლინგოს სრული წვდომა 30 დღით')
ON CONFLICT (key) DO NOTHING;

CREATE OR REPLACE FUNCTION public.admin_hacklingo_overview()
RETURNS TABLE(user_id uuid, email text, full_name text, xp integer, lessons_done integer, tasks_done integer, cases_done integer, last_active timestamptz, pro_status text, pro_expires timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
BEGIN
 IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'forbidden'; END IF;
 RETURN QUERY
 SELECT u.id, u.email::text, p.full_name::text,
  COALESCE((hp.progress->>'xp')::numeric,0)::int,
  COALESCE(jsonb_array_length(CASE WHEN jsonb_typeof(hp.progress->'lessons')='array' THEN hp.progress->'lessons' ELSE '[]'::jsonb END),0)::int,
  COALESCE(jsonb_array_length(CASE WHEN jsonb_typeof(hp.progress->'tasks')='array' THEN hp.progress->'tasks' ELSE '[]'::jsonb END),0)::int,
  COALESCE((SELECT count(*) FROM jsonb_array_elements_text(CASE WHEN jsonb_typeof(hp.progress->'wallet'->'rewards')='array' THEN hp.progress->'wallet'->'rewards' ELSE '[]'::jsonb END) r WHERE r NOT LIKE '%:chest'),0)::int,
  hp.updated_at, s.status::text, s.expires_at
 FROM auth.users u
 LEFT JOIN public.profiles p ON p.user_id=u.id
 LEFT JOIN public.hacklingo_progress hp ON hp.user_id=u.id
 LEFT JOIN public.hacklingo_subscriptions s ON s.user_id=u.id
 WHERE hp.user_id IS NOT NULL OR s.user_id IS NOT NULL
 ORDER BY hp.updated_at DESC NULLS LAST;
END $$;

CREATE OR REPLACE FUNCTION public.admin_set_hacklingo_pro(_user_id uuid, _days integer)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
BEGIN
 IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'forbidden'; END IF;
 IF _days IS NULL OR _days > 36500 THEN RAISE EXCEPTION 'invalid days'; END IF;
 IF _days<=0 THEN
  UPDATE public.hacklingo_subscriptions SET status='cancelled', expires_at=now(), updated_at=now() WHERE user_id=_user_id;
 ELSE
  INSERT INTO public.hacklingo_subscriptions(user_id,status,started_at,expires_at,amount_gel,updated_at)
  VALUES(_user_id,'active',now(),now()+make_interval(days=>_days),0,now())
  ON CONFLICT (user_id) DO UPDATE SET status='active',
   expires_at=LEAST(GREATEST(public.hacklingo_subscriptions.expires_at,now())+make_interval(days=>_days), now()+make_interval(days=>36500)), updated_at=now();
 END IF;
END $$;

REVOKE ALL ON FUNCTION public.admin_hacklingo_overview() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_set_hacklingo_pro(uuid, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_hacklingo_overview() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_set_hacklingo_pro(uuid, integer) TO authenticated;