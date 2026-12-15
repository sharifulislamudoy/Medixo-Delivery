"use client";
// Asks the server what the customer will pay after the selected missing / returned boxes.
// The server uses the same calculation that saves the order, so the number shown is the number saved.
import { useEffect, useState } from "react";

export type InvoicePreview = {
  gross: number;
  ourSide: number;
  customerReturns: number;
  billed: number;
  offerBase: number;
  offerApplies: boolean;
  discount: number;
  total: number;
};

export function useInvoicePreview(path: string, body: Record<string, unknown>) {
  const [data, setData] = useState<{ before: InvoicePreview; invoice: InvoicePreview } | null>(null);
  const [loading, setLoading] = useState(false);
  const key = JSON.stringify(body);
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const t = setTimeout(async () => {
      try {
        const res = await fetch(path, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...JSON.parse(key), preview: true }),
        });
        if (res.ok && !cancelled) setData(await res.json());
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [path, key]);
  return { preview: data, loading };
}

export const taka = (n: number) => `৳${n.toFixed(2)}`;
