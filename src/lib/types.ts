export type UserRole = "admin" | "manager" | "operator" | "viewer";

export type Profile = {
  id: string;
  full_name: string | null;
  email: string | null;
  role: UserRole;
  created_at: string;
};

export type Supplier = {
  id: string;
  name: string;
  contact: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  is_active: boolean;
};

export type Product = {
  id: string;
  sku: string;
  barcode: string | null;
  name: string;
  description: string | null;
  unit: string;
  cost_price: number;
  sale_price: number;
  reorder_point: number;
  supplier_id: string | null;
  is_active: boolean;
};

export type Location = {
  id: string;
  code: string;
  name: string | null;
  zone: string | null;
  is_pickable: boolean;
  is_active: boolean;
};

export type PurchaseOrder = {
  id: string;
  po_number: string;
  supplier_id: string | null;
  status: "draft" | "ordered" | "partially_received" | "received" | "cancelled";
  expected_at: string | null;
  note: string | null;
  created_at: string;
};

export type SalesOrder = {
  id: string;
  order_number: string;
  customer: string | null;
  status: "draft" | "allocated" | "partially_picked" | "picked" | "shipped" | "cancelled";
  note: string | null;
  created_at: string;
};

/** Role ranking — higher number = more privileges. */
export const ROLE_RANK: Record<UserRole, number> = {
  viewer: 0,
  operator: 1,
  manager: 2,
  admin: 3,
};

export function hasRole(role: UserRole | undefined, min: UserRole): boolean {
  if (!role) return false;
  return ROLE_RANK[role] >= ROLE_RANK[min];
}
