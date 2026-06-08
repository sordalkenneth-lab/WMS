import Link from "next/link";
import { AlertTriangle, ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { PageHeader, StatCard, StatusBadge, EmptyRow } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const supabase = await createClient();

  const [{ count: productCount }, { count: locationCount }, { data: lowStock }, { data: soh }, { data: openPOs }, { data: openSOs }, { data: movements }] =
    await Promise.all([
      supabase.from("products").select("*", { count: "exact", head: true }).eq("is_active", true),
      supabase.from("locations").select("*", { count: "exact", head: true }).eq("is_active", true),
      supabase.from("low_stock").select("*").order("on_hand", { ascending: true }).limit(8),
      supabase.from("stock_on_hand").select("on_hand"),
      supabase.from("purchase_orders").select("id, po_number, status").in("status", ["draft", "ordered", "partially_received"]),
      supabase.from("sales_orders").select("id, order_number, status").in("status", ["draft", "allocated", "partially_picked"]),
      supabase
        .from("stock_movements")
        .select("id, quantity, type, created_at, products(sku, name)")
        .order("created_at", { ascending: false })
        .limit(8),
    ]);

  const totalUnits = (soh ?? []).reduce((sum, r: any) => sum + (r.on_hand ?? 0), 0);

  return (
    <div>
      <PageHeader title="Dashbord" subtitle="Oversikt over lager og aktivitet" />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Aktive produkter" value={productCount ?? 0} />
        <StatCard label="Lokasjoner" value={locationCount ?? 0} />
        <StatCard label="Enheter på lager" value={totalUnits.toLocaleString("no")} />
        <StatCard label="Lav beholdning" value={lowStock?.length ?? 0} hint="produkter under bestillingspunkt" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="card">
          <div className="mb-3 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-500" />
            <h2 className="text-sm font-semibold">Lav beholdning</h2>
          </div>
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="th">SKU</th>
                <th className="th">Produkt</th>
                <th className="th text-right">På lager</th>
                <th className="th text-right">Bestillingspkt</th>
              </tr>
            </thead>
            <tbody>
              {(lowStock ?? []).length === 0 && <EmptyRow colSpan={4} text="Alt over bestillingspunkt 🎉" />}
              {(lowStock ?? []).map((r: any) => (
                <tr key={r.product_id} className="border-b border-gray-50">
                  <td className="td font-mono text-xs">{r.sku}</td>
                  <td className="td">{r.name}</td>
                  <td className="td text-right font-semibold text-amber-700">{r.on_hand}</td>
                  <td className="td text-right text-gray-400">{r.reorder_point}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="space-y-6">
          <div className="card">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold">Åpne innkjøpsordrer ({openPOs?.length ?? 0})</h2>
              <Link href="/purchase-orders" className="text-xs text-brand-600 hover:underline">
                Se alle <ArrowRight className="inline h-3 w-3" />
              </Link>
            </div>
            <div className="space-y-1.5">
              {(openPOs ?? []).slice(0, 5).map((po: any) => (
                <Link
                  key={po.id}
                  href={`/purchase-orders/${po.id}`}
                  className="flex items-center justify-between rounded-md px-2 py-1.5 text-sm hover:bg-gray-50"
                >
                  <span className="font-mono text-xs">{po.po_number}</span>
                  <StatusBadge status={po.status} />
                </Link>
              ))}
              {(openPOs ?? []).length === 0 && <p className="text-sm text-gray-400">Ingen åpne</p>}
            </div>
          </div>

          <div className="card">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold">Åpne ordrer ({openSOs?.length ?? 0})</h2>
              <Link href="/orders" className="text-xs text-brand-600 hover:underline">
                Se alle <ArrowRight className="inline h-3 w-3" />
              </Link>
            </div>
            <div className="space-y-1.5">
              {(openSOs ?? []).slice(0, 5).map((so: any) => (
                <div key={so.id} className="flex items-center justify-between rounded-md px-2 py-1.5 text-sm">
                  <span className="font-mono text-xs">{so.order_number}</span>
                  <StatusBadge status={so.status} />
                </div>
              ))}
              {(openSOs ?? []).length === 0 && <p className="text-sm text-gray-400">Ingen åpne</p>}
            </div>
          </div>
        </div>
      </div>

      <div className="card mt-6">
        <h2 className="mb-3 text-sm font-semibold">Siste lagerbevegelser</h2>
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-100">
              <th className="th">Tidspunkt</th>
              <th className="th">Type</th>
              <th className="th">Produkt</th>
              <th className="th text-right">Antall</th>
            </tr>
          </thead>
          <tbody>
            {(movements ?? []).length === 0 && <EmptyRow colSpan={4} text="Ingen bevegelser ennå" />}
            {(movements ?? []).map((m: any) => (
              <tr key={m.id} className="border-b border-gray-50">
                <td className="td text-gray-500">{new Date(m.created_at).toLocaleString("no")}</td>
                <td className="td capitalize">{m.type.replace(/_/g, " ")}</td>
                <td className="td">{m.products?.name ?? "—"}</td>
                <td className={`td text-right font-semibold ${m.quantity < 0 ? "text-red-600" : "text-green-700"}`}>
                  {m.quantity > 0 ? "+" : ""}
                  {m.quantity}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
