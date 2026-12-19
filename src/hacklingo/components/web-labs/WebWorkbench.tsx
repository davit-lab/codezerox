import { Link } from '@/hacklingo/router';
import { ArrowLeft, Check, Flag, Lightbulb, RotateCcw, ShieldCheck, ShieldOff } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Database } from 'sql.js';
import { toast } from 'sonner';
import { Blocks } from '@/hacklingo/components/Rich';
import { webLabCopy, type WebRoom } from '@/hacklingo/data/web-rooms';
import { solveTask, useProgress } from '@/hacklingo/lib/progress';
import { createBankDatabase, executeWebRequest, isDefenseProof, newWebSession, type LabRequest, type LabResponse, type WebSession } from '@/hacklingo/lib/webLabEngine';
import { TargetSite } from './TargetSites';
import { statusMeaning } from '@/hacklingo/lib/coach';

interface LogEntry { id: number; req: LabRequest; res: LabResponse; secure: boolean; at: string }
const tasks = [
  { id: 'recon', xp: 20 },
  { id: 'exploit', xp: 60 },
  { id: 'defense', xp: 40 },
  { id: 'explain', xp: 30 },
] as const;
const C = webLabCopy;
const field = 'w-full rounded-lg border-2 border-border bg-terminal px-3 py-2 font-mono text-sm outline-none focus:border-primary';

