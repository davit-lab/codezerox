import { Children, isValidElement, memo, useMemo, useState, type ReactNode } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import Prism from 'prismjs';
import 'prismjs/components/prism-python';
import 'prismjs/components/prism-javascript';
import 'prismjs/components/prism-typescript';
import 'prismjs/components/prism-css';
import 'prismjs/components/prism-sql';
import 'prismjs/components/prism-bash';
import 'prismjs/components/prism-json';
import 'prismjs/components/prism-yaml';
import 'prismjs/components/prism-go';
import 'prismjs/components/prism-rust';
import 'prismjs/components/prism-java';
import 'prismjs/components/prism-kotlin';
import 'prismjs/components/prism-swift';
import 'prismjs/components/prism-ruby';
import { Check, Copy, Maximize2, Minimize2, Play, WrapText, X } from 'lucide-react';
import InlineCodeRunner from './InlineCodeRunner';
import { runnerLanguage } from './chatFiles';

const GRAMMAR: Record<string, string> = {
  js: 'javascript', jsx: 'javascript', ts: 'typescript', tsx: 'typescript', py: 'python', python3: 'python',
  sh: 'bash', shell: 'bash', zsh: 'bash', html: 'markup', xml: 'markup', svg: 'markup', yml: 'yaml',
  rs: 'rust', rb: 'ruby', kt: 'kotlin', golang: 'go',
};

function CodeBlock({ code, language, onAsk }: { code: string; language: string; onAsk?: (text: string) => void }) {
  const [wrap, setWrap] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  const [running, setRunning] = useState(false);
  const lines = code.split('\n').length;
  const canRun = !!runnerLanguage(language);

  // Prism escapes the code itself, so its output is safe to insert.
  const html = useMemo(() => {
    const key = language.toLowerCase();
    const grammar = Prism.languages[GRAMMAR[key] || key];
    return grammar ? Prism.highlight(code, grammar, GRAMMAR[key] || key) : null;
  }, [code, language]);

  const copy = () => {
    void navigator.clipboard.writeText(code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    }).catch(() => undefined);
  };

  return (
    <div className={`cz-ai-code ${expanded ? 'expanded' : ''}`}>
      <header>
        <i /><i /><i />
        <span>{language || 'კოდი'}</span>
        <small>{lines} ხაზი</small>
        <button type="button" aria-pressed={wrap} title="გრძელი ხაზების გადატანა" aria-label="გრძელი ხაზების გადატანა" onClick={() => setWrap(!wrap)}><WrapText size={14} /></button>
        {lines > 14 && (
          <button type="button" aria-pressed={expanded} title={expanded ? 'შეკეცვა' : 'სრულად ჩვენება'} aria-label={expanded ? 'შეკეცვა' : 'სრულად ჩვენება'} onClick={() => setExpanded(!expanded)}>
            {expanded ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          </button>
        )}
        <button type="button" onClick={copy}>{copied ? <Check size={14} /> : <Copy size={14} />}{copied ? 'დაკოპირდა' : 'კოპირება'}</button>
        {canRun && (
          <button type="button" className="cz-ai-run" aria-pressed={running} onClick={() => setRunning(!running)}>
            {running ? <X size={14} /> : <Play size={14} />}{running ? 'დახურვა' : 'გაშვება'}
          </button>
        )}
      </header>
      <pre className={wrap ? 'wrap' : ''}>
        {html !== null ? <code dangerouslySetInnerHTML={{ __html: html }} /> : <code>{code}</code>}
      </pre>
      {running && <InlineCodeRunner code={code} language={language} onAsk={onAsk} />}
    </div>
  );
}

const textOf = (node: ReactNode): string =>
  Children.toArray(node).map((child) => (typeof child === 'string' || typeof child === 'number' ? String(child) : isValidElement(child) ? textOf(child.props.children) : '')).join('');

const MarkdownRenderer = memo(({ content, onAsk }: { content: string; onAsk?: (text: string) => void }) => (
  <div className="cz-ai-markdown">
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        // A fenced block arrives as <pre><code class="language-x">; anything else in <code> is inline.
        pre({ children }) {
          const child = Children.toArray(children)[0];
          if (!isValidElement(child)) return <pre>{children}</pre>;
          const language = /language-(\S+)/.exec(child.props.className || '')?.[1] || '';
          return <CodeBlock code={textOf(child.props.children).replace(/\n$/, '')} language={language} onAsk={onAsk} />;
        },
        code({ children }) {
          return <code className="cz-ai-inline-code">{children}</code>;
        },
        a({ children, href }) {
          return <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>;
        },
        table({ children }) {
          return <div className="cz-ai-table"><table>{children}</table></div>;
        },
      }}
    >
      {content}
    </ReactMarkdown>
  </div>
));
MarkdownRenderer.displayName = 'MarkdownRenderer';

export default MarkdownRenderer;
