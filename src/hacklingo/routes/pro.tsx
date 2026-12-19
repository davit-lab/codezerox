import { createFileRoute, Link } from '@/hacklingo/router';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Check, Crown, LockKeyhole, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/hacklingo/components/ui/button';
import { academy } from '@/hacklingo/data/academy';
import { DEFAULT_PRO_PRICE_GEL, FREE_PER_SECTION, sectionSize, useAccess } from '@/hacklingo/lib/access';

export const Route = createFileRoute('/pro')({
  head: () => ({ meta: [{ title: 'პაკეტები — ჰაკლინგო' }] }), component: Plans,
});

function Plans() {
  const access = useAccess();
  const [busy, setBusy] = useState(false);
  const price = useQuery({
    queryKey: ['hacklingo-pro-price'],
    queryFn: async () => {
      const { data, error } = await supabase.from('pricing_config').select('amount_gel').eq('key', 'hacklingo_pro').maybeSingle();
      if (error) throw error;
      return data?.amount_gel ? Number(data.amount_gel) : DEFAULT_PRO_PRICE_GEL;
    },
  });
  const amount = price.data ?? DEFAULT_PRO_PRICE_GEL;
  const buy = async () => {
    setBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke('flitt-payment', { body: { action: 'initiate', items: [{ type: 'hacklingo_pro', title: 'ჰაკლინგო Pro — 30 დღე', price: 0 }] } });
      if (error || !data?.payment_url) throw new Error((data as any)?.error || 'გადახდის გვერდი ვერ გაიხსნა. სცადე ხელახლა.');
      (window.top || window).location.href = data.payment_url;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'გადახდის გვერდი ვერ გაიხსნა. სცადე ხელახლა.');
      setBusy(false);
    }
  };
  const full = [
    `${sectionSize('cases')} გამოძიება სრული ანგარიშით`,
    `${sectionSize('theory')} თეორიული გაკვეთილი`,
    `${sectionSize('web')} ვებ-ლაბი და ${sectionSize('labs')} ტერმინალის ლაბი`,
    'ყველა სავარჯიშო და შერეული გამოწვევა',
    `${sectionSize('terms')} ტერმინის სრული ლექსიკონი`,
  ];
  const free = [
    `პირველი ${FREE_PER_SECTION} გამოძიება`,
    `პირველი ${FREE_PER_SECTION} თეორიული გაკვეთილი`,
    `პირველი ${FREE_PER_SECTION} ვებ-ლაბი და ${FREE_PER_SECTION} ტერმინალის ლაბი`,
    `სავარჯიშოების პირველი ${FREE_PER_SECTION} თემა`,
    'პროგრესის შენახვა ანგარიშში',
  ];
  const until = access.expiresAt ? new Date(access.expiresAt).toLocaleDateString('ka-GE') : null;
  return <div className="mx-auto max-w-4xl">
    <header className="mb-8"><p className="mb-2 text-xs font-bold text-primary">{academy.subtitle}</p><h1 className="text-3xl">პაკეტები</h1><p className="mt-3 max-w-2xl text-sm leading-7 text-muted-foreground">დაიწყე უფასოდ და გაეცანი პლატფორმას. სრული პროგრამის გასავლელად აირჩიე Pro პაკეტი — ერთი გადახდა, 30 დღე, ავტომატური ჩამოჭრის გარეშე.</p></header>
    {access.pro && <p role="status" className="card3d mb-6 flex items-center gap-3 p-4 text-sm"><Crown className="size-5 shrink-0 text-warning" />{until ? `Pro პაკეტი აქტიურია ${until}-მდე.` : 'შენთვის ყველა მასალა ღიაა.'}</p>}
    <div className="grid gap-5 md:grid-cols-2">
      <article className="card3d flex flex-col p-6">
        <h2 className="text-xl">უფასო</h2>
        <p className="mt-2 text-3xl font-black">0 ₾</p>
        <p className="mt-1 text-xs text-muted-foreground">გაცნობითი წვდომა</p>
        <ul className="my-6 flex-1 space-y-3 text-sm">{free.map(x => <li key={x} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-success" />{x}</li>)}<li className="flex gap-2 text-muted-foreground"><LockKeyhole className="mt-0.5 size-4 shrink-0" />დანარჩენი მასალა დაბლოკილია</li></ul>
        {!access.signedIn && <Button asChild variant="outline"><a href="/auth" target="_top"><UserPlus />ანგარიშის შექმნა</a></Button>}
      </article>
      <article className="card3d flex flex-col border-primary p-6">
        <h2 className="flex items-center gap-2 text-xl"><Crown className="size-5 text-warning" />Pro</h2>
        <p className="mt-2 text-3xl font-black">{amount} ₾</p>
        <p className="mt-1 text-xs text-muted-foreground">1 თვე · 30 დღე სრული წვდომა</p>
        <ul className="my-6 flex-1 space-y-3 text-sm">{full.map(x => <li key={x} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-success" />{x}</li>)}</ul>
        {access.signedIn
          ? <Button variant="chunky" disabled={busy || price.isLoading} onClick={buy}><Crown />{busy ? 'გადახდის გვერდი იხსნება…' : access.pro && until ? `გახანგრძლივება 30 დღით — ${amount} ₾` : `Pro-ს შეძენა — ${amount} ₾`}</Button>
          : <><Button asChild variant="chunky"><a href="/auth" target="_top"><UserPlus />ანგარიშის შექმნა და შეძენა</a></Button><p className="mt-3 text-center text-xs text-muted-foreground">შესაძენად საჭიროა CodeZero-ს ანგარიში.</p></>}
      </article>
    </div>
    <p className="mt-8 text-xs leading-6 text-muted-foreground">გადახდა ხდება ბარათით, უსაფრთხო გვერდზე. წვდომა გადახდის დადასტურებისთანავე ირთვება. <Link to="/" className="text-primary underline">ჩემს გზაზე დაბრუნება</Link></p>
  </div>;
}
