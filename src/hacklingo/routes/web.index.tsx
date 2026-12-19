import { createFileRoute, Link } from '@/hacklingo/router';
import { Flag, Globe2 } from 'lucide-react';
import { webLabCopy, webRooms } from '@/hacklingo/data/web-rooms';
import { useProgress } from '@/hacklingo/lib/progress';
import { useAccess } from '@/hacklingo/lib/access';
import { ProChip } from '@/hacklingo/components/Paywall';

export const Route = createFileRoute('/web/')({
  head: () => ({
    meta: [
      { title: 'ვებ-ლაბები — SQLi, IDOR, XSS, Path Traversal | ჰაკლინგო' },
      { name: 'description', content: 'ოთხი სასწავლო ვებ-აპლიკაცია ბრაუზერში: რეალური SQL შესრულება, მოთხოვნების რედაქტორი, XSS იზოლირებულ გვერდში და დაცვის შედარება.' },
      { property: 'og:title', content: 'ვებ-ლაბები — ჰაკლინგო' },
      { property: 'og:description', content: 'გამოიკვლიე მოქმედი სასწავლო საიტები და შეამოწმე შესწორებული კოდი.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: WebLabs,
});

function WebLabs() {
  const p = useProgress(); const access = useAccess();
  return (
    <div>
      <h1 className="mb-1 text-3xl">{webLabCopy.title}</h1>
      <p className="mb-2 font-black text-primary">{webLabCopy.subtitle}</p>
      <p className="mb-6 max-w-3xl text-sm text-muted-foreground">{webLabCopy.scope}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        {webRooms.map((r) => {
          const solved = ['recon', 'exploit', 'defense', 'explain'].filter((t) => p.tasks.includes(`web-${r.id}:${t}`)).length;
          const open = access.canOpen('web', r.id);
          return (
            <Link key={r.id} to={open ? '/web/$roomId' : '/pro'} params={{ roomId: r.id }} className={`card3d flex flex-col p-5 ${open ? '' : 'opacity-70'}`}>
              <div className="mb-3 flex items-center justify-between"><span className="flex items-center gap-2 font-mono text-xs font-extrabold text-muted-foreground"><Globe2 className="h-4 w-4" /> {r.host}</span>{open ? <span className="rounded-full bg-primary/20 px-3 py-1 text-xs font-black text-primary">{r.difficulty}</span> : <ProChip />}</div>
              <h2 className="font-mono text-2xl text-primary">{r.name}</h2>
              <p className="mt-0.5 text-xs font-black uppercase tracking-wider text-muted-foreground">{r.category} · {r.minutes} წთ</p>
              <p className="mt-3 flex-1 text-sm leading-relaxed text-foreground/85">{open ? r.story : 'ეს ლაბი Pro პაკეტით იხსნება.'}</p>
              <div className="mt-4 flex items-center gap-3"><div className="h-2.5 flex-1 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-success transition-all" style={{ width: `${(solved / 4) * 100}%` }} /></div><span className="flex items-center gap-1 text-sm font-black text-muted-foreground"><Flag className="h-4 w-4" /> {solved}/4</span></div>
            </Link>
          );
        })}
      </div>
      <p className="mt-6 text-sm text-muted-foreground"><Link to="/practice" className="font-black text-primary underline">{webLabCopy.legacy}</Link></p>
    </div>
  );
}
