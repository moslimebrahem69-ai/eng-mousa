/* eslint-disable @typescript-eslint/no-explicit-any */
import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { BarChart3, Home, LayoutDashboard, LogOut, UserRound, Library } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo, Loading } from "@/components/brand";
import { useMe, useSignOut } from "@/hooks/use-me";

export const Route = createFileRoute("/_authenticated/app")({
  head: () => ({
    meta: [
      { title: "لوحة الطالب | Eng Mousa" },
      { name: "description", content: "دروسك واختباراتك ومستواك على منصة Eng Mousa." },
      { property: "og:title", content: "لوحة الطالب | Eng Mousa" },
      { property: "og:description", content: "دروسك واختباراتك ومستواك." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AppLayout,
});

const TABS = [
  { to: "/app" as const, label: "الرئيسية", icon: Home },
  { to: "/app/books" as const, label: "الكتب", icon: Library },
  { to: "/app/results" as const, label: "نتايجي", icon: BarChart3 },
  { to: "/app/profile" as const, label: "حسابي", icon: UserRound },
];

function AppLayout() {
  const me = useMe();
  const signOut = useSignOut();
  return (
    <div className="min-h-screen pb-32 md:pb-10 bg-background text-foreground">
      <header className="sticky top-0 z-20 border-b border-border bg-card/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-2.5 md:py-3">
          <Logo />
          <nav className="hidden items-center gap-1 md:flex">
            {TABS.map((t) => (
              <Link
                key={t.to}
                to={t.to}
                activeOptions={{ exact: true }}
                className="rounded-xl px-4 py-2 text-sm font-bold text-muted-foreground data-[status=active]:bg-accent data-[status=active]:text-primary transition-colors"
              >
                {t.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-1">
            {me.data?.isStaff && (
              <Button asChild variant="outline" size="sm" className="rounded-xl font-bold">
                <Link to="/admin">
                  <LayoutDashboard className="size-4" />
                  <span className="hidden sm:inline">لوحة المدرس</span>
                </Link>
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              onClick={signOut}
              aria-label="تسجيل الخروج"
              className="rounded-xl hover:bg-destructive/10 hover:text-destructive"
            >
              <LogOut className="size-5" />
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-5 md:py-6">{me.isLoading ? <Loading /> : <Outlet />}</main>
      {/* شريط تنقل سفلي عائم زي التطبيقات الأصلية */}
      <nav className="fixed inset-x-0 bottom-0 z-30 md:hidden" aria-label="التنقل">
        <div className="mx-auto max-w-md px-4 pb-safe">
          <div className="grid grid-cols-4 gap-1 rounded-[1.75rem] border border-border/60 bg-card/90 p-1.5 shadow-lift backdrop-blur-xl">
            {TABS.map((t) => (
              <Link
                key={t.to}
                to={t.to}
                activeOptions={{ exact: true }}
                className="press flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-2xl text-[10px] font-bold text-muted-foreground transition-colors data-[status=active]:bg-accent data-[status=active]:text-primary"
              >
                <t.icon className="size-5" /> {t.label}
              </Link>
            ))}
          </div>
        </div>
      </nav>
    </div>
  );
}
