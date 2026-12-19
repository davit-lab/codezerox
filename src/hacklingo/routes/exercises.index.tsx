import { createFileRoute, Link } from "@/hacklingo/router";
import { Shuffle, Star } from "lucide-react";
import { exerciseCats, questions } from "@/hacklingo/data/exercises";
import { useProgress } from "@/hacklingo/lib/progress";
import { useAccess } from "@/hacklingo/lib/access";
import { ProChip } from "@/hacklingo/components/Paywall";

export const Route = createFileRoute("/exercises/")({
  head: () => ({
    meta: [
      { title: "სავარჯიშოები — ჰაკლინგო" },
      { name: "description", content: `${questions.length} ქართული კითხვა Linux-ზე, ქსელებზე, ვებ-უსაფრთხოებაზე და კრიპტოგრაფიაზე — სიცოცხლეებითა და XP-ით.` },
      { property: "og:title", content: "სავარჯიშოები — ჰაკლინგო" },
      { property: "og:description", content: "ივარჯიშე ტესტებით და შეაგროვე XP." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Exercises,
});

function Exercises() {
  const p = useProgress(); const access = useAccess();
  return (
    <div>
      <h1 className="mb-1 text-3xl">სავარჯიშოები</h1>
      <p className="mb-6 text-muted-foreground">გაქვს 3 სიცოცხლე: ყოველი შეცდომა ერთ გულს გაკლებს. ეცადე, საუკეთესო შედეგი აჩვენო.</p>

      <Link to={access.pro ? "/exercises/$category" : "/pro"} params={{ category: "mix" }} className="card3d mb-6 flex items-center gap-4 border-primary p-5">
        <div className="grid h-14 w-14 place-items-center rounded-2xl bg-primary text-primary-foreground">
          <Shuffle className="h-7 w-7" />
        </div>
        <div>
          <div className="text-xl font-black">შერეული გამოწვევა</div>
          <div className="text-sm text-muted-foreground">12 შემთხვევითი კითხვა ყველა თემიდან</div>
        </div>
        {!access.pro && <span className="ml-auto"><ProChip /></span>}
      </Link>

      <div className="grid gap-4 sm:grid-cols-2">
        {exerciseCats.map((c) => {
          const count = questions.filter((q) => q.cat === c.id).length;
          const best = p.quiz[c.id] ?? 0;
          const open = access.canOpen("exercises", c.id);
          return (
            <Link key={c.id} to={open ? "/exercises/$category" : "/pro"} params={{ category: c.id }} className={`card3d p-5 ${open ? "" : "opacity-70"}`}>
              <div className="flex items-center justify-between">
                <div className="text-xl font-black">{c.title}</div>
                {open ? <div className="flex gap-0.5">
                  {[30, 60, 90].map((t) => (
                    <Star key={t} className={`h-5 w-5 ${best >= t ? "fill-warning text-warning" : "text-border"}`} />
                  ))}
                </div> : <ProChip />}
              </div>
              <div className="mt-1 text-sm text-muted-foreground">{count} კითხვა · საუკეთესო: {best}%</div>
              <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-secondary">
                <div className="h-full rounded-full bg-warning" style={{ width: `${best}%` }} />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
