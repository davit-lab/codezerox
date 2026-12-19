import { ArrowLeft, Crown, LockKeyhole } from 'lucide-react';
import { useParams, useSearchParams } from 'react-router-dom';
import type { ReactNode } from 'react';
import { Link } from '@/hacklingo/router';
import { Button } from '@/hacklingo/components/ui/button';
import { FREE_PER_SECTION, isKnown, useAccess, type Section } from '@/hacklingo/lib/access';

export function Paywall({ back }: { back: string }) {
  const { signedIn } = useAccess();
  return <section className="card3d mx-auto max-w-xl p-8 text-center" role="alert">
    <LockKeyhole className="mx-auto mb-4 size-10 text-warning" />
    <h1 className="text-2xl">ეს მასალა Pro პაკეტშია</h1>
    <p className="mt-3 text-sm leading-7 text-muted-foreground">უფასო პაკეტით თითოეულ განყოფილებაში პირველი {FREE_PER_SECTION} მასალაა ღია. დანარჩენი გაკვეთილები, გამოძიებები და ლაბები Pro პაკეტით იხსნება.</p>
    <div className="mt-6 flex flex-wrap justify-center gap-3">
      <Button asChild variant="chunky"><Link to="/pro"><Crown />{signedIn ? 'Pro პაკეტის ნახვა' : 'პაკეტები და რეგისტრაცია'}</Link></Button>
      <Button asChild variant="outline"><Link to={back}><ArrowLeft />უკან დაბრუნება</Link></Button>
    </div>
  </section>;
}

const guarded: Record<string, { section: Section; param: string; back: string }> = {
  '/theory/$lessonId': { section: 'theory', param: 'lessonId', back: '/theory' },
  '/web/$roomId': { section: 'web', param: 'roomId', back: '/web' },
  '/practice/$labId': { section: 'labs', param: 'labId', back: '/practice' },
  '/exercises/$category': { section: 'exercises', param: 'category', back: '/exercises' },
};
/** Blocks every detail page of a locked item, including direct links. */
export function AccessGuard({ path, children }: { path: string; children: ReactNode }) {
  const params = useParams();
  const [search] = useSearchParams();
  const access = useAccess();
  const rule = guarded[path];
  const id = rule ? params[rule.param] ?? '' : '';
  if (rule && isKnown(rule.section, id) && !access.canOpen(rule.section, id)) return <Paywall back={rule.back} />;
  const caseId = search.get('case');
  if (path === '/learn' && caseId && isKnown('cases', caseId) && !access.canOpen('cases', caseId)) return <Paywall back="/learn" />;
  return <>{children}</>;
}
export function ProChip() {
  return <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-warning/15 px-2 py-0.5 text-[10px] font-black text-warning"><LockKeyhole className="size-3" />Pro</span>;
}
