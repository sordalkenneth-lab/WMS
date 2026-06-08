"use client";

import { useState } from "react";
import { PackageSearch } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { PageHeader } from "@/components/ui";
import BarcodeScanner from "@/components/BarcodeScanner";

type Result = {
  product: { sku: string; name: string; unit: string } | null;
  stock: { location: string; quantity: number }[];
  notFound?: string;
};

export default function ScanPage() {
  const supabase = createClient();
  const [result, setResult] = useState<Result | null>(null);
  const [loading, setLoading] = useState(false);

  async function lookup(code: string) {
    setLoading(true);
    // Match on barcode first, fall back to SKU.
    const { data: product } = await supabase
      .from("products")
      .select("id, sku, name, unit")
      .or(`barcode.eq.${code},sku.eq.${code}`)
      .maybeSingle();

    if (!product) {
      setResult({ product: null, stock: [], notFound: code });
      setLoading(false);
      return;
    }

    const { data: inv } = await supabase
      .from("inventory")
      .select("quantity, locations(code)")
      .eq("product_id", product.id)
      .gt("quantity", 0);

    setResult({
      product,
      stock: (inv ?? []).map((r: any) => ({ location: r.locations?.code ?? "—", quantity: r.quantity })),
    });
    setLoading(false);
  }

  const total = result?.stock.reduce((s, r) => s + r.quantity, 0) ?? 0;

  return (
    <div className="max-w-lg">
      <PageHeader title="Skann" subtitle="Slå opp et produkt med strekkode eller QR" />

      <div className="card mb-4">
        <BarcodeScanner onDetected={lookup} />
      </div>

      {loading && <p className="text-sm text-gray-500">Slår opp…</p>}

      {result?.notFound && (
        <div className="card border-amber-200 bg-amber-50">
          <p className="text-sm text-amber-800">
            Fant ingen produkt for kode <span className="font-mono">{result.notFound}</span>.
          </p>
        </div>
      )}

      {result?.product && (
        <div className="card">
          <div className="mb-3 flex items-center gap-2">
            <PackageSearch className="h-5 w-5 text-brand-600" />
            <div>
              <p className="font-semibold">{result.product.name}</p>
              <p className="font-mono text-xs text-gray-500">{result.product.sku}</p>
            </div>
            <span className="ml-auto text-right">
              <span className="block text-2xl font-bold">{total}</span>
              <span className="text-xs text-gray-400">{result.product.unit} totalt</span>
            </span>
          </div>
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="th">Lokasjon</th>
                <th className="th text-right">Antall</th>
              </tr>
            </thead>
            <tbody>
              {result.stock.length === 0 && (
                <tr>
                  <td colSpan={2} className="px-3 py-6 text-center text-sm text-gray-400">
                    Ingen beholdning
                  </td>
                </tr>
              )}
              {result.stock.map((s) => (
                <tr key={s.location} className="border-b border-gray-50">
                  <td className="td font-mono text-xs">{s.location}</td>
                  <td className="td text-right font-semibold">{s.quantity}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
