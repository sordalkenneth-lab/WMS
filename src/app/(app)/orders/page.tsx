import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { PageHeader, StatusBadge, EmptyRow } from "@/components/ui";
import NewOrder from "./NewOrder";

export const dynamic = "force-dynamic";

export default async function OrdersPage() {
  const supabase = await createClient();

  const [{ data: orders }, { data: products }] = await Promise.all([
    supabase.from("sales_orders").select("id, order_number, customer, status, created_at").order("created_at", { ascending: false }),
    supabase.from("products").select("id, sku, name, sale_price").eq("is_active", true).order("sku"),
  ]);

  const nextNumber = `SO-${String(1000 + (orders?.length ?? 0) + 1)}`;

  return (
    <div>
      <PageHeader
        title="Ordrer"
        subtitle="Utgående ordrer og plukk"
        action={
          <NewOrder
            products={(products ?? []).map((p: any) => ({ id: p.id, label: `${p.sku} — ${p.name}`, price: p.sale_price }))}
            suggestedNumber={nextNumber}
          />
        }
      />

      <div className="card overflow-x-auto p-0">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-100">
              <th className="th">Ordrenummer</th>
              <th className="th">Kunde</th>
              <th className="th">Status</th>
              <th className="th">Opprettet</th>
            </tr>
          </thead>
          <tbody>
            {(orders ?? []).length === 0 && <EmptyRow colSpan={4} text="Ingen ordrer" />}
            {(orders ?? []).map((so: any) => (
              <tr key={so.id} className="border-b border-gray-50 hover:bg-gray-50/60">
                <td className="td">
                  <Link href={`/orders/${so.id}`} className="font-mono text-xs font-medium text-brand-600 hover:underline">
                    {so.order_number}
                  </Link>
                </td>
                <td className="td">{so.customer ?? "—"}</td>
                <td className="td"><StatusBadge status={so.status} /></td>
                <td className="td text-gray-500">{new Date(so.created_at).toLocaleDateString("no")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
