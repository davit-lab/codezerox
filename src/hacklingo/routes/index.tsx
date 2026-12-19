import { createFileRoute, Link } from '@/hacklingo/router';
import { ArrowRight, BookOpen, Check, Coins, FileSearch, Gift, Globe2, Zap } from 'lucide-react';
import { Button } from '@/hacklingo/components/ui/button';
import { Mascot } from '@/hacklingo/components/Mascot';
import { academy } from '@/hacklingo/data/academy';
import { investigations } from '@/hacklingo/data/investigations';
import { getInvestigationGuide } from '@/hacklingo/data/investigation-guides';
import { allLessons, findLesson } from '@/hacklingo/data/theory';
import { useProgress } from '@/hacklingo/lib/progress';
import { useAccess } from '@/hacklingo/lib/access';
import { ProChip } from '@/hacklingo/components/Paywall';
export const Route = createFileRoute('/')({
  head: () => ({ meta: [
    { title: 'ჰაკლინგო — კიბერგამოძიებით სწავლა ქართულად' },
    { name: 'description', content: 'ისწავლე კიბერუსაფრთხოება გამოძიებით: გაიგე საფუძვლები, შეაგროვე მტკიცებულებები და გადაამოწმე დაცვა.' },
    { property: 'og:title', content: 'ჰაკლინგო — შენი სასწავლო გზა' },
    { property: 'og:description', content: 'ქართული თეორია, იზოლირებული სასწავლო სამიზნეები და მტკიცებულებებზე დაფუძნებული დავალებები.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' },
  ] }), component: Home,
});

