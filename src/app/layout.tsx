import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "WMS — Warehouse Management",
  description: "Lagerstyringssystem bygget med Next.js og Supabase",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="no">
      <body>{children}</body>
    </html>
  );
}
