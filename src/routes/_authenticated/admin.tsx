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
  Library, // ضفنا أيقونة المكتبة
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Empty, Loading, Logo } from "@/components/brand";
import { useMe, useSignOut } from "@/hooks/use-me";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "لوحة المهندس | Eng Mousa" },
      { name: "description", content: "إدارة الطلاب والمحتوى والاختبارات على منصة Eng Mousa." },
      { property: "og:title", content: "لوحة المهندس | Eng Mousa" },
      { property: "og:description", content: "إدارة المنصة." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminLayout,
});

function AdminLayout() {
  const { data: me, isLoading } = useMe();
  const signOut = useSignOut();
  if (isLoading) return <Loading />;
  if (!me?.isStaff)
    return (
      <div className="mx-auto max-w-md p-6 pt-24">
        <Empty
          title="غير مسموح"
          hint="الصفحة دي للمهندسين والمسؤولين بس."
          icon={<ShieldCheck className="size-6" />}
        >
          <Button asChild>
            <Link to="/app">الرجوع للوحة الطالب</Link>
          </Button>
        </Empty>
      </div>
    );
  const items = [
    { to: "/admin" as const, label: "نظرة عامة", icon: LayoutDashboard },
    { to: "/admin/students" as const, label: "الطلاب والأكواد", icon: Users },
    { to: "/admin/curriculum" as const, label: "المحتوى والدروس", icon: BookOpen },
    { to: "/admin/books" as const, label: "الكتب والمذكرات", icon: Library }, // الزرار الجديد للكتب
    { to: "/admin/assessments" as const, label: "الاختبارات", icon: ClipboardList },
    { to: "/admin/results" as const, label: "النتائج والتصحيح", icon: BarChart3 },
    { to: "/admin/announcements" as const, label: "الإعلانات", icon: Megaphone },
  ];

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="bg-sidebar text-sidebar-foreground lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto">
        <div className="flex items-center justify-between p-4 lg:block">
          <Logo light />
          <Button variant="glass" size="sm" className="lg:hidden" onClick={signOut}>
            <LogOut />
          </Button>
        </div>
        <nav
          className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:pb-6"
          aria-label="لوحة التحكم"
        >
          {items.map((i) => (
            <Link
              key={i.to}
              to={i.to}
              activeOptions={{
                exact: i.to.startsWith(i.to) && (i.to === "/admin" ? i.to === "/admin" : true),
              }}
              className="flex min-h-11 shrink-0 items-center gap-2.5 rounded-xl px-3 text-sm font-bold text-sidebar-foreground/75 hover:bg-sidebar-accent data-[status=active]:bg-sidebar-primary data-[status=active]:text-sidebar-primary-foreground"
            >
              <i.icon className="size-4" /> {i.label}
            </Link>
          ))}
          <Link
            to="/app"
            className="flex min-h-11 shrink-0 items-center gap-2.5 rounded-xl px-3 text-sm font-bold text-sidebar-foreground/75 hover:bg-sidebar-accent"
          >
            <Eye className="size-4" /> معاينة واجهة الطالب
          </Link>
        </nav>
        <div className="hidden px-4 pb-6 lg:block">
          <p className="text-sm font-bold">{me.full_name}</p>
          <p className="text-xs text-sidebar-foreground/60">منشئ المنصة</p>
          <Button variant="glass" size="sm" className="mt-3 w-full" onClick={signOut}>
            <LogOut /> خروج
          </Button>
        </div>
      </aside>
      <main className="min-w-0 p-4 md:p-8">
        <Outlet />
      </main>
    </div>
  );
}
