import { Link } from "@tanstack/react-router";
import { Loader2, Inbox, RefreshCw, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Logo({ light = false, className }: { light?: boolean; className?: string }) {
  return (
    <Link
      to="/"
      className={cn("flex items-center gap-2.5", className)}
      aria-label="Eng Mousa الرئيسية"
    >
      <span className="grid size-10 place-items-center overflow-hidden rounded-lg border border-border bg-card">
        <img src="/logo.png" alt="Eng Mousa Logo" className="size-full object-cover" />
      </span>
      <span className="leading-tight">
        <span
          className={cn("block text-base font-black", light ? "text-navy-foreground" : "text-navy")}
          dir="ltr"
        >
          Eng Mousa
        </span>
        <span
          className={cn(
            "block text-[11px] font-semibold",
            light ? "text-navy-foreground/70" : "text-muted-foreground",
          )}
        >
          م. موسى بخيت
        </span>
      </span>
    </Link>
  );
}

export function Loading({ label = "جاري التحميل..." }: { label?: string }) {
  return (
    <div
      className="flex flex-col items-center justify-center gap-3 py-16 text-muted-foreground"
      role="status"
    >
      <Loader2 className="size-7 animate-spin text-primary" />
      <span className="text-sm font-semibold">{label}</span>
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
      className="flex flex-col items-center rounded-xl border border-dashed border-destructive/40 bg-card px-6 py-10 text-center"
      role="alert"
    >
      <div className="mb-4 grid size-12 place-items-center rounded-lg bg-destructive/10 text-destructive">
        <TriangleAlert className="size-6" />
      </div>
      <h3 className="text-lg font-bold text-navy">{title}</h3>
      {hint && <p className="mt-1 max-w-sm text-sm text-muted-foreground">{hint}</p>}
      {onRetry && (
        <Button variant="outline" className="mt-5" onClick={onRetry}>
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
    <div className="flex flex-col items-center rounded-xl border border-dashed border-border bg-card px-6 py-10 text-center">
      <div className="mb-4 grid size-12 place-items-center rounded-lg bg-accent text-primary">
        {icon ?? <Inbox className="size-6" />}
      </div>
      <h3 className="text-lg font-bold text-navy">{title}</h3>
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
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3 animate-rise">
      <div>
        <h1 className="text-2xl font-black text-navy md:text-[2rem]">{title}</h1>
        {sub && <p className="mt-1 text-muted-foreground">{sub}</p>}
      </div>
      {action}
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
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold",
        on ? "bg-success/15 text-success" : "bg-muted text-muted-foreground",
      )}
    >
      {on ? onLabel : offLabel}
    </span>
  );
}

