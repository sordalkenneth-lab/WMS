"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { receiveLine } from "../actions";

export default function ReceiveLine({
  lineId,
  poId,
  remaining,
  locations,
}: {
  lineId: string;
  poId: string;
  remaining: number;
  locations: { id: string; label: string }[];
}) {
  const router = useRouter();
  const [qty, setQty] = useState(remaining);
  const [loc, setLoc] = useState(locations[0]?.id ?? "");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (remaining <= 0) return <span className="badge bg-green-100 text-green-700">Mottatt</span>;

  async function submit() {
    setBusy(true);
    setError(null);
    const res = await receiveLine(lineId, loc, qty, poId);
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
        <select value={loc} onChange={(e) => setLoc(e.target.value)} className="input w-40">
          {locations.map((l) => (<option key={l.id} value={l.id}>{l.label}</option>))}
        </select>
        <button className="btn-primary" onClick={submit} disabled={busy || qty <= 0 || !loc}>
          Motta
        </button>
      </div>
      {error && <span className="text-xs text-red-600">{error}</span>}
    </div>
  );
}
