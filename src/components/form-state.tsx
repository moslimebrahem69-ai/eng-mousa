import { TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";
import { toArabicDigits } from "@/components/data-viz";

/** زر الإرسال: بيعرض حالة الشغل بدل ما يسيب المستخدم يدوس تاني ويبعت مرتين. */
export function SubmitButton({
  pending,
  pendingLabel = "بيتحفظ…",
  children,
  className,
  ...rest
}: {
  pending?: boolean | undefined;
  pendingLabel?: string | undefined;
  children: ReactNode;
  className?: string | undefined;
} & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "children">) {
  return (
    <button
      {...rest}
      type={rest.type ?? "submit"}
      disabled={pending || rest.disabled}
      aria-busy={pending || undefined}
      className={cn(
        "relative inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-[14px] font-bold text-primary-foreground shadow-lift",
        "transition-[translate,box-shadow,opacity] duration-150 ease-out",
        "hover:brightness-[1.03] active:translate-y-px disabled:pointer-events-none disabled:opacity-80",
        className,
      )}
    >
      {pending && (
        <span
          className="size-4 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent"
          aria-hidden
        />
      )}
      <span className={pending ? "opacity-90" : undefined}>{pending ? pendingLabel : children}</span>
    </button>
  );
}

/** رسالة خطأ جوه الديالوج: بتقول ايه اللي فشل و ايه اللي يعمله، مش "حصل خطأ". */
export function FormError({
  title,
  hint,
  code,
  onRetry,
}: {
  title: string;
  hint?: string | undefined;
  code?: string | undefined;
  onRetry?: (() => void) | undefined;
}) {
  return (
    <div
      role="alert"
      className="animate-rise rounded-xl border border-destructive/30 bg-destructive/6 p-3 text-start"
    >
      <p className="flex items-start gap-2 text-[13px] font-bold text-destructive">
        <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
        <span>{title}</span>
      </p>
      {hint && <p className="mt-1 ps-6 text-[12px] font-semibold leading-relaxed text-navy/75">{hint}</p>}
      <div className="mt-2 flex items-center gap-3 ps-6">
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="text-[12px] font-bold text-primary underline decoration-primary/40 underline-offset-4"
          >
            جرّب تاني
          </button>
        )}
        {code && (
          <span className="text-[10.5px] font-bold text-muted-foreground">كود: {toArabicDigits(code)}</span>
        )}
      </div>
    </div>
  );
}
