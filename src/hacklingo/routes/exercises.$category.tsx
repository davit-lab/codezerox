import { createFileRoute, Link, notFound } from "@/hacklingo/router";
import { Check, Heart, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Mascot } from "@/hacklingo/components/Mascot";
import { exerciseCats, questions } from "@/hacklingo/data/exercises";
import type { Question } from "@/hacklingo/data/types";
import { normalizeAnswer } from "@/hacklingo/lib/labEngine";
import { saveQuiz } from "@/hacklingo/lib/progress";

export const Route = createFileRoute("/exercises/$category")({
  loader: ({ params }) => {
    if (params.category === "mix") return { title: "შერეული გამოწვევა" };
    const c = exerciseCats.find((x) => x.id === params.category);
    if (!c) throw notFound();
    return { title: c.title };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `${loaderData?.title ?? "სავარჯიშო"} — სავარჯიშო | ჰაკლინგო` },
      { name: "description", content: `ივარჯიშე თემაზე „${loaderData?.title ?? ""}“: კითხვები ქართულად, სიცოცხლეებითა და XP-ით.` },
      { property: "og:title", content: `${loaderData?.title ?? "სავარჯიშო"} — ჰაკლინგო` },
      { property: "og:description", content: "ჰაკინგის ტესტი ქართულად." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Quiz,
  notFoundComponent: () => (
    <div className="card3d p-8 text-center">
      <h1 className="text-2xl">თემა ვერ მოიძებნა</h1>
      <Link to="/exercises" className="btn3d btn-primary mt-4">უკან</Link>
    </div>
  ),
});

function shuffle<T>(a: T[]): T[] {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j]!, r[i]!];
  }
  return r;
}

interface Item {
  q: Question;
  opts: { text: string; ok: boolean }[];
}

function build(category: string): Item[] {
  const pool = category === "mix" ? shuffle(questions).slice(0, 12) : shuffle(questions.filter((q) => q.cat === category));
  return pool.map((q) => ({
    q,
    opts: q.type === "choice" ? shuffle((q.options ?? []).map((text, i) => ({ text, ok: i === q.answer }))) : [],
  }));
}

