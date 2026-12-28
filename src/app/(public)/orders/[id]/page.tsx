"use client";
// Deliver one order. One screen for every case at the door:
//   all good & paid · some returned · all returned · kept but not paid (due) · part paid · left out in packing
// The bill is worked out by the server (same maths as invoices), live as the delivery man taps.
import { use, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowLeft, CheckCircle2, ChevronDown, Minus, PackageX, Phone, Plus, RotateCcw, Undo2 } from "lucide-react";
import toast from "react-hot-toast";
import { paisa, taka } from "@/lib/money";
import ShopPinBox from "@/components/rider/ShopPinBox";

type Line = {
  id: string;
  productId: string;
  quantity: number;
  price: number;
  shortQuantity: number;
  missingQuantity: number;
  returnedQuantity: number;
  faultReturnQuantity: number;
  product: { name: string; image: string };
};
type Loaded = {
  order: {
    id: string;
    invoiceNo: string;
    status: string;
    customerName: string;
    customerShopName: string | null;
    customerPhone: string;
    customerAddress: string;
    userId: string;
    items: Line[];
  };
  previousDue: number;
  advance: number;
  shopLocation: { lat: number; lng: number; accuracy: number | null } | null;
  locationSuggestedAt: string | null;
};
type Invoice = { gross: number; ourSide: number; customerReturns: number; billed: number; offerApplies: boolean; discount: number; total: number };
type Summary = {
  status: "DELIVERED" | "RETURNED";
  invoice: Invoice;
  previousDue: number;
  orderDue: number;
  /** this order + old due: the most that can be taken */
  totalDue: number;
  collected: number;
  forOrder?: number;
  forOldDue?: number;
  orderDueAfter: number;
  previousDueAfter?: number;
  dueAfter: number;
};
type Change = { missing: number; returned: number; fault: number };

const kept = (l: Line) => l.quantity - l.shortQuantity - l.missingQuantity - l.returnedQuantity - l.faultReturnQuantity;

