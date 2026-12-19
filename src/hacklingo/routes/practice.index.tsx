import { createFileRoute, Link } from "@/hacklingo/router";
import { Flag, Server } from "lucide-react";
import { labs } from "@/hacklingo/data/labs";
import { useProgress } from "@/hacklingo/lib/progress";
import { useAccess } from "@/hacklingo/lib/access";
import { ProChip } from "@/hacklingo/components/Paywall";

export const Route = createFileRoute("/practice/")({
  head: () => ({
    meta: [
      { title: "პრაქტიკა — ლაბები | ჰაკლინგო" },
      { name: "description", content: "რეალისტური ვირტუალური მანქანები ტერმინალში: nmap, FTP, SSH, SQL injection, LFI, privilege escalation და ლოგების ანალიზი." },
      { property: "og:title", content: "პრაქტიკა — ლაბები | ჰაკლინგო" },
      { property: "og:description", content: "გატეხე ვირტუალური მანქანები და მოიპოვე flag-ები." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Practice,
});

const diffStyle: Record<string, string> = {
  "მარტივი": "bg-success/20 text-success",
  "საშუალო": "bg-warning/20 text-warning",
  "რთული": "bg-destructive/20 text-destructive",
};

function Practice() {
  const p = useProgress(); const access = useAccess();
  return (
    <div>
      <h1 className="mb-1 text-3xl">პრაქტიკა</h1>
      <p className="mb-2 text-muted-foreground">
        აირჩიე მანქანა, გახსენი ტერმინალი და იმოქმედე ისე, როგორც რეალურ პენტესტზე. ყველა ბრძანება ვირტუალურ სამიზნეზე სრულდება.
      </p>
      <Link to="/web" className="card3d mb-6 block p-4 text-sm"><span className="font-black text-primary">ვებ-ლაბები</span> — მოქმედი სასწავლო საიტები: SQL Injection, IDOR, XSS და Path Traversal.</Link>
      <p className="mb-6 text-sm text-muted-foreground">
        სასწავლო ბრძანებების გასააზრებლად ჯერ ნახე <Link to="/theory" className="font-black text-primary underline">თეორია</Link>.
      </p>

      <div className="grid gap-4 sm:grid-cols-2">
        {labs.map((l) => {
          const solved = l.tasks.filter((t) => p.tasks.includes(`${l.id}:${t.id}`)).length;
          const pct = (solved / l.tasks.length) * 100;
          const open = access.canOpen("labs", l.id);
          return (
            <Link key={l.id} to={open ? "/practice/$labId" : "/pro"} params={{ labId: l.id }} className={`card3d flex flex-col p-5 ${open ? "" : "opacity-70"}`}>
              <div className="mb-3 flex items-center justify-between">
                <span className="flex items-center gap-2 font-mono text-xs font-extrabold text-muted-foreground">
                  <Server className="h-4 w-4" /> {l.ip}
                </span>
                {open ? <span className={`rounded-full px-3 py-1 text-xs font-black ${diffStyle[l.difficulty]}`}>{l.difficulty}</span> : <ProChip />}
              </div>
              <h2 className="font-mono text-2xl text-primary">{l.title}</h2>
              <p className="mt-0.5 text-xs font-black uppercase tracking-wider text-muted-foreground">{l.kind}</p>
              <p className="mt-3 flex-1 text-sm leading-relaxed text-foreground/85">{open ? l.story : "ეს ლაბი Pro პაკეტით იხსნება."}</p>
              <div className="mt-4 flex items-center gap-3">
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-secondary">
                  <div className="h-full rounded-full bg-success transition-all" style={{ width: `${pct}%` }} />
                </div>
                <span className="flex items-center gap-1 text-sm font-black text-muted-foreground">
                  <Flag className="h-4 w-4" /> {solved}/{l.tasks.length}
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
