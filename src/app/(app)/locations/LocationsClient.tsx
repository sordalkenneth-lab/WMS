"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import type { Location } from "@/lib/types";
import { saveLocation, deleteLocation } from "./actions";
import { EmptyRow } from "@/components/ui";

export default function LocationsClient({ locations }: { locations: (Location & { units: number })[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const res = await saveLocation(new FormData(e.currentTarget));
    if (res?.error) setError(res.error);
    else {
      setOpen(false);
      setError(null);
      router.refresh();
    }
  }
  async function onDelete(id: string) {
    if (!confirm("Deaktivere lokasjonen?")) return;
    await deleteLocation(id);
    router.refresh();
  }

  return (
    <>
      <div className="mb-4 flex justify-end">
        <button className="btn-primary" onClick={() => setOpen(!open)}>
          <Plus className="h-4 w-4" /> Ny lokasjon
        </button>
      </div>

      {open && (
        <form onSubmit={onSubmit} className="card mb-4 grid grid-cols-2 gap-3 md:grid-cols-5">
          <div>
            <label className="label">Kode *</label>
            <input name="code" className="input" placeholder="A-01-01-A" required />
          </div>
          <div>
            <label className="label">Navn</label>
            <input name="name" className="input" />
          </div>
          <div>
            <label className="label">Sone</label>
            <input name="zone" className="input" />
          </div>
          <label className="flex items-end gap-2 pb-2 text-sm">
            <input type="checkbox" name="is_pickable" defaultChecked /> Plukkbar
          </label>
          <div className="flex items-end">
            <button className="btn-primary w-full">Lagre</button>
          </div>
          {error && <p className="col-span-full text-sm text-red-600">{error}</p>}
        </form>
      )}

      <div className="card overflow-x-auto p-0">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-100">
              <th className="th">Kode</th>
              <th className="th">Navn</th>
              <th className="th">Sone</th>
              <th className="th">Plukkbar</th>
              <th className="th text-right">Enheter</th>
              <th className="th"></th>
            </tr>
          </thead>
          <tbody>
            {locations.length === 0 && <EmptyRow colSpan={6} text="Ingen lokasjoner" />}
            {locations.map((l) => (
              <tr key={l.id} className="border-b border-gray-50">
                <td className="td font-mono text-xs">{l.code}</td>
                <td className="td">{l.name ?? "—"}</td>
                <td className="td">{l.zone ?? "—"}</td>
                <td className="td">{l.is_pickable ? "Ja" : "Nei"}</td>
                <td className="td text-right font-semibold">{l.units}</td>
                <td className="td text-right">
                  <button className="rounded p-1 hover:bg-gray-200" onClick={() => onDelete(l.id)}>
                    <Trash2 className="h-4 w-4 text-red-500" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
