DROP POLICY "own hacklingo sub" ON public.hacklingo_subscriptions;
CREATE POLICY "own hacklingo sub" ON public.hacklingo_subscriptions FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin'::public.app_role)));