import { Link } from '@/hacklingo/router';
import { BookOpen, Coins, Crown, UserPlus, FileSearch, Flame, Globe2, Home, UserRound, Zap } from 'lucide-react';
import type { ReactNode } from 'react';
import { academy } from '@/hacklingo/data/academy';
import { levelName, levelOf, levelProgress, useProgress } from '@/hacklingo/lib/progress';
import { Mascot } from './Mascot';
import { useAccess } from '@/hacklingo/lib/access';
const nav = [
  { to: '/', label: academy.nav.home, icon: Home },
  { to: '/learn', label: academy.nav.learn, icon: FileSearch },
  { to: '/theory', label: academy.nav.theory, icon: BookOpen },
  { to: '/web', label: academy.nav.web, icon: Globe2 },
  { to: '/profile', label: academy.nav.profile, icon: UserRound },
] as const;
function Stats() {
  const p = useProgress();
  return <div className="flex items-center gap-3 text-xs font-black"><span className="flex items-center gap-1 text-warning" title={academy.profile.streak}><Flame className="size-4" />{p.streak}</span><span className="flex items-center gap-1 text-primary" title="XP"><Zap className="size-4" />{p.xp}</span><span className="flex items-center gap-1 text-warning" title={academy.profile.coins}><Coins className="size-4" />{p.wallet.coins}</span></div>;
}
export function AppShell({ children }: { children: ReactNode }) {
  const p = useProgress(); const access = useAccess();
  return <div className="min-h-screen lg:pl-60">
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-sidebar-border bg-sidebar px-4 py-8 lg:flex">
      <Link to="/" className="mb-10 flex items-center gap-2 px-2"><Mascot size={40} /><span className="text-2xl font-black text-primary">{academy.name}</span></Link>
      <nav className="flex flex-1 flex-col gap-2" aria-label={academy.subtitle}>{nav.map(n => <Link key={n.to} to={n.to} activeOptions={{ exact: n.to === '/' }} className="academy-nav-link" activeProps={{ className: 'academy-nav-active' }}><n.icon className="size-5 shrink-0" />{n.label}</Link>)}</nav>
      {!access.signedIn && <a href="/auth" target="_top" className="academy-nav-link mb-2"><UserPlus className="size-5 shrink-0" />ანგარიშის შექმნა</a>}
      <Link to="/pro" className="academy-nav-link mb-4 text-warning" activeProps={{ className: 'academy-nav-active' }}><Crown className="size-5 shrink-0" />{access.pro ? 'Pro აქტიურია' : 'Pro პაკეტი'}</Link>
      <Link to="/profile" className="border-t border-sidebar-border px-2 pt-5"><div className="mb-3 flex items-center gap-2"><UserRound className="size-5 text-muted-foreground" /><span className="text-sm font-bold">{levelName(p.xp)}</span><span className="ml-auto text-xs text-muted-foreground">{levelOf(p.xp)}</span></div><div className="h-2 overflow-hidden rounded-full bg-secondary"><div className="h-full bg-primary transition-all" style={{ width: `${levelProgress(p.xp) * 100}%` }} /></div><div className="mt-4"><Stats /></div></Link>
    </aside>
    <header className="sticky top-0 z-20 flex items-center justify-between gap-2 border-b border-sidebar-border bg-sidebar px-4 py-3 lg:hidden"><Link to="/" className="flex items-center gap-2"><Mascot size={30} /><span className="text-base font-black text-primary">{academy.name}</span></Link><div className="flex items-center gap-3"><Stats /><Link to="/pro" aria-label="პაკეტები" className="flex items-center gap-1 rounded-full bg-warning/15 px-2.5 py-1 text-[11px] font-black text-warning"><Crown className="size-3.5" />{access.pro ? 'Pro' : 'პაკეტები'}</Link></div></header>
    <main className="mx-auto w-full max-w-7xl px-4 pb-28 pt-7 sm:px-7 lg:pb-14 lg:pt-10">{children}</main>
    <nav className="mobile-academy-nav fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-sidebar-border bg-sidebar lg:hidden" aria-label={academy.subtitle}>{nav.map(n => <Link key={n.to} to={n.to} activeOptions={{ exact: n.to === '/' }} className="flex min-w-0 flex-col items-center gap-1 px-1 py-3 text-[9px] font-bold text-muted-foreground" activeProps={{ className: 'text-primary bg-primary/10' }}><n.icon className="size-5" /><span>{n.label}</span></Link>)}</nav>
  </div>;
}
