import { memo, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import InlineCodeRunner from './InlineCodeRunner';
import { toast } from 'sonner';
function CodeBlock({code,language,onAsk}:{code:string;language:string;onAsk?:(text:string)=>void}) {
 const [wrap,setWrap]=useState(false),[expanded,setExpanded]=useState(false);
 return <div className={`cz-ai-code ${expanded?'expanded':''}`}><header><span>{language||'code'}</span><button onClick={()=>navigator.clipboard.writeText(code).then(()=>toast.success('დაკოპირდა')).catch(()=>toast.error('კოპირება ვერ მოხერხდა'))}>კოპირება</button><button aria-pressed={wrap} onClick={()=>setWrap(!wrap)}>სტრიქონები</button><button aria-pressed={expanded} onClick={()=>setExpanded(!expanded)}>გაფართოება</button></header><pre style={{whiteSpace:wrap?'pre-wrap':'pre'}}><code>{code}</code></pre><InlineCodeRunner code={code} language={language} onAsk={onAsk}/></div>;
}
const MarkdownRenderer=memo(({content,onAsk}:{content:string;onAsk?:(text:string)=>void})=><div className="cz-ai-markdown"><ReactMarkdown remarkPlugins={[remarkGfm]} components={{pre({children}) {return <>{children}</>;},code({className,children,node}) { const language=/language-(\S+)/.exec(className||'')?.[1]||''; const code=String(children).replace(/\n$/,''); return language||code.includes('\n')||node?.position?.start.line!==node?.position?.end.line ? <CodeBlock code={code} language={language} onAsk={onAsk}/> : <code className="cz-ai-inline-code">{children}</code>;},a({children,href}) {return <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>;}}}>{content}</ReactMarkdown></div>);
MarkdownRenderer.displayName='MarkdownRenderer'; export default MarkdownRenderer;
