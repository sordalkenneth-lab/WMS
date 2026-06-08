"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function saveLocation(formData: FormData) {
  const supabase = await createClient();
  const id = formData.get("id") as string | null;
  const row = {
    code: String(formData.get("code") ?? "").trim(),
    name: (String(formData.get("name") ?? "").trim() || null) as string | null,
    zone: (String(formData.get("zone") ?? "").trim() || null) as string | null,
    is_pickable: formData.get("is_pickable") === "on",
  };
  if (!row.code) return { error: "Kode er påkrevd" };

  const { error } = id
    ? await supabase.from("locations").update(row).eq("id", id)
    : await supabase.from("locations").insert(row);
  if (error) return { error: error.message };
  revalidatePath("/locations");
  return { ok: true };
}

export async function deleteLocation(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("locations").update({ is_active: false }).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/locations");
  return { ok: true };
}
