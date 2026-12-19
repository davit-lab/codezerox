import { AlertTriangle, Info, Lightbulb } from "lucide-react";
import type { ReactNode } from "react";
import type { Block } from "@/hacklingo/data/types";

export function Inline({ text }: { text: string }) {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g).filter(Boolean);
  return (
    <>
      {parts.map((p, i) => {
        if (p.startsWith("`") && p.endsWith("`") && p.length > 2)
          return (
            <code key={i} className="rounded-md bg-secondary px-1.5 py-0.5 font-mono text-[0.88em] font-semibold text-primary">
              {p.slice(1, -1)}
            </code>
          );
        if (p.startsWith("**") && p.endsWith("**"))
          return (
            <strong key={i} className="font-black text-foreground">
              {p.slice(2, -2)}
            </strong>
          );
        return <span key={i}>{p}</span>;
      })}
    </>
  );
}

function Callout({ tone, icon, children }: { tone: "tip" | "warn" | "info"; icon: ReactNode; children: ReactNode }) {
  const styles = {
    tip: "border-success bg-success/10",
    warn: "border-warning bg-warning/10",
    info: "border-primary bg-primary/10",
  }[tone];
  const label = { tip: "მინიშნება", warn: "ყურადღება", info: "ინფო" }[tone];
  return (
    <div className={`my-5 flex gap-3 rounded-2xl border-2 p-4 ${styles}`}>
      <div className="mt-0.5 shrink-0">{icon}</div>
      <div>
        <div className="mb-1 text-xs font-black uppercase tracking-widest text-muted-foreground">{label}</div>
        <div className="leading-relaxed">{children}</div>
      </div>
    </div>
  );
}

export function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <div className="text-[1.02rem] leading-[1.75] text-foreground/90">
      {blocks.map((bl, i) => {
        switch (bl.t) {
          case "h":
            return (
              <h3 key={i} className="mb-2 mt-8 text-xl text-foreground">
                {bl.x}
              </h3>
            );
          case "p":
            return (
              <p key={i} className="my-3">
                <Inline text={bl.x} />
              </p>
            );
          case "ul":
            return (
              <ul key={i} className="my-3 space-y-2">
                {bl.items.map((it, j) => (
                  <li key={j} className="flex gap-3">
                    <span className="mt-2.5 h-2 w-2 shrink-0 rounded-full bg-primary" />
                    <span>
                      <Inline text={it} />
                    </span>
                  </li>
                ))}
              </ul>
            );
          case "code":
            return (
              <pre
                key={i}
                className="term-scroll my-4 overflow-x-auto rounded-2xl border-2 border-border bg-terminal p-4 font-mono text-[0.85rem] leading-relaxed text-terminal-foreground"
              >
                {bl.x}
              </pre>
            );
          case "tip":
            return (
              <Callout key={i} tone="tip" icon={<Lightbulb className="h-5 w-5 text-success" />}>
                <Inline text={bl.x} />
              </Callout>
            );
          case "warn":
            return (
              <Callout key={i} tone="warn" icon={<AlertTriangle className="h-5 w-5 text-warning" />}>
                <Inline text={bl.x} />
              </Callout>
            );
          case "info":
            return (
              <Callout key={i} tone="info" icon={<Info className="h-5 w-5 text-primary" />}>
                <Inline text={bl.x} />
              </Callout>
            );
          default:
            return null;
        }
      })}
    </div>
  );
}
