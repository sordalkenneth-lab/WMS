"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2 } from "lucide-react";
import type { Product, Supplier } from "@/lib/types";
import { saveProduct, deleteProduct } from "./actions";
import { EmptyRow } from "@/components/ui";

type Row = Product & { on_hand: number; supplier_name: string | null };

export default function ProductsClient({ products, suppliers }: { products: Row[]; suppliers: Supplier[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<Product | null>(null);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function openNew() {
    setEditing(null);
    setError(null);
    setOpen(true);
  }
  function openEdit(p: Product) {
    setEditing(p);
    setError(null);
    setOpen(true);
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const res = await saveProduct(new FormData(e.currentTarget));
    setSaving(false);
    if (res?.error) setError(res.error);
    else {
      setOpen(false);
      router.refresh();
    }
  }

  async function onDelete(id: string) {
    if (!confirm("Deaktivere dette produktet?")) return;
    await deleteProduct(id);
    router.refresh();
  }

  return (
    <>
      <div className="mb-4 flex justify-end">
        <button className="btn-primary" onClick={openNew}>
          <Plus className="h-4 w-4" /> Nytt produkt
        </button>
      </div>

      <div className="card overflow-x-auto p-0">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-100">
              <th className="th">SKU</th>
              <th className="th">Strekkode</th>
              <th className="th">Navn</th>
              <th className="th">Leverandør</th>
              <th className="th text-right">Kost</th>
              <th className="th text-right">Salg</th>
              <th className="th text-right">På lager</th>
              <th className="th text-right">Bestillingspkt</th>
              <th className="th"></th>
            </tr>
          </thead>
          <tbody>
            {products.length === 0 && <EmptyRow colSpan={9} text="Ingen produkter ennå" />}
            {products.map((p) => (
              <tr key={p.id} className="border-b border-gray-50 hover:bg-gray-50/60">
                <td className="td font-mono text-xs">{p.sku}</td>
                <td className="td font-mono text-xs text-gray-500">{p.barcode ?? "—"}</td>
                <td className="td font-medium">{p.name}</td>
                <td className="td text-gray-500">{p.supplier_name ?? "—"}</td>
                <td className="td text-right">{p.cost_price.toFixed(2)}</td>
                <td className="td text-right">{p.sale_price.toFixed(2)}</td>
                <td className={`td text-right font-semibold ${p.on_hand <= p.reorder_point ? "text-amber-700" : ""}`}>
                  {p.on_hand}
                </td>
                <td className="td text-right text-gray-400">{p.reorder_point}</td>
                <td className="td">
                  <div className="flex justify-end gap-1">
                    <button className="rounded p-1 hover:bg-gray-200" onClick={() => openEdit(p)} title="Rediger">
                      <Pencil className="h-4 w-4 text-gray-500" />
                    </button>
                    <button className="rounded p-1 hover:bg-gray-200" onClick={() => onDelete(p.id)} title="Deaktiver">
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/30" onClick={() => setOpen(false)}>
          <div className="h-full w-full max-w-md overflow-y-auto bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="mb-4 text-lg font-bold">{editing ? "Rediger produkt" : "Nytt produkt"}</h2>
            <form onSubmit={onSubmit} className="space-y-3">
              {editing && <input type="hidden" name="id" value={editing.id} />}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">SKU *</label>
                  <input name="sku" className="input" defaultValue={editing?.sku} required />
                </div>
                <div>
                  <label className="label">Strekkode</label>
                  <input name="barcode" className="input" defaultValue={editing?.barcode ?? ""} />
                </div>
              </div>
              <div>
                <label className="label">Navn *</label>
                <input name="name" className="input" defaultValue={editing?.name} required />
              </div>
              <div>
                <label className="label">Beskrivelse</label>
                <textarea name="description" className="input" rows={2} defaultValue={editing?.description ?? ""} />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="label">Enhet</label>
                  <input name="unit" className="input" defaultValue={editing?.unit ?? "pcs"} />
                </div>
                <div>
                  <label className="label">Kostpris</label>
                  <input name="cost_price" type="number" step="0.01" className="input" defaultValue={editing?.cost_price ?? 0} />
                </div>
                <div>
                  <label className="label">Salgspris</label>
                  <input name="sale_price" type="number" step="0.01" className="input" defaultValue={editing?.sale_price ?? 0} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Bestillingspunkt</label>
                  <input name="reorder_point" type="number" className="input" defaultValue={editing?.reorder_point ?? 0} />
                </div>
                <div>
                  <label className="label">Leverandør</label>
                  <select name="supplier_id" className="input" defaultValue={editing?.supplier_id ?? ""}>
                    <option value="">—</option>
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {error && <p className="text-sm text-red-600">{error}</p>}

              <div className="flex gap-2 pt-2">
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? "Lagrer…" : "Lagre"}
                </button>
                <button type="button" className="btn-ghost" onClick={() => setOpen(false)}>
                  Avbryt
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
