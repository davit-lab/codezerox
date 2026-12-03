DROP POLICY IF EXISTS "Anyone can view XP" ON public.user_xp;
CREATE POLICY "Users view own XP" ON public.user_xp FOR SELECT TO authenticated
USING ((select auth.uid()) = user_id OR (select public.has_role((select auth.uid()),'admin')));

DROP POLICY IF EXISTS "solves readable by all" ON public.cyberrange_solves;
CREATE POLICY "Users view own solves" ON public.cyberrange_solves FOR SELECT TO authenticated
USING ((select auth.uid()) = user_id OR (select public.has_role((select auth.uid()),'admin')));

DROP POLICY IF EXISTS "stats readable by all" ON public.cyberrange_user_stats;
CREATE POLICY "Users view own stats" ON public.cyberrange_user_stats FOR SELECT TO authenticated
USING ((select auth.uid()) = user_id OR (select public.has_role((select auth.uid()),'admin')));

DROP POLICY IF EXISTS "Authenticated users can view community messages" ON public.community_messages;
CREATE POLICY "Active members can view community messages" ON public.community_messages FOR SELECT TO authenticated
USING (NOT (select public.is_banned((select auth.uid()))));

DROP POLICY IF EXISTS "Authenticated users can view reactions" ON public.message_reactions;
CREATE POLICY "Active members can view reactions" ON public.message_reactions FOR SELECT TO authenticated
USING (NOT (select public.is_banned((select auth.uid()))));