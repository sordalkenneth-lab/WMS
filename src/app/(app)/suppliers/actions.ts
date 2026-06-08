"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function saveSupplier(formData: FormData) {
  const supabase = await createClient();
  const id = formData.get("id") as string | null;
  const row = {
    name: String(formData.get("name") ?? "").trim(),
    contact: (String(formData.get("contact") ?? "").trim() || null) as string | null,
    email: (String(formData.get("email") ?? "").trim() || null) as string | null,
    phone: (String(formData.get("phone") ?? "").trim() || null) as string | null,
    address: (String(formData.get("address") ?? "").trim() || null) as string | null,
  };
  if (!row.name) return { error: "Navn er påkrevd" };

  const { error } = id
    ? await supabase.from("suppliers").update(row).eq("id", id)
    : await supabase.from("suppliers").insert(row);
  if (error) return { error: error.message };
  revalidatePath("/suppliers");
  return { ok: true };
}

export async function deleteSupplier(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("suppliers").update({ is_active: false }).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/suppliers");
  return { ok: true };
}
