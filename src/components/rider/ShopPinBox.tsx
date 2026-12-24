"use client";
// On the delivery screen: how far the shop is, Directions (Google Maps), and "I'm at this shop":
// the phone's GPS is sent to the office as a suggestion; an admin approves it and the shop's pin moves.
import { useState } from "react";
import { LocateFixed, Navigation } from "lucide-react";
import toast from "react-hot-toast";
import { currentPosition, directionsUrl, distanceM, showDistance } from "@/components/map/geo";
import { useLiveLocation } from "./LiveLocation";

type Props = {
  userId: string;
  address: string;
  location: { lat: number; lng: number; accuracy: number | null } | null;
  suggestedAt: string | null;
};

export default function ShopPinBox({ userId, address, location, suggestedAt }: Props) {
  const { position } = useLiveLocation();
  const [busy, setBusy] = useState(false);
  const [sentAt, setSentAt] = useState<string | null>(suggestedAt);
  const away = position && location ? distanceM(position, location) : null;

  const suggest = async () => {
    setBusy(true);
    try {
      const fix = await currentPosition();
      if (fix.accuracy > 100 && !confirm(`GPS is rough right now (±${fix.accuracy} m). Send anyway?`)) return;
      const r = await fetch("/api/rider/location-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, ...fix }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.message || d.error || "Could not send");
      setSentAt(new Date().toISOString());
      toast.success("Sent to the office. The pin moves when an admin approves it.");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-3 space-y-2 border-t border-dashed border-slate-200 pt-3">
      <div className="flex flex-wrap items-center gap-2">
        <a href={directionsUrl(location, address)} target="_blank" rel="noopener" className="flex items-center gap-1.5 rounded-full bg-[#156A98] px-3 py-2 text-sm font-semibold text-white">
          <Navigation size={15} /> Directions
        </a>
        <span className="text-sm">
          {location ? (
            away != null ? <b className="text-[#156A98]">{showDistance(away)} away</b> : <span className="text-slate-500">Map location saved</span>
          ) : (
            <span className="text-amber-700">No map location yet</span>
          )}
        </span>
      </div>
      <button onClick={suggest} disabled={busy} className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 py-2.5 text-sm font-medium text-slate-700 active:bg-slate-50 disabled:opacity-60">
        <LocateFixed size={16} /> {busy ? "Reading GPS…" : location ? "Pin is wrong? I'm at this shop: send my location" : "I'm at this shop: send its location"}
      </button>
      {sentAt && <p className="text-center text-xs text-slate-500">Sent {new Date(sentAt).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })} · waiting for the admin</p>}
    </div>
  );
}
