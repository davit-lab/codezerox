import { Link } from '@/hacklingo/router';
import { BookOpen, BookText, Coins, Crown, Dumbbell, FileSearch, Flame, Globe2, Home, TerminalSquare, UserPlus, UserRound, Zap } from 'lucide-react';
import type { ReactNode } from 'react';
import { academy } from '@/hacklingo/data/academy';
import { levelName, levelOf, levelProgress, useProgress } from '@/hacklingo/lib/progress';
import { Mascot } from './Mascot';
import { useAccess } from '@/hacklingo/lib/access';

const groups = [
  { title: 'სწავლა', items: [
    { to: '/', label: academy.nav.home, icon: Home },
    { to: '/learn', label: academy.nav.learn, icon: FileSearch },
    { to: '/theory', label: academy.nav.theory, icon: BookOpen },
  ] },
  { title: 'პრაქტიკა', items: [
    { to: '/web', label: academy.nav.web, icon: Globe2 },
    { to: '/practice', label: academy.nav.practice, icon: TerminalSquare },
    { to: '/exercises', label: academy.nav.exercises, icon: Dumbbell },
  ] },
  { title: 'ცნობარი', items: [
    { to: '/terms', label: academy.nav.terms, icon: BookText },
    { to: '/profile', label: academy.nav.profile, icon: UserRound },
  ] },
] as const;
const bottom = [groups[0].items[0], groups[0].items[1], groups[0].items[2], groups[1].items[0], groups[2].items[1]];
const chips = [groups[1].items[1], groups[1].items[2], groups[2].items[0]];

function Stats() {
  const p = useProgress();
  return <div className="flex items-center gap-3 text-xs font-black"><span className="flex items-center gap-1 text-warning" title={academy.profile.streak}><Flame className="size-4" />{p.streak}</span><span className="flex items-center gap-1 text-primary" title="XP"><Zap className="size-4" />{p.xp}</span><span className="flex items-center gap-1 text-warning" title={academy.profile.coins}><Coins className="size-4" />{p.wallet.coins}</span></div>;
}
export function AppShell({ children }: { children: ReactNode }) {
  const p = useProgress(); const access = useAccess();
  return <div className="min-h-screen lg:pl-64">
    <aside className="shell-side fixed inset-y-0 left-0 z-30 hidden w-64 flex-col overflow-y-auto px-4 py-7 lg:flex">
      <Link to="/" className="shell-brand"><Mascot size={38} /><strong>{academy.name}</strong></Link>
      <nav className="flex flex-1 flex-col gap-1" aria-label={academy.subtitle}>{groups.map(group => <div key={group.title} className="flex flex-col gap-1"><p className="shell-group">{group.title}</p>{group.items.map(n => <Link key={n.to} to={n.to} activeOptions={{ exact: n.to === '/' }} className="academy-nav-link" activeProps={{ className: 'academy-nav-active' }}><n.icon className="size-[18px] shrink-0" />{n.label}</Link>)}</div>)}</nav>
      {!access.signedIn && <a href="/auth" target="_top" className="academy-nav-link mt-3"><UserPlus className="size-[18px] shrink-0" />ანგარიშის შექმნა</a>}
      <Link to="/pro" className="pro-card"><b><Crown className="size-4" />{access.pro ? 'Pro ჩართულია' : 'Pro პაკეტი'}</b><span>{access.pro ? 'ყველა გაკვეთილი, ლაბი და გამოძიება ღიაა.' : 'გახსენი ყველა გაკვეთილი, ლაბი და გამოძიება 30 დღით.'}</span></Link>
      <Link to="/profile" className="border-t border-sidebar-border px-2 pt-4"><div className="mb-3 flex items-center gap-2"><UserRound className="size-5 text-muted-foreground" /><span className="text-sm font-bold">{levelName(p.xp)}</span><span className="ml-auto text-xs text-muted-foreground">{levelOf(p.xp)}</span></div><div className="h-2 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-primary transition-all" style={{ width: `${levelProgress(p.xp) * 100}%` }} /></div><div className="mt-4"><Stats /></div></Link>
    </aside>
    <div className="sticky top-0 z-20 lg:hidden">
      <header className="shell-top flex items-center justify-between gap-2 border-b border-sidebar-border px-4 py-3"><Link to="/" className="flex items-center gap-2"><Mascot size={30} /><span className="text-base font-black">{academy.name}</span></Link><div className="flex items-center gap-3"><Stats /><Link to="/pro" aria-label="პაკეტები" className="flex items-center gap-1 rounded-full bg-warning/15 px-2.5 py-1 text-[11px] font-black text-warning"><Crown className="size-3.5" />{access.pro ? 'Pro' : 'პაკეტები'}</Link></div></header>
      <nav className="shell-chips" aria-label="პრაქტიკა და ცნობარი">{chips.map(n => <Link key={n.to} to={n.to} className="shell-chip" activeProps={{ className: 'shell-chip-active' }}><n.icon className="size-3.5" />{n.label}</Link>)}</nav>
    </div>
    <main className="mx-auto w-full max-w-7xl px-4 pb-28 pt-7 sm:px-7 lg:pb-14 lg:pt-10">{children}</main>
    <nav className="mobile-academy-nav fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-sidebar-border lg:hidden" aria-label={academy.subtitle}>{bottom.map(n => <Link key={n.to} to={n.to} activeOptions={{ exact: n.to === '/' }} className="flex min-w-0 flex-col items-center gap-1 px-1 py-3 font-bold text-muted-foreground" activeProps={{ className: 'text-primary' }}><n.icon className="size-5" /><span className="max-w-full truncate">{n.label}</span></Link>)}</nav>
  </div>;
}