export default function DeliverPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [data, setData] = useState<Loaded | null>(null);
  const [loadError, setLoadError] = useState("");
  const [changes, setChanges] = useState<Record<string, Change>>({});
  const [open, setOpen] = useState<string | null>(null);
  const [collected, setCollected] = useState<string>("");
  const [summary, setSummary] = useState<Summary | null>(null);
  const [previewError, setPreviewError] = useState("");
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState<Summary | null>(null);
  const seq = useRef(0);

  useEffect(() => {
    fetch(`/api/rider/orders/${id}`, { cache: "no-store" })
      .then(async (r) => (r.ok ? r.json() : Promise.reject((await r.json().catch(() => ({}))).message || "Could not load the order")))
      .then(setData)
      .catch((e) => setLoadError(String(e)));
  }, [id]);

  const items = useMemo(
    () =>
      Object.entries(changes)
        .filter(([, c]) => c.missing || c.returned || c.fault)
        .map(([productId, c]) => ({ productId, missingQuantity: c.missing, returnedQuantity: c.returned, faultReturnQuantity: c.fault })),
    [changes],
  );

  // live bill from the server
  useEffect(() => {
    if (!data || data.order.status !== "SHIPPED") return;
    const n = ++seq.current;
    const t = setTimeout(async () => {
      const r = await fetch(`/api/rider/orders/${id}/complete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // the bill does not depend on the money: ask with 0, work out what is left here
        body: JSON.stringify({ items, collected: 0, preview: true }),
      });
      const d = await r.json().catch(() => ({}));
      if (n !== seq.current) return;
      if (r.ok) {
        setSummary(d);
        setPreviewError("");
      } else setPreviewError(d.message || "Check the numbers");
    }, 250);
    return () => clearTimeout(t);
  }, [items, data, id]);

  if (loadError) return <Notice text={loadError} />;
  if (!data) return <div className="space-y-3">{[0, 1, 2].map((i) => <div key={i} className="h-24 animate-pulse rounded-2xl bg-white" />)}</div>;
  const o = data.order;
  if (o.status !== "SHIPPED" && !done) return <Notice text={`This order is already ${o.status.toLowerCase()}.`} />;

  const set = (pid: string, key: keyof Change, v: number, line: Line) => {
    setChanges((prev) => {
      const c: Change = { ...(prev[pid] ?? { missing: 0, returned: 0, fault: 0 }) };
      const others = (["missing", "returned", "fault"] as const).filter((k) => k !== key).reduce((s, k) => s + c[k], 0);
      c[key] = Math.max(0, Math.min(v, kept(line) - others));
      return { ...prev, [pid]: c };
    });
  };
  const wholeReturn = () => {
    const next: Record<string, Change> = {};
    for (const l of o.items) if (kept(l) > 0) next[l.productId] = { missing: 0, returned: kept(l), fault: 0 };
    setChanges(next);
    setOpen(null);
  };
  const allBack = summary?.status === "RETURNED";
  const thisOrder = summary ? (allBack ? 0 : summary.invoice.total) : 0;
  const took = collected === "" ? 0 : Number(collected);
  // the shop may also pay its old due now: up to this order + old due
  const tooMuch = !!summary && (!Number.isFinite(took) || took < 0 || paisa(took) > paisa(summary.totalDue));
  const forOrder = summary ? Math.min(paisa(took), paisa(summary.orderDue)) / 100 : 0;
  const forOld = summary ? Math.max(0, paisa(took) - paisa(summary.orderDue)) / 100 : 0;
  const leftOrder = summary ? Math.max(0, paisa(summary.orderDue) - paisa(took)) / 100 : 0;
  const leftAll = summary ? Math.max(0, paisa(summary.totalDue) - paisa(took)) / 100 : 0;
  // nothing to take (all returned + no old due / already paid): the money step is done by itself
  const moneyChosen = collected !== "" || (!!summary && summary.totalDue === 0);

  const confirm = async () => {
    if (!moneyChosen) return toast.error("Choose how much money you took");
    if (tooMuch) return toast.error(`The shop owes ${taka(summary!.totalDue)} in all. You cannot take more.`);
    setSaving(true);
    const r = await fetch(`/api/rider/orders/${id}/complete`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items, collected: summary && summary.totalDue === 0 ? 0 : took }),
    });
    const d = await r.json().catch(() => ({}));
    setSaving(false);
    if (!r.ok) return toast.error(d.message || "Could not save");
    setDone(d);
  };

  if (done)
    return (
      <div className="mx-auto max-w-md space-y-4 pt-6 text-center">
        <CheckCircle2 className="mx-auto text-[#0F9D8F]" size={64} />
        <h1 className="text-2xl font-bold">{done.status === "RETURNED" ? "Order returned" : "Delivered"}</h1>
        <div className="rounded-2xl bg-white p-4 text-left shadow-sm ring-1 ring-slate-100">
          <Row label="Collected now" value={taka(done.collected)} strong />
          {(done.forOldDue ?? 0) > 0 && (
            <>
              <Row label="· for this order" value={taka(done.forOrder ?? 0)} />
              <Row label="· for old due" value={taka(done.forOldDue ?? 0)} />
            </>
          )}
          {done.status === "DELIVERED" && <Row label="Left due on this order" value={done.orderDueAfter > 0 ? taka(done.orderDueAfter) : "Nothing"} />}
          {done.previousDue > 0 && <Row label="Old due left" value={(done.previousDueAfter ?? done.previousDue) > 0 ? taka(done.previousDueAfter ?? done.previousDue) : "Nothing"} />}
          <Row label="Shop owes in total" value={done.dueAfter > 0 ? taka(done.dueAfter) : "Nothing"} />
          {done.dueAfter > 0 && <p className="pt-1 text-xs text-slate-500">You can take the rest at the next delivery, or the office receives it (bank, or cash you bring).</p>}
        </div>
        <button onClick={() => router.push("/orders")} className="w-full rounded-xl bg-gradient-to-r from-[#156A98] to-[#0F9D8F] py-3.5 font-semibold text-white">
          Next order
        </button>
      </div>
    );

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Link href="/orders" className="inline-flex items-center gap-1 text-sm font-medium text-[#156A98]">
        <ArrowLeft size={16} /> All orders
      </Link>

      <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-100">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-slate-500">#{o.invoiceNo}</p>
            <h1 className="break-words text-lg font-bold leading-snug sm:text-xl">{o.customerShopName || o.customerName}</h1>
            {o.customerShopName && <p className="text-sm text-slate-500">{o.customerName}</p>}
            <p className="mt-1 text-sm text-slate-600">{o.customerAddress}</p>
          </div>
          <a href={`tel:${o.customerPhone}`} className="flex shrink-0 items-center gap-1.5 rounded-full bg-[#0F9D8F]/10 px-3 py-2 text-sm font-medium text-[#0b7268]">
            <Phone size={15} /> Call
          </a>
        </div>
        <ShopPinBox userId={o.userId} address={o.customerAddress} location={data.shopLocation ?? null} suggestedAt={data.locationSuggestedAt ?? null} />
      </section>

      {/* 1. Items */}
      <section className="rounded-2xl bg-white shadow-sm ring-1 ring-slate-100">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <h2 className="font-semibold">1 · Items</h2>
          <button onClick={wholeReturn} className="flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-medium text-red-600 hover:bg-red-50">
            <Undo2 size={15} /> Whole order returned
          </button>
        </div>
        <ul className="divide-y">
          {o.items.map((l) => {
            const k = kept(l);
            const c = changes[l.productId] ?? { missing: 0, returned: 0, fault: 0 };
            const out = c.missing + c.returned + c.fault;
            const isOpen = open === l.productId;
            return (
              <li key={l.id} className="px-4 py-3">
                <div className="flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={l.product.image} alt="" className="h-12 w-12 shrink-0 rounded-lg bg-slate-50 object-contain" loading="lazy" />
                  <div className="min-w-0 flex-1">
                    <p className="break-words font-medium leading-snug text-slate-900">{l.product.name}</p>
                    <p className="text-sm text-slate-500">
                      {k} × {taka(l.price)}
                      {l.shortQuantity > 0 && <span className="text-orange-600"> · {l.shortQuantity} not bought</span>}
                      {out > 0 && <span className="font-medium text-red-600"> · {out} not kept</span>}
                    </p>
                  </div>
                  {k > 0 && (
                    <button onClick={() => setOpen(isOpen ? null : l.productId)} className={`flex shrink-0 items-center gap-1 rounded-lg border px-2.5 py-1.5 text-sm ${out ? "border-red-200 bg-red-50 text-red-700" : "border-slate-200 text-slate-600"}`}>
                      {out ? "Edit" : "Problem?"} <ChevronDown size={15} className={isOpen ? "rotate-180" : ""} />
                    </button>
                  )}
                </div>
                {isOpen && (
                  <div className="mt-3 space-y-2 rounded-xl bg-slate-50 p-3">
                    <Stepper icon={<PackageX size={16} />} label="Missing (left out in packing)" hint="our mistake: no charge, offer stays" value={c.missing} onChange={(v) => set(l.productId, "missing", v, l)} />
                    <Stepper icon={<RotateCcw size={16} />} label="Returned by customer" hint="customer's choice" value={c.returned} onChange={(v) => set(l.productId, "returned", v, l)} />
                    <Stepper icon={<AlertTriangle size={16} />} label="Wrong / damaged / near expiry" hint="our mistake: offer stays" value={c.fault} onChange={(v) => set(l.productId, "fault", v, l)} />
                    <p className="text-right text-xs text-slate-500">Customer keeps {k - out} of {k}</p>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {/* 2. Money */}
      <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-100">
        <h2 className="mb-3 font-semibold">2 · Money</h2>
        {!summary ? (
          <div className="h-24 animate-pulse rounded-xl bg-slate-50" />
        ) : (
          <div className="space-y-1.5 text-sm">
            <Row label="Ordered" value={taka(summary.invoice.gross)} />
            {summary.invoice.ourSide > 0 && <Row label="Not bought / missing / our mistake" value={`− ${taka(summary.invoice.ourSide)}`} />}
            {summary.invoice.customerReturns > 0 && <Row label="Returned by customer" value={`− ${taka(summary.invoice.customerReturns)}`} />}
            {summary.invoice.discount > 0 && <Row label="Offer" value={`− ${taka(summary.invoice.discount)}`} />}
            <Row label={allBack ? "This order (all returned)" : "This order"} value={taka(thisOrder)} strong />
            {thisOrder > 0 && paisa(summary.orderDue) < paisa(thisOrder) && (
              <Row label="Already paid / advance" value={`− ${taka(thisOrder - summary.orderDue)}`} />
            )}
            <div className="mt-2 flex items-center justify-between rounded-xl bg-[#0F9D8F]/10 px-3 py-2.5">
              <span className="font-semibold text-[#0b5d55]">To take for this order</span>
              <span className="text-xl font-bold text-[#0b5d55]">{taka(summary.orderDue)}</span>
            </div>
            {summary.previousDue > 0 && (
              <>
                <Row label="Old due (earlier orders)" value={`+ ${taka(summary.previousDue)}`} />
                <div className="flex items-center justify-between rounded-xl bg-amber-50 px-3 py-2.5 ring-1 ring-amber-100">
                  <span className="font-semibold text-amber-900">Shop owes in all</span>
                  <span className="text-xl font-bold text-amber-900">{taka(summary.totalDue)}</span>
                </div>
              </>
            )}
          </div>
        )}

        {summary && summary.totalDue > 0 && (
          <>
            <label className="mt-4 block text-sm font-medium text-slate-700">Money you took{summary.previousDue > 0 ? " (this order and old due)" : " for this order"}</label>
            <div className="mt-1 flex gap-2">
              <input
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                max={summary.totalDue}
                value={collected}
                onChange={(e) => setCollected(e.target.value)}
                placeholder="0"
                className="w-full rounded-xl border border-slate-200 px-3 py-3 text-lg font-semibold text-slate-900 outline-none focus:border-[#0F9D8F] focus:ring-2 focus:ring-[#0F9D8F]/30"
              />
            </div>
            <div className="mt-2 flex flex-wrap gap-2 text-sm">
              {summary.orderDue > 0 && (
                <Chip on={collected !== "" && paisa(Number(collected)) === paisa(summary.orderDue)} onClick={() => setCollected(String(summary.orderDue))}>
                  {summary.previousDue > 0 ? "This order" : "Full paid"} {taka(summary.orderDue)}
                </Chip>
              )}
              {summary.previousDue > 0 && (
                <Chip on={collected !== "" && paisa(Number(collected)) === paisa(summary.totalDue)} onClick={() => setCollected(String(summary.totalDue))}>
                  {summary.orderDue > 0 ? "Order + old due" : "All old due"} {taka(summary.totalDue)}
                </Chip>
              )}
              <Chip
                on={collected !== "" && Number(collected) > 0 && paisa(Number(collected)) !== paisa(summary.orderDue) && paisa(Number(collected)) !== paisa(summary.totalDue)}
                onClick={() => {
                  setCollected("");
                  (document.querySelector('input[type="number"]') as HTMLInputElement | null)?.focus();
                }}
              >
                Part paid
              </Chip>
              <Chip on={collected === "0"} onClick={() => setCollected("0")}>
                Nothing (all due)
              </Chip>
            </div>
          </>
        )}
        {previewError ? (
          <p className="mt-2 text-sm text-red-600">{previewError}</p>
        ) : tooMuch ? (
          <p className="mt-2 text-sm font-medium text-red-600">The shop owes {taka(summary!.totalDue)} in all. You cannot take more.</p>
        ) : (
          summary &&
          collected !== "" &&
          summary.totalDue > 0 && (
            <div className="mt-2 space-y-0.5 text-sm font-medium">
              {forOld > 0 && (
                <p className="text-slate-700">
                  {taka(forOrder)} for this order + {taka(forOld)} for old due
                </p>
              )}
              <p className={leftAll > 0 ? "text-amber-700" : "text-green-700"}>
                {summary.orderDue > 0 && (leftOrder > 0 ? `${taka(leftOrder)} of this order stays due` : "This order is fully paid")}
                {summary.orderDue > 0 && summary.previousDue > 0 ? " · " : ""}
                {summary.previousDue > 0 && (leftAll > 0 ? `shop still owes ${taka(leftAll)}` : "shop owes nothing now")}
              </p>
            </div>
          )
        )}
        {summary && summary.orderDue === 0 && summary.previousDue === 0 && (
          <p className="mt-3 text-sm text-slate-600">{allBack ? "Nothing to take: the whole order came back." : "Nothing to take: this order is already paid."}</p>
        )}
        {summary && summary.orderDue === 0 && summary.previousDue > 0 && (
          <p className="mt-3 text-sm text-slate-600">{allBack ? "The whole order came back." : "This order is already paid."} You can still take the old due.</p>
        )}
      </section>

      <div className="sticky bottom-20 z-30 lg:bottom-4">
        <button
          onClick={confirm}
          disabled={saving || !summary || !!previewError || !moneyChosen || tooMuch}
          className={`w-full rounded-2xl py-4 text-lg font-bold text-white shadow-lg transition disabled:bg-none disabled:bg-slate-400 ${allBack ? "bg-red-600" : "bg-gradient-to-r from-[#156A98] to-[#0F9D8F]"}`}
        >
          {saving ? "Saving…" : !moneyChosen ? "Choose the money first" : allBack ? "Confirm return" : `Confirm delivery · took ${taka(summary && summary.totalDue === 0 ? 0 : took)}`}
        </button>
      </div>
    </div>
  );
}

function Stepper({ icon, label, hint, value, onChange }: { icon: React.ReactNode; label: string; hint: string; value: number; onChange: (v: number) => void }) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-slate-500">{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-slate-800">{label}</p>
        <p className="text-xs text-slate-500">{hint}</p>
      </div>
      <div className="flex items-center rounded-lg border border-slate-200 bg-white">
        <button onClick={() => onChange(value - 1)} className="p-2 text-slate-600 active:bg-slate-100" aria-label={`Less ${label}`}>
          <Minus size={16} />
        </button>
        <span className="w-8 text-center font-semibold">{value}</span>
        <button onClick={() => onChange(value + 1)} className="p-2 text-slate-600 active:bg-slate-100" aria-label={`More ${label}`}>
          <Plus size={16} />
        </button>
      </div>
    </div>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex justify-between ${strong ? "font-semibold text-slate-900" : "text-slate-600"}`}>
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className={`rounded-full border px-3 py-1.5 font-medium ${on ? "border-[#0F9D8F] bg-[#0F9D8F] text-white" : "border-slate-200 bg-white text-slate-700"}`}>
      {children}
    </button>
  );
}

function Notice({ text }: { text: string }) {
  return (
    <div className="mx-auto max-w-md space-y-4 pt-10 text-center">
      <p className="rounded-2xl bg-white p-6 text-slate-600 shadow-sm">{text}</p>
      <Link href="/orders" className="inline-block font-medium text-[#156A98]">
        ← Back to orders
      </Link>
    </div>
  );
}
