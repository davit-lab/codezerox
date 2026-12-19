CREATE TABLE public.hacklingo_progress (
 user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
 progress jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(progress) = 'object' AND octet_length(progress::text) <= 200000),
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.hacklingo_progress TO authenticated;
GRANT ALL ON public.hacklingo_progress TO service_role;
ALTER TABLE public.hacklingo_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Learners read own hacklingo progress" ON public.hacklingo_progress FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "Learners create own hacklingo progress" ON public.hacklingo_progress FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Learners update own hacklingo progress" ON public.hacklingo_progress FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
COMMENT ON TABLE public.hacklingo_progress IS 'Owner-scoped educational simulation state. Virtual XP and coins have no monetary value and grant no paid CodeZero access.';