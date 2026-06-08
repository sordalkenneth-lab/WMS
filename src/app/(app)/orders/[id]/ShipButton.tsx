"use client";

import { useRouter } from "next/navigation";
import { Truck } from "lucide-react";
import { shipOrder } from "../actions";

export default function ShipButton({ id, disabled }: { id: string; disabled: boolean }) {
  const router = useRouter();
  return (
    <button
      className="btn-primary"
      disabled={disabled}
      title={disabled ? "Alle linjer må være plukket først" : ""}
      onClick={async () => {
        await shipOrder(id);
        router.refresh();
      }}
    >
      <Truck className="h-4 w-4" /> Send ordre
    </button>
  );
}
