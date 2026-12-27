import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { BarChart3, BookOpen, Home, LayoutDashboard, LogOut, UserRound, Library } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo, Loading } from "@/components/brand";
import { useMe, useSignOut } from "@/hooks/use-me";
import { pageMetadata } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/app")({
  head: () => ({
    meta: pageMetadata(
      "مساحة الطالب | Eng Mousa",
      "تابع دروس الكمبيوتر وملفاتك ونتائجك على منصة م. موسى بخيت.",
      true,
    ),
  }),
  component: AppLayout,
});

const TABS = [
  { to: "/app" as const, label: "الرئيسية", icon: Home },
  { to: "/app/books" as const, label: "الكتب", icon: Library },
  { to: "/app/results" as const, label: "نتايجي", icon: BarChart3 },
  { to: "/app/profile" as const, label: "حسابي", icon: UserRound },
];

const DESKTOP_TABS = [
  { to: "/app" as const, label: "الرئيسية", icon: Home },
  { to: "/app/books" as const, label: "الكتب والمذكرات", icon: Library },
  { to: "/app/results" as const, label: "نتايجي ومستوايا", icon: BarChart3 },
  { to: "/app/profile" as const, label: "حسابي", icon: UserRound },
];

function AppLayout() {
  const me = useMe();
  const signOut = useSignOut();
  return (
    <div className="min-h-dvh bg-background text-foreground lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh flex-col border-l border-sidebar-border bg-sidebar px-4 py-5 text-sidebar-foreground lg:flex">
        <Logo light className="mb-8 px-2" />
        <p className="mb-3 px-3 text-xs font-bold text-sidebar-foreground/60">مساحة التعلم</p>
        <nav className="flex flex-col gap-1" aria-label="القائمة الرئيسية للطالب">
          {DESKTOP_TABS.map((tab) => (
            <Link
              key={tab.to}
              to={tab.to}
              activeOptions={{ exact: true }}
              className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-bold text-sidebar-foreground/75 transition-colors hover:bg-sidebar-accent data-[status=active]:bg-sidebar-primary data-[status=active]:text-sidebar-primary-foreground"
            >
              <tab.icon className="size-[18px]" /> {tab.label}
            </Link>
          ))}
          {me.data?.isStaff && (
            <Link
              to="/admin"
              className="mt-3 flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-bold text-sidebar-foreground/75 transition-colors hover:bg-sidebar-accent"
            >
              <LayoutDashboard className="size-[18px]" /> لوحة المدرس
            </Link>
          )}
        </nav>
        <div className="mt-auto border-t border-sidebar-border pt-4">
          <p className="truncate px-3 text-sm font-bold">{me.data?.full_name ?? "حساب الطالب"}</p>
          <p className="mt-1 px-3 text-xs text-sidebar-foreground/65">
            {me.data?.gradeName ?? "منصة م. موسى بخيت"}
          </p>
          <Button variant="glass" className="mt-4 w-full justify-start" onClick={signOut}>
            <LogOut /> تسجيل الخروج
          </Button>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-20 border-b border-border bg-background/95 backdrop-blur-sm">
          <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-2.5 sm:px-7 lg:py-4">
            <div className="lg:hidden"><Logo /></div>
            <div className="hidden min-w-0 lg:block">
              <p className="truncate text-xs font-bold text-muted-foreground">أهلاً بيك</p>
              <p className="truncate font-black text-navy">{me.data?.full_name ?? "مساحة الطالب"}</p>
            </div>
            <div className="flex items-center gap-2">
              {me.data?.isStaff && (
                <Button asChild variant="outline" size="sm" className="lg:hidden">
                  <Link to="/admin">
                    <LayoutDashboard />
                    <span className="hidden sm:inline">لوحة المدرس</span>
                  </Link>
                </Button>
              )}
              <Button variant="ghost" size="icon" onClick={signOut} aria-label="تسجيل الخروج" className="lg:hidden">
                <LogOut className="size-5" />
              </Button>
              <div className="hidden items-center gap-2 rounded-lg bg-accent px-3 py-2 text-xs font-bold text-accent-foreground sm:flex lg:hidden">
                <BookOpen className="size-4" /> {me.data?.gradeName ?? "رحلتك التعليمية"}
              </div>
            </div>
          </div>
        </header>
        <main className="mx-auto min-h-[calc(100dvh-64px)] max-w-[1440px] px-4 py-5 pb-28 sm:px-7 md:py-7 lg:px-10 lg:pb-10">
          {me.isLoading ? <Loading /> : <Outlet />}
        </main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card pb-safe lg:hidden" aria-label="التنقل">
        <div className="mx-auto grid max-w-lg grid-cols-4 gap-1 px-2 pt-1.5">
          {TABS.map((tab) => (
            <Link
              key={tab.to}
              to={tab.to}
              activeOptions={{ exact: true }}
              className="press flex min-h-14 flex-col items-center justify-center gap-1 rounded-lg text-[10px] font-bold text-muted-foreground transition-colors data-[status=active]:bg-accent data-[status=active]:text-primary"
            >
              <tab.icon className="size-5" /> {tab.label}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}

