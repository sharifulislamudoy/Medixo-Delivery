"use client";
// Today's deliveries: one card per order, the shop's old due shown, tap to deliver.
// With the shop's pin: distance from here, nearest first, a map of all stops, and Directions (Google Maps).
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ChevronRight, List, Map as MapIcon, MapPin, Navigation, Package, Phone, RefreshCw, Search } from "lucide-react";
import { taka } from "@/lib/money";
import { directionsUrl, distanceM, showDistance } from "@/components/map/geo";
import { useLiveLocation } from "@/components/rider/LiveLocation";

const MapView = dynamic(() => import("@/components/map/MapView"), { ssr: false, loading: () => <div className="h-[60vh] animate-pulse rounded-xl bg-slate-200" /> });

type Order = {
  id: string;
  invoiceNo: string;
  customerName: string;
  customerShopName: string | null;
  customerPhone: string;
  customerAddress: string;
  totalAmount: number;
  items: number;
  previousDue: number;
  /** the shop's pin, if it has one */
  location: { lat: number; lng: number; accuracy: number | null } | null;
};
type Data = { code: string | null; name: string; orders: Order[]; toCollect: number };

export default function OrdersPage() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState(false);
  const [q, setQ] = useState("");
  const [showMap, setShowMap] = useState(false);
  const { position } = useLiveLocation();
  const load = () => {
    setError(false);
    fetch("/api/rider/orders", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setData)
      .catch(() => setError(true));
  };
  useEffect(load, []);

  const today = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
  const t = q.trim().toLowerCase();
  // distance from here (straight line); nearest first once the phone knows where it is
  const list = (data?.orders ?? [])
    .filter((o) => !t || [o.customerShopName, o.customerName, o.customerPhone, o.customerAddress, o.invoiceNo].some((v) => v?.toLowerCase().includes(t)))
    .map((o) => ({ ...o, away: position && o.location ? distanceM(position, o.location) : null }))
    .sort((a, b) => (a.away ?? Infinity) - (b.away ?? Infinity));
  const pinned = list.filter((o) => o.location);

  return (
    <div className="space-y-4">
      <section className="rounded-2xl bg-gradient-to-br from-[#156A98] to-[#0F9D8F] p-5 text-white shadow-md">
        <p className="text-sm text-white/80">{today}</p>
        <h1 className="mt-0.5 text-2xl font-bold">My deliveries</h1>
        <div className="mt-4 grid grid-cols-3 gap-3 text-center">
          <div className="rounded-xl bg-white/15 py-2">
            <div className="text-2xl font-bold">{data?.orders.length ?? "–"}</div>
            <div className="text-[11px] uppercase tracking-wide text-white/80">Orders</div>
          </div>
          <div className="col-span-2 rounded-xl bg-white/15 py-2">
            <div className="text-2xl font-bold">{data ? taka(data.toCollect) : "–"}</div>
            <div className="text-[11px] uppercase tracking-wide text-white/80">Value of today's orders</div>
          </div>
        </div>
        {data?.code && <p className="mt-3 text-xs text-white/80">Route {data.code}</p>}
      </section>

      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 text-slate-400" size={18} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Shop, phone, address, invoice" className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-slate-900 outline-none focus:border-[#0F9D8F] focus:ring-2 focus:ring-[#0F9D8F]/30" />
        </div>
        <button onClick={() => setShowMap((v) => !v)} className={`flex items-center gap-1 rounded-xl border px-3 text-sm font-medium ${showMap ? "border-[#0F9D8F] bg-[#0F9D8F] text-white" : "border-slate-200 bg-white text-slate-600"}`} aria-label={showMap ? "Show list" : "Show map"}>
          {showMap ? <List size={18} /> : <MapIcon size={18} />} {showMap ? "List" : "Map"}
        </button>
        <button onClick={load} className="rounded-xl border border-slate-200 bg-white px-3 text-slate-600 active:bg-slate-100" aria-label="Refresh">
          <RefreshCw size={18} />
        </button>
      </div>

      {showMap && data && (
        <div className="space-y-2">
          <MapView
            className="h-[60vh]"
            markers={[
              ...pinned.map((o, i) => ({
                id: o.id, lat: o.location!.lat, lng: o.location!.lng, kind: (i === 0 && position ? "target" : "shop-active") as "target" | "shop-active",
                label: `${i + 1}. ${o.customerShopName || o.customerName}`,
                popup: `<b>${(o.customerShopName || o.customerName).replace(/</g, "&lt;")}</b><br/>#${o.invoiceNo}${o.away != null ? ` · ${showDistance(o.away)}` : ""}<br/><a href="${directionsUrl(o.location)}" target="_blank" rel="noopener">Directions</a> · <a href="/orders/${o.id}">Deliver</a>`,
              })),
              ...(position ? [{ id: "me", lat: position.lat, lng: position.lng, kind: "me" as const, label: "You", accuracy: position.accuracy }] : []),
            ]}
            lines={position && pinned[0] ? [{ from: position, to: pinned[0].location!, dashed: true }] : []}
          />
          <p className="text-xs text-slate-500">
            Numbers = nearest first. Tap a pin for Directions.{list.length > pinned.length && ` ${list.length - pinned.length} shop(s) have no map location yet: use the address.`}
          </p>
        </div>
      )}

      {error && <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">Could not load orders. Check the internet and tap refresh.</p>}
      {!data && !error && [0, 1, 2].map((i) => <div key={i} className="h-36 animate-pulse rounded-2xl bg-white" />)}
      {data && !data.code && <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800">You have no delivery route yet. Ask the admin to assign one.</p>}
      {data?.code && list.length === 0 && (
        <div className="rounded-2xl bg-white p-10 text-center text-slate-500">
          <Package className="mx-auto mb-2 text-slate-300" size={40} />
          {q ? "No order matches." : "No orders to deliver right now."}
        </div>
      )}

      <div className="grid gap-3 md:grid-cols-2">
        {list.map((o) => (
          <div key={o.id} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-100">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="truncate text-lg font-semibold text-slate-900">{o.customerShopName || o.customerName}</h2>
                {o.customerShopName && <p className="truncate text-sm text-slate-500">{o.customerName}</p>}
              </div>
              <div className="flex shrink-0 gap-1.5">
                <a href={directionsUrl(o.location, o.customerAddress)} target="_blank" rel="noopener" className="flex items-center gap-1.5 rounded-full bg-[#156A98]/10 px-3 py-1.5 text-sm font-medium text-[#156A98]">
                  <Navigation size={15} /> Directions
                </a>
                <a href={`tel:${o.customerPhone}`} className="flex items-center gap-1.5 rounded-full bg-[#0F9D8F]/10 px-3 py-1.5 text-sm font-medium text-[#0b7268]">
                  <Phone size={15} /> Call
                </a>
              </div>
            </div>
            <p className="mt-2 flex items-start gap-1.5 text-sm text-slate-600">
              <MapPin size={15} className="mt-0.5 shrink-0 text-slate-400" /> {o.customerAddress}
            </p>
            <p className="mt-1 text-xs">
              {o.location ? (
                o.away != null ? <span className="font-semibold text-[#156A98]">{showDistance(o.away)} away</span> : <span className="text-slate-500">Map location saved</span>
              ) : (
                <span className="text-amber-700">No map location yet: Directions searches the address</span>
              )}
            </p>
            <div className="mt-3 flex items-end justify-between gap-3 border-t border-dashed border-slate-200 pt-3">
              <div className="text-sm text-slate-500">
                #{o.invoiceNo} · {o.items} item(s)
                {o.previousDue > 0 && <div className="mt-1 inline-block rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">Old due {taka(o.previousDue)}</div>}
              </div>
              <div className="text-right">
                <div className="text-xs text-slate-500">This order</div>
                <div className="text-xl font-bold text-slate-900">{taka(o.totalAmount)}</div>
              </div>
            </div>
            <Link href={`/orders/${o.id}`} className="mt-3 flex items-center justify-center gap-1 rounded-xl bg-gradient-to-r from-[#156A98] to-[#0F9D8F] py-3 font-semibold text-white active:scale-[0.99]">
              Deliver <ChevronRight size={18} />
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
