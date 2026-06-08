"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

/** Move stock between two locations via a transfer_out + transfer_in pair. */
export async function transferStock(formData: FormData) {
  const supabase = await createClient();
  const product_id = String(formData.get("product_id") ?? "");
  const from_id = String(formData.get("from_id") ?? "");
  const to_id = String(formData.get("to_id") ?? "");
  const qty = Math.round(parseFloat(String(formData.get("qty") ?? "0")));

  if (!product_id || !from_id || !to_id || qty <= 0) return { error: "Fyll ut alle felter" };
  if (from_id === to_id) return { error: "Fra og til kan ikke være samme lokasjon" };

  const { data: avail } = await supabase
    .from("inventory")
    .select("quantity")
    .eq("product_id", product_id)
    .eq("location_id", from_id)
    .maybeSingle();
  if ((avail?.quantity ?? 0) < qty) return { error: "Ikke nok på kildelokasjonen" };

  const { error } = await supabase.from("stock_movements").insert([
    { product_id, location_id: from_id, quantity: -qty, type: "transfer_out", reference_type: "manual" },
    { product_id, location_id: to_id, quantity: qty, type: "transfer_in", reference_type: "manual" },
  ]);
  if (error) return { error: error.message };
  revalidatePath("/inventory");
  return { ok: true };
}

/** Manual stock correction (positive or negative). */
export async function adjustStock(formData: FormData) {
  const supabase = await createClient();
  const product_id = String(formData.get("product_id") ?? "");
  const location_id = String(formData.get("location_id") ?? "");
  const delta = Math.round(parseFloat(String(formData.get("delta") ?? "0")));
  const note = String(formData.get("note") ?? "").trim() || null;

  if (!product_id || !location_id || delta === 0) return { error: "Fyll ut produkt, lokasjon og antall" };

  const { error } = await supabase
    .from("stock_movements")
    .insert({ product_id, location_id, quantity: delta, type: "adjustment", reference_type: "manual", note });
  if (error) return { error: error.message };
  revalidatePath("/inventory");
  return { ok: true };
}