export function WebWorkbench({ room }: { room: WebRoom }) {
  const progress = useProgress();
  const [secure, setSecure] = useState(false);
  const [tab, setTab] = useState(0);
  const [chapter, setChapter] = useState(0);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [epoch, setEpoch] = useState(0);
  const [dbState, setDbState] = useState<'ready' | 'loading' | 'error'>(room.id === 'bankcorp' ? 'loading' : 'ready');
  const [flagInput, setFlagInput] = useState('');
  const [sitePath, setSitePath] = useState(room.initialPath);
  const [addr, setAddr] = useState(room.initialPath);
  const navigate = useCallback((p: string) => { const n = p.startsWith('/') ? p : '/' + p; setSitePath(n); setAddr(n); }, []);
  const [answer, setAnswer] = useState('');
  const [hintLevel, setHintLevel] = useState(0);
  const [wrong, setWrong] = useState('');
  const [editor, setEditor] = useState({ method: room.request.method, path: room.request.path, body: room.request.body });
  const [editorError, setEditorError] = useState('');
  const [editorRes, setEditorRes] = useState<LabResponse | null>(null);
  const session = useRef<WebSession>(newWebSession());
  const db = useRef<Database | null>(null);
  const attacks = useRef(new Set<string>());
  const lastSocial = useRef('');
  const counter = useRef(0);
  const solved = (id: string) => progress.tasks.includes(`web-${room.id}:${id}`);
  const done = tasks.filter((t) => solved(t.id)).length;

  const award = useCallback((id: string) => {
    const t = tasks.find((x) => x.id === id)!;
    if (solveTask(`web-${room.id}`, id, t.xp)) toast.success(`${C.correct} +${t.xp} XP`);
  }, [room.id]);

  useEffect(() => {
    let alive = true;
    session.current = newWebSession();
    attacks.current = new Set();
    if (room.id !== 'bankcorp') return;
    setDbState('loading');
    (async () => {
      try {
        const [{ default: initSqlJs }, wasm] = await Promise.all([import('sql.js'), import('sql.js/dist/sql-wasm.wasm?url')]);
        const SQL = await initSqlJs({ locateFile: () => wasm.default } as unknown as Parameters<typeof initSqlJs>[0]);
        if (!alive) return;
        db.current?.close();
        db.current = createBankDatabase(SQL);
        setDbState('ready');
      } catch { if (alive) setDbState('error'); }
    })();
    return () => { alive = false; db.current?.close(); db.current = null; };
  }, [room.id, epoch]);

  const run = useCallback((req: LabRequest): LabResponse => {
    const res = executeWebRequest(room.id, session.current, req, secure, db.current ?? undefined);
    if (res.exploit) attacks.current.add(res.signature);
    if (room.id === 'socialpulse' && req.method === 'POST') lastSocial.current = res.signature;
    if (isDefenseProof(room.id, res, attacks.current)) award('defense');
    if (res.status < 400 && !res.exploit && !secure) award('recon');
    setLog((l) => [{ id: ++counter.current, req, res, secure, at: new Date().toLocaleTimeString('ka-GE') }, ...l].slice(0, 40));
    return res;
  }, [room.id, secure, award]);

  const onEvidence = useCallback(() => { if (lastSocial.current) attacks.current.add(lastSocial.current); }, []);

  const sendEditor = () => {
    let body: Record<string, unknown> = {};
    try {
      const parsed: unknown = JSON.parse(editor.body || '{}');
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('shape');
      body = parsed as Record<string, unknown>;
    } catch { setEditorError(C.invalidJson); return; }
    setEditorError('');
    setEditorRes(run({ method: editor.method, path: editor.path, body }));
  };
  const reset = () => { setLog([]); setEditorRes(null); setEpoch((n) => n + 1); setSecure(false); navigate(room.initialPath); toast.message(C.resetNote); };
  const fail = (k: string) => { setWrong(k); window.setTimeout(() => setWrong(''), 500); toast.error(C.wrong); };
  const submitFlag = () => { if (flagInput.trim() === room.flag) award('exploit'); else fail('exploit'); };
  const submitAnswer = () => { if (room.answers.some((a) => a.toLowerCase() === answer.trim().toLowerCase())) award('explain'); else fail('explain'); };
  const ch = room.chapters[chapter]!;

  return (
    <div>
      <Link to="/web" className="mb-4 inline-flex items-center gap-1 text-sm font-black uppercase tracking-wide text-muted-foreground hover:text-primary"><ArrowLeft className="h-4 w-4" /> {C.back}</Link>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div><h1 className="font-mono text-3xl text-primary">{room.name}</h1><p className="text-sm font-black uppercase tracking-wider text-muted-foreground">{room.category} · {room.host} · {room.difficulty}</p></div>
        <div className="flex items-center gap-2 rounded-full border-2 border-border px-4 py-1.5 text-sm font-black"><Flag className="h-4 w-4 text-success" /> {done}/{tasks.length}</div>
      </div>
      <p className="mb-1 text-sm text-foreground/90">{room.story}</p>
      <p className="mb-5 text-sm text-muted-foreground">{room.objective}</p>

      <div className="grid gap-5 xl:grid-cols-[1.1fr_1fr]">
        <div className="space-y-4">
          <div className="card3d p-4">
            <div className="mb-3 flex flex-wrap gap-2">{room.chapters.map((c, i) => <button key={c.title} type="button" aria-pressed={chapter === i} onClick={() => setChapter(i)} className="rounded-full border-2 border-border px-3 py-1 text-xs font-black aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground">{c.title.slice(0, 2)}</button>)}</div>
            <h2 className="text-xl">{ch.title}</h2>
            <Blocks blocks={ch.blocks} />
          </div>
          <div className="space-y-3">
            <h2 className="text-xl">{C.steps.length} ეტაპი</h2>
            {tasks.map((t, idx) => (
              <div key={t.id} className={`card3d p-4 ${solved(t.id) ? 'border-success' : ''} ${wrong === t.id ? 'anim-shake border-destructive' : ''}`}>
                <div className="flex gap-3">
                  <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-sm font-black ${solved(t.id) ? 'bg-success text-background' : 'bg-secondary'}`}>{solved(t.id) ? <Check className="h-4 w-4" strokeWidth={4} /> : idx + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold">{C.steps[idx]}</p>
                    <p className="text-xs text-muted-foreground">{C.taskDetails[idx]} · <span className="font-black text-primary">+{t.xp} XP</span></p>
                    {t.id === 'exploit' && !solved(t.id) && <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); submitFlag(); }}><input className={field} value={flagInput} onChange={(e) => setFlagInput(e.target.value)} placeholder="GEO{...}" aria-label={C.flag} /><button className="btn3d btn-primary !px-4 !py-2" type="submit">{C.submit}</button></form>}
                    {t.id === 'explain' && !solved(t.id) && <form className="mt-2 space-y-2" onSubmit={(e) => { e.preventDefault(); submitAnswer(); }}><p className="text-sm">{room.question}</p><div className="flex gap-2"><input className={field} value={answer} onChange={(e) => setAnswer(e.target.value)} aria-label={C.answer} /><button className="btn3d btn-primary !px-4 !py-2" type="submit">{C.submit}</button></div></form>}
                  </div>
                </div>
              </div>
            ))}
            <button type="button" onClick={() => setHintLevel((n) => Math.min(n + 1, room.hints.length))} className="btn3d !px-4 !py-2"><Lightbulb className="text-warning" />{hintLevel === 0 ? 'გაიჭედე? ნახე მინიშნება' : hintLevel < room.hints.length ? 'კიდევ ერთი მინიშნება' : 'ყველა მინიშნება ნაჩვენებია'} · {hintLevel}/{room.hints.length}</button>
            {hintLevel > 0 && <div className="hint-list" aria-live="polite">{room.hints.slice(0, hintLevel).map((h, i) => <p key={i} className="hint-item"><b>{i + 1}.</b><span>{h}</span></p>)}</div>}
            {done === tasks.length && <div className="card3d anim-pop border-success p-5 text-center"><div className="text-2xl font-black text-success">{C.complete} 🎉</div><Link to="/web" className="btn3d btn-green mt-3">{C.back}</Link></div>}
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-1.5" role="tablist">{C.tabs.map((n, i) => <button key={n} role="tab" aria-selected={tab === i} type="button" onClick={() => setTab(i)} className="rounded-full border-2 border-border px-4 py-1.5 text-xs font-black uppercase aria-selected:border-primary aria-selected:bg-primary aria-selected:text-primary-foreground">{n}{i === 1 && log.length ? ` (${log.length})` : ''}</button>)}</div>
            <div className="flex gap-2">
              <button type="button" aria-pressed={secure} onClick={() => setSecure((s) => !s)} className={`btn3d !px-3 !py-2 ${secure ? 'btn-green' : 'btn-red'}`}>{secure ? <ShieldCheck /> : <ShieldOff />} {secure ? C.defense : C.vulnerable}</button>
              <button type="button" onClick={reset} className="btn3d !px-3 !py-2" aria-label={C.reset} title={C.reset}><RotateCcw /></button>
            </div>
          </div>

          {tab === 0 && (
            <div className="overflow-hidden rounded-2xl border-2 border-border bg-card shadow-[0_4px_0_var(--border)]">
              <div className="flex items-center gap-2 border-b-2 border-border px-4 py-2.5"><span className="h-3 w-3 rounded-full bg-destructive" /><span className="h-3 w-3 rounded-full bg-warning" /><span className="h-3 w-3 rounded-full bg-success" /><form className="ml-2 flex min-w-0 flex-1" onSubmit={(e) => { e.preventDefault(); navigate(addr); }}><span className="rounded-l-full bg-terminal py-1 pl-3 font-mono text-xs text-muted-foreground">https://{room.host}</span><input aria-label={C.address} value={addr} onChange={(e) => setAddr(e.target.value)} spellCheck={false} className="min-w-0 flex-1 rounded-r-full bg-terminal py-1 pr-3 font-mono text-xs text-foreground outline-none" /></form></div>
              {dbState === 'loading' ? <p className="p-5 text-sm text-muted-foreground">{C.loading}</p> : dbState === 'error' ? <p role="alert" className="p-5 text-sm text-destructive">{C.failure}</p> : <TargetSite key={`${room.id}-${epoch}`} room={room.id} flag={room.flag} send={run} secure={secure} onEvidence={onEvidence} path={sitePath} navigate={navigate} />}
            </div>
          )}

          {tab === 1 && (
            <div className="space-y-3">
              <div className="card3d space-y-2 p-4">
                <div className="flex gap-2"><select aria-label={C.request} className={`${field} !w-28`} value={editor.method} onChange={(e) => setEditor((s) => ({ ...s, method: e.target.value as 'GET' | 'POST' }))}><option>GET</option><option>POST</option></select><input aria-label={C.address} className={field} value={editor.path} onChange={(e) => setEditor((s) => ({ ...s, path: e.target.value }))} spellCheck={false} /></div>
                <textarea aria-label={C.body} className={`${field} h-24`} value={editor.body} onChange={(e) => setEditor((s) => ({ ...s, body: e.target.value }))} spellCheck={false} />
                {editorError && <p role="alert" className="text-sm text-destructive">{editorError}</p>}
                <button type="button" className="btn3d btn-primary" onClick={sendEditor}>{C.send}</button>
                {editorRes && <p className="status-note">{statusMeaning(editorRes.status)}</p>}
                {editorRes && <pre className="term-scroll max-h-56 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-terminal p-3 font-mono text-xs text-terminal-foreground">{editorRes.status}{'\n'}{JSON.stringify(editorRes.data, null, 2)}</pre>}
              </div>
              <div className="flex items-center justify-between"><h3 className="text-sm font-black uppercase text-muted-foreground">{C.tabs[1]}</h3>{log.length > 0 && <button type="button" className="text-xs font-black uppercase text-primary underline" onClick={() => setLog([])}>{C.labels.clear}</button>}</div>
              {log.length === 0 ? <p className="text-sm text-muted-foreground">{C.noRequests}</p> : log.map((e) => (
                <button key={e.id} type="button" onClick={() => setEditor({ method: e.req.method, path: e.req.path, body: JSON.stringify(e.req.body) })} className="card3d block w-full p-3 text-left">
                  <div className="flex items-center gap-2 font-mono text-xs"><span className="font-black text-primary">{e.req.method}</span><span className="min-w-0 flex-1 truncate">{e.req.path}</span><span className={e.res.status < 400 ? 'font-black text-success' : 'font-black text-destructive'}>{e.res.status}</span></div>
                  {e.req.method === 'POST' && <p className="mt-1 break-all font-mono text-xs text-muted-foreground">{JSON.stringify(e.req.body)}</p>}
                  <p className="mt-1 text-xs text-muted-foreground">{e.at} · {e.secure ? C.defense : C.vulnerable}</p>
                </button>
              ))}
            </div>
          )}

          {tab === 2 && (
            <div className="space-y-3">
              <div><p className="mb-1 text-xs font-black uppercase text-destructive">{C.vulnerable}</p><pre className="term-scroll overflow-x-auto rounded-2xl border-2 border-destructive bg-terminal p-4 font-mono text-xs text-terminal-foreground">{room.source}</pre></div>
              <div><p className="mb-1 text-xs font-black uppercase text-success">{C.defense}</p><pre className="term-scroll overflow-x-auto rounded-2xl border-2 border-success bg-terminal p-4 font-mono text-xs text-terminal-foreground">{room.fixedSource}</pre></div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
