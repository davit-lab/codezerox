import { createFileRoute, Link } from '@/hacklingo/router';
import { Coins, Flame, Gift, ShieldCheck, Sparkles, Zap } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/hacklingo/components/ui/button';
import { Mascot } from '@/hacklingo/components/Mascot';
import { academy, cosmetics } from '@/hacklingo/data/academy';
import { investigations } from '@/hacklingo/data/investigations';
import { claimChest, equipCosmetic, levelName, purchaseCosmetic, useProgress } from '@/hacklingo/lib/progress';
export const Route = createFileRoute('/profile')({
  head: () => ({ meta: [
    { title: 'მკვლევრის პროფილი — ჰაკლინგო' }, { name: 'description', content: 'შენი გამოცდილება, გამოძიების ჯილდოები და პროფილის გაფორმება.' },
    { property: 'og:title', content: 'შენი პროგრესი — ჰაკლინგო' }, { property: 'og:description', content: 'მოიპოვე ჯილდოები სწავლით და გამოიყენე მონეტები პროფილისთვის.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' },
  ] }), component: Profile,
});
function Profile() {
  const p = useProgress(); const t = academy.profile;

  const equipped = cosmetics.find(c => c.id === p.wallet.equipped);
  return <div className="mx-auto max-w-4xl">
    <header className="mb-8"><p className="mb-2 text-xs font-bold text-primary">{academy.subtitle}</p><h1 className="text-3xl">{t.title}</h1><p className="mt-3 text-sm text-muted-foreground">{t.intro}</p></header>
    <section className="profile-identity"><Mascot size={110} /><div><h2 className="text-2xl">{equipped?.name ?? t.defaultTitle}</h2><p className="mt-2 text-sm text-muted-foreground">{levelName(p.xp)}</p></div></section>
    <div className="my-8 grid grid-cols-3 divide-x divide-border border-y border-border py-6">{[{ Icon: Zap, value: p.xp, label: t.xp }, { Icon: Coins, value: p.wallet.coins, label: t.coins }, { Icon: Flame, value: p.streak, label: t.streak }].map(s => <div key={s.label} className="px-2 text-center"><s.Icon className="mx-auto mb-2 size-5 text-warning" /><div className="text-2xl font-black">{s.value}</div><p className="mt-1 text-xs text-muted-foreground">{s.label}</p></div>)}</div>
    <section><h2 className="text-xl">{t.achievements}</h2><p className="mt-2 text-sm text-muted-foreground">{t.achievementsText}</p><div className="mt-5 grid gap-4 sm:grid-cols-2">{investigations.map(item => { const completed = p.wallet.rewards.includes(item.id); const opened = p.wallet.rewards.includes(`${item.id}:chest`); return <article key={item.id} className="card3d p-5"><Gift className={`mb-3 size-9 ${completed ? 'text-warning' : 'text-muted-foreground'}`} /><h3 className="text-lg">{item.badge}</h3><p className="mt-2 text-xs leading-6 text-muted-foreground">{completed ? item.badgeText : item.title}</p><p className="my-3 text-xs text-warning">+{item.chestCoins} {t.coins}</p><Button variant={opened ? 'secondary' : 'chunky'} disabled={!completed || opened} onClick={() => { if (claimChest(item.id)) toast.success(t.chestResult.replace('{amount}', String(item.chestCoins))); }}><Gift />{opened ? t.chestOpened : completed ? t.chest : t.chestLocked}</Button><Button asChild variant="link" size="sm" className="mt-2"><Link to="/learn" search={{ case: item.id }}>{t.openCase}</Link></Button></article>; })}</div></section>
    <section className="mt-10"><h2 className="text-xl">{t.shop}</h2><p className="mb-6 mt-2 text-sm leading-7 text-muted-foreground">{t.shopText}</p><div className="grid gap-4 sm:grid-cols-2">{cosmetics.map(c => { const owned = p.wallet.cosmetics.includes(c.id); const active = p.wallet.equipped === c.id; const enough = p.wallet.coins >= c.cost; return <article key={c.id} className="cosmetic-item"><Sparkles className="mb-4 size-7 text-primary" /><h3 className="text-lg">{c.name}</h3><p className="mt-2 text-xs leading-6 text-muted-foreground">{c.description}</p><div className="mt-5 flex items-center justify-between gap-3"><span className="flex items-center gap-1 text-sm text-warning">{owned ? <ShieldCheck className="size-4" /> : <Coins className="size-4" />}{owned ? t.owned : c.cost}</span><Button variant={active ? 'secondary' : 'outline'} size="sm" disabled={active || (!owned && !enough)} onClick={() => { if (owned) equipCosmetic(c.id); else if (purchaseCosmetic(c.id)) toast.success(t.purchased); }}>{active ? t.equipped : owned ? t.equip : t.buy}</Button></div>{!owned && !enough && <p className="mt-3 text-xs text-muted-foreground">{t.insufficient}</p>}</article>; })}</div></section>
  </div>;
}
