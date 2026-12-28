import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { applyTheme, currentTheme, setTheme, watchSystemTheme, type Theme } from "@/lib/theme";

/**
 * Light/dark switch. Reads the theme the pre-hydration script already applied,
 * so it never disagrees with the page on first paint.
 */
export function ThemeToggle({
  className,
  tone = "plain",
  label = true,
}: {
  className?: string;
  /** "plain" for normal surfaces, "onDark" for the navy brand panels and headers. */
  tone?: "plain" | "onDark";
  label?: boolean;
}) {
  const [theme, setLocal] = useState<Theme>("light");

  useEffect(() => {
    setLocal(currentTheme());
    return watchSystemTheme();
  }, []);

  const flip = () => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    setTheme(next);
    setLocal(next);
    applyTheme(next);
  };

  const dark = theme === "dark";
  return (
    <button
      type="button"
      onClick={flip}
      aria-label={dark ? "الوضع النهاري" : "الوضع الليلي"}
      aria-pressed={dark}
      title={dark ? "الوضع النهاري" : "الوضع الليلي"}
      className={cn(
        "press inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-[12px] font-bold transition-colors",
        tone === "onDark"
          ? "border-white/20 bg-white/10 text-white/85 hover:bg-white/15"
          : "border-border bg-card text-foreground hover:border-primary/40 hover:text-primary",
        className,
      )}
    >
      {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
      {label && <span className="hidden sm:inline">{dark ? "نهاري" : "ليلي"}</span>}
    </button>
  );
}
