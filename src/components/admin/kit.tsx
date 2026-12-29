import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { stat } from "@/components/data-viz";

/** رقم في سياق عربي: اتجاه ثابت عشان الشرطة والنسبة المئوية ما يتقلبوش. */
export function Num({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span dir="ltr" className={cn("inline-block tabular-nums", className)}>
      {children}
    </span>
  );
}

/**
 * نظام شاشات الإدارة: كثافة عالية، سطور أفقية، وأرقام كبيرة.
 * كل حاجة هنا مقاسة عشان الشاشة تعرض أكبر عدد من السطور من غير ما تزحم.
 */

export function AdminHeader({
  title,
  sub,
  actions,
}: {
  title: string;
  sub?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-2 pb-3">
      <div className="min-w-0">
        <h1 className="text-[19px] font-bold leading-tight text-ink">{title}</h1>
        {sub && <p className="mt-0.5 text-[12px] font-semibold text-muted-foreground">{sub}</p>}
      </div>
      {actions && <div className="flex min-w-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Stat({
  label,
  value,
  icon,
  tone = "bg-primary-soft text-primary-deep",
  hint,
}: {
  label: string;
  value: number | null | undefined;
  icon: ReactNode;
  tone?: string;
  hint?: string;
}) {
  const empty = !value;
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-card px-3 py-2.5">
      <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg", tone)}>{icon}</span>
      <div className="min-w-0">
        <p
          className={cn(
            "leading-none font-extrabold",
            empty ? "text-[24px] text-muted-foreground" : "text-[30px] text-ink",
          )}
        >
          <Num>{stat(value)}</Num>
        </p>
        <p className="mt-1 truncate text-[11px] font-semibold text-muted-foreground">{label}</p>
        {hint && <p className="truncate text-[10.5px] text-muted-foreground/80">{hint}</p>}
      </div>
    </div>
  );
}

export function Panel({
  title,
  action,
  children,
  className,
  bodyClassName,
}: {
  title?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={cn("overflow-hidden rounded-xl border border-border bg-card", className)}>
      {title && (
        <header className="flex items-center justify-between gap-2 border-b border-border/70 px-3.5 py-2.5">
          <h2 className="text-[13px] font-bold text-ink">{title}</h2>
          {action}
        </header>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

export function Row({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "flex min-h-[52px] items-center gap-2.5 border-b border-border/60 px-3.5 py-2 last:border-0",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function IconAction({
  label,
  onClick,
  children,
  tone = "default",
  disabled,
}: {
  label: string;
  onClick?: () => void;
  children: ReactNode;
  tone?: "default" | "danger";
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={cn(
        "grid size-10 shrink-0 place-items-center rounded-lg transition-colors duration-150",
        "active:scale-95 disabled:opacity-40",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        tone === "danger"
          ? "text-muted-foreground hover:bg-destructive/10 hover:text-danger-ink"
          : "text-muted-foreground hover:bg-surface-2 hover:text-ink",
      )}
    >
      {children}
    </button>
  );
}

export function EmptyRow({
  title,
  hint,
  icon,
}: {
  title: string;
  hint?: string;
  icon?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-7 text-center">
      <span className="grid size-9 place-items-center rounded-xl bg-surface-2 text-muted-foreground">
        {icon}
      </span>
      <p className="text-[12.5px] font-bold text-ink">{title}</p>
      {hint && <p className="max-w-[34ch] text-[11.5px] leading-relaxed text-muted-foreground">{hint}</p>}
    </div>
  );
}
