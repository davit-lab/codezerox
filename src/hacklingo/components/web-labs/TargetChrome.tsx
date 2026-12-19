import { Building2, FolderOpen, MessageCircle, ShoppingBag, Terminal } from 'lucide-react';
import { Button } from '@/hacklingo/components/ui/button';
import { targetContent } from '@/hacklingo/data/target-sites';
import type { WebRoomId } from '@/hacklingo/data/web-rooms';
import type { LabResponse } from '@/hacklingo/lib/webLabEngine';

const brands: Partial<Record<WebRoomId, { name: string; icon: typeof Building2; subtitle: string }>> = {
  bankcorp: { name: 'BankCorp', icon: Building2, subtitle: targetContent.bank.subtitle },
  shopmart: { name: 'ShopMart', icon: ShoppingBag, subtitle: targetContent.shop.category },
  socialpulse: { name: 'SocialPulse', icon: MessageCircle, subtitle: targetContent.social.subtitle },
  vaultdesk: { name: 'VaultDesk', icon: FolderOpen, subtitle: targetContent.vault.workspace },
  netdiag: { name: 'NetDiagnostic', icon: Terminal, subtitle: 'ქსელის დიაგნოსტიკის პანელი' },
};

export function TargetBrand({ room }: { room: WebRoomId }) {
  const brand = brands[room]!;
  return <div className="flex min-w-0 items-center gap-2.5"><div className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-primary text-primary-foreground"><brand.icon className="h-5 w-5" /></div><div className="min-w-0"><h2 className="font-sans text-xl">{brand.name}</h2><p className="truncate text-[10px] text-muted-foreground">{brand.subtitle}</p></div></div>;
}

export function TargetNav({ items, path, navigate }: { items: { label: string; path: string }[]; path: string; navigate: (path: string) => void }) {
  return <nav className="target-nav">{items.map(item => <Button key={item.path} variant="targetNav" size="sm" aria-pressed={path === item.path} onClick={() => navigate(item.path)}>{item.label}</Button>)}</nav>;
}

export function ResponseError({ response }: { response: LabResponse | null }) {
  if (!response || response.status < 400) return null;
  return <div role="alert" className="mt-3 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive"><span className="font-mono">{response.status}</span> · {String(response.data['error'])}{typeof response.data['query'] === 'string' && <pre className="mt-2 whitespace-pre-wrap break-words font-mono text-[10px]">{String(response.data['query'])}</pre>}</div>;
}

export function TargetFlag({ data }: { data: Record<string, unknown> }) {
  return typeof data['flag'] === 'string' ? <pre className="mt-3 whitespace-pre-wrap break-all rounded-md border border-success/30 bg-success/5 p-3 font-mono text-xs text-success">{data['flag']}</pre> : null;
}

export function MissingPage({ navigate }: { navigate: (path: string) => void }) {
  return <div className="p-12 text-center"><p className="font-mono text-4xl text-muted-foreground">404</p><h3 className="my-4">{targetContent.common.notFound}</h3><Button variant="target" onClick={() => navigate('/')}>{targetContent.common.home}</Button></div>;
}