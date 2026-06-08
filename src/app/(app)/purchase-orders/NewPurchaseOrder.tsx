"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { createPurchaseOrder } from "./actions";

type Opt = { id: string; label: string; cost: number };

export default function NewPurchaseOrder({
  products,
  suppliers,
  suggestedNumber,
}: {
  products: Opt[];
  suppliers: { id: string; name: string }[];
  suggestedNumber: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [poNumber, setPoNumber] = useState(suggestedNumber);
  const [supplierId, setSupplierId] = useState("");
  const [expected, setExpected] = useState("");
  const [note, setNote] = useState("");
  const [lines, setLines] = useState<{ product_id: string; ordered_qty: number; unit_cost: number }[]>([
    { product_id: "", ordered_qty: 1, unit_cost: 0 },
  ]);

  function setLine(i: number, patch: Partial<(typeof lines)[number]>) {
    setLines((ls) => ls.map((l, idx) => (idx === i ? { ...l, ...patch } : l)));
  }

  async function submit() {
    setSaving(true);
    setError(null);
    const res = await createPurchaseOrder({
      po_number: poNumber,
      supplier_id: supplierId || null,
      expected_at: expected || null,
      note: note || null,
      lines,
    });
    setSaving(false);
    if (res?.error) setError(res.error);
    else {
      setOpen(false);
      if (res?.id) router.push(`/purchase-orders/${res.id}`);
      router.refresh();
    }
  }

  return (
    <>
      <button className="btn-primary" onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4" /> Ny innkjøpsordre
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/30" onClick={() => setOpen(false)}>
          <div className="h-full w-full max-w-lg overflow-y-auto bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="mb-4 text-lg font-bold">Ny innkjøpsordre</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">PO-nummer *</label>
                <input className="input" value={poNumber} onChange={(e) => setPoNumber(e.target.value)} />
              </div>
              <div>
                <label className="label">Leverandør</label>
                <select className="input" value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>
                  <option value="">—</option>
                  {suppliers.map((s) => (<option key={s.id} value={s.id}>{s.name}</option>))}
                </select>
              </div>
              <div>
                <label className="label">Forventet dato</label>
                <input type="date" className="input" value={expected} onChange={(e) => setExpected(e.target.value)} />
              </div>
              <div>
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
                        setLine(i, { product_id: e.target.value, unit_cost: p?.cost ?? l.unit_cost });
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
                    value={l.unit_cost}
                    onChange={(e) => setLine(i, { unit_cost: parseFloat(e.target.value) || 0 })}
                  />
                  <button className="rounded p-2 hover:bg-gray-100" onClick={() => setLines((ls) => ls.filter((_, idx) => idx !== i))}>
                    <Trash2 className="h-4 w-4 text-red-500" />
                  </button>
                </div>
              ))}
            </div>
            <button className="btn-ghost mt-2" onClick={() => setLines((ls) => [...ls, { product_id: "", ordered_qty: 1, unit_cost: 0 }])}>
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
