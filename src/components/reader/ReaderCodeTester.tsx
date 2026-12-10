import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { CODE_TEMPLATES, LANGUAGE_LABELS, READER_LANGUAGES, draftKey, inferReaderLanguage, type ReaderLanguage } from '@/lib/reader/codeTemplates';
const CodeEditor = lazy(() => import('@/components/playground/CodeEditor'));
interface Result { output?: string; stderr?: string; exitCode?: number; executionTime?: string; error?: string }

export default function ReaderCodeTester({ bookId, title, userId, onClose }: { bookId: string; title: string; userId: string; onClose: () => void }) {
 const key = draftKey(userId, bookId);
 const [draft, setDraft] = useState(() => {
   const language = inferReaderLanguage(title);
   try {
     const saved = JSON.parse(localStorage.getItem(key) ?? 'null');
     if (saved && READER_LANGUAGES.includes(saved.language) && typeof saved.code === 'string') return { language: saved.language as ReaderLanguage, code: saved.code, stdin: typeof saved.stdin === 'string' ? saved.stdin : '' };
   } catch { /* Storage can be unavailable. */ }
   return { language, code: CODE_TEMPLATES[language], stdin: '' };
 });
 const [running, setRunning] = useState(false);
 const [result, setResult] = useState<Result | null>(null);
 const [webDocument, setWebDocument] = useState('');
 const runLock = useRef(false);
 const generation = useRef(0);
 const [saveFailed, setSaveFailed] = useState(false);
 useEffect(() => {
   try { localStorage.setItem(key, JSON.stringify(draft)); setSaveFailed(false); } catch { setSaveFailed(true); }
 }, [draft, key]);
 useEffect(() => () => { generation.current++; }, []);
 const run = async () => {
   if (runLock.current) return;
   if (!draft.code.trim()) { toast.error('ჯერ ჩაწერე კოდი'); return; }
   if (draft.language === 'web') { setWebDocument(draft.code); setResult(null); return; }
   runLock.current = true;
   const request = ++generation.current;
   setRunning(true); setResult(null);
   try {
     const { data, error } = await supabase.functions.invoke('run-code', { body: { language: draft.language, code: draft.code, stdin: draft.stdin } });
     if (request === generation.current) setResult(error ? { error: error.message } : data ?? { error: 'პასუხი ვერ მივიღეთ' });
   } catch (error) { if (request === generation.current) setResult({ error: error instanceof Error ? error.message : 'კოდი ვერ გაეშვა' }); }
   finally { runLock.current = false; if (request === generation.current) setRunning(false); }
 };
 return <section className="reader-code" aria-label="კოდის ტესტერი" onKeyDown={event => {
   if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') { event.preventDefault(); void run(); }
 }}>
   <header className="reader-code-header">
     <span className="material-symbols-rounded">terminal</span><h2>კოდის ტესტერი</h2>
     <Button variant="ghost" size="icon" onClick={onClose} aria-label="ტესტერის დახურვა"><span className="material-symbols-rounded">close</span></Button>
   </header>
   <div className="reader-code-tools">
     <select aria-label="პროგრამირების ენა" value={draft.language} disabled={running} onChange={event => {
       const language = event.target.value as ReaderLanguage;
       if (draft.code !== CODE_TEMPLATES[draft.language] && !window.confirm('ენის შეცვლა მიმდინარე კოდს შეცვლის. გავაგრძელოთ?')) return;
       setDraft({ language, code: CODE_TEMPLATES[language], stdin: '' }); setResult(null); setWebDocument('');
     }}>{READER_LANGUAGES.map(language => <option key={language} value={language}>{LANGUAGE_LABELS[language]}</option>)}</select>
     <Button size="sm" onClick={() => void run()} disabled={running} title="Ctrl+Enter"><span className={`material-symbols-rounded ${running ? 'pdf-loading-icon' : ''}`}>{running ? 'progress_activity' : 'play_arrow'}</span>{running ? 'მიმდინარეობს' : 'გაშვება'}</Button>
     <Button variant="ghost" size="icon" title="კოდის კოპირება" aria-label="კოდის კოპირება" onClick={() => navigator.clipboard.writeText(draft.code).then(() => toast.success('კოდი დაკოპირდა')).catch(() => toast.error('კოპირება ვერ მოხერხდა'))}><span className="material-symbols-rounded">content_copy</span></Button>
     <Button variant="ghost" size="icon" title="შაბლონის აღდგენა" aria-label="შაბლონის აღდგენა" disabled={running} onClick={() => {
       if (window.confirm('აღვადგინოთ შაბლონი? მიმდინარე კოდი შეიცვლება.')) { setDraft({ ...draft, code: CODE_TEMPLATES[draft.language], stdin: '' }); setResult(null); setWebDocument(''); }
     }}><span className="material-symbols-rounded">restart_alt</span></Button>
   </div>
   <div className="reader-code-editor"><Suspense fallback={<span className="material-symbols-rounded pdf-loading-icon">progress_activity</span>}><CodeEditor value={draft.code} onChange={code => setDraft(previous => ({ ...previous, code }))} language={draft.language === 'web' ? 'markup' : draft.language} /></Suspense></div>
   {draft.language !== 'web' && <label className="reader-code-stdin">შეყვანა (stdin)<textarea aria-label="პროგრამის შეყვანა" value={draft.stdin} onChange={event => setDraft({ ...draft, stdin: event.target.value })} rows={2} /></label>}
   <div className="reader-code-output-header"><span>{draft.language === 'web' ? 'წინასწარი ხედი' : 'ტერმინალი'}</span>{result?.executionTime && <small>{Math.round(Number(result.executionTime) * 1000)} ms</small>}<Button variant="ghost" size="icon" aria-label="შედეგის გასუფთავება" title="შედეგის გასუფთავება" onClick={() => { setResult(null); setWebDocument(''); }}><span className="material-symbols-rounded">delete_sweep</span></Button></div>
   <div className="reader-code-output" aria-live="polite">
     {draft.language === 'web' && webDocument ? <iframe key={webDocument} title="კოდის შედეგი" sandbox="allow-scripts" srcDoc={webDocument} /> : result ? <><pre>{result.output || (!result.error && !result.stderr ? '(პროგრამამ არაფერი დაბეჭდა)' : '')}</pre>{(result.error || result.stderr) && <pre className="reader-code-error">{result.error || result.stderr}</pre>}<small>{result.error || result.exitCode !== 0 ? 'დასრულდა შეცდომით' : 'დასრულდა წარმატებით'}</small></> : <span className="reader-code-output-empty">{running ? 'მიმდინარეობს…' : '—'}</span>}
   </div>
   <footer className="reader-code-footer">{saveFailed ? 'შენახვა ვერ მოხერხდა' : 'შენახულია ამ მოწყობილობაზე'}</footer>
 </section>;
}
