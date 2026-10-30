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
    <div className="min-h-screen pb-24 md:pb-10 bg-background text-foreground">
      <header className="sticky top-0 z-20 border-b border-border bg-card/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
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
                  <LayoutDashboard className="ml-1.5 size-4" /> لوحة المدرس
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
      <main className="mx-auto max-w-5xl px-4 py-6">{me.isLoading ? <Loading /> : <Outlet />}</main>
      <nav
        className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-card/95 pb-safe pt-2 backdrop-blur md:hidden shadow-lg"
        aria-label="التنقل"
      >
        <div className="mx-auto grid max-w-md grid-cols-4 px-2">
          {TABS.map((t) => (
            <Link
              key={t.to}
              to={t.to}
              activeOptions={{ exact: true }}
              className="flex min-h-12 flex-col items-center justify-center gap-1 text-[11px] font-bold text-muted-foreground data-[status=active]:text-primary transition-colors py-1"
            >
              <t.icon className="size-5" /> {t.label}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
