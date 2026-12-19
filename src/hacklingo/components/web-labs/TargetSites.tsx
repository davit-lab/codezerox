import { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronRight, FileText, Heart, LockKeyhole, Search, ShieldCheck, ShoppingCart, UserRound } from 'lucide-react';
import { Button } from '@/hacklingo/components/ui/button';
import { targetContent } from '@/hacklingo/data/target-sites';
import { getWebRoom, targetFixtures, webLabCopy, type WebRoomId } from '@/hacklingo/data/web-rooms';
import { GenericTarget } from './GenericTarget';
import type { LabRequest, LabResponse } from '@/hacklingo/lib/webLabEngine';
import { MissingPage, ResponseError, TargetBrand, TargetFlag, TargetNav } from './TargetChrome';

export type Send = (req: LabRequest) => LabResponse;
type Nav = (path: string) => void;
const L = webLabCopy.labels;
const T = targetContent;
type BankUser = { username: string; role: string };

function Bank({ send, path, navigate }: { send: Send; path: string; navigate: Nav }) {
  const [u, setU] = useState('');
  const [p, setP] = useState('');
  const [user, setUser] = useState<BankUser | null>(null);
  const [login, setLogin] = useState<LabResponse | null>(null);
  const [report, setReport] = useState<LabResponse | null>(null);
  const B = T.bank;
  const signedIn = Boolean(user);
  const page = !signedIn && path !== '/help' ? '/login' : path === '/login' || path === '/' ? '/overview' : path;
  const submit = () => { const r = send({ method: 'POST', path: '/api/login', body: { username: u, password: p } }); setLogin(r); setReport(null); if (r.status === 200) { setUser(r.data['user'] as BankUser); navigate('/overview'); } };
  const logout = () => { send({ method: 'POST', path: '/api/logout', body: {} }); setUser(null); setReport(null); navigate('/login'); };
  return (
    <div className="target-site target-bank">
      <header className="target-header"><TargetBrand room="bankcorp" />{user ? <div className="flex items-center gap-3"><span className="hidden text-xs sm:inline"><UserRound className="mr-1 inline h-4 w-4" />{user.username}</span><Button variant="outline" size="sm" onClick={logout}>{L.logout}</Button></div> : <span className="flex items-center gap-1 text-[11px] text-muted-foreground"><LockKeyhole className="h-3.5 w-3.5" />{B.trusted}</span>}</header>
      {signedIn && <TargetNav items={B.nav} path={page} navigate={navigate} />}
      <main className="p-4 sm:p-7">
        {page === '/login' && <div className="grid gap-6 md:grid-cols-[1fr_340px] md:items-center"><div><p className="text-xs font-semibold uppercase tracking-wide text-primary">{B.subtitle}</p><h1 className="mt-2 max-w-md text-3xl">{B.title}</h1><p className="mt-3 max-w-md text-sm text-muted-foreground">{B.description}</p><div className="mt-6 rounded-md bg-accent p-4 text-xs text-accent-foreground"><b>{B.notice}</b><p className="mt-1">{B.noticeText}</p></div></div>
          <form className="target-panel space-y-4 p-5" onSubmit={(e) => { e.preventDefault(); submit(); }}><div><h3>{L.login}</h3><p className="text-xs text-muted-foreground">{B.loginNote}</p></div><label className="block text-xs font-semibold">{L.username}<input className="target-input mt-1.5" value={u} onChange={(e) => setU(e.target.value)} autoComplete="off" spellCheck={false} /></label><label className="block text-xs font-semibold">{L.password}<input className="target-input mt-1.5" type="password" value={p} onChange={(e) => setP(e.target.value)} autoComplete="off" /></label><Button variant="target" className="w-full" type="submit">{L.login}</Button><ResponseError response={login} /><button type="button" className="text-xs text-primary underline" onClick={() => navigate('/help')}>{T.common.help}</button></form></div>}
        {page === '/overview' && user && <div className="space-y-6"><div><p className="text-xs text-muted-foreground">{targetFixtures.bank.greeting}</p><h1 className="text-2xl">{user.username}</h1></div><div className="grid gap-4 lg:grid-cols-2"><div className="target-panel p-5"><p className="text-xs text-muted-foreground">{B.accountType}</p><p className="mt-1 font-mono text-xs">{targetFixtures.bank.account}</p><p className="mt-6 text-xs text-muted-foreground">{B.balance}</p><p className="text-3xl font-bold">{targetFixtures.bank.balance}</p></div><div className="target-card"><div className="flex justify-between"><span className="text-xs opacity-80">{B.card}</span><span className="text-xs font-bold">{B.cardType}</span></div><div className="target-card-chip mt-6" /><p className="mt-5 font-mono text-lg tracking-widest">{B.cardNumber}</p></div></div><BankRows short navigate={navigate} /></div>}
        {page === '/transactions' && <BankRows navigate={navigate} />}
        {page === '/reports' && user && <div><h1 className="text-2xl">{B.reports}</h1><p className="mt-1 text-sm text-muted-foreground">{B.reportDescription}</p><div className="target-panel mt-5 flex flex-col gap-4 p-5 sm:flex-row sm:items-center"><div className="grid h-12 w-12 place-items-center rounded-md bg-accent text-primary"><FileText /></div><div className="flex-1"><h3>{B.report}</h3><p className="text-xs text-muted-foreground">{B.reportPeriod}</p></div><Button variant="target" onClick={() => setReport(send({ method: 'GET', path: '/api/reports/yearly', body: {} }))}>{B.openReport}</Button></div><ResponseError response={report} />{report?.status === 200 && <div className="target-panel mt-4 p-5"><p className="text-xs font-semibold uppercase text-primary">{B.reportEvidence}</p><p className="mt-2 text-sm">{B.reportText}</p><TargetFlag data={report.data} /></div>}</div>}
        {page === '/help' && <div className="target-panel max-w-2xl p-6"><ShieldCheck className="mb-3 text-primary" /><h1 className="text-2xl">{B.helpTitle}</h1><p className="mt-3 text-sm leading-relaxed text-muted-foreground">{B.helpText}</p><Button variant="target" className="mt-5" onClick={() => navigate(signedIn ? '/overview' : '/login')}>{T.common.back}</Button></div>}
        {!['/login', '/overview', '/transactions', '/reports', '/help'].includes(page) && <MissingPage navigate={navigate} />}
      </main>
      <footer className="target-footer">{B.footer}</footer>
    </div>
  );
}

