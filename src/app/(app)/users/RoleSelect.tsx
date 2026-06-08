"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { UserRole } from "@/lib/types";
import { updateRole } from "./actions";

const ROLES: UserRole[] = ["viewer", "operator", "manager", "admin"];

export default function RoleSelect({ userId, role, self }: { userId: string; role: UserRole; self: boolean }) {
  const router = useRouter();
  const [value, setValue] = useState<UserRole>(role);
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex flex-col items-end gap-0.5">
      <select
        className="input w-32"
        value={value}
        disabled={self}
        title={self ? "Du kan ikke endre din egen rolle" : ""}
        onChange={async (e) => {
          const next = e.target.value as UserRole;
          setValue(next);
          const res = await updateRole(userId, next);
          if (res?.error) {
            setError(res.error);
            setValue(role);
          } else {
            setError(null);
            router.refresh();
          }
        }}
      >
        {ROLES.map((r) => (<option key={r} value={r}>{r}</option>))}
      </select>
      {error && <span className="text-xs text-red-600">{error}</span>}
    </div>
  );
}
