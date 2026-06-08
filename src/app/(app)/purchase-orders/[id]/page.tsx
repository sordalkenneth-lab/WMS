import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { PageHeader, StatusBadge, EmptyRow } from "@/components/ui";
import ReceiveLine from "./ReceiveLine";

export const dynamic = "force-dynamic";

export default async function PurchaseOrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const [{ data: po }, { data: lines }, { data: locations }] = await Promise.all([
    supabase.from("purchase_orders").select("*, suppliers(name)").eq("id", id).maybeSingle(),
    supabase
      .from("purchase_order_lines")
      .select("id, ordered_qty, received_qty, unit_cost, products(sku, name, unit)")
      .eq("po_id", id),
    supabase.from("locations").select("id, code").eq("is_active", true).order("code"),
  ]);

  if (!po) notFound();

  const locOpts = (locations ?? []).map((l: any) => ({ id: l.id, label: l.code }));
  const total = (lines ?? []).reduce((s: number, l: any) => s + l.ordered_qty * l.unit_cost, 0);

  return (
    <div>
      <Link href="/purchase-orders" className="mb-3 inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800">
        <ArrowLeft className="h-4 w-4" /> Alle innkjøpsordrer
      </Link>

      <PageHeader
        title={po.po_number}
        subtitle={`${po.suppliers?.name ?? "Ingen leverandør"} · forventet ${po.expected_at ?? "—"}`}
        action={<StatusBadge status={po.status} />}
      />

      <div className="card overflow-x-auto p-0">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-100">
              <th className="th">SKU</th>
              <th className="th">Produkt</th>
              <th className="th text-right">Bestilt</th>
              <th className="th text-right">Mottatt</th>
              <th className="th text-right">Enhetskost</th>
              <th className="th text-right">Mottak</th>
            </tr>
          </thead>
          <tbody>
            {(lines ?? []).length === 0 && <EmptyRow colSpan={6} text="Ingen linjer" />}
            {(lines ?? []).map((l: any) => {
              const remaining = l.ordered_qty - l.received_qty;
              const open = po.status !== "cancelled" && po.status !== "received";
              return (
                <tr key={l.id} className="border-b border-gray-50">
                  <td className="td font-mono text-xs">{l.products?.sku}</td>
                  <td className="td">{l.products?.name}</td>
                  <td className="td text-right">{l.ordered_qty}</td>
                  <td className="td text-right font-semibold">{l.received_qty}</td>
                  <td className="td text-right">{l.unit_cost.toFixed(2)}</td>
                  <td className="td">
                    <div className="flex justify-end">
                      {open ? (
                        <ReceiveLine lineId={l.id} poId={po.id} remaining={remaining} locations={locOpts} />
                      ) : (
                        <span className="text-xs text-gray-400">—</span>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr>
              <td className="td font-semibold" colSpan={4}>Total verdi</td>
              <td className="td text-right font-semibold" colSpan={2}>{total.toFixed(2)}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      {po.note && <p className="mt-4 text-sm text-gray-500">Notat: {po.note}</p>}
    </div>
  );
}
