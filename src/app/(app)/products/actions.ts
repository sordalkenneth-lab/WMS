"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

function num(v: FormDataEntryValue | null): number {
  const n = parseFloat(String(v ?? ""));
  return Number.isFinite(n) ? n : 0;
}

export async function saveProduct(formData: FormData) {
  const supabase = await createClient();
  const id = formData.get("id") as string | null;

  const row = {
    sku: String(formData.get("sku") ?? "").trim(),
    barcode: (String(formData.get("barcode") ?? "").trim() || null) as string | null,
    name: String(formData.get("name") ?? "").trim(),
    description: (String(formData.get("description") ?? "").trim() || null) as string | null,
    unit: String(formData.get("unit") ?? "pcs").trim() || "pcs",
    cost_price: num(formData.get("cost_price")),
    sale_price: num(formData.get("sale_price")),
    reorder_point: Math.round(num(formData.get("reorder_point"))),
    supplier_id: (String(formData.get("supplier_id") ?? "") || null) as string | null,
  };

  if (!row.sku || !row.name) return { error: "SKU og navn er påkrevd" };

  const { error } = id
    ? await supabase.from("products").update(row).eq("id", id)
    : await supabase.from("products").insert(row);

  if (error) return { error: error.message };
  revalidatePath("/products");
  return { ok: true };
}

export async function deleteProduct(id: string) {
  const supabase = await createClient();
  // Soft-delete to preserve movement history.
  const { error } = await supabase.from("products").update({ is_active: false }).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/products");
  return { ok: true };
}
