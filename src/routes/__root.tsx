import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { Toaster } from "@/components/ui/sonner";
import { ConfirmHost } from "@/components/confirm";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-primary">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">الصفحة مش موجودة</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          الصفحة اللي بتدور عليها مش موجودة أو اتنقلت.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground shadow-soft transition-all hover:bg-primary/90 hover:shadow-lift"
          >
            الرئيسية
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">الصفحة ما اتحملتش</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          حصلت مشكلة. جرّب تاني أو ارجع للرئيسية.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground shadow-soft transition-all hover:bg-primary/90 hover:shadow-lift"
          >
            حاول تاني
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-xl border border-border bg-card px-6 py-2.5 text-sm font-semibold text-foreground shadow-sm transition-all hover:bg-accent"
          >
            الرئيسية
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: "Eng Mousa | م. موسى بخيت" },
      {
        name: "description",
        content:
          "منصة مجانية لتعليم الكمبيوتر وتكنولوجيا المعلومات للصفوف من الرابع الابتدائي للثالث الإعدادي.",
      },
      { name: "author", content: "Eng Mousa Bekhit" },
      { name: "theme-color", content: "#132029" },
      { name: "format-detection", content: "telephone=no" },
      // إعدادات تثبيت تطبيق الموبايل (PWA)
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
      { name: "apple-mobile-web-app-title", content: "Eng Mousa" },
      { name: "mobile-web-app-capable", content: "yes" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "manifest", href: "/manifest.json" },
      { rel: "icon", href: "/icons/favicon.ico", sizes: "any" },
      { rel: "icon", type: "image/svg+xml", href: "/icons/favicon.svg" },
      { rel: "icon", type: "image/png", sizes: "32x32", href: "/icons/favicon-32.png" },
      { rel: "icon", type: "image/png", sizes: "16x16", href: "/icons/favicon-16.png" },
      { rel: "apple-touch-icon", sizes: "180x180", href: "/icons/apple-touch-icon-180.png" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head>
        {/* Theme before first paint: no flash of the wrong theme, and the system
            preference is the default until the visitor chooses one. Keep in step
            with src/lib/theme.ts. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var k="engmousa-theme",s=localStorage.getItem(k),d=s?s==="dark":window.matchMedia("(prefers-color-scheme: dark)").matches,r=document.documentElement;if(d)r.classList.add("dark");r.style.colorScheme=d?"dark":"light";r.setAttribute("data-theme",d?"dark":"light")}catch(e){}})()`,
          }}
        />
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();

  // تسجيل الـ service worker عشان التطبيق يفتح offline وبيتثبت على الشاشة الرئيسية
  useEffect(() => {
    if (!import.meta.env.PROD || typeof navigator === "undefined") return;
    if (!("serviceWorker" in navigator)) return;
    const id = window.setTimeout(() => {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }, 1200);
    return () => window.clearTimeout(id);
  }, []);
  // رسائل الحقول المطلوبة بالعربي بدل فقاعة المتصفح الإنجليزية.
  useEffect(() => {
    let lastAt = 0;
    const onInvalid = (e: Event) => {
      e.preventDefault();
      const el = e.target as HTMLInputElement | null;
      const v = el?.validity;
      let message = "كمّل الحقل ده الأول.";
      if (v?.valueMissing) message = "الحقل ده مطلوب.";
      else if (v?.typeMismatch || v?.patternMismatch) message = "القيمة اللي كتبتها مش بالشكل المطلوب.";
      else if (v?.tooShort) message = `لازم ${el?.minLength ?? 0} حروف على الأقل.`;
      else if (v?.tooLong) message = `الحد الأقصى ${el?.maxLength ?? 0} حرف.`;
      else if (v?.rangeUnderflow || v?.rangeOverflow) message = "الرقم ده خارج المدى المسموح.";
      const now = Date.now();
      if (now - lastAt > 900) {
        lastAt = now;
        toast.error(message);
      }
      el?.focus({ preventScroll: true });
    };
    document.addEventListener("invalid", onInvalid, true);
    return () => document.removeEventListener("invalid", onInvalid, true);
  }, []);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      router.invalidate();
      if (event !== "SIGNED_OUT") queryClient.invalidateQueries();
    });
    return () => data.subscription.unsubscribe();
  }, [router, queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      <Outlet />
      <ConfirmHost />
      <Toaster position="top-center" richColors dir="rtl" />
    </QueryClientProvider>
  );
}

