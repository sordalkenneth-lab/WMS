"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { createSalesOrder } from "./actions";

type Opt = { id: string; label: string; price: number };

export default function NewOrder({ products, suggestedNumber }: { products: Opt[]; suggestedNumber: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [orderNumber, setOrderNumber] = useState(suggestedNumber);
  const [customer, setCustomer] = useState("");
  const [note, setNote] = useState("");
  const [lines, setLines] = useState<{ product_id: string; ordered_qty: number; unit_price: number }[]>([
    { product_id: "", ordered_qty: 1, unit_price: 0 },
  ]);

  function setLine(i: number, patch: Partial<(typeof lines)[number]>) {
    setLines((ls) => ls.map((l, idx) => (idx === i ? { ...l, ...patch } : l)));
  }

  async function submit() {
    setSaving(true);
    setError(null);
    const res = await createSalesOrder({ order_number: orderNumber, customer: customer || null, note: note || null, lines });
    setSaving(false);
    if (res?.error) setError(res.error);
    else {
      setOpen(false);
      if (res?.id) router.push(`/orders/${res.id}`);
      router.refresh();
    }
  }

  return (
    <>
      <button className="btn-primary" onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4" /> Ny ordre
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/30" onClick={() => setOpen(false)}>
          <div className="h-full w-full max-w-lg overflow-y-auto bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="mb-4 text-lg font-bold">Ny ordre</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Ordrenummer *</label>
                <input className="input" value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)} />
              </div>
              <div>
                <label className="label">Kunde</label>
                <input className="input" value={customer} onChange={(e) => setCustomer(e.target.value)} />
              </div>
              <div className="col-span-2">
                <label className="label">Notat</label>
                <input className="input" value={note} onChange={(e) => setNote(e.target.value)} />
              </div>
            </div>

            <h3 className="mb-2 mt-5 text-sm font-semibold">Varelinjer</h3>
            <div className="space-y-2">
              {lines.map((l, i) => (
                <div key={i} className="flex items-end gap-2">
                  <div className="flex-1">
                    <select
                      className="input"
                      value={l.product_id}
                      onChange={(e) => {
                        const p = products.find((x) => x.id === e.target.value);
                        setLine(i, { product_id: e.target.value, unit_price: p?.price ?? l.unit_price });
                      }}
                    >
                      <option value="">Velg produkt…</option>
                      {products.map((p) => (<option key={p.id} value={p.id}>{p.label}</option>))}
                    </select>
                  </div>
                  <input
                    type="number"
                    min={1}
                    className="input w-20"
                    value={l.ordered_qty}
                    onChange={(e) => setLine(i, { ordered_qty: parseInt(e.target.value) || 0 })}
                  />
                  <input
                    type="number"
                    step="0.01"
                    className="input w-24"
                    value={l.unit_price}
                    onChange={(e) => setLine(i, { unit_price: parseFloat(e.target.value) || 0 })}
                  />
                  <button className="rounded p-2 hover:bg-gray-100" onClick={() => setLines((ls) => ls.filter((_, idx) => idx !== i))}>
                    <Trash2 className="h-4 w-4 text-red-500" />
                  </button>
                </div>
              ))}
            </div>
            <button className="btn-ghost mt-2" onClick={() => setLines((ls) => [...ls, { product_id: "", ordered_qty: 1, unit_price: 0 }])}>
              <Plus className="h-4 w-4" /> Legg til linje
            </button>

            {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

            <div className="mt-5 flex gap-2">
              <button className="btn-primary" onClick={submit} disabled={saving}>
                {saving ? "Lagrer…" : "Opprett ordre"}
              </button>
              <button className="btn-ghost" onClick={() => setOpen(false)}>Avbryt</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
