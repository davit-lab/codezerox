import { useState } from 'react';
import { Globe2 } from 'lucide-react';
import { Button } from '@/hacklingo/components/ui/button';
import type { SiteForm, SiteSpec } from '@/hacklingo/data/web-rooms';
import type { LabRequest, LabResponse } from '@/hacklingo/lib/webLabEngine';
import { ResponseError, TargetFlag } from './TargetChrome';

/** Turns a filled-in form into the request the page would send. */
export function formRequest(form: SiteForm, values: Record<string, string>): LabRequest {
  const value = (name: string) => values[name] ?? form.fields.find(field => field.name === name)?.value ?? '';
  if (form.method === 'GET') return { method: 'GET', path: form.path.replace(/\{(\w+)\}/g, (_, name: string) => encodeURIComponent(value(name))), body: {} };
  return { method: 'POST', path: form.path, body: Object.fromEntries(form.fields.map(field => [field.name, value(field.name)])) };
}

function FormCard({ form, send }: { form: SiteForm; send: (req: LabRequest) => LabResponse }) {
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(form.fields.map(field => [field.name, field.value])));
  const [response, setResponse] = useState<LabResponse | null>(null);
  return <form className="target-panel space-y-4 p-5" onSubmit={event => { event.preventDefault(); setResponse(send(formRequest(form, values))); }}>
    <div><h3>{form.title}</h3><p className="mt-1 text-xs leading-5 text-muted-foreground">{form.note}</p></div>
    {form.fields.map(field => <label key={field.name} className="block text-xs font-semibold">{field.label}<input className="target-input mt-1.5 font-mono" type={field.type ?? 'text'} value={values[field.name] ?? ''} onChange={event => setValues(current => ({ ...current, [field.name]: event.target.value }))} autoComplete="off" spellCheck={false} /></label>)}
    <Button variant="target" type="submit">{form.submit}</Button>
    <ResponseError response={response} />
    {response && response.status < 400 && <div className="rounded-md border border-border bg-muted p-3"><p className="text-[11px] font-semibold text-muted-foreground">საიტის პასუხი · {response.status}</p><dl className="mt-2 space-y-1 text-xs">{Object.entries(response.data).filter(([key]) => key !== 'flag').map(([key, item]) => <div key={key} className="flex gap-2"><dt className="shrink-0 font-mono text-muted-foreground">{key}</dt><dd className="min-w-0 break-all font-semibold">{String(item)}</dd></div>)}</dl><TargetFlag data={response.data} /></div>}
  </form>;
}

export function GenericTarget({ name, site, send }: { name: string; site: SiteSpec; send: (req: LabRequest) => LabResponse }) {
  return <div className="target-site" style={{ ['--primary' as string]: `oklch(0.47 0.13 ${site.hue})`, ['--accent' as string]: `oklch(0.95 0.025 ${site.hue})` }}>
    <header className="target-header"><div className="flex min-w-0 items-center gap-2.5"><div className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-primary text-primary-foreground"><Globe2 className="h-5 w-5" /></div><div className="min-w-0"><h2 className="font-sans text-xl">{name}</h2><p className="truncate text-[10px] text-muted-foreground">{site.tagline}</p></div></div></header>
    <main className="p-4 sm:p-7"><h1 className="text-2xl">{site.heading}</h1><p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">{site.intro}</p><div className="mt-6 grid max-w-xl gap-5">{site.forms.map(form => <FormCard key={form.id} form={form} send={send} />)}</div></main>
    <footer className="target-footer">{site.footer}</footer>
  </div>;
}
