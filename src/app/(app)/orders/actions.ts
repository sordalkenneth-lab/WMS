"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

type LineInput = { product_id: string; ordered_qty: number; unit_price: number };

export async function createSalesOrder(input: {
  order_number: string;
  customer: string | null;
  note: string | null;
  lines: LineInput[];
}) {
  const supabase = await createClient();
  const lines = input.lines.filter((l) => l.product_id && l.ordered_qty > 0);
  if (!input.order_number.trim()) return { error: "Ordrenummer er påkrevd" };
  if (lines.length === 0) return { error: "Legg til minst én varelinje" };

  const { data: so, error } = await supabase
    .from("sales_orders")
    .insert({
      order_number: input.order_number.trim(),
      customer: input.customer || null,
      note: input.note || null,
      status: "allocated",
    })
    .select("id")
    .single();
  if (error) return { error: error.message };

  const { error: lineErr } = await supabase.from("sales_order_lines").insert(
    lines.map((l) => ({ so_id: so.id, product_id: l.product_id, ordered_qty: l.ordered_qty, unit_price: l.unit_price }))
  );
  if (lineErr) return { error: lineErr.message };

  revalidatePath("/orders");
  return { ok: true, id: so.id };
}

export async function pickLine(lineId: string, locationId: string, qty: number, soId: string) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("pick_so_line", {
    p_line_id: lineId,
    p_location_id: locationId,
    p_qty: qty,
  });
  if (error) return { error: error.message };
  revalidatePath(`/orders/${soId}`);
  revalidatePath("/inventory");
  return { ok: true };
}

export async function shipOrder(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("sales_orders").update({ status: "shipped" }).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath(`/orders/${id}`);
  revalidatePath("/orders");
  return { ok: true };
}
