import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/ui";
import InventoryClient from "./InventoryClient";

export const dynamic = "force-dynamic";

export default async function InventoryPage() {
  const supabase = await createClient();

  const [{ data: inv }, { data: products }, { data: locations }] = await Promise.all([
    supabase
      .from("inventory")
      .select("product_id, location_id, quantity, products(sku, name), locations(code)")
      .order("quantity", { ascending: false }),
    supabase.from("products").select("id, sku, name").eq("is_active", true).order("sku"),
    supabase.from("locations").select("id, code, name").eq("is_active", true).order("code"),
  ]);

  const rows = (inv ?? []).map((r: any) => ({
    product_id: r.product_id,
    location_id: r.location_id,
    sku: r.products?.sku ?? "",
    product: r.products?.name ?? "",
    location: r.locations?.code ?? "",
    quantity: r.quantity,
  }));

  return (
    <div>
      <PageHeader title="Beholdning" subtitle="Antall per produkt og lokasjon" />
      <InventoryClient
        rows={rows}
        products={(products ?? []).map((p: any) => ({ id: p.id, label: `${p.sku} — ${p.name}` }))}
        locations={(locations ?? []).map((l: any) => ({ id: l.id, label: l.code }))}
      />
    </div>
  );
}
