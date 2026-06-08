"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { pickLine } from "../actions";

export default function PickLine({
  lineId,
  soId,
  remaining,
  stock,
}: {
  lineId: string;
  soId: string;
  remaining: number;
  stock: { id: string; label: string; available: number }[];
}) {
  const router = useRouter();
  const [loc, setLoc] = useState(stock[0]?.id ?? "");
  const [qty, setQty] = useState(Math.min(remaining, stock[0]?.available ?? remaining));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (remaining <= 0) return <span className="badge bg-green-100 text-green-700">Plukket</span>;
  if (stock.length === 0) return <span className="badge bg-red-100 text-red-700">Ingen beholdning</span>;

  async function submit() {
    setBusy(true);
    setError(null);
    const res = await pickLine(lineId, loc, qty, soId);
    setBusy(false);
    if (res?.error) setError(res.error);
    else router.refresh();
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex items-center gap-2">
        <input
          type="number"
          min={1}
          max={remaining}
          value={qty}
          onChange={(e) => setQty(parseInt(e.target.value) || 0)}
          className="input w-20"
        />
        <select value={loc} onChange={(e) => setLoc(e.target.value)} className="input w-48">
          {stock.map((s) => (<option key={s.id} value={s.id}>{s.label} ({s.available})</option>))}
        </select>
        <button className="btn-primary" onClick={submit} disabled={busy || qty <= 0 || !loc}>
          Plukk
        </button>
      </div>
      {error && <span className="text-xs text-red-600">{error}</span>}
    </div>
  );
}
