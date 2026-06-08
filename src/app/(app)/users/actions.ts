"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { UserRole } from "@/lib/types";

export async function updateRole(userId: string, role: UserRole) {
  const supabase = await createClient();
  // RLS ("profiles_admin") ensures only admins can change other users' roles.
  const { error } = await supabase.from("profiles").update({ role }).eq("id", userId);
  if (error) return { error: error.message };
  revalidatePath("/users");
  return { ok: true };
}
