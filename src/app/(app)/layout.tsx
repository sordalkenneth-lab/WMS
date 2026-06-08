import { redirect } from "next/navigation";
import { Boxes, LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import Nav from "@/components/Nav";
import type { UserRole } from "@/lib/types";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, email, role")
    .eq("id", user.id)
    .single();

  const role: UserRole = (profile?.role as UserRole) ?? "viewer";

  return (
    <div className="flex min-h-screen">
      <aside className="flex w-60 flex-col border-r border-gray-200 bg-white">
        <div className="flex items-center gap-2 border-b border-gray-200 px-4 py-4">
          <Boxes className="h-6 w-6 text-brand-600" />
          <div>
            <p className="text-sm font-bold leading-tight">WMS</p>
            <p className="text-[11px] text-gray-400">Lagerstyring</p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2">
          <Nav role={role} />
        </div>

        <div className="border-t border-gray-200 p-3">
          <div className="mb-2 px-1">
            <p className="truncate text-sm font-medium text-gray-800">
              {profile?.full_name ?? user.email}
            </p>
            <p className="text-[11px] capitalize text-gray-400">{role}</p>
          </div>
          <form action="/auth/signout" method="post">
            <button className="btn-ghost w-full" type="submit">
              <LogOut className="h-4 w-4" /> Logg ut
            </button>
          </form>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto p-6">{children}</main>
    </div>
  );
}
