export function Section({
  title,
  action,
  children,
  className = "",
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`grid content-start gap-3.5 ${className}`}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-[15px] font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Chip({ children, tone = "plain" }: { children: React.ReactNode; tone?: "plain" | "accent" | "live" | "burn" }) {
  const t = {
    plain: "bg-fill text-mute",
    accent: "bg-accent-soft text-accent-ink",
    live: "bg-live-soft text-live",
    burn: "bg-burn-soft text-burn",
  }[tone];
  return (
    <span className={`inline-flex h-6 items-center gap-1 rounded-full px-2.5 text-[12px] font-medium whitespace-nowrap ${t}`}>
      {children}
    </span>
  );
}
