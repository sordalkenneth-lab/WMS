import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { PageHeader, EmptyRow } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function ReceivingPage() {
  const supabase = await createClient();

  // Open PO lines (not fully received), with their parent PO status filtered.
  const { data: lines } = await supabase
    .from("purchase_order_lines")
    .select("id, ordered_qty, received_qty, products(sku, name), purchase_orders!inner(id, po_number, status, suppliers(name))")
    .in("purchase_orders.status", ["ordered", "partially_received", "draft"]);

  const pending = (lines ?? []).filter((l: any) => l.ordered_qty - l.received_qty > 0);

  return (
    <div>
      <PageHeader
        title="Varemottak"
        subtitle="Linjer som venter på mottak. Åpne ordren for å registrere mottak til en lokasjon."
      />

      <div className="card overflow-x-auto p-0">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-100">
              <th className="th">PO</th>
              <th className="th">Leverandør</th>
              <th className="th">SKU</th>
              <th className="th">Produkt</th>
              <th className="th text-right">Gjenstår</th>
              <th className="th"></th>
            </tr>
          </thead>
          <tbody>
            {pending.length === 0 && <EmptyRow colSpan={6} text="Ingenting venter på mottak 🎉" />}
            {pending.map((l: any) => (
              <tr key={l.id} className="border-b border-gray-50">
                <td className="td font-mono text-xs">{l.purchase_orders.po_number}</td>
                <td className="td text-gray-500">{l.purchase_orders.suppliers?.name ?? "—"}</td>
                <td className="td font-mono text-xs">{l.products?.sku}</td>
                <td className="td">{l.products?.name}</td>
                <td className="td text-right font-semibold text-amber-700">{l.ordered_qty - l.received_qty}</td>
                <td className="td text-right">
                  <Link href={`/purchase-orders/${l.purchase_orders.id}`} className="btn-ghost">
                    Motta
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
