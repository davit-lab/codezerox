export function Mascot({ size = 120, mood = "happy", className = "" }: { size?: number; mood?: "happy" | "sad" | "wow"; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" className={className} role="img" aria-label="ჰაკი — საიტის პერსონაჟი">
      {/* hood */}
      <path d="M60 8C30 8 12 32 12 62c0 30 20 50 48 50s48-20 48-50C108 32 90 8 60 8z" fill="var(--primary)" />
      <path d="M60 8C30 8 12 32 12 62c0 30 20 50 48 50s48-20 48-50C108 32 90 8 60 8z" fill="none" stroke="var(--primary-edge)" strokeWidth="6" />
      {/* face */}
      <ellipse cx="60" cy="64" rx="34" ry="30" fill="var(--terminal)" />
      {/* eyes */}
      {mood === "sad" ? (
        <>
          <path d="M40 60l14 4M80 60l-14 4" stroke="var(--terminal-foreground)" strokeWidth="5" strokeLinecap="round" />
          <path d="M46 84q14-8 28 0" stroke="var(--terminal-foreground)" strokeWidth="4" fill="none" strokeLinecap="round" />
        </>
      ) : (
        <>
          <rect x="38" y="52" width="12" height={mood === "wow" ? 22 : 16} rx="6" fill="var(--terminal-foreground)" />
          <rect x="70" y="52" width="12" height={mood === "wow" ? 22 : 16} rx="6" fill="var(--terminal-foreground)" />
          {mood === "wow" ? (
            <ellipse cx="60" cy="86" rx="7" ry="8" fill="var(--terminal-foreground)" />
          ) : (
            <path d="M46 80q14 10 28 0" stroke="var(--terminal-foreground)" strokeWidth="4" fill="none" strokeLinecap="round" />
          )}
        </>
      )}
      {/* terminal prompt on forehead */}
      <text x="60" y="34" textAnchor="middle" fontSize="16" fontWeight="900" fill="var(--primary-foreground)" fontFamily="JetBrains Mono, monospace">
        {">_"}
      </text>
    </svg>
  );
}
