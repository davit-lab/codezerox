import { highlight } from '../Editor';
import type { CodeFiles } from '../../lib/types';
const block = (e: { preventDefault: () => void }) => e.preventDefault();
export function ProtectedCode({ files }: { files: CodeFiles }) {
  return <div className="protected-code" onCopy={block} onCut={block} onContextMenu={block} onDragStart={block}
    onKeyDown={e => { if ((e.ctrlKey || e.metaKey) && ['c', 'a', 'x', 's'].includes(e.key.toLowerCase())) e.preventDefault(); }} tabIndex={0}>
    <p className="protected-note">🔒 მხოლოდ დასაკვირვებლად — კოპირება გამორთულია. დააკვირდი ლოგიკას და დაწერე თვითონ.</p>
    {(['html', 'css', 'js'] as const).filter(f => files[f]).map(f => <details key={f} open={f === 'html'}><summary>{f.toUpperCase()}</summary>
      <pre className="example-code"><code dangerouslySetInnerHTML={{ __html: highlight(files[f]) }} /></pre></details>)}
  </div>;
}
