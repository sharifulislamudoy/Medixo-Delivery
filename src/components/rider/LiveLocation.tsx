"use client";
// Live location: while the delivery app is open, the phone's position is sent to the office about every
// 20 seconds (or sooner after moving 30 m), so the admin's live map shows where the delivery man is and
// how far the next shop is. A browser cannot send it while the phone is locked or the app is closed.
// The position is also shared with the pages here (distance to each shop).
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { MapPin, MapPinOff } from "lucide-react";
import { distanceM } from "@/components/map/geo";

type State = {
  position: { lat: number; lng: number; accuracy: number } | null;
  status: "starting" | "on" | "blocked" | "unavailable";
  lastSentAt: number | null;
};
const Ctx = createContext<State>({ position: null, status: "starting", lastSentAt: null });
export const useLiveLocation = () => useContext(Ctx);

const SEND_EVERY_MS = 20000;
const SEND_AFTER_MOVING_M = 30;

export function LiveLocationProvider({ enabled, children }: { enabled: boolean; children: React.ReactNode }) {
  const [state, setState] = useState<State>({ position: null, status: "starting", lastSentAt: null });
  const last = useRef<{ at: number; lat: number; lng: number } | null>(null);
  const sending = useRef(false);

  useEffect(() => {
    if (!enabled) return;
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setState((s) => ({ ...s, status: "unavailable" }));
      return;
    }
    const send = async (p: GeolocationPosition) => {
      const now = Date.now();
      const here = { lat: p.coords.latitude, lng: p.coords.longitude };
      const prev = last.current;
      if (sending.current) return;
      if (prev && now - prev.at < SEND_EVERY_MS && distanceM(prev, here) < SEND_AFTER_MOVING_M) return;
      sending.current = true;
      try {
        const r = await fetch("/api/rider/location", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...here, accuracy: p.coords.accuracy, heading: p.coords.heading, speed: p.coords.speed }),
        });
        if (r.ok) {
          last.current = { at: now, ...here };
          setState((s) => ({ ...s, lastSentAt: now }));
        }
      } catch {
        /* offline: the next reading tries again */
      } finally {
        sending.current = false;
      }
    };
    const id = navigator.geolocation.watchPosition(
      (p) => {
        setState((s) => ({ ...s, status: "on", position: { lat: p.coords.latitude, lng: p.coords.longitude, accuracy: Math.round(p.coords.accuracy) } }));
        void send(p);
      },
      (e) => setState((s) => ({ ...s, status: e.code === e.PERMISSION_DENIED ? "blocked" : "unavailable" })),
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 30000 },
    );
    return () => navigator.geolocation.clearWatch(id);
  }, [enabled]);

  return <Ctx.Provider value={state}>{children}</Ctx.Provider>;
}

/** Small chip in the top bar: is the office seeing my location? */
export function LiveLocationChip() {
  const { status } = useLiveLocation();
  if (status === "on")
    return (
      <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700" title="The office can see where you are while this app is open">
        <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" /><span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" /></span>
        <MapPin size={13} /> Live
      </span>
    );
  if (status === "starting") return null;
  return (
    <span
      className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-red-50 px-2 py-1 text-[11px] font-semibold text-red-700"
      title={status === "blocked" ? "Location is blocked: allow location for this app in the phone's settings" : "Turn on GPS (Location)"}
    >
      <MapPinOff size={13} /> {status === "blocked" ? "Location off" : "No GPS"}
    </span>
  );
}
