import { createFileRoute, Link } from '@/hacklingo/router';
import { useEffect, useRef, useState } from 'react';
import type { Database } from 'sql.js';
import { ArrowLeft, ArrowRight, BookOpen, Check, FileSearch, Gift, Globe2, Lightbulb, LockKeyhole, RotateCcw, Send, ShieldCheck } from 'lucide-react';
import { Button } from '@/hacklingo/components/ui/button';
import { academy } from '@/hacklingo/data/academy';
import { getInvestigation, investigations } from '@/hacklingo/data/investigations';
import { getInvestigationGuide, type RequestPreset } from '@/hacklingo/data/investigation-guides';
import { findLesson } from '@/hacklingo/data/theory';
import { collectEvidence, emptyEvidence, investigationReady, reportCorrect } from '@/hacklingo/lib/academyEngine';
import { investigationCoach, statusMeaning } from '@/hacklingo/lib/coach';
import { createBankDatabase, executeWebRequest, newWebSession, type LabResponse, type WebSession } from '@/hacklingo/lib/webLabEngine';
import { finishInvestigation, useProgress } from '@/hacklingo/lib/progress';
import { useAccess } from '@/hacklingo/lib/access';
import { ProChip } from '@/hacklingo/components/Paywall';

export const Route = createFileRoute('/learn')({
  validateSearch: (search: Record<string, unknown>): { case?: string } => (typeof search['case'] === 'string' ? { case: search['case'] } : {}),
  head: () => ({ meta: [
    { title: 'გამოძიებები — ჰაკლინგო' },
    { name: 'description', content: 'კიბერგამოძიებები: შეაგროვე მტკიცებულება, გადაამოწმე დაცვა და მოამზადე ანგარიში.' },
    { property: 'og:title', content: 'კიბერგამოძიებები — ჰაკლინგო' },
    { property: 'og:description', content: 'სიღრმისეული ქართული გაკვეთილები, ლოკალური ექსპერიმენტები და ცოდნის შემოწმება.' },
    { property: 'og:type', content: 'article' }, { name: 'twitter:card', content: 'summary_large_image' },
  ] }), component: CasePage,
});

function CasePage() {
  const search = Route.useSearch();
  const lesson = getInvestigation(search.case ?? '');
  if (!lesson) return <CaseCatalog invalid={Boolean(search.case)} />;
  return <Investigation key={lesson.id} caseId={lesson.id} />;
}

function CaseCatalog({ invalid }: { invalid: boolean }) {
  const p = useProgress(); const t = academy.cases; const access = useAccess();
  return <div><header className="mb-8"><h1 className="text-3xl">{t.title}</h1><p className="mt-3 text-sm leading-7 text-muted-foreground">{t.intro}</p><p className="mt-2 text-xs text-primary">{investigations.length} {t.count}</p>{invalid && <p role="alert" className="mt-4 text-warning">{t.invalid}</p>}</header><div className="grid gap-5 sm:grid-cols-2">{investigations.map((item, i) => { const completed = p.wallet.rewards.includes(item.id); const open = access.canOpen('cases', item.id); return <article key={item.id} className={`card3d flex flex-col p-5 ${open ? '' : 'opacity-75'}`}><div className="mb-3 flex justify-between gap-2"><span className="text-xs font-bold text-primary">{String(i + 1).padStart(2, '0')} · {item.category}</span>{completed && <Check className="size-5 shrink-0 text-success" />}{!open && <ProChip />}</div><h2 className="text-xl">{item.title}</h2><p className="mt-3 flex-1 text-sm leading-7 text-muted-foreground">{open ? item.summary : 'ეს გამოძიება Pro პაკეტით იხსნება.'}</p><p className="my-4 text-xs text-muted-foreground">{item.duration} · {getInvestigationGuide(item.id)?.theoryIds.length} {t.theory} · +{item.xp} XP</p>{open ? <Button asChild variant={completed ? 'outline' : 'chunky'}><Link to="/learn" search={{ case: item.id }}>{completed ? t.review : t.open}<ArrowRight /></Link></Button> : <Button asChild variant="outline"><Link to="/pro"><LockKeyhole />Pro-ით გახსნა</Link></Button>}</article>; })}</div></div>;
}

