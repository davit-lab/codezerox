import { createFileRoute, Link } from '@/hacklingo/router';
import { useState } from 'react';
import { ArrowRight, BookOpen, Check, FileSearch, Search, TerminalSquare, Dumbbell, BookText } from 'lucide-react';
import { Button } from '@/hacklingo/components/ui/button';
import { modules } from '@/hacklingo/data/theory';
import { academy } from '@/hacklingo/data/academy';
import { useProgress } from '@/hacklingo/lib/progress';
import { useAccess } from '@/hacklingo/lib/access';
import { ProChip } from '@/hacklingo/components/Paywall';
export const Route = createFileRoute('/theory/')({
  head: () => ({ meta: [
    { title: 'ცოდნის ბიბლიოთეკა — ჰაკლინგო' }, { name: 'description', content: 'ქართული კიბერუსაფრთხოების თემები: საფუძვლები, Linux, ქსელები და პრაქტიკასთან დაკავშირებული ვებ-უსაფრთხოების გაკვეთილი.' },
    { property: 'og:title', content: 'ჰაკლინგოს ცოდნის ბიბლიოთეკა' }, { property: 'og:description', content: 'მოძებნე თემა და დაუბრუნდი შენთვის საჭირო გაკვეთილს.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' },
  ] }), component: Theory,
});
function Theory() {
  const p = useProgress(); const access = useAccess(); const [search, setSearch] = useState(''); const t = academy.library;
  const normalized = search.trim().toLocaleLowerCase();
  const matches = modules.filter(m => `${m.title} ${m.subtitle} ${m.lessons.map(l => l.title).join(' ')}`.toLocaleLowerCase().includes(normalized));
  return <div className="mx-auto max-w-5xl"><header className="mb-8"><p className="mb-2 text-xs font-bold text-primary">{academy.subtitle}</p><h1 className="text-3xl">{t.title}</h1><p className="mt-3 max-w-2xl text-sm leading-7 text-muted-foreground">{t.intro}</p></header>
    <section className="library-feature"><FileSearch className="size-9 shrink-0 text-primary" /><div className="min-w-0 flex-1"><p className="text-xs font-bold text-primary">{t.pilot}</p><h2 className="mt-2 text-xl">{academy.home.unitTitle}</h2><p className="mt-2 text-sm leading-7 text-muted-foreground">{academy.home.brief}</p></div><Button asChild variant="chunky"><Link to="/learn">{t.open}<ArrowRight /></Link></Button></section>
    <div className="my-7 flex flex-wrap gap-2">{[{ to: '/practice', Icon: TerminalSquare, label: academy.nav.practice }, { to: '/exercises', Icon: Dumbbell, label: academy.nav.exercises }, { to: '/terms', Icon: BookText, label: academy.nav.terms }].map(x => <Button asChild key={x.to} variant="outline" size="sm"><Link to={x.to}><x.Icon />{x.label}</Link></Button>)}</div>
    <label className="library-search"><Search className="size-5 text-muted-foreground" /><input type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder={t.search} aria-label={t.search} /></label>
    <div className="mt-8 space-y-8">{matches.map((m, i) => <section key={m.id} className="library-module"><header className="mb-3 flex items-center gap-4"><span className="module-number">{String(i + 1).padStart(2, '0')}</span><div><h2 className="text-xl">{m.title}</h2><p className="mt-1 text-xs leading-6 text-muted-foreground">{m.subtitle}</p></div></header><div>{m.lessons.filter(l => !normalized || m.title.toLocaleLowerCase().includes(normalized) || m.subtitle.toLocaleLowerCase().includes(normalized) || l.title.toLocaleLowerCase().includes(normalized)).map(l => access.canOpen('theory', l.id) ? <Link key={l.id} to="/theory/$lessonId" params={{ lessonId: l.id }} className="library-lesson"><span className={`library-lesson-icon ${p.lessons.includes(l.id) ? 'text-success' : 'text-primary'}`}>{p.lessons.includes(l.id) ? <Check className="size-4" /> : <BookOpen className="size-4" />}</span><span className="min-w-0 flex-1 text-sm font-bold">{l.title}</span><span className="text-xs text-muted-foreground">{l.minutes} წთ</span><ArrowRight className="size-4 shrink-0 text-muted-foreground" /></Link> : <Link key={l.id} to="/pro" className="library-lesson opacity-70" aria-label={`${l.title} — Pro`}><span className="library-lesson-icon text-muted-foreground"><BookOpen className="size-4" /></span><span className="min-w-0 flex-1 text-sm font-bold">{l.title}</span><ProChip /></Link>)}</div></section>)}{matches.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">{t.empty}</p>}</div>
  </div>;
}
