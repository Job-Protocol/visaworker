/**
 * Shared section eyebrow used across the landing page and its sub-pages
 * (rule + small caps label) so every marketing surface reads the same.
 */
export function SectionTag({
  num,
  children,
  color,
  onDark,
}: {
  num?: string;
  children: React.ReactNode;
  color: "crimson" | "navy" | "gold";
  onDark?: boolean;
}) {
  const colorClass =
    color === "crimson" ? "text-crimson" : color === "navy" ? "text-navy" : "text-gold";
  const lineColor =
    color === "crimson" ? "bg-crimson" : color === "navy" ? "bg-navy" : "bg-gold";
  return (
    <div
      className={`flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.28em] ${colorClass}`}
    >
      <span className={`h-px w-8 ${lineColor}`} />
      {num && <span>{num}</span>}
      <span className={`opacity-60 ${onDark ? "text-paper/60" : "text-ink/60"}`}>
        {num ? "· " : ""}
        {children}
      </span>
    </div>
  );
}