function Investigation({ caseId }: { caseId: string }) {
  const lesson = getInvestigation(caseId)!;
  const guide = getInvestigationGuide(caseId)!;
  const ui = academy.caseUi;
  const p = useProgress();
  const [step, setStep] = useState(0);
  const [unlocked, setUnlocked] = useState(0);
  const [method, setMethod] = useState<'GET' | 'POST'>(guide.baseline.method);
  const [path, setPath] = useState(guide.baseline.path);
  const [body, setBody] = useState(guide.baseline.body);
  const [secure, setSecure] = useState(false);
  const [evidence, setEvidence] = useState(emptyEvidence);
  const [response, setResponse] = useState<LabResponse | null>(null);
  const [journal, setJournal] = useState<{ method: string; path: string; status: number; secure: boolean }[]>([]);
  const [hintLevel, setHintLevel] = useState(0);
  const access = useAccess();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [finished, setFinished] = useState(false);
  const [dbState, setDbState] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const session = useRef<WebSession>(newWebSession());
  const db = useRef<Database | null>(null);

  useEffect(() => {
    if (lesson.roomId !== 'bankcorp') return;
    let alive = true;
    setDbState('loading');
    (async () => {
      try {
        const [{ default: initSqlJs }, wasm] = await Promise.all([import('sql.js'), import('sql.js/dist/sql-wasm.wasm?url')]);
        const SQL = await initSqlJs({ locateFile: () => wasm.default } as unknown as Parameters<typeof initSqlJs>[0]);
        if (!alive) return;
        db.current = createBankDatabase(SQL);
        setDbState('ready');
      } catch { if (alive) setDbState('error'); }
    })();
    return () => { alive = false; db.current?.close(); db.current = null; };
  }, [lesson.roomId]);

  const current = lesson.steps[step];
  if (!current) return null;
  const already = p.wallet.rewards.includes(lesson.id);
  const canContinue = step < 2 || (step === 2 ? evidence.own && evidence.foreignSignature !== null : investigationReady(evidence));
  const index = investigations.findIndex(c => c.id === lesson.id);
  const next = investigations[index + 1];

  function usePreset(preset: RequestPreset) { setMethod(preset.method); setPath(preset.path); setBody(preset.body); setError(''); }
  function sendRequest() {
    let parsed: Record<string, unknown> = {};
    if (method === 'POST') {
      try { const v: unknown = JSON.parse(body || '{}'); parsed = v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : {}; }
      catch { setError(ui.badJson); return; }
    }
    const result = executeWebRequest(lesson.roomId, session.current, { method, path: path.trim(), body: parsed }, secure, db.current ?? undefined);
    setResponse(result);
    setEvidence(e => collectEvidence(lesson.roomId, e, result, secure));
    setJournal(j => [...j, { method, path: path.trim(), status: result.status, secure }].slice(-10));
    setError('');
  }
  function reset() {
    session.current = newWebSession();
    setResponse(null); setJournal([]); setEvidence(emptyEvidence()); setSecure(false); usePreset(guide.baseline); setUnlocked(2); setStep(2); setError(''); setHintLevel(0);
  }
  function advance() {
    if (!canContinue) { setError(ui.missing); return; }
    setStep(s => Math.min(s + 1, lesson.steps.length - 1));
    setUnlocked(u => Math.max(u, step + 1));
    setError('');
  }
  function submit() {
    if (!investigationReady(evidence)) { setError(ui.missing); return; }
    if (!reportCorrect(lesson.id, answers)) { setError(ui.wrong); return; }
    finishInvestigation(lesson.id, evidence, answers);
    setFinished(true);
    setError('');
  }
  const checks: [string, boolean][] = [[lesson.evidence.own, evidence.own], [lesson.evidence.foreign, evidence.foreignSignature !== null], ...(step >= 3 ? [[lesson.evidence.blocked, evidence.blocked], [lesson.evidence.legitimate, evidence.legitimate]] as [string, boolean][] : [])];
  const presets = step >= 3 ? [guide.attack, guide.legitimate] : [guide.baseline, guide.attack];
  const hints = lesson.hints?.length ? lesson.hints : [lesson.hint];
  const coach = investigationCoach(step, evidence, secure, { baseline: guide.baseline.label, attack: guide.attack.label, legitimate: guide.legitimate.label, secure: lesson.secureLabel, send: ui.send });

  return (
    <div className="investigation-page">
      <Link to="/learn" search={{}} className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" />{academy.cases.back}</Link>
      <header className="mb-7 border-b border-border pb-6">
        <p className="mb-2 text-xs font-bold uppercase text-primary">{ui.chapter} {index + 1} · {lesson.category}</p>
        <h1 className="text-3xl leading-tight sm:text-4xl">{lesson.title}</h1>
        <p className="mt-3 text-sm leading-7 text-muted-foreground">{lesson.summary}</p>
        <p className="mt-2 text-xs text-muted-foreground">{lesson.difficulty} · {lesson.duration} · +{lesson.xp} XP · {ui.local}</p>
      </header>
      <div className="mb-8 grid grid-cols-5 gap-2" aria-label={ui.progress}>
        {lesson.steps.map((s, i) => <Button key={s.short} variant="ghost" size="natural" disabled={i > unlocked} aria-current={step === i ? 'step' : undefined} onClick={() => { setStep(i); setError(''); }} className={`lesson-step !flex-col !gap-2 !px-1 !py-3 ${i === step ? 'lesson-step-active' : ''}`}><span className="lesson-step-number">{i < step || finished ? <Check className="size-4" /> : i + 1}</span><span className="text-[10px] sm:text-xs">{s.short}</span></Button>)}
      </div>
      {finished ? (
        <section className="completion-scene anim-pop text-center" aria-live="polite">
          <div className="reward-emblem mx-auto"><ShieldCheck className="size-14" /></div>
          <h2 className="mt-6 text-3xl">{ui.success}</h2><p className="mx-auto mt-3 max-w-lg leading-relaxed text-muted-foreground">{ui.successText}</p>
          <p className="my-5 font-black text-warning">{already ? ui.already : `${lesson.badge} · +${lesson.xp} XP · +${lesson.coins} ${academy.profile.coins}`}</p>
          <div className="flex flex-wrap justify-center gap-3"><Button asChild variant="chunky"><Link to="/profile"><Gift />{ui.profile}</Link></Button>{next && <Button asChild variant="outline"><Link to="/learn" search={{ case: next.id }}>{ui.nextCase}<ArrowRight /></Link></Button>}</div>
        </section>
      ) : (
        <div className={step >= 2 ? 'investigation-grid' : 'mx-auto max-w-3xl'}>
          <section className="min-w-0">
            <p className="text-xs font-bold text-muted-foreground">{ui.progress} {step + 1} / {lesson.steps.length}</p>
            <h2 className="mt-3 text-2xl">{current.title}</h2>
            <p className="mt-4 text-base leading-8 text-muted-foreground">{current.text}</p>
            <div className="objective-band mt-6"><FileSearch className="mt-1 size-5 shrink-0 text-primary" /><div><h3 className="text-sm">{ui.objective}</h3><p className="mt-1 text-sm leading-7 text-muted-foreground">{current.goal}</p></div></div>
            {step === 0 && <div className="mt-8"><h3 className="text-sm">{ui.theory}</h3><p className="mt-1 text-xs leading-6 text-muted-foreground">{ui.theoryText}</p><div className="mt-4 grid gap-3">{guide.theoryIds.map(id => { const found = findLesson(id); if (!found) return null; const read = p.lessons.includes(id); if (!access.canOpen('theory', id)) return <Link key={id} to="/pro" className="card3d flex items-center gap-3 p-4 opacity-75" aria-label={`${found.lesson.title} — Pro`}><span className="evidence-check"><BookOpen className="size-3" /></span><span className="min-w-0 flex-1 text-sm font-bold">{found.lesson.title}</span><ProChip /></Link>; return <Link key={id} to="/theory/$lessonId" params={{ lessonId: id }} className="card3d flex items-center gap-3 p-4"><span className={`evidence-check ${read ? 'evidence-done' : ''}`}>{read ? <Check className="size-3" /> : <BookOpen className="size-3" />}</span><span className="min-w-0 flex-1"><span className="block text-sm font-bold">{found.lesson.title}</span><span className="block text-xs text-muted-foreground">{found.module.title} · {found.lesson.minutes} წთ</span></span><ArrowRight className="size-4 shrink-0 text-primary" /></Link>; })}</div></div>}
            {step === 1 && <div className="mt-8 space-y-5"><h3 className="text-xl">{lesson.lesson.heading}</h3>{lesson.lesson.paragraphs.map(t => <p key={t} className="text-sm leading-7 text-muted-foreground">{t}</p>)}<h3 className="text-sm">{ui.vulnerableCode}</h3><pre className="code-panel">{lesson.lesson.vulnerable}</pre></div>}
            {step === 3 && <div className="mt-6"><h3 className="mb-3 text-sm">{ui.code}</h3><pre className="code-panel">{lesson.lesson.fixed}</pre><p className="mt-3 text-xs leading-6 text-muted-foreground">{lesson.lesson.note}</p></div>}
            {step >= 2 && <div className="mt-6"><h3 className="mb-3 text-sm">{ui.evidence}</h3>{checks.map(([label, done]) => <div key={label} className="mb-3 flex items-center gap-3 text-xs leading-5"><span className={`evidence-check ${done ? 'evidence-done' : ''}`}>{done ? <Check className="size-3" /> : null}</span><span className={done ? 'text-foreground' : 'text-muted-foreground'}>{label}</span></div>)}<Button variant="outline" size="sm" disabled={hintLevel >= hints.length} onClick={() => setHintLevel(n => Math.min(n + 1, hints.length))}><Lightbulb />{hintLevel === 0 ? 'გაიჭედე? ნახე მინიშნება' : hintLevel < hints.length ? 'კიდევ ერთი მინიშნება' : 'ყველა მინიშნება ნაჩვენებია'} · {hintLevel}/{hints.length}</Button>{hintLevel > 0 && <div className="hint-list" aria-live="polite">{hints.slice(0, hintLevel).map((text, i) => <p key={i} className="hint-item"><b>{i + 1}.</b><span>{text}</span></p>)}</div>}{step === 3 && <p className="mt-2 text-xs leading-6 text-muted-foreground">{ui.replay}</p>}</div>}
            {(step === 2 || step === 3) && <div className="coach"><h3><Lightbulb className="size-4" />რა გავაკეთო ახლა?</h3><ol>{coach.map((item, i) => <li key={item.text} className={item.done ? 'coach-done' : i === coach.findIndex(x => !x.done) ? 'coach-now' : ''}>{item.text}</li>)}</ol></div>}
            {step === 4 && <div className="mt-8 space-y-6">{lesson.report.map(q => <fieldset key={q.id}><legend className="mb-3 text-sm font-bold">{q.label}</legend><div className="space-y-2">{q.options.map(o => <label key={o.id} className={`report-option ${answers[q.id] === o.id ? 'report-option-selected' : ''}`}><input type="radio" name={q.id} value={o.id} checked={answers[q.id] === o.id} onChange={() => { setAnswers(a => ({ ...a, [q.id]: o.id })); setError(''); }} /><span>{o.text}</span></label>)}</div></fieldset>)}</div>}
            {error && <p role="alert" className="mt-5 text-sm leading-6 text-destructive">{error}</p>}
            <div className="mt-8 flex flex-wrap justify-between gap-3 border-t border-border pt-6"><Button variant="ghost" disabled={step === 0} onClick={() => { setStep(s => s - 1); setError(''); }}><ArrowLeft />{ui.previous}</Button><Button variant="chunky" onClick={step === 4 ? submit : advance}>{step === 4 ? ui.finish : ui.continue}<ArrowRight /></Button></div>
          </section>
          {step >= 2 && <section className="min-w-0">
            <div className="lab-window">
              <div className="lab-address"><Globe2 className="size-4 shrink-0" /><span className="truncate">{guide.targetHost}{path.split('?')[0]}</span><LockKeyhole className="ml-auto size-4 shrink-0" /></div>
              <div className="target-site !min-h-0 p-5">
                <div className="flex items-center justify-between gap-2"><strong className="text-xl">{guide.targetName}</strong><span className="text-[10px] text-muted-foreground">{guide.targetCaption}</span></div>
                {dbState === 'loading' && <p className="mt-3 text-xs text-muted-foreground">{ui.loading}</p>}
                {dbState === 'error' && <p className="mt-3 text-xs text-destructive">{ui.failure}</p>}
                <h3 className="mt-5 text-xs">{ui.presets}</h3>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">{presets.map(pr => <Button key={pr.label + pr.path + pr.body} variant="outline" size="natural" className="!h-auto !flex-col !items-start !whitespace-normal !p-3 text-left" onClick={() => usePreset(pr)}><span className="text-xs font-bold">{pr.label}</span><span className="text-[10px] font-normal text-muted-foreground">{pr.detail}</span></Button>)}</div>
                <form className="mt-5 space-y-3" onSubmit={e => { e.preventDefault(); sendRequest(); }}>
                  <div className="flex gap-2"><select aria-label="HTTP მეთოდი" value={method} onChange={e => setMethod(e.target.value as 'GET' | 'POST')} className="target-input !w-24"><option>GET</option><option>POST</option></select><input aria-label="მისამართი" value={path} onChange={e => setPath(e.target.value)} autoComplete="off" className="target-input min-w-0 flex-1 font-mono text-xs" /></div>
                  {method === 'POST' && <label className="block text-xs font-bold">{ui.body}<textarea value={body} onChange={e => setBody(e.target.value)} rows={3} spellCheck={false} className="target-input mt-2 w-full font-mono text-xs" /></label>}
                  <div className="flex flex-wrap items-center justify-between gap-3"><label className="flex cursor-pointer items-center gap-2 text-xs"><input type="checkbox" checked={secure} onChange={e => setSecure(e.target.checked)} />{lesson.secureLabel}</label><Button type="submit" variant="target" disabled={dbState === 'loading'}><Send />{ui.send}</Button></div>
                </form>
              </div>
              <div className="border-t border-border p-5"><div className="flex items-center justify-between gap-2"><h3 className="text-xs">{ui.response}</h3>{response && <span className={response.status < 300 ? 'text-success' : 'text-warning'}>{response.status}</span>}</div>{response && <p className="status-note">{statusMeaning(response.status)}</p>}{response ? <pre className="response-json mt-3">{JSON.stringify(response.data, null, 2)}</pre> : <p className="mt-3 text-xs text-muted-foreground">{ui.noResponse}</p>}</div>
            </div>
            <div className="mt-5"><h3 className="mb-3 text-xs text-muted-foreground">{ui.journal}</h3>{journal.map((r, i) => <div key={i} className="request-row"><span className="truncate font-mono">{r.method} {r.path}</span><span>{r.secure ? ui.fixed : ui.vulnerable}</span><strong className={r.status < 300 ? 'text-success' : 'text-warning'}>{r.status}</strong></div>)}<Button variant="ghost" size="sm" className="mt-2" onClick={reset}><RotateCcw />{ui.reset}</Button></div>
          </section>}
        </div>
      )}
    </div>
  );
}
