"use client";
// Deliveries as a table that fits a phone: serial, invoice, customer, items, amount.
// Tap the customer for the name, shop, phone, address and everything else.
import { Fragment, useState } from "react";
import Link from "next/link";
import { ChevronRight, Navigation, Phone, X } from "lucide-react";
import Modal from "@/components/ui/Modal";
import { taka } from "@/lib/money";
import { directionsUrl } from "@/components/map/geo";

export type OrderRow = {
  id: string;
  invoiceNo: string;
  customerName: string;
  customerShopName: string | null;
  customerPhone: string;
  customerAddress: string;
  totalAmount: number;
  items: number;
  location?: { lat: number; lng: number } | null;
};
type Props<T> = {
  orders: T[];
  /** small line under the amount (old due, paid / due) */
  note?: (o: T) => React.ReactNode;
  /** more lines in the details: [label, value] */
  details?: (o: T) => [string, React.ReactNode][];
  /** still to deliver: the invoice opens the delivery screen */
  deliver?: boolean;
};

/** A long invoice number breaks after a dash, never inside the digits. */
const breakable = (invoiceNo: string) => invoiceNo.split("-").map((part, i) => <Fragment key={i}>{i > 0 && <>-<wbr /></>}{part}</Fragment>);

export default function OrderTable<T extends OrderRow>({ orders, note, details, deliver }: Props<T>) {
  const [open, setOpen] = useState<T | null>(null);
  return (
    <>
      <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-100">
        <table className="w-full table-fixed text-[13px] sm:text-sm">
          <colgroup>
            <col className="w-7 sm:w-14" />
            <col className="w-[23%] sm:w-[20%]" />
            <col />
            <col className="w-10 sm:w-20" />
            <col className="w-[25%]" />
          </colgroup>
          <thead className="bg-slate-100 text-left text-[11px] uppercase text-slate-500">
            <tr>
              <th className="py-2.5 pl-3 font-semibold">#</th>
              <th className="px-1.5 py-2.5 font-semibold">Invoice</th>
              <th className="px-1.5 py-2.5 font-semibold">Customer</th>
              <th className="px-1 py-2.5 text-center font-semibold">Items</th>
              <th className="py-2.5 pl-1 pr-3 text-right font-semibold">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {orders.map((o, i) => (
              <tr key={o.id}>
                <td className="py-3 pl-3 text-slate-500">{i + 1}</td>
                <td className="break-words px-1.5 py-3 text-xs font-medium text-slate-900 sm:text-sm">
                  {deliver ? <Link href={`/orders/${o.id}`} className="text-[#156A98] underline underline-offset-2">{breakable(o.invoiceNo)}</Link> : breakable(o.invoiceNo)}
                </td>
                <td className="p-0">
                  <button onClick={() => setOpen(o)} className="w-full break-words px-1.5 py-3 text-left text-xs font-semibold sm:text-sm text-[#0b7268] active:bg-slate-100">{o.customerName}</button>
                </td>
                <td className="px-1 py-3 text-center text-slate-700">{o.items}</td>
                <td className="py-3 pl-1 pr-3 text-right font-bold text-slate-900">
                  {taka(o.totalAmount)}
                  {note?.(o)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal isOpen={!!open} onClose={() => setOpen(null)}>
        {open && (
          <div className="text-slate-900">
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-lg font-bold">{open.customerName}</h2>
              <button onClick={() => setOpen(null)} className="-mr-2 -mt-1 rounded-full p-1.5 text-slate-500 active:bg-slate-100" aria-label="Close"><X size={20} /></button>
            </div>
            <dl className="mt-3 max-h-[50vh] space-y-2 overflow-y-auto text-sm">
              {([
                ["Shop", open.customerShopName || "—"],
                ["Phone", open.customerPhone],
                ["Address", open.customerAddress],
                ["Invoice", open.invoiceNo],
                ["Items", open.items],
                ["This order", taka(open.totalAmount)],
                ...(details?.(open) ?? []),
              ] as [string, React.ReactNode][]).map(([label, value]) => (
                <div key={label} className="flex gap-3">
                  <dt className="w-24 shrink-0 text-slate-500">{label}</dt>
                  <dd className="min-w-0 flex-1 break-words font-medium">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <a href={`tel:${open.customerPhone}`} className="flex items-center justify-center gap-1.5 rounded-xl bg-[#0F9D8F]/10 py-2.5 text-sm font-medium text-[#0b7268]"><Phone size={16} /> Call</a>
              <a href={directionsUrl(open.location ?? null, open.customerAddress)} target="_blank" rel="noopener" className="flex items-center justify-center gap-1.5 rounded-xl bg-[#156A98]/10 py-2.5 text-sm font-medium text-[#156A98]"><Navigation size={16} /> Directions</a>
            </div>
            {deliver && (
              <Link href={`/orders/${open.id}`} className="mt-2 flex items-center justify-center gap-1 rounded-xl bg-gradient-to-r from-[#156A98] to-[#0F9D8F] py-3 font-semibold text-white">
                Deliver <ChevronRight size={18} />
              </Link>
            )}
          </div>
        )}
      </Modal>
    </>
  );
}
