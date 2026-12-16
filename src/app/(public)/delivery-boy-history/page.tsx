"use client";
// My finished deliveries in a month: status, amount, money taken on that visit, paid / due.
import { useEffect, useState } from "react";
import { CalendarDays } from "lucide-react";
import { taka } from "@/lib/money";

type H = {
  month: string;
  orders: { id: string; invoiceNo: string; orderDate: string; status: string; paymentStatus: string; totalAmount: number; customerName: string; customerShopName: string | null; collectedHere: number }[];
};
const PAY: Record<string, string> = { PAID: "bg-green-100 text-green-800", PARTIAL_PAID: "bg-amber-100 text-amber-800", DUE: "bg-red-100 text-red-700" };

export default function HistoryPage() {
  const [month, setMonth] = useState(() => new Date(Date.now() + 6 * 3600e3).toISOString().slice(0, 7));
  const [h, setH] = useState<H | null>(null);
  useEffect(() => {
    setH(null);
    fetch(`/api/rider/history?month=${month}`, { cache: "no-store" }).then((r) => r.ok && r.json()).then((x) => x && setH(x));
  }, [month]);
  const delivered = h?.orders.filter((o) => o.status === "DELIVERED") ?? [];
  const total = delivered.reduce((s, o) => s + Math.round(o.totalAmount * 100), 0) / 100;
  const collected = h?.orders.reduce((s, o) => s + Math.round(o.collectedHere * 100), 0) ?? 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">History</h1>
        <label className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 shadow-sm ring-1 ring-slate-100">
          <CalendarDays size={17} className="text-slate-400" />
          <input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} className="bg-transparent text-slate-900 outline-none" />
        </label>
      </div>
      <div className="grid grid-cols-3 gap-2 text-center">
        <Stat label="Delivered" value={String(delivered.length)} />
        <Stat label="Value" value={taka(total)} />
        <Stat label="Collected" value={taka(collected / 100)} />
      </div>
      <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-100">
        {!h && <div className="h-40 animate-pulse" />}
        {h && h.orders.length === 0 && <p className="p-8 text-center text-slate-500">No deliveries in this month.</p>}
        <ul className="divide-y">
          {h?.orders.map((o) => (
            <li key={o.id} className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate font-medium text-slate-900">{o.customerShopName || o.customerName}</p>
                <p className="text-xs text-slate-500">
                  #{o.invoiceNo} · {new Date(o.orderDate).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                  {o.collectedHere > 0 && <> · took {taka(o.collectedHere)}</>}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="font-semibold text-slate-900">{o.status === "RETURNED" ? "Returned" : taka(o.totalAmount)}</p>
                {o.status === "DELIVERED" && <span className={`mt-0.5 inline-block rounded-full px-2 py-0.5 text-[11px] font-medium ${PAY[o.paymentStatus]}`}>{o.paymentStatus.replace("_", " ").toLowerCase()}</span>}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-white py-3 shadow-sm ring-1 ring-slate-100">
      <div className="text-lg font-bold text-slate-900">{value}</div>
      <div className="text-[11px] uppercase tracking-wide text-slate-500">{label}</div>
    </div>
  );
}
