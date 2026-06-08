import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { PageHeader, StatusBadge, EmptyRow } from "@/components/ui";
import PickLine from "./PickLine";
import ShipButton from "./ShipButton";

export const dynamic = "force-dynamic";

export default async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const [{ data: so }, { data: lines }] = await Promise.all([
    supabase.from("sales_orders").select("*").eq("id", id).maybeSingle(),
    supabase
      .from("sales_order_lines")
      .select("id, ordered_qty, picked_qty, unit_price, product_id, products(sku, name)")
      .eq("so_id", id),
  ]);

  if (!so) notFound();

  // Stock per location for every product on the order (for pick dropdowns).
  const productIds = (lines ?? []).map((l: any) => l.product_id);
  const { data: inv } = productIds.length
    ? await supabase
        .from("inventory")
        .select("product_id, quantity, location_id, locations(code)")
        .in("product_id", productIds)
        .gt("quantity", 0)
    : { data: [] as any[] };

  const stockByProduct = new Map<string, { id: string; label: string; available: number }[]>();
  for (const r of inv ?? []) {
    const arr = stockByProduct.get(r.product_id) ?? [];
    arr.push({ id: r.location_id, label: (r as any).locations?.code ?? "—", available: r.quantity });
    stockByProduct.set(r.product_id, arr);
  }

  const allPicked = (lines ?? []).length > 0 && (lines ?? []).every((l: any) => l.picked_qty >= l.ordered_qty);
  const editable = so.status !== "shipped" && so.status !== "cancelled";
  const total = (lines ?? []).reduce((s: number, l: any) => s + l.ordered_qty * l.unit_price, 0);

  return (
    <div>
      <Link href="/orders" className="mb-3 inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800">
        <ArrowLeft className="h-4 w-4" /> Alle ordrer
      </Link>

      <PageHeader
        title={so.order_number}
        subtitle={so.customer ?? "Ingen kunde"}
        action={
          <div className="flex items-center gap-3">
            <StatusBadge status={so.status} />
            {editable && <ShipButton id={so.id} disabled={!allPicked} />}
          </div>
        }
      />

      <div className="card overflow-x-auto p-0">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-100">
              <th className="th">SKU</th>
              <th className="th">Produkt</th>
              <th className="th text-right">Bestilt</th>
              <th className="th text-right">Plukket</th>
              <th className="th text-right">Pris</th>
              <th className="th text-right">Plukk</th>
            </tr>
          </thead>
          <tbody>
            {(lines ?? []).length === 0 && <EmptyRow colSpan={6} text="Ingen linjer" />}
            {(lines ?? []).map((l: any) => (
              <tr key={l.id} className="border-b border-gray-50">
                <td className="td font-mono text-xs">{l.products?.sku}</td>
                <td className="td">{l.products?.name}</td>
                <td className="td text-right">{l.ordered_qty}</td>
                <td className="td text-right font-semibold">{l.picked_qty}</td>
                <td className="td text-right">{l.unit_price.toFixed(2)}</td>
                <td className="td">
                  <div className="flex justify-end">
                    {editable ? (
                      <PickLine
                        lineId={l.id}
                        soId={so.id}
                        remaining={l.ordered_qty - l.picked_qty}
                        stock={stockByProduct.get(l.product_id) ?? []}
                      />
                    ) : (
                      <span className="text-xs text-gray-400">—</span>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td className="td font-semibold" colSpan={4}>Ordreverdi</td>
              <td className="td text-right font-semibold" colSpan={2}>{total.toFixed(2)}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      {so.note && <p className="mt-4 text-sm text-gray-500">Notat: {so.note}</p>}
    </div>
  );
}
