import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/ui";
import ProductsClient from "./ProductsClient";

export const dynamic = "force-dynamic";

export default async function ProductsPage() {
  const supabase = await createClient();

  const [{ data: products }, { data: suppliers }, { data: soh }] = await Promise.all([
    supabase.from("products").select("*, suppliers(name)").eq("is_active", true).order("sku"),
    supabase.from("suppliers").select("*").eq("is_active", true).order("name"),
    supabase.from("stock_on_hand").select("product_id, on_hand"),
  ]);

  const sohMap = new Map((soh ?? []).map((r: any) => [r.product_id, r.on_hand]));

  const rows = (products ?? []).map((p: any) => ({
    ...p,
    supplier_name: p.suppliers?.name ?? null,
    on_hand: sohMap.get(p.id) ?? 0,
  }));

  return (
    <div>
      <PageHeader title="Produkter" subtitle="Varekatalog med SKU, strekkode og bestillingspunkt" />
      <ProductsClient products={rows} suppliers={suppliers ?? []} />
    </div>
  );
}
