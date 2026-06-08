"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, SlidersHorizontal, ArrowLeftRight } from "lucide-react";
import { EmptyRow } from "@/components/ui";
import { adjustStock, transferStock } from "./actions";

type Row = {
  product_id: string;
  location_id: string;
  sku: string;
  product: string;
  location: string;
  quantity: number;
};
type Opt = { id: string; label: string };

export default function InventoryClient({
  rows,
  products,
  locations,
}: {
  rows: Row[];
  products: Opt[];
  locations: Opt[];
}) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [tab, setTab] = useState<"adjust" | "transfer" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const t = q.toLowerCase();
    return rows.filter((r) => r.sku.toLowerCase().includes(t) || r.product.toLowerCase().includes(t) || r.location.toLowerCase().includes(t));
  }, [rows, q]);

  async function run(fn: (fd: FormData) => Promise<any>, e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const res = await fn(new FormData(e.currentTarget));
    if (res?.error) setError(res.error);
    else {
      setError(null);
      setTab(null);
      router.refresh();
    }
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-400" />
          <input className="input pl-8" placeholder="Søk produkt, SKU eller lokasjon…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <button className="btn-ghost" onClick={() => setTab(tab === "adjust" ? null : "adjust")}>
          <SlidersHorizontal className="h-4 w-4" /> Juster
        </button>
        <button className="btn-ghost" onClick={() => setTab(tab === "transfer" ? null : "transfer")}>
          <ArrowLeftRight className="h-4 w-4" /> Flytt
        </button>
      </div>

      {tab === "adjust" && (
        <form onSubmit={(e) => run(adjustStock, e)} className="card mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
          <div>
            <label className="label">Produkt</label>
            <select name="product_id" className="input" required>
              <option value="">Velg…</option>
              {products.map((p) => (<option key={p.id} value={p.id}>{p.label}</option>))}
            </select>
          </div>
          <div>
            <label className="label">Lokasjon</label>
            <select name="location_id" className="input" required>
              <option value="">Velg…</option>
              {locations.map((l) => (<option key={l.id} value={l.id}>{l.label}</option>))}
            </select>
          </div>
          <div>
            <label className="label">Endring (+/-)</label>
            <input name="delta" type="number" className="input" placeholder="f.eks. -3" required />
          </div>
          <div className="flex items-end gap-2">
            <input name="note" className="input" placeholder="Notat" />
            <button className="btn-primary">Lagre</button>
          </div>
          {error && <p className="col-span-full text-sm text-red-600">{error}</p>}
        </form>
      )}

      {tab === "transfer" && (
        <form onSubmit={(e) => run(transferStock, e)} className="card mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
          <div>
            <label className="label">Produkt</label>
            <select name="product_id" className="input" required>
              <option value="">Velg…</option>
              {products.map((p) => (<option key={p.id} value={p.id}>{p.label}</option>))}
            </select>
          </div>
          <div>
            <label className="label">Fra lokasjon</label>
            <select name="from_id" className="input" required>
              <option value="">Velg…</option>
              {locations.map((l) => (<option key={l.id} value={l.id}>{l.label}</option>))}
            </select>
          </div>
          <div>
            <label className="label">Til lokasjon</label>
            <select name="to_id" className="input" required>
              <option value="">Velg…</option>
              {locations.map((l) => (<option key={l.id} value={l.id}>{l.label}</option>))}
            </select>
          </div>
          <div className="flex items-end gap-2">
            <input name="qty" type="number" min={1} className="input" placeholder="Antall" required />
            <button className="btn-primary">Flytt</button>
          </div>
          {error && <p className="col-span-full text-sm text-red-600">{error}</p>}
        </form>
      )}

      <div className="card overflow-x-auto p-0">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-100">
              <th className="th">SKU</th>
              <th className="th">Produkt</th>
              <th className="th">Lokasjon</th>
              <th className="th text-right">Antall</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && <EmptyRow colSpan={4} text="Ingen beholdning" />}
            {filtered.map((r) => (
              <tr key={r.product_id + r.location_id} className="border-b border-gray-50">
                <td className="td font-mono text-xs">{r.sku}</td>
                <td className="td">{r.product}</td>
                <td className="td font-mono text-xs">{r.location}</td>
                <td className={`td text-right font-semibold ${r.quantity <= 0 ? "text-red-600" : ""}`}>{r.quantity}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
