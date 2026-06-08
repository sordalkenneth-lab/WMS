import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/ui";
import SuppliersClient from "./SuppliersClient";

export const dynamic = "force-dynamic";

export default async function SuppliersPage() {
  const supabase = await createClient();
  const { data: suppliers } = await supabase
    .from("suppliers")
    .select("*")
    .eq("is_active", true)
    .order("name");

  return (
    <div>
      <PageHeader title="Leverandører" subtitle="Kontakter for innkjøp" />
      <SuppliersClient suppliers={suppliers ?? []} />
    </div>
  );
}
