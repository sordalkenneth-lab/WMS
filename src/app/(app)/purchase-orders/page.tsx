import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { PageHeader, StatusBadge, EmptyRow } from "@/components/ui";
import NewPurchaseOrder from "./NewPurchaseOrder";

export const dynamic = "force-dynamic";

export default async function PurchaseOrdersPage() {
  const supabase = await createClient();

  const [{ data: pos }, { data: products }, { data: suppliers }] = await Promise.all([
    supabase
      .from("purchase_orders")
      .select("id, po_number, status, expected_at, created_at, suppliers(name)")
      .order("created_at", { ascending: false }),
    supabase.from("products").select("id, sku, name, cost_price").eq("is_active", true).order("sku"),
    supabase.from("suppliers").select("id, name").eq("is_active", true).order("name"),
  ]);

  const nextNumber = `PO-${String(1000 + (pos?.length ?? 0) + 1)}`;

  return (
    <div>
      <PageHeader
        title="Innkjøpsordrer"
        subtitle="Bestillinger til leverandører"
        action={
          <NewPurchaseOrder
            products={(products ?? []).map((p: any) => ({ id: p.id, label: `${p.sku} — ${p.name}`, cost: p.cost_price }))}
            suppliers={suppliers ?? []}
            suggestedNumber={nextNumber}
          />
        }
      />

      <div className="card overflow-x-auto p-0">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-100">
              <th className="th">PO-nummer</th>
              <th className="th">Leverandør</th>
              <th className="th">Status</th>
              <th className="th">Forventet</th>
              <th className="th">Opprettet</th>
            </tr>
          </thead>
          <tbody>
            {(pos ?? []).length === 0 && <EmptyRow colSpan={5} text="Ingen innkjøpsordrer" />}
            {(pos ?? []).map((po: any) => (
              <tr key={po.id} className="border-b border-gray-50 hover:bg-gray-50/60">
                <td className="td">
                  <Link href={`/purchase-orders/${po.id}`} className="font-mono text-xs font-medium text-brand-600 hover:underline">
                    {po.po_number}
                  </Link>
                </td>
                <td className="td">{po.suppliers?.name ?? "—"}</td>
                <td className="td"><StatusBadge status={po.status} /></td>
                <td className="td text-gray-500">{po.expected_at ?? "—"}</td>
                <td className="td text-gray-500">{new Date(po.created_at).toLocaleDateString("no")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
