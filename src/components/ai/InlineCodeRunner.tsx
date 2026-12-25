import { useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { runnerLanguage } from './chatFiles';
interface Result { output?: string; stderr?: string; error?: string; exitCode?: number }
export default function InlineCodeRunner({ code, language, onAsk }: { code: string; language: string; onAsk?: (text: string) => void }) {
 const [open,setOpen] = useState(false), [running,setRunning] = useState(false), [stdin,setStdin] = useState(''), [result,setResult] = useState<Result | null>(null), [preview,setPreview] = useState('');
 const lock = useRef(false); const lang = runnerLanguage(language);
 if (!lang) return null;
 const run = async () => { if(lock.current) return; lock.current=true; setOpen(true); setRunning(true);
 try { if(lang==='web') { setPreview(language==='css' ? `<style>${code}</style><p>CSS preview</p>` : code); } else { const {data,error}=await supabase.functions.invoke('run-code',{body:{code,language:lang,stdin}}); setResult(error ? {error:error.message} : data); } } catch(e) { setResult({error:e instanceof Error?e.message:'კოდი ვერ გაეშვა'}); } finally {lock.current=false;setRunning(false);} };
 return <div className="cz-ai-runner"><button type="button" onClick={()=>setOpen(!open)}>▸ {open?'ტერმინალის დამალვა':'კოდის გაშვება'}</button>{open&&<><p className="cz-ai-muted">კოდი მხოლოდ „გაშვების“ დაჭერის შემდეგ შესრულდება.</p>{lang!=='web'&&<textarea aria-label="პროგრამის შეყვანა" placeholder="შეყვანა (stdin)" value={stdin} onChange={e=>setStdin(e.target.value)} rows={2}/>}<button type="button" className="cz-ai-primary" disabled={running||code.length>20000} onClick={()=>void run()}>{running?'მიმდინარეობს…':'გაშვება'}</button>{preview&&<iframe title="კოდის შედეგი" sandbox="allow-scripts" srcDoc={preview}/>} {result&&<div role="status"><pre>{result.output||'(გამოტანა არ არის)'}</pre>{(result.error||result.stderr)&&<><pre className="cz-ai-error">{result.error||result.stderr}</pre><button type="button" onClick={()=>onAsk?.(`ამიხსენი და გაასწორე ეს შეცდომა:\n${result.error||result.stderr}\n\n\`\`\`${language}\n${code}\n\`\`\``)}>შეცდომის ახსნა</button></>}</div>}</>}</div>;
}
