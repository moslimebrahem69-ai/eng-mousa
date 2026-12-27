import { Link } from "@tanstack/react-router";
import { ClipboardList } from "lucide-react";

export function AsmLink({ id, title }: { id: string; title: string }) {
  return (
    <Link
      to="/app/assessment/$assessmentId"
      params={{ assessmentId: id }}
      className="flex min-h-12 items-center gap-3 rounded-2xl border-2 border-dashed border-sun bg-sun/10 px-4 py-3 font-bold text-navy"
    >
      <ClipboardList className="size-5" /> {title}
    </Link>
  );
}

