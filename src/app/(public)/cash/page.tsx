"use client";
// Today: cash in my hand, what I delivered, today's deliveries left due, boxes to hand back,
// and what shops on my route still owe (old dues can be taken at the shop's next delivery).
import { useEffect, useState } from "react";
import { Banknote, Phone, RotateCcw, Truck, Wallet } from "lucide-react";
import { taka } from "@/lib/money";

type Today = {
  date: string;
  cash: number;
  deliveredOrders: number;
  returnedOrders: number;
  deliveredTotal: number;
  payments: { id: string; amount: number; createdAt: string; note: string | null; order: { invoiceNo: string } | null; user: { name: string; shopName: string | null } }[];
  returnedItems: { name: string; qty: number; value: number }[];
  dueOrders: { id: string; invoiceNo: string; shop: string; total: number; paid: number; due: number }[];
  dueToday: number;
};
type Dues = { total: number; customers: { id: string; name: string; shopName: string | null; phone: string; address: string; due: number }[] };

export default function CashPage() {
  const [t, setT] = useState<Today | null>(null);
  const [d, setD] = useState<Dues | null>(null);
  const load = () => {
    fetch("/api/rider/today", { cache: "no-store" }).then((r) => r.ok && r.json()).then((x) => x && setT(x));
    fetch("/api/rider/dues", { cache: "no-store" }).then((r) => r.ok && r.json()).then((x) => x && setD(x));
  };
  useEffect(load, []);

  return (
    <div className="space-y-5">
      <section className="rounded-2xl bg-gradient-to-br from-[#156A98] to-[#0F9D8F] p-5 text-white shadow-md">
        <p className="flex items-center gap-1.5 text-sm text-white/80">
          <Banknote size={16} /> Cash in hand today
        </p>
        <p className="mt-1 text-4xl font-bold">{t ? taka(t.cash) : "–"}</p>
        <p className="mt-1 text-xs text-white/80">Hand this to the office at the end of the day</p>
        <div className="mt-4 grid grid-cols-3 gap-2 text-center text-sm">
          <div className="rounded-xl bg-white/15 py-2">
            <div className="text-xl font-bold">{t?.deliveredOrders ?? "–"}</div>
            <div className="text-[11px] text-white/80">Delivered</div>
          </div>
          <div className="rounded-xl bg-white/15 py-2">
            <div className="text-xl font-bold">{t?.returnedOrders ?? "–"}</div>
            <div className="text-[11px] text-white/80">Returned</div>
          </div>
          <div className="rounded-xl bg-white/15 py-2">
            <div className="truncate px-1 text-base font-bold sm:text-xl">{t ? taka(t.deliveredTotal) : "–"}</div>
            <div className="text-[11px] text-white/80">Delivered value</div>
          </div>
        </div>
      </section>

      <div className="grid gap-5 md:grid-cols-2">
        <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-100">
          <h2 className="mb-2 flex items-center gap-2 font-semibold">
            <Truck size={18} className="text-[#0F9D8F]" /> Money taken today
          </h2>
          {t && t.payments.length === 0 && <p className="py-4 text-sm text-slate-500">Nothing yet.</p>}
          <ul className="divide-y text-sm">
            {t?.payments.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 py-2">
                <div className="min-w-0">
                  <p className="truncate font-medium text-slate-800">{p.user.shopName || p.user.name}</p>
                  <p className="text-xs text-slate-500">
                    {p.order ? `#${p.order.invoiceNo}` : "Old due"} · {new Date(p.createdAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
                  </p>
                </div>
                <span className="font-semibold text-slate-900">{taka(p.amount)}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-100">
          <h2 className="mb-2 flex items-center gap-2 font-semibold">
            <RotateCcw size={18} className="text-red-500" /> Boxes to hand back
          </h2>
          {t && t.returnedItems.length === 0 && <p className="py-4 text-sm text-slate-500">No returns today.</p>}
          <ul className="divide-y text-sm">
            {t?.returnedItems.map((r) => (
              <li key={r.name} className="flex items-center justify-between gap-3 py-2">
                <span className="min-w-0 truncate text-slate-800">{r.name}</span>
                <span className="shrink-0 text-slate-600">
                  <b className="text-slate-900">{r.qty}</b> · {taka(r.value)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {t && t.dueOrders.length > 0 && (
        <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-100">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-semibold">
              <Wallet size={18} className="text-amber-600" /> Left due today
            </h2>
            <span className="text-sm font-semibold text-amber-700">{taka(t.dueToday)}</span>
          </div>
          <ul className="divide-y text-sm">
            {t.dueOrders.map((o) => (
              <li key={o.id} className="flex items-center justify-between gap-3 py-2">
                <div className="min-w-0">
                  <p className="truncate font-medium text-slate-900">{o.shop}</p>
                  <p className="text-xs text-slate-500">
                    #{o.invoiceNo} · {taka(o.total)}
                    {o.paid > 0 ? ` · paid ${taka(o.paid)}` : ""}
                  </p>
                </div>
                <span className="shrink-0 font-bold text-amber-700">{taka(o.due)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-100">
        <div className="mb-1 flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-semibold">
            <Wallet size={18} className="text-amber-600" /> Shops on my route that owe money
          </h2>
          {d && <span className="text-sm font-semibold text-amber-700">{taka(d.total)}</span>}
        </div>
        <p className="mb-2 text-xs text-slate-500">A shop can pay its old due when you deliver its next order: enter the money on the delivery screen. Money given at another time: take it to the office and they will write it down.</p>
        {d && d.customers.length === 0 && <p className="py-4 text-sm text-slate-500">No shop owes money. 🎉</p>}
        <ul className="divide-y">
          {d?.customers.map((c) => (
            <li key={c.id} className="flex items-start justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="truncate font-medium text-slate-900">{c.shopName || c.name}</p>
                <p className="truncate text-xs text-slate-500">{c.address}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <p className="font-bold text-amber-700">{taka(c.due)}</p>
                <a href={`tel:${c.phone}`} className="rounded-lg border border-slate-200 p-1.5 text-slate-600" aria-label="Call">
                  <Phone size={15} />
                </a>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
