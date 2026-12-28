import { motion } from "motion/react";

export function PageHead({ title, text, action }: { title: string; text?: string; action?: React.ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 pb-7">
      <div className="grid gap-1.5">
        <motion.h1
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="display text-[34px] leading-tight font-semibold sm:text-[40px]"
        >
          {title}
        </motion.h1>
        {text && <p className="max-w-[60ch] text-[15px] text-mute">{text}</p>}
      </div>
      {action}
    </header>
  );
}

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
