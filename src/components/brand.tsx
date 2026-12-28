import { Link } from "@tanstack/react-router";
import { Inbox, RefreshCw, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useId, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { toArabicDigits } from "@/components/data-viz";

/**
 * Brand mark: an "EM" monogram (Eng Mousa) drawn on a grid, squared strokes, no
 * ornament. Reads at 16px and works on light and dark surfaces.
 */
export function Mark({ className, mono = false }: { className?: string; mono?: boolean }) {
  const gid = `em-mark-${useId().replace(/:/g, "")}`;
  return (
    <svg viewBox="0 0 40 40" className={cn("size-10", className)} role="img" aria-label="Eng Mousa">
      {!mono && (
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="0.35" y2="1">
            <stop offset="0%" stopColor="#17323d" />
            <stop offset="100%" stopColor="#0f1d25" />
          </linearGradient>
        </defs>
      )}
      {!mono && <rect width="40" height="40" rx="11" fill={`url(#${gid})`} />}
      <g
        fill="none"
        stroke="currentColor"
        strokeWidth="3.1"
        strokeLinecap="square"
        strokeLinejoin="miter"
        className={mono ? undefined : "text-white"}
      >
        <path d="M10.2 28.6V11.4h7.1" />
        <path d="M10.2 20h5.4" />
        <path d="M10.2 28.6h7.1" />
        <path d="M21.4 28.6V11.4l4.6 6.1 4.6-6.1v17.2" />
      </g>
    </svg>
  );
}

export function Logo({ light = false, className }: { light?: boolean; className?: string }) {
  return (
    <Link
      to="/"
      className={cn("group flex items-center gap-2.5", className)}
      aria-label="Eng Mousa — الرئيسية"
    >
      <Mark className="size-9 transition-transform duration-300 group-hover:-rotate-3 md:size-10" />
      <span className="leading-tight">
        <span
          className={cn(
            "logo-word block text-[15px] font-bold tracking-tight md:text-base",
            light ? "text-navy-foreground" : "text-ink",
          )}
          dir="ltr"
        >
          Eng Mousa
        </span>
        <span
          className={cn(
            "logo-sub block text-[11px] font-semibold",
            light ? "text-navy-foreground/65" : "text-muted-foreground",
          )}
        >
          م. موسى بخيت
        </span>
      </span>
    </Link>
  );
}

/** App-like loading state: a skeleton that mirrors real content instead of a spinner. */
export function Loading({ label = "جاري التحميل..." }: { label?: string }) {
  return (
    <div className="space-y-4" role="status" aria-label={label}>
      <div className="h-28 w-full animate-shimmer rounded-2xl" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-24 animate-shimmer rounded-2xl" />
        ))}
      </div>
      <div className="h-44 w-full animate-shimmer rounded-2xl" />
      <div className="h-32 w-full animate-shimmer rounded-2xl" />
      <span className="sr-only">{label}</span>
    </div>
  );
}

export function ErrorState({
  title = "الصفحة ما اتحملتش",
  hint = "اتأكد من اتصال الإنترنت وجرّب تاني.",
  onRetry,
  children,
}: {
  title?: string;
  hint?: string;
  onRetry?: () => void;
  children?: ReactNode;
}) {
  return (
    <div
      className="flex flex-col items-center rounded-2xl border border-destructive/25 bg-card px-6 py-10 text-center shadow-soft"
      role="alert"
    >
      <div className="mb-4 grid size-12 place-items-center rounded-2xl bg-destructive/10 text-destructive">
        <TriangleAlert className="size-6" />
      </div>
      <h3 className="text-lg font-bold text-ink">{title}</h3>
      {hint && <p className="mt-1 max-w-sm text-sm text-muted-foreground">{hint}</p>}
      {onRetry && (
        <Button variant="outline" className="mt-5 rounded-xl" onClick={onRetry}>
          <RefreshCw /> حاول تاني
        </Button>
      )}
      {children && <div className="mt-5">{children}</div>}
    </div>
  );
}

export function Empty({
  title,
  hint,
  icon,
  children,
}: {
  title: string;
  hint?: string;
  icon?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-card/70 px-6 py-10 text-center">
      <div className="mb-4 grid size-12 place-items-center rounded-2xl bg-primary-soft text-primary">
        {icon ?? <Inbox className="size-6" />}
      </div>
      <h3 className="text-lg font-bold text-ink">{title}</h3>
      {hint && <p className="mt-1 max-w-sm text-sm text-muted-foreground">{hint}</p>}
      {children && <div className="mt-5">{children}</div>}
    </div>
  );
}

export function PageTitle({
  title,
  sub,
  action,
}: {
  title: string;
  sub?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-4 animate-rise">
      <section className="relative overflow-hidden rounded-[26px] bg-hero p-5 text-navy-foreground shadow-float">
        <div className="pointer-events-none absolute inset-0 grid-lines text-navy-foreground opacity-[0.06]" aria-hidden />
        <div className="relative">
          <h1 className="text-[22px] font-bold leading-tight text-navy-foreground md:text-[26px]">
            {title}
          </h1>
          {sub && (
            <p className="mt-1 text-[12.5px] font-semibold text-navy-foreground/70">
              {toArabicDigits(sub)}
            </p>
          )}
        </div>
      </section>
      {action && <div className="mt-2.5 flex flex-wrap items-center justify-end gap-2">{action}</div>}
    </div>
  );
}

export function StatusPill({
  on,
  onLabel = "منشور",
  offLabel = "مسودة",
}: {
  on: boolean;
  onLabel?: string;
  offLabel?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold",
        on ? "bg-success/12 text-success-ink" : "bg-muted text-muted-foreground",
      )}
    >
      <span
        className={cn("size-1.5 rounded-full", on ? "bg-success" : "bg-muted-foreground/60")}
        aria-hidden
      />
      {on ? onLabel : offLabel}
    </span>
  );
}
