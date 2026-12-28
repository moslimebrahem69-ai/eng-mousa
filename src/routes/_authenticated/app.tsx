import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import {
  BarChart3,
  BookOpen,
  Home,
  LayoutDashboard,
  LogOut,
  MessageCircle,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo, Loading, Empty } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { useMe, useSignOut } from "@/hooks/use-me";
import { CONTACT } from "@/lib/identity";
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
  { to: "/app/books" as const, label: "الكتب", icon: BookOpen },
  { to: "/app/results" as const, label: "نتايجي", icon: BarChart3 },
  { to: "/app/profile" as const, label: "حسابي", icon: UserRound },
];

const DESKTOP_TABS = [
  { to: "/app" as const, label: "الرئيسية", icon: Home },
  { to: "/app/books" as const, label: "الكتب والمذكرات", icon: BookOpen },
  { to: "/app/results" as const, label: "نتايجي ومستوايا", icon: BarChart3 },
  { to: "/app/profile" as const, label: "حسابي", icon: UserRound },
];

function AppLayout() {
  const me = useMe();
  const signOut = useSignOut();

  // A profile with no role row can sign in but has no permissions. Say so plainly
  // instead of dropping them into a shell that quietly returns nothing.
  if (!me.isLoading && me.data && me.data.roles.length === 0) {
    return (
      <div className="grid min-h-dvh place-items-center bg-background px-4 py-10">
        <div className="w-full max-w-md">
          <div className="mb-6 flex justify-center">
            <Logo />
          </div>
          <Empty
            title="حسابك لسه مش مفتوح"
            hint="الحساب موجود، بس لسه مفيش له صلاحيات على المنصة. كلّم م. موسى وهو هيفعّلهولك."
            icon={<ShieldCheck className="size-6" />}
          >
            <div className="flex flex-col items-center gap-2">
              <a
                href={CONTACT.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-success/10 px-4 py-2.5 text-sm font-bold text-success"
              >
                <MessageCircle className="size-4" /> تواصل واتساب
              </a>
              <Button
                variant="ghost"
                size="sm"
                onClick={signOut}
                className="rounded-lg text-muted-foreground"
              >
                <LogOut className="size-4" /> تسجيل الخروج
              </Button>
            </div>
          </Empty>
        </div>
      </div>
    );
  }

  const displayName = me.data?.full_name || "حساب الطالب";
  const initials = displayName
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("");

  return (
    <div className="min-h-dvh bg-background text-foreground lg:grid lg:grid-cols-[264px_minmax(0,1fr)]">
      {/* desktop rail */}
      <aside className="sticky top-0 hidden h-dvh flex-col border-l border-sidebar-border bg-sidebar px-3.5 py-6 text-sidebar-foreground lg:flex">
        <Logo light className="mb-7 px-2" />
        <p className="mb-2 px-3 text-[11px] font-bold uppercase tracking-wider text-sidebar-foreground/65">
          مساحة التعلم
        </p>
        <nav className="flex flex-col gap-0.5" aria-label="القائمة الرئيسية للطالب">
          {DESKTOP_TABS.map((tab) => (
            <Link
              key={tab.to}
              to={tab.to}
              activeOptions={{ exact: true }}
              className="group flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground data-[status=active]:bg-sidebar-primary data-[status=active]:text-sidebar-primary-foreground data-[status=active]:shadow-soft"
            >
              <tab.icon className="size-[18px]" /> {tab.label}
            </Link>
          ))}
          {me.data?.isStaff && (
            <Link
              to="/admin"
              className="mt-2 flex min-h-11 items-center gap-3 rounded-xl border border-sidebar-border/60 px-3 text-sm font-semibold text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent"
            >
              <LayoutDashboard className="size-[18px]" /> لوحة المدرس
            </Link>
          )}
        </nav>

        <div className="mt-auto rounded-2xl border border-sidebar-border/60 bg-sidebar-accent/50 p-3">
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-sidebar-primary text-[13px] font-bold text-sidebar-primary-foreground">
              {initials}
            </span>
            <div className="min-w-0">
              <p className="truncate text-[13px] font-bold">{displayName}</p>
              <p className="truncate text-[11px] text-sidebar-foreground/60">
                {me.data?.gradeName ?? "منصة م. موسى بخيت"}
              </p>
            </div>
          </div>
          <ThemeToggle tone="onDark" className="mt-3 w-full justify-center" />
          <Button
            variant="glass"
            size="sm"
            className="mt-2 w-full justify-center rounded-lg"
            onClick={signOut}
          >
            <LogOut /> تسجيل الخروج
          </Button>
        </div>
      </aside>

      <div className="min-w-0">
        {/* app bar */}
        <header className="sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur-xl pt-safe">
          <div className="mx-auto flex h-14 max-w-[1240px] items-center justify-between gap-3 px-4 sm:px-6 lg:h-16 lg:px-8">
            <div className="lg:hidden">
              <Logo />
            </div>
            <div className="hidden min-w-0 lg:block">
              <p className="text-[11px] font-semibold text-muted-foreground">أهلاً بيك</p>
              <p className="truncate text-[15px] font-bold text-ink">
                {displayName}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {me.data?.gradeName && (
                <span className="chip hidden border border-primary/15 bg-primary-soft text-[11px] font-bold text-primary-deep sm:inline-flex">
                  {me.data.gradeName}
                </span>
              )}
              {me.data?.isStaff && (
                <Button asChild variant="outline" size="sm" className="rounded-lg lg:hidden">
                  <Link to="/admin">
                    <LayoutDashboard />
                    <span className="hidden sm:inline">لوحة المدرس</span>
                  </Link>
                </Button>
              )}
              <ThemeToggle label={false} className="lg:hidden" />
              <Button
                variant="ghost"
                size="icon"
                onClick={signOut}
                aria-label="تسجيل الخروج"
                className="rounded-lg lg:hidden"
              >
                <LogOut className="size-5" />
              </Button>
            </div>
          </div>
        </header>

        <main className="mx-auto min-h-[calc(100dvh-56px)] max-w-[1240px] px-4 py-5 pb-[calc(6.5rem+env(safe-area-inset-bottom))] sm:px-6 md:py-7 lg:px-8 lg:pb-14">
          {me.isLoading ? <Loading /> : <Outlet />}
        </main>
      </div>

      {/* mobile tab bar */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/97 pb-safe shadow-[0_-10px_24px_-20px_rgba(9,20,26,0.6)] backdrop-blur-xl lg:hidden"
        aria-label="التنقل"
      >
        <div className="mx-auto grid max-w-lg grid-cols-4 px-1">
          {TABS.map((tab) => (
            <Link
              key={tab.to}
              to={tab.to}
              activeOptions={{ exact: true }}
              className="group relative flex min-h-14 flex-col items-center justify-center gap-1 pb-1 pt-2 text-[10.5px] font-semibold text-muted-foreground transition-colors data-[status=active]:text-primary-deep"
            >
              <span
                className="absolute inset-x-5 top-0 h-[2.5px] rounded-b-full bg-transparent transition-colors group-data-[status=active]:bg-primary"
                aria-hidden
              />
              <span className="grid size-7 place-items-center rounded-lg transition-colors group-data-[status=active]:bg-primary-soft">
                <tab.icon className="size-[19px]" strokeWidth={2.1} />
              </span>
              {tab.label}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