function Home() {
  const p = useProgress(); const access = useAccess(); const t = academy.home; const next = investigations.find(item => !p.wallet.rewards.includes(item.id) && access.canOpen('cases', item.id)) ?? investigations[0]!; const done = p.wallet.rewards.includes(next.id);
  const theoryIds = new Set(investigations.flatMap(item => getInvestigationGuide(item.id)?.theoryIds ?? []));
  const casesDone = investigations.filter(item => p.wallet.rewards.includes(item.id)).length;
  return <div className="academy-home">
    <header className="home-heading"><div><p className="mb-2 text-xs font-bold text-primary">{t.eyebrow}</p><h1 className="text-3xl leading-tight sm:text-4xl">{t.title}</h1><p className="mt-3 text-sm leading-7 text-muted-foreground">{t.intro}</p></div><Mascot size={86} /></header>
    <div className="stat-row mb-6" aria-label={t.progress}><div className="stat-tile"><strong>{casesDone}/{investigations.length}</strong><span>გამოძიება დასრულებულია</span></div><div className="stat-tile"><strong>{p.lessons.length}/{allLessons.length}</strong><span>გაკვეთილი წაკითხულია</span></div><div className="stat-tile"><strong>{p.xp}</strong><span>XP — გამოცდილების ქულა</span></div><div className="stat-tile"><strong>{p.streak}</strong><span>დღე ზედიზედ</span></div></div>
    {casesDone === 0 && <section aria-label="როგორ დავიწყო"><h2 className="text-lg">პირველად ხარ აქ? ასე დაიწყე</h2><div className="start-steps"><div className="start-step"><b>1</b><div><h3>წაიკითხე მოკლე გაკვეთილი</h3><p>თითო 6–12 წუთია. უცხო სიტყვა იქვე, მარტივად არის ახსნილი.</p></div></div><div className="start-step"><b>2</b><div><h3>გახსენი გამოძიება</h3><p>სასწავლო საიტზე მზა ღილაკებით გააგზავნი მოთხოვნებს და ნახავ, რას პასუხობს საიტი.</p></div></div><div className="start-step"><b>3</b><div><h3>ჩართე დაცვა და შეადარე</h3><p>იგივეს გაიმეორებ დაცულ ვერსიაზე. თუ გაიჭედე, დააჭირე „მინიშნებას“.</p></div></div></div></section>}
    <div className="home-columns">
      <div className="min-w-0">
        <section className="unit-banner"><div className="flex items-center gap-2 text-xs font-bold text-primary"><FileSearch className="size-4" />{t.unit}</div><h2 className="mt-3 text-2xl">{t.unitTitle}</h2><p className="mt-3 max-w-xl text-sm leading-7 text-muted-foreground">{t.brief}</p><p className="mb-5 mt-3 text-xs text-muted-foreground">{investigations.length} {t.duration} · {theoryIds.size} {t.theoryCount} · {investigations.length} {t.chestCount}</p><Button asChild variant="chunky"><Link to="/learn" search={{ case: next.id }}>{done ? t.revisit : casesDone > 0 ? t.resume : t.start}<ArrowRight /></Link></Button></section>
        <div className="my-5 flex flex-wrap items-center justify-between gap-3"><p className="text-xs text-muted-foreground">{access.pro ? t.unlocked : t.freeNote}</p><Button asChild variant="outline" size="sm"><Link to="/learn">{t.allCases}<ArrowRight /></Link></Button></div>
        <div className="space-y-8" aria-label={t.path}>
          {investigations.map((item, i) => {
            const complete = p.wallet.rewards.includes(item.id); const caseOpen = access.canOpen('cases', item.id);
            const opened = p.wallet.rewards.includes(`${item.id}:chest`);
            const lessons = (getInvestigationGuide(item.id)?.theoryIds ?? []).flatMap(id => { const found = findLesson(id); return found ? [found.lesson] : []; });
            const read = lessons.filter(lesson => p.lessons.includes(lesson.id)).length;
            return <section key={item.id} className="path-chapter" aria-label={item.title}>
              <header className="path-chapter-heading"><span className="module-number">{String(i + 1).padStart(2, '0')}</span><div className="min-w-0 flex-1"><p className="text-[10px] font-bold text-primary">{t.chapter} {i + 1} · {item.category}</p><h2 className="mt-1 text-xl">{item.title}</h2><p className="mt-2 text-xs leading-6 text-muted-foreground">{item.summary}</p></div>{complete && <Check className="size-6 shrink-0 text-success" />}</header>
              <div className="mb-4 flex flex-wrap justify-between gap-2 text-xs text-muted-foreground"><span>{t.readTheory}</span><span>{read}/{lessons.length} · +{lessons.length * 20} XP</span></div>
              <div className="space-y-2">{lessons.map(lesson => { const read = p.lessons.includes(lesson.id); if (!access.canOpen('theory', lesson.id)) return <Link key={lesson.id} to="/pro" className="path-theory-link opacity-70" aria-label={`${lesson.title} — Pro`}><span className="evidence-check"><BookOpen className="size-3" /></span><span className="min-w-0 flex-1 text-sm font-bold">{lesson.title}</span><ProChip /></Link>; return <Link key={lesson.id} to="/theory/$lessonId" params={{ lessonId: lesson.id }} className="path-theory-link"><span className={`evidence-check ${read ? 'evidence-done' : ''}`}>{read ? <Check className="size-3" /> : <BookOpen className="size-3" />}</span><span className="min-w-0 flex-1 text-sm font-bold">{lesson.title}</span><span className="shrink-0 text-[10px] text-muted-foreground">{lesson.minutes} წთ</span><ArrowRight className="size-4 shrink-0 text-primary" /></Link>; })}</div>
              <div className="path-milestones"><div className="flex min-w-0 items-center gap-4"><Button asChild variant="ghost" size="natural" className={`trail-node ${complete ? 'trail-node-done' : ''}`}><Link to={caseOpen ? '/learn' : '/pro'} search={caseOpen ? { case: item.id } : undefined} aria-label={item.title}>{complete ? <Check className="!size-7" /> : <FileSearch className="!size-7" />}</Link></Button><div className="min-w-0"><p className="flex items-center gap-2 text-sm font-bold">{t.case}{!caseOpen && <ProChip />}</p><p className="mt-1 text-xs text-primary">+{item.xp} XP · +{item.coins} {academy.profile.coins}</p><p className="mt-1 text-xs text-muted-foreground">{complete ? t.complete : item.duration}</p></div></div><Link to="/profile" className="path-treasure" aria-label={`${item.badge} — ${t.reward}`}><Gift className={`size-7 ${complete ? 'text-warning' : 'text-muted-foreground'}`} /><span className="text-[10px]">{opened ? academy.profile.chestOpened : `+${item.chestCoins} ${academy.profile.coins}`}</span></Link></div>
            </section>;
          })}
        </div>
      </div>
      <aside className="home-rail">
        <section className="rail-section"><h2 className="text-base">{t.progress}</h2><p className="mt-3 text-xs text-muted-foreground">{casesDone}/{investigations.length} {t.casesDone}</p><div className="mt-5 flex items-center gap-3"><Zap className="size-5 text-primary" /><strong>{p.xp}</strong><span className="text-xs text-muted-foreground">XP</span></div><div className="mt-4 flex items-center gap-3"><Coins className="size-5 text-warning" /><strong>{p.wallet.coins}</strong><span className="text-xs text-muted-foreground">{academy.profile.coins}</span></div></section>
        <section className="rail-section"><Gift className="mb-3 size-8 text-warning" /><h2 className="text-base">{t.reward}</h2><p className="my-3 text-xs leading-6 text-muted-foreground">{t.rewardText}</p><Button asChild variant="outline" size="sm"><Link to="/profile">{academy.nav.profile}<ArrowRight /></Link></Button></section>
        <section className="rail-section"><BookOpen className="mb-3 size-6 text-primary" /><h2 className="text-base">{t.library}</h2><p className="my-3 text-xs leading-6 text-muted-foreground">{t.libraryText} {allLessons.length} {t.libraryCount}.</p><Button asChild variant="link" className="!px-0"><Link to="/theory">{academy.library.browse}<ArrowRight /></Link></Button></section>
        <section className="rail-section"><Globe2 className="mb-3 size-6 text-success" /><h2 className="text-base">{t.labs}</h2><p className="my-3 text-xs leading-6 text-muted-foreground">{t.labsText}</p><Button asChild variant="link" className="!px-0"><Link to="/web">{academy.nav.web}<ArrowRight /></Link></Button></section>
      </aside>
    </div>
    <p className="mt-10 border-t border-border pt-5 text-xs leading-6 text-muted-foreground">{t.ethics}</p>
  </div>;
}
