"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

type LineInput = { product_id: string; ordered_qty: number; unit_cost: number };

export async function createPurchaseOrder(input: {
  po_number: string;
  supplier_id: string | null;
  expected_at: string | null;
  note: string | null;
  lines: LineInput[];
}) {
  const supabase = await createClient();
  const lines = input.lines.filter((l) => l.product_id && l.ordered_qty > 0);
  if (!input.po_number.trim()) return { error: "PO-nummer er påkrevd" };
  if (lines.length === 0) return { error: "Legg til minst én varelinje" };

  const { data: po, error } = await supabase
    .from("purchase_orders")
    .insert({
      po_number: input.po_number.trim(),
      supplier_id: input.supplier_id || null,
      expected_at: input.expected_at || null,
      note: input.note || null,
      status: "ordered",
    })
    .select("id")
    .single();
  if (error) return { error: error.message };

  const { error: lineErr } = await supabase.from("purchase_order_lines").insert(
    lines.map((l) => ({ po_id: po.id, product_id: l.product_id, ordered_qty: l.ordered_qty, unit_cost: l.unit_cost }))
  );
  if (lineErr) return { error: lineErr.message };

  revalidatePath("/purchase-orders");
  return { ok: true, id: po.id };
}

export async function receiveLine(lineId: string, locationId: string, qty: number, poId: string) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("receive_po_line", {
    p_line_id: lineId,
    p_location_id: locationId,
    p_qty: qty,
  });
  if (error) return { error: error.message };
  revalidatePath(`/purchase-orders/${poId}`);
  revalidatePath("/receiving");
  revalidatePath("/inventory");
  return { ok: true };
}

export async function cancelPurchaseOrder(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("purchase_orders").update({ status: "cancelled" }).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/purchase-orders");
  return { ok: true };
}
