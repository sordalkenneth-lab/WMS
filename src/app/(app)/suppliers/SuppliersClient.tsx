"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import type { Supplier } from "@/lib/types";
import { saveSupplier, deleteSupplier } from "./actions";
import { EmptyRow } from "@/components/ui";

export default function SuppliersClient({ suppliers }: { suppliers: Supplier[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const res = await saveSupplier(new FormData(e.currentTarget));
    if (res?.error) setError(res.error);
    else {
      setOpen(false);
      setError(null);
      router.refresh();
    }
  }
  async function onDelete(id: string) {
    if (!confirm("Deaktivere leverandøren?")) return;
    await deleteSupplier(id);
    router.refresh();
  }

  return (
    <>
      <div className="mb-4 flex justify-end">
        <button className="btn-primary" onClick={() => setOpen(!open)}>
          <Plus className="h-4 w-4" /> Ny leverandør
        </button>
      </div>

      {open && (
        <form onSubmit={onSubmit} className="card mb-4 grid grid-cols-2 gap-3 md:grid-cols-3">
          <div>
            <label className="label">Navn *</label>
            <input name="name" className="input" required />
          </div>
          <div>
            <label className="label">Kontaktperson</label>
            <input name="contact" className="input" />
          </div>
          <div>
            <label className="label">E-post</label>
            <input name="email" type="email" className="input" />
          </div>
          <div>
            <label className="label">Telefon</label>
            <input name="phone" className="input" />
          </div>
          <div className="md:col-span-2">
            <label className="label">Adresse</label>
            <input name="address" className="input" />
          </div>
          <div className="flex items-end md:col-span-3">
            <button className="btn-primary">Lagre</button>
          </div>
          {error && <p className="col-span-full text-sm text-red-600">{error}</p>}
        </form>
      )}

      <div className="card overflow-x-auto p-0">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-100">
              <th className="th">Navn</th>
              <th className="th">Kontakt</th>
              <th className="th">E-post</th>
              <th className="th">Telefon</th>
              <th className="th"></th>
            </tr>
          </thead>
          <tbody>
            {suppliers.length === 0 && <EmptyRow colSpan={5} text="Ingen leverandører" />}
            {suppliers.map((s) => (
              <tr key={s.id} className="border-b border-gray-50">
                <td className="td font-medium">{s.name}</td>
                <td className="td">{s.contact ?? "—"}</td>
                <td className="td text-gray-500">{s.email ?? "—"}</td>
                <td className="td text-gray-500">{s.phone ?? "—"}</td>
                <td className="td text-right">
                  <button className="rounded p-1 hover:bg-gray-200" onClick={() => onDelete(s.id)}>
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