function BankRows({ short = false, navigate }: { short?: boolean; navigate: Nav }) {
  const B = T.bank;
  const rows = short ? B.rows.slice(0, 3) : B.rows;
  return <div className="target-panel overflow-hidden"><div className="flex items-center justify-between p-4"><h3>{B.transactions}</h3>{short && <button className="text-xs text-primary" onClick={() => navigate('/transactions')}>{T.common.all} <ChevronRight className="inline h-3 w-3" /></button>}</div><div className="overflow-x-auto"><table className="w-full min-w-[520px] text-left text-xs"><thead className="bg-muted text-muted-foreground"><tr><th className="p-3">{B.date}</th><th>{B.merchant}</th><th>{B.state}</th><th className="pr-4 text-right">{B.amount}</th></tr></thead><tbody>{rows.map(r => <tr key={r.date + r.merchant} className="border-t border-border"><td className="p-3 text-muted-foreground">{r.date}</td><td className="font-semibold">{r.merchant}</td><td className="text-success">{B.completed}</td><td className={`pr-4 text-right font-mono ${r.amount.startsWith('+') ? 'text-success' : ''}`}>{r.amount}</td></tr>)}</tbody></table></div></div>;
}

function Shop({ send, path, navigate }: { send: Send; path: string; navigate: Nav }) {
  const [res, setRes] = useState<LabResponse | null>(null);
  const [cart, setCart] = useState<string[]>([]);
  const [id, setId] = useState('1042');
  const S = T.shop;
  const productId = path.startsWith('/product/') ? path.slice(9) : '';
  const product = S.products.find(x => x.id === productId);
  const orderId = path.startsWith('/orders/') ? decodeURIComponent(path.slice(8)) : '';
  useEffect(() => { if (orderId) { setId(orderId); setRes(send({ method: 'GET', path: `/api/orders/${encodeURIComponent(orderId)}`, body: {} })); } }, [orderId, send]);
  const total = cart.reduce((sum, item) => sum + (S.products.find(p => p.id === item)?.price ?? 0), 0);
  return <div className="target-site target-shop"><div className="target-strip">{S.strip}</div><header className="target-header"><TargetBrand room="shopmart" /><div className="flex items-center gap-3"><span className="hidden text-xs text-muted-foreground sm:inline">{S.session}</span><Button variant="outline" size="sm" onClick={() => navigate('/cart')}><ShoppingCart /> {cart.length}</Button></div></header><TargetNav items={S.nav} path={path.startsWith('/orders/') ? '/orders/1042' : path} navigate={navigate} />
    <main className="p-4 sm:p-7">
      {(path === '/catalog' || path === '/') && <><div className="mb-6"><h1 className="text-3xl">{S.title}</h1><p className="text-sm text-muted-foreground">{S.subtitle}</p></div><div className="grid gap-4 sm:grid-cols-2">{S.products.map(x => <button key={x.id} className="target-panel overflow-hidden text-left transition hover:border-primary" onClick={() => navigate(`/product/${x.id}`)}><img src={x.image} alt={x.name} className="aspect-square w-full object-cover" loading="lazy" /><div className="p-4"><p className="text-[10px] uppercase text-muted-foreground">{x.category}</p><h3 className="mt-1">{x.name}</h3><p className="mt-2 font-bold text-primary">{x.price} ₾</p></div></button>)}</div></>}
      {product && <div className="grid gap-6 md:grid-cols-2"><img src={product.image} alt={product.name} className="target-panel aspect-square w-full object-cover" /><div><p className="text-xs text-success"><Check className="inline h-3.5 w-3.5" /> {S.stock}</p><h1 className="mt-2 text-3xl">{product.name}</h1><p className="mt-3 text-2xl font-bold text-primary">{product.price} ₾</p><p className="mt-4 text-sm leading-relaxed text-muted-foreground">{product.description}</p><ul className="mt-4 space-y-2 text-sm">{product.specs.map(s => <li key={s}>• {s}</li>)}</ul><Button variant="target" className="mt-6" onClick={() => setCart(c => [...c, product.id])}>{cart.includes(product.id) ? S.added : S.add}</Button></div></div>}
      {path === '/cart' && <div className="target-panel max-w-xl p-5"><h1 className="text-2xl">{S.cart}</h1>{cart.length ? cart.map((x, i) => { const item = S.products.find(p => p.id === x)!; return <div key={`${x}-${i}`} className="mt-3 flex justify-between border-b border-border pb-3 text-sm"><span>{item.name}</span><b>{item.price} ₾</b></div>; }) : <p className="mt-3 text-sm text-muted-foreground">{S.empty}</p>}<p className="mt-4 text-right font-bold">{S.total}: {total} ₾</p></div>}
      {orderId && <><form className="mb-4 flex max-w-sm gap-2" onSubmit={(e) => { e.preventDefault(); navigate(`/orders/${encodeURIComponent(id)}`); }}><input className="target-input" value={id} onChange={(e) => setId(e.target.value)} aria-label={L.orderId} inputMode="numeric" /><Button variant="target" type="submit">{L.invoice}</Button></form><ResponseError response={res} />{res?.status === 200 && <div className="target-panel p-5"><div className="flex flex-wrap justify-between gap-3"><div><p className="text-xs text-muted-foreground">{S.order}</p><h1 className="text-2xl">#{String(res.data['orderId'])}</h1></div><span className="h-fit rounded-full bg-accent px-3 py-1 text-xs font-bold text-primary">{S.shipped}</span></div><div className="my-6 grid grid-cols-3 gap-2">{S.timeline.map(x => <div key={x} className="border-t-4 border-primary pt-2 text-[11px]">{x}</div>)}</div><div className="grid gap-5 text-sm sm:grid-cols-3"><div><p className="text-xs text-muted-foreground">{S.customer}</p><b>{String(res.data['customer'])}</b></div><div><p className="text-xs text-muted-foreground">{S.delivery}</p><p>{String(res.data['address'])}</p></div><div><p className="text-xs text-muted-foreground">{S.invoice}</p><p>{String(res.data['item'])}</p><b>{String(res.data['total'])}</b><p className="text-xs text-muted-foreground">{S.paid}</p></div></div><TargetFlag data={res.data} /></div>}</>}
      {path === '/help' && <div className="target-panel max-w-2xl p-6"><h1 className="text-2xl">{S.nav[2]!.label}</h1><p className="mt-3 text-sm text-muted-foreground">{S.help}</p></div>}
      {!(path === '/' || path === '/catalog' || product || path === '/cart' || orderId || path === '/help') && <MissingPage navigate={navigate} />}
    </main><footer className="target-footer">{S.footer}</footer></div>;
}

const frameScript = `<script>window.alert=function(m){parent.postMessage({labAlert:String(m),token:window.name},'*')};window.confirm=window.prompt=window.alert;</script>`;
const csp = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data: blob:; script-src 'unsafe-inline'; style-src 'unsafe-inline'">`;
const frameStyle = `<style>html{color-scheme:light}body{margin:0;padding:0 2px;font:13px system-ui,sans-serif;color:#26313d;background:transparent}div{padding:10px 0}hr{border:0;border-top:1px solid #dfe5ea}</style>`;

function Social({ send, secure, flag, onEvidence, path, navigate }: { send: Send; secure: boolean; flag: string; onEvidence: (message: string) => void; path: string; navigate: Nav }) {
  const [text, setText] = useState('');
  const [comments, setComments] = useState<string[]>([]);
  const [evidence, setEvidence] = useState('');
  const [liked, setLiked] = useState(false);
  const token = `lab${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const frame = useRef<HTMLIFrameElement>(null);
  const t = targetFixtures.social, S = T.social;
  useEffect(() => {
    const handler = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow || !event.data || event.data.token !== token || typeof event.data.labAlert !== 'string') return;
      setEvidence(event.data.labAlert); onEvidence(event.data.labAlert);
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, [token, onEvidence]);
  useEffect(() => { setEvidence(''); }, [secure]);
  const srcDoc = `<!doctype html><html><head>${csp}${frameStyle}${frameScript}</head><body>${comments.map((c) => `<div>${c}</div>`).join('<hr>')}</body></html>`;
  const page = path === '/' ? '/feed' : path;
  return <div className="target-site target-social"><header className="target-header"><TargetBrand room="socialpulse" /><div className="hidden w-56 items-center gap-2 rounded-full bg-muted px-3 py-2 text-xs text-muted-foreground sm:flex"><Search className="h-3.5 w-3.5" />{T.common.search}</div></header><TargetNav items={S.nav} path={page} navigate={navigate} /><main className="grid gap-5 p-4 sm:p-6 lg:grid-cols-[1fr_220px]"><div className="min-w-0">
    {page === '/feed' && <><article className="target-panel p-5"><div className="flex gap-3"><div className="grid h-10 w-10 place-items-center rounded-full bg-accent font-bold text-primary">თ</div><div><b className="text-sm">{t.author.split(' · ')[0]}</b><p className="text-[11px] text-muted-foreground">{S.role} · {S.time}</p></div></div><h1 className="mt-4 text-xl">{t.title}</h1><p className="mt-2 text-sm leading-relaxed">{t.post}</p><button className="mt-4 text-xs font-bold text-primary" onClick={() => setLiked(x => !x)}><Heart className={`mr-1 inline h-4 w-4 ${liked ? 'fill-current' : ''}`} />{liked ? S.liked : S.like}</button></article>
      <section className="target-panel mt-4 p-5"><h2 className="text-sm">{S.comments} · {comments.length}</h2><div className="mt-2 min-h-24">{secure ? <div className="divide-y divide-border text-sm">{comments.map((c, i) => <p key={i} className="break-words py-2.5">{c}</p>)}</div> : <iframe ref={frame} name={token} title={L.posts} sandbox="allow-scripts" srcDoc={srcDoc} className="h-44 w-full" />}</div>{evidence && !secure && <div role="status" className="mt-2 rounded-md border border-success/30 bg-success/5 p-3 text-xs text-success">{t.evidence}: <span className="font-mono">{evidence}</span><pre className="mt-2 font-mono">{flag}</pre></div>}{secure && <p className="mt-2 text-xs text-success">{t.blocked}</p>}<form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); const r = send({ method: 'POST', path: '/api/comments', body: { text } }); if (r.status === 201) { setComments(r.data['comments'] as string[]); setText(''); } }}><input className="target-input" value={text} onChange={(e) => setText(e.target.value)} aria-label={L.comment} placeholder={S.composer} autoComplete="off" spellCheck={false} /><Button variant="target" type="submit">{L.publish}</Button></form></section></>}
    {page === '/profile' && <div className="target-panel overflow-hidden"><div className="h-24 bg-accent" /><div className="p-5"><div className="-mt-12 grid h-16 w-16 place-items-center rounded-full border-4 border-card bg-primary text-xl font-bold text-primary-foreground">ნ</div><h1 className="mt-3 text-2xl">{S.profile}</h1><p className="text-sm">{S.bio}</p><p className="mt-2 text-xs text-muted-foreground">{S.joined}</p></div></div>}
    {page === '/community' && <div className="target-panel p-5"><h1 className="text-2xl">{S.role}</h1><p className="mt-2 text-sm text-muted-foreground">{S.communityText}</p></div>}
    {!['/feed', '/profile', '/community'].includes(page) && <MissingPage navigate={navigate} />}
  </div><aside className="space-y-4"><div className="target-panel p-4"><h3 className="text-sm">{S.trending}</h3>{S.topics.map(x => <p key={x} className="mt-2 text-xs text-primary">{x}</p>)}</div><div className="target-panel p-4"><h3 className="text-sm">{S.members}</h3>{S.people.map(x => <p key={x} className="mt-2 text-xs">{x}</p>)}</div></aside></main><footer className="target-footer">{S.footer}</footer></div>;
}

function Vault({ send, path, navigate }: { send: Send; path: string; navigate: Nav }) {
  const fileName = path.startsWith('/documents/') ? decodeURIComponent(path.slice(11)) : '';
  const [name, setName] = useState(fileName || 'welcome.txt');
  const [res, setRes] = useState<LabResponse | null>(null);
  const V = T.vault;
  useEffect(() => { if (fileName) { setName(fileName); setRes(send({ method: 'GET', path: `/api/file?name=${encodeURIComponent(fileName)}`, body: {} })); } }, [fileName, send]);
  const page = path === '/' ? '/documents' : path.startsWith('/documents/') ? '/documents' : path;
  return <div className="target-site target-vault grid min-h-[570px] md:grid-cols-[190px_1fr]"><aside className="border-r border-border bg-card p-4"><TargetBrand room="vaultdesk" /><p className="mt-6 text-[10px] uppercase text-muted-foreground">{V.team}</p><nav className="mt-2 space-y-1">{V.nav.map(n => <Button key={n.path} variant="targetNav" size="sm" aria-pressed={page === n.path} className="w-full justify-start" onClick={() => navigate(n.path)}>{n.label}</Button>)}</nav></aside><div className="min-w-0"><main className="p-4 sm:p-7">
    {page === '/documents' && <><div className="flex flex-wrap justify-between gap-4"><div><h1 className="text-2xl">{V.title}</h1><p className="text-sm text-muted-foreground">{V.subtitle}</p></div><form className="flex w-full gap-2 sm:w-80" onSubmit={(e) => { e.preventDefault(); navigate(`/documents/${encodeURIComponent(name)}`); }}><input className="target-input" value={name} onChange={(e) => setName(e.target.value)} aria-label={L.file} autoComplete="off" spellCheck={false} /><Button variant="target" type="submit">{L.open}</Button></form></div><div className="target-panel mt-5 overflow-x-auto"><table className="w-full min-w-[480px] text-left text-xs"><thead className="bg-muted text-muted-foreground"><tr><th className="p-3">{V.name}</th><th>{V.modified}</th><th>{V.size}</th><th>{V.access}</th></tr></thead><tbody>{V.files.map(f => <tr key={f.name} className="cursor-pointer border-t border-border hover:bg-accent" onClick={() => navigate(`/documents/${f.name}`)}><td className="p-3"><FileText className="mr-2 inline h-4 w-4 text-primary" /><b>{f.title}</b><span className="ml-2 font-mono text-muted-foreground">{f.name}</span></td><td>{f.date}</td><td>{f.size}</td><td className="text-success">✓</td></tr>)}</tbody></table></div><ResponseError response={res} />{res?.status === 200 && <div className="target-panel mt-4 p-5"><p className="text-xs text-muted-foreground">{V.preview}</p><p className="mt-1 font-mono text-[11px] text-primary">{String(res.data['path'])}</p><p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed">{String(res.data['content'])}</p><TargetFlag data={res.data} /></div>}</>}
    {page === '/activity' && <div className="target-panel p-5"><h1 className="text-2xl">{V.activityTitle}</h1>{V.activity.map(x => <p key={x} className="mt-3 border-t border-border pt-3 text-sm">{x}</p>)}</div>}
    {page === '/team' && <div className="target-panel p-5"><h1 className="text-2xl">{V.team}</h1>{V.teamMembers.map(x => <p key={x} className="mt-3 border-t border-border pt-3 text-sm">{x}</p>)}</div>}
    {!['/documents', '/activity', '/team'].includes(page) && <MissingPage navigate={navigate} />}
  </main><footer className="target-footer">{V.footer}</footer></div></div>;
}

export function TargetSite({ room, flag, send, secure, onEvidence, path, navigate }: { room: WebRoomId; flag: string; send: Send; secure: boolean; onEvidence: (m: string) => void; path: string; navigate: Nav }) {
  if (room === 'bankcorp') return <Bank send={send} path={path} navigate={navigate} />;
  if (room === 'shopmart') return <Shop send={send} path={path} navigate={navigate} />;
  if (room === 'socialpulse') return <Social send={send} secure={secure} flag={flag} onEvidence={onEvidence} path={path} navigate={navigate} />;
  const custom = getWebRoom(room);
  if (custom?.site) return <GenericTarget name={custom.name} site={custom.site} send={send} />;
  return <Vault send={send} path={path} navigate={navigate} />;
}
