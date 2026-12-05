import { useMemo, useState } from 'react';
import { Crown, Eye } from 'lucide-react';
import { labComponents } from '../../lib/ecommerce';
import { runtimeDocument } from '../../lib/runtime';
import { isPro, FREE_PER_SECTION } from '../../lib/plan';
import type { Progress } from '../../lib/types';
import { ProtectedCode } from './ProtectedCode';
export default function ComponentLab({ p }: { p: Progress }) {
  const [id, setId] = useState(labComponents[0].id);
  const [code, setCode] = useState(false);
  const idx = labComponents.findIndex(c => c.id === id); const item = labComponents[idx];
  const locked = !isPro(p) && idx >= FREE_PER_SECTION;
  const doc = useMemo(() => runtimeDocument(item.files, [], 'lab-' + item.id, true), [item]);
  return <section className="component-lab">
    <nav className="lab-list" aria-label="კომპონენტები">{labComponents.map((c, i) => <button key={c.id} className={c.id === id ? 'active' : ''} onClick={() => { setId(c.id); setCode(false); }}>
      <strong>{c.title}{!isPro(p) && i >= FREE_PER_SECTION && <Crown size={12} />}</strong><small>{c.desc}</small></button>)}</nav>
    <div className="lab-main">{locked ? <div className="empty-state"><Crown size={30} /><h2>ეს კომპონენტი Pro გეგმით იხსნება.</h2><a className="button" href="#pricing">Pro გეგმის ნახვა</a></div> : <>
      <div className="lab-head"><div><h2>{item.title}</h2><p>{item.desc}</p></div>
        <button className="outline-button" onClick={() => setCode(v => !v)}><Eye size={16} />{code ? 'კოდის დამალვა' : 'ამოხსნილი მაგალითის ნახვა'}</button></div>
      <iframe className="lab-frame" title={item.title} sandbox="allow-scripts" srcDoc={doc} />
      <ul className="lab-points">{item.points.map(x => <li key={x}>{x}</li>)}</ul>
      {code && <ProtectedCode files={item.files} />}</>}</div>
  </section>;
}
