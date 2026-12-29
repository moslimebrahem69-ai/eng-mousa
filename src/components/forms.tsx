import { useState, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export function Field({
  label,
  children,
  hint,
  required,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
  required?: boolean;
}) {
  return (
    <label className="block min-w-0 space-y-1.5">
      <span className="flex min-w-0 flex-wrap items-center gap-1.5 text-sm font-bold text-ink">
        {label}
        {required && (
          <span className="rounded bg-surface-2 px-1.5 py-0.5 text-[10px] font-bold text-muted-foreground">
            مطلوب
          </span>
        )}
      </span>
      {children}
      {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
    </label>
  );
}

/**
 * Password field with a visibility control.
 * The control is a real button (type=button) so it never submits the form, sits on a
 * 40px hit area inside the field, and announces its state to screen readers.
 */
export function PasswordInput({
  className,
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  const [shown, setShown] = useState(false);
  return (
    <div className="relative">
      <Input
        {...props}
        type={shown ? "text" : "password"}
        className={cn("h-12 rounded-xl border-input bg-card pr-12 text-base", className)}
      />
      <button
        type="button"
        onClick={() => setShown((v) => !v)}
        aria-label={shown ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
        aria-pressed={shown}
        className={cn(
          "absolute right-1 top-1 flex size-10 items-center justify-center rounded-[11px]",
          "transition-[background-color,color,transform] duration-150 ease-out",
          "active:scale-[0.9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          shown
            ? "bg-sun/30 text-ink shadow-[inset_0_0_0_1px_rgba(11,26,34,0.06)]"
            : "bg-surface-2/70 text-muted-foreground hover:bg-surface-2 hover:text-ink",
        )}
      >
        <span className="relative block size-[18px]">
          <Eye
            aria-hidden
            className={cn(
              "absolute inset-0 size-[18px] transition-all duration-200",
              shown ? "scale-50 opacity-0" : "scale-100 opacity-100",
            )}
          />
          <EyeOff
            aria-hidden
            className={cn(
              "absolute inset-0 size-[18px] transition-all duration-200",
              shown ? "scale-100 opacity-100" : "scale-50 opacity-0",
            )}
          />
        </span>
      </button>
    </div>
  );
}

export function NativeSelect({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        "h-11 w-full rounded-xl border border-input bg-card px-3 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
      {...props}
    />
  );
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn("rounded-xl border border-border bg-card p-5 shadow-soft", className)}>
      {children}
    </div>
  );
}

export function errMsg(e: unknown): string {
  if (e instanceof Error) return e.message;
  if (e && typeof e === "object" && "message" in e) return String((e as any).message);
  return "حصل خطأ غير متوقع";
}

