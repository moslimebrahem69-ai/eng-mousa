import { createFileRoute, Outlet, redirect, useRouterState } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/login" });
  },
  component: RouteShell,
});


/** كل تنقّل بيدخل بحركة واحدة قصيرة، عشان الإحساس إن الشاشة اتغيّرت يبان. */
function RouteShell() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  return (
    <div key={pathname} className="route-enter">
      <Outlet />
    </div>
  );
}
