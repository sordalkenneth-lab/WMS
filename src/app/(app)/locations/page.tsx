import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/ui";
import LocationsClient from "./LocationsClient";

export const dynamic = "force-dynamic";

export default async function LocationsPage() {
  const supabase = await createClient();
  const [{ data: locations }, { data: inv }] = await Promise.all([
    supabase.from("locations").select("*").eq("is_active", true).order("code"),
    supabase.from("inventory").select("location_id, quantity"),
  ]);

  const units = new Map<string, number>();
  for (const r of inv ?? []) units.set(r.location_id, (units.get(r.location_id) ?? 0) + r.quantity);

  const rows = (locations ?? []).map((l: any) => ({ ...l, units: units.get(l.id) ?? 0 }));

  return (
    <div>
      <PageHeader title="Lokasjoner" subtitle="Lagerplasser (sone / reol / hylle / bin)" />
      <LocationsClient locations={rows} />
    </div>
  );
}
