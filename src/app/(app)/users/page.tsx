import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PageHeader, EmptyRow } from "@/components/ui";
import type { UserRole } from "@/lib/types";
import { hasRole } from "@/lib/types";
import RoleSelect from "./RoleSelect";

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: me } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (!hasRole(me?.role as UserRole, "admin")) {
    return (
      <div>
        <PageHeader title="Brukere" />
        <div className="card text-sm text-gray-500">Kun administratorer har tilgang til brukeradministrasjon.</div>
      </div>
    );
  }

  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, full_name, email, role, created_at")
    .order("created_at");

  return (
    <div>
      <PageHeader title="Brukere" subtitle="Roller: viewer < operator < manager < admin" />
      <div className="card overflow-x-auto p-0">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-100">
              <th className="th">Navn</th>
              <th className="th">E-post</th>
              <th className="th">Opprettet</th>
              <th className="th text-right">Rolle</th>
            </tr>
          </thead>
          <tbody>
            {(profiles ?? []).length === 0 && <EmptyRow colSpan={4} text="Ingen brukere" />}
            {(profiles ?? []).map((p: any) => (
              <tr key={p.id} className="border-b border-gray-50">
                <td className="td font-medium">{p.full_name ?? "—"}</td>
                <td className="td text-gray-500">{p.email}</td>
                <td className="td text-gray-500">{new Date(p.created_at).toLocaleDateString("no")}</td>
                <td className="td">
                  <div className="flex justify-end">
                    <RoleSelect userId={p.id} role={p.role} self={p.id === user.id} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
