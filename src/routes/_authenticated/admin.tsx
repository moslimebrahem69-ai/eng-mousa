import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import {
  BookOpen,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Megaphone,
  ShieldCheck,
  Users,
  BarChart3,
  Eye,
  Library,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Empty, Loading, Logo } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { useMe, useSignOut } from "@/hooks/use-me";
import { pageMetadata } from "@/lib/seo";
import { shortName } from "@/lib/identity";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: pageMetadata(
      "مساحة إدارة المنصة | Eng Mousa",
      "إدارة الطلاب والمحتوى والاختبارات ونتائج منصة م. موسى بخيت.",
      true,
    ),
  }),
  component: AdminLayout,
});

function AdminLayout() {
  const { data: me, isLoading } = useMe();
  const signOut = useSignOut();
  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl p-6 pt-10">
        <Loading />
      </div>
    );
  }
  if (!me?.isStaff)
    return (
      <div className="mx-auto max-w-md p-6 pt-24">
        <Empty
          title="غير مسموح"
          hint="الصفحة دي للمهندسين والمسؤولين بس."
          icon={<ShieldCheck className="size-6" />}
        >
          <Button asChild className="rounded-xl">
            <Link to="/app">الرجوع للوحة الطالب</Link>
          </Button>
        </Empty>
      </div>
    );
  const items = [
    { to: "/admin" as const, label: "نظرة عامة", icon: LayoutDashboard },
    { to: "/admin/students" as const, label: "الطلاب", icon: Users },
    { to: "/admin/curriculum" as const, label: "المحتوى والدروس", icon: BookOpen },
    { to: "/admin/books" as const, label: "الكتب والمذكرات", icon: Library },
    { to: "/admin/assessments" as const, label: "الاختبارات", icon: ClipboardList },
    { to: "/admin/results" as const, label: "النتائج والتصحيح", icon: BarChart3 },
    { to: "/admin/announcements" as const, label: "الإعلانات", icon: Megaphone },
  ];

  return (
    <div className="min-h-dvh overflow-x-clip bg-background lg:grid lg:grid-cols-[268px_minmax(0,1fr)]">
      <aside className="border-b border-sidebar-border bg-sidebar text-sidebar-foreground lg:sticky lg:top-0 lg:h-dvh lg:overflow-y-auto lg:border-b-0 lg:border-l">
        <div className="flex items-center justify-between px-4 py-3 lg:block lg:px-5 lg:py-6">
          <Logo light />
          <div className="flex items-center gap-2 lg:hidden">
            <ThemeToggle tone="onDark" label={false} />
            <Button variant="glass" size="sm" className="rounded-lg" onClick={signOut}>
              <LogOut />
            </Button>
          </div>
        </div>
        <nav
          className="no-scrollbar flex min-w-0 gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:gap-0.5 lg:pb-6"
          aria-label="لوحة التحكم"
        >
          {items.map((i) => (
            <Link
              key={i.to}
              to={i.to}
              activeOptions={{ exact: i.to === "/admin" }}
              className="flex min-h-11 shrink-0 items-center gap-2.5 rounded-xl px-3 text-[13px] font-semibold text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground data-[status=active]:bg-sidebar-primary data-[status=active]:text-sidebar-primary-foreground"
            >
              <i.icon className="size-4" /> {i.label}
            </Link>
          ))}
          <Link
            to="/app"
            className="mt-1 flex min-h-11 shrink-0 items-center gap-2.5 rounded-xl border border-sidebar-border/60 px-3 text-[13px] font-semibold text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent"
          >
            <Eye className="size-4" /> معاينة واجهة الطالب
          </Link>
        </nav>
        <div className="hidden px-4 pb-6 lg:block">
          <div className="rounded-2xl border border-sidebar-border/60 bg-sidebar-accent/50 p-3">
            <p className="truncate text-[13px] font-bold">{me.full_name}</p>
            <p className="text-[11px] text-sidebar-foreground/60">منشئ المنصة</p>
            <ThemeToggle tone="onDark" className="mt-3 w-full justify-center" />
            <Button variant="glass" size="sm" className="mt-2 w-full rounded-lg" onClick={signOut}>
              <LogOut /> خروج
            </Button>
          </div>
        </div>
      </aside>
      <main className="min-w-0 p-4 md:p-7 lg:p-9">
        <Outlet />
      </main>
    </div>
  );
}
