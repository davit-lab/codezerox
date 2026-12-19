import { Star, Lock, Terminal, Trophy } from "lucide-react";

const tips = [
  "ვამზადებთ ლაბორატორიას…",
  "ვამოწმებთ პორტებს…",
  "ვტვირთავთ გაკვეთილს…",
];

export function LoadingScreen({ label }: { label?: string }) {
  const icons = [Star, Terminal, Lock, Trophy];
  return (
    <div className="loading-screen" role="status" aria-live="polite">
      <div className="loading-path" aria-hidden="true">
        {icons.map((Icon, i) => (
          <span key={i} className="loading-node" style={{ animationDelay: `${i * 0.18}s`, marginLeft: `${[0, 56, 16, 72][i]}px` }}>
            <Icon className="h-6 w-6" />
          </span>
        ))}
      </div>
      <div className="loading-bar" aria-hidden="true"><span /></div>
      <p className="loading-label">{label ?? tips[0]}</p>
    </div>
  );
}