function Quiz() {
  const { category } = Route.useParams();
  const [items, setItems] = useState<Item[] | null>(null);
  const [i, setI] = useState(0);
  const [hearts, setHearts] = useState(3);
  const [correct, setCorrect] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [text, setText] = useState("");
  const [result, setResult] = useState<null | boolean>(null);
  const [finished, setFinished] = useState(false);
  const saved = useRef(false);

  useEffect(() => {
    setItems(build(category));
  }, [category]);

  const cur = items?.[i];
  const total = items?.length ?? 0;

  const restart = () => {
    setItems(build(category));
    setI(0);
    setHearts(3);
    setCorrect(0);
    setPicked(null);
    setText("");
    setResult(null);
    setFinished(false);
    saved.current = false;
  };

  const earned = useMemo(() => correct * 5 + (hearts === 3 && finished && correct === total ? 20 : 0), [correct, hearts, finished, total]);
  const pct = total ? Math.round((correct / total) * 100) : 0;
  const dead = finished && hearts <= 0;

  useEffect(() => {
    if ((finished || dead) && !saved.current && total) {
      saved.current = true;
      saveQuiz(category, pct, earned);
    }
  }, [finished, dead, category, pct, earned, total]);

  if (!items || !cur) {
    return <div className="py-20 text-center text-muted-foreground">იტვირთება…</div>;
  }

  const check = () => {
    let ok = false;
    if (cur.q.type === "choice") ok = picked !== null && !!cur.opts[picked]?.ok;
    else ok = (cur.q.answer as string[]).some((a) => normalizeAnswer(a) === normalizeAnswer(text));
    setResult(ok);
    if (ok) setCorrect((c) => c + 1);
    else setHearts((h) => h - 1);
  };

  const next = () => {
    if (hearts <= 0 || i + 1 >= total) {
      setFinished(true);
      return;
    }
    setI(i + 1);
    setPicked(null);
    setText("");
    setResult(null);
  };

  if (finished || dead) {
    return (
      <div className="mx-auto max-w-md py-8 text-center">
        <Mascot size={150} mood={dead ? "sad" : "wow"} className="anim-pop mx-auto" />
        <h1 className="mt-4 text-3xl">{dead ? "სიცოცხლეები ამოიწურა" : "გამოწვევა დასრულებულია!"}</h1>
        <p className="mt-2 text-muted-foreground">
          სწორი პასუხი: {correct} / {total} ({pct}%)
        </p>
        <div className="mt-4 inline-block rounded-2xl border-2 border-primary bg-primary/15 px-6 py-3 text-2xl font-black text-primary">+{earned} XP</div>
        <div className="mt-8 grid gap-3">
          <button onClick={restart} className="btn3d btn-primary btn-block">თავიდან ცდა</button>
          <Link to="/exercises" className="btn3d btn-block">თემებზე დაბრუნება</Link>
        </div>
      </div>
    );
  }

  const canCheck = cur.q.type === "choice" ? picked !== null : text.trim().length > 0;

  return (
    <div className="mx-auto max-w-2xl pb-40">
      <div className="mb-8 flex items-center gap-4">
        <Link to="/exercises" aria-label="გასვლა" className="text-muted-foreground hover:text-foreground">
          <X className="h-7 w-7" />
        </Link>
        <div className="h-4 flex-1 overflow-hidden rounded-full bg-secondary">
          <div className="h-full rounded-full bg-success transition-all duration-300" style={{ width: `${(i / total) * 100}%` }} />
        </div>
        <div className="flex items-center gap-1 font-black text-destructive">
          <Heart className="h-6 w-6 fill-destructive" /> {hearts}
        </div>
      </div>

      <h1 className="mb-6 text-2xl leading-snug">{cur.q.q}</h1>

      {cur.q.type === "choice" ? (
        <div className="grid gap-3">
          {cur.opts.map((o, k) => {
            const sel = picked === k;
            const show = result !== null;
            let cls = "border-border";
            if (sel && !show) cls = "border-primary bg-primary/15";
            if (show && o.ok) cls = "border-success bg-success/15";
            if (show && sel && !o.ok) cls = "border-destructive bg-destructive/15 anim-shake";
            return (
              <button
                key={k}
                disabled={show}
                onClick={() => setPicked(k)}
                className={`card3d flex items-center gap-4 border-2 p-4 text-left ${cls}`}
              >
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border-2 border-border text-sm font-black">{k + 1}</span>
                <span className="font-bold">{o.text}</span>
              </button>
            );
          })}
        </div>
      ) : (
        <input
          autoFocus
          value={text}
          disabled={result !== null}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && result === null && canCheck && check()}
          placeholder="ჩაწერე პასუხი..."
          className={`w-full rounded-2xl border-2 bg-terminal p-4 font-mono text-lg font-bold text-terminal-foreground outline-none focus:border-primary ${result === false ? "border-destructive" : result ? "border-success" : "border-border"}`}
          aria-label="პასუხი"
        />
      )}

      {/* bottom bar */}
      <div
        className={`fixed inset-x-0 bottom-16 z-20 border-t-2 p-4 lg:bottom-0 lg:left-64 lg:pb-6 ${result === null ? "border-border bg-sidebar" : result ? "border-success bg-success/20 backdrop-blur-lg" : "border-destructive bg-destructive/20 backdrop-blur-lg"}`}
      >
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-4">
          {result === null ? (
            <>
              <span />
              <button disabled={!canCheck} onClick={check} className="btn3d btn-primary w-full sm:w-auto sm:min-w-48">შემოწმება</button>
            </>
          ) : (
            <>
              <div className="anim-slideup flex items-start gap-3">
                <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${result ? "bg-success text-background" : "bg-destructive text-destructive-foreground"}`}>
                  {result ? <Check className="h-6 w-6" strokeWidth={4} /> : <X className="h-6 w-6" strokeWidth={4} />}
                </span>
                <div>
                  <div className={`font-black ${result ? "text-success" : "text-destructive"}`}>{result ? "სწორია!" : "არასწორია"}</div>
                  <div className="text-sm text-foreground/90">
                    {!result && cur.q.type === "type" && <span className="font-mono font-bold">სწორი: {(cur.q.answer as string[])[0]} — </span>}
                    {cur.q.explain}
                  </div>
                </div>
              </div>
              <button onClick={next} className={`btn3d shrink-0 ${result ? "btn-green" : "btn-red"}`}>
                {i + 1 >= total ? "დასრულება" : "გაგრძელება"}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
