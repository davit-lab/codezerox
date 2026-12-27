import { useRef, useState } from 'react';
import { Play, Loader2, Sparkles, RotateCcw } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { runnerLanguage } from './chatFiles';

interface Result {
  output?: string;
  stderr?: string;
  error?: string;
  exitCode?: number;
  executionTime?: string | null;
}

const MAX_CODE = 20000;

/** Runs a code block from an answer: on the code server, or in a locked-down frame for HTML/CSS. */
export default function InlineCodeRunner({ code, language, onAsk }: { code: string; language: string; onAsk?: (text: string) => void }) {
  const [source, setSource] = useState(code);
  const [stdin, setStdin] = useState('');
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const lock = useRef(false);
  const lang = runnerLanguage(language);
  if (!lang) return null;

  const run = async () => {
    if (lock.current) return;
    if (lang === 'web') {
      const isCss = language.toLowerCase() === 'css';
      setPreview(isCss
        ? `<style>${source}</style><h1>სათაური</h1><p>ეს არის სატესტო აბზაცი <a href="#">ბმულით</a>.</p><button>ღილაკი</button>`
        : source);
      return;
    }
    lock.current = true;
    setRunning(true);
    setResult(null);
    try {
      const { data, error } = await supabase.functions.invoke('run-code', { body: { code: source, language: lang, stdin } });
      setResult(error ? { error: 'კოდი ვერ გაეშვა. სცადე ცოტა ხანში.' } : data);
    } catch {
      setResult({ error: 'კოდი ვერ გაეშვა. სცადე ცოტა ხანში.' });
    } finally {
      lock.current = false;
      setRunning(false);
    }
  };

  const problem = result?.error || result?.stderr;
  const failed = !!problem && (result?.exitCode !== 0 || !!result?.error);

  return (
    <div className="cz-ai-runner">
      <textarea
        className="cz-ai-runner-source"
        aria-label="გასაშვები კოდი"
        spellCheck={false}
        value={source}
        maxLength={MAX_CODE}
        rows={Math.min(14, Math.max(3, source.split('\n').length))}
        onChange={(e) => setSource(e.target.value)}
      />
      {lang !== 'web' && (
        <input
          className="cz-ai-runner-stdin"
          aria-label="პროგრამის შეყვანა"
          placeholder="შეყვანა (stdin) — თუ პროგრამა მონაცემს ელოდება"
          value={stdin}
          onChange={(e) => setStdin(e.target.value)}
        />
      )}
      <div className="cz-ai-runner-bar">
        <button type="button" className="cz-ai-primary" disabled={running || !source.trim()} onClick={() => void run()}>
          {running ? <Loader2 size={14} className="cz-ai-spin" /> : <Play size={14} />}
          {running ? 'მიმდინარეობს…' : lang === 'web' ? 'ჩვენება' : 'გაშვება'}
        </button>
        {source !== code && (
          <button type="button" onClick={() => setSource(code)}><RotateCcw size={13} /> საწყისი კოდი</button>
        )}
        {result?.executionTime && <small>{result.executionTime} წმ</small>}
      </div>

      {preview !== null && <iframe title="კოდის შედეგი" sandbox="allow-scripts" srcDoc={preview} />}

      {result && (
        <div className="cz-ai-terminal" role="status">
          <header>
            <i /><i /><i />
            <span>{failed ? 'შეცდომა' : 'შედეგი'}</span>
          </header>
          {(result.output || !problem) && <pre>{result.output || '(პროგრამამ არაფერი დაბეჭდა)'}</pre>}
          {problem && <pre className="cz-ai-error">{problem}</pre>}
          {failed && onAsk && (
            <button
              type="button"
              className="cz-ai-fix"
              onClick={() => onAsk(`ეს კოდი შეცდომას აგდებს. ამიხსენი მიზეზი და გაასწორე.\n\nშეცდომა:\n${problem}\n\n\`\`\`${language}\n${source}\n\`\`\``)}
            >
              <Sparkles size={13} /> AI-ს ვთხოვო გასწორება
            </button>
          )}
        </div>
      )}
    </div>
  );
}
