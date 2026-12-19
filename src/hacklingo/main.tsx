import React, { type ReactNode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter, Routes, Route } from "react-router-dom";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "./components/AppShell";
import { AcademyRoutePage } from "./router";
import { configureProgress } from "./lib/progress";
import { configureAccess, isActiveSubscription } from "./lib/access";
import { AccessGuard } from "./components/Paywall";
import { Route as Pro } from "./routes/pro";
import { Route as Home } from "./routes/index";
import { Route as Learn } from "./routes/learn";
import { Route as Theory } from "./routes/theory.index";
import { Route as Lesson } from "./routes/theory.$lessonId";
import { Route as Web } from "./routes/web.index";
import { Route as Room } from "./routes/web.$roomId";
import { Route as Practice } from "./routes/practice.index";
import { Route as Lab } from "./routes/practice.$labId";
import { Route as Exercises } from "./routes/exercises.index";
import { Route as Quiz } from "./routes/exercises.$category";
import { Route as Terms } from "./routes/terms";
import { Route as Profile } from "./routes/profile";
import "./styles.css";

const routes = [Home, Learn, Theory, Lesson, Web, Room, Practice, Lab, Exercises, Quiz, Terms, Profile, Pro];
const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 300_000, retry: 1, refetchOnWindowFocus: false } } });

function ProgressGate({ children }: { children: ReactNode }) {
  const { user, isLoading: loading, isAdmin } = useAuth();
  const [readyFor, setReadyFor] = useState<string | null>(null);
  const progress = useQuery({
    queryKey: ["hacklingo-progress", user?.id],
    enabled: !loading && !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("hacklingo_progress").select("progress").eq("user_id", user!.id).maybeSingle();
      if (error) throw error;
      return data?.progress ?? {};
    },
  });
  const plan = useQuery({
    queryKey: ["hacklingo-subscription", user?.id],
    enabled: !loading && !!user,
    queryFn: async () => {
      const { data, error } = await (supabase as any).from("hacklingo_subscriptions").select("status,expires_at").eq("user_id", user!.id).maybeSingle();
      if (error) throw error;
      return data ?? null;
    },
  });
  useEffect(() => {
    const active = isActiveSubscription(plan.data);
    configureAccess({ signedIn: !!user, pro: !!user && (active || isAdmin), expiresAt: active ? plan.data.expires_at : null });
  }, [user?.id, isAdmin, plan.data]);
  useEffect(() => {
    if (loading || (user && !progress.isSuccess)) return;
    const id = user?.id ?? "guest";
    configureProgress(user?.id ?? null, progress.data);
    setReadyFor(id);
    return () => configureProgress(null, {});
  }, [user?.id, loading, progress.isSuccess, progress.data]);
  if (progress.isError && user) return <div className="loading-screen" role="alert"><p>პროგრესი ვერ ჩაიტვირთა.</p><button className="btn3d btn-primary" onClick={() => progress.refetch()}>ხელახლა ცდა</button></div>;
  if (plan.isError && user) return <div className="loading-screen" role="alert"><p>პაკეტის მდგომარეობა ვერ ჩაიტვირთა.</p><button className="btn3d btn-primary" onClick={() => plan.refetch()}>ხელახლა ცდა</button></div>;
  if (loading || (user && plan.isLoading) || readyFor !== (user?.id ?? "guest")) return <div className="loading-screen" role="status">ჰაკლინგო იტვირთება…</div>;
  return <>
    {!user && <div role="status" className="border-b border-border bg-sidebar px-4 py-2 text-center text-xs text-muted-foreground">სტუმრად მხოლოდ გაცნობითი მასალაა ღია. პროგრესის შესანახად და Pro პაკეტის შესაძენად <a href="/auth" target="_top" className="text-primary underline">შექმენი ანგარიში ან შედი</a>.</div>}
    {children}
  </>;
}

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <HashRouter>
          <ProgressGate>
            <AppShell>
              <Routes>
                {routes.map(route => <Route key={route.path} path={route.path.replace(/\$([\w]+)/g, ":$1")} element={<AccessGuard path={route.path}><AcademyRoutePage route={route} /></AccessGuard>} />)}
                <Route path="*" element={<div role="alert">გვერდი ვერ მოიძებნა.</div>} />
              </Routes>
            </AppShell>
            <Toaster position="top-center" theme="dark" />
          </ProgressGate>
        </HashRouter>
      </AuthProvider>
    </QueryClientProvider>
  </React.StrictMode>,
);