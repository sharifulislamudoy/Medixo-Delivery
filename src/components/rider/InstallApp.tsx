"use client";
// "Install app" for delivery men: puts Medixo Delivery on the phone's home screen like a normal app.
// Android / Chrome: the browser's own install window. iPhone: Share → Add to Home Screen (shown as steps).
// Hidden once the app is installed (opened from the home screen).
import { createContext, useContext, useEffect, useState } from "react";
import { Download, Share, X } from "lucide-react";

type PromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
type Install = { canInstall: boolean; install: () => void };
const Ctx = createContext<Install>({ canInstall: false, install: () => {} });
export const useInstall = () => useContext(Ctx);

export function InstallProvider({ children }: { children: React.ReactNode }) {
  const [prompt, setPrompt] = useState<PromptEvent | null>(null);
  const [installed, setInstalled] = useState(true);
  const [ios, setIos] = useState(false);
  const [steps, setSteps] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    setInstalled(standalone);
    setIos(/iPad|iPhone|iPod/.test(navigator.userAgent));
    const before = (e: Event) => {
      e.preventDefault();
      setPrompt(e as PromptEvent);
    };
    const done = () => {
      setInstalled(true);
      setPrompt(null);
    };
    window.addEventListener("beforeinstallprompt", before);
    window.addEventListener("appinstalled", done);
    return () => {
      window.removeEventListener("beforeinstallprompt", before);
      window.removeEventListener("appinstalled", done);
    };
  }, []);

  const install = async () => {
    if (prompt) {
      await prompt.prompt();
      const { outcome } = await prompt.userChoice;
      if (outcome === "accepted") setPrompt(null);
    } else if (ios) setSteps(true);
  };

  return (
    <Ctx.Provider value={{ canInstall: !installed && (!!prompt || ios), install }}>
      {children}
      {steps && (
        <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/50 p-4 sm:items-center" onClick={() => setSteps(false)}>
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-800">Install Medixo Delivery</h3>
              <button onClick={() => setSteps(false)} className="rounded-full p-1 text-slate-400 hover:bg-slate-100" aria-label="Close">
                <X size={20} />
              </button>
            </div>
            <ol className="list-decimal space-y-2 pl-5 text-slate-700">
              <li>
                Tap <Share size={16} className="inline" /> <b>Share</b> at the bottom of Safari
              </li>
              <li>
                Tap <b>Add to Home Screen</b>
              </li>
              <li>
                Tap <b>Add</b>
              </li>
            </ol>
            <button onClick={() => setSteps(false)} className="mt-5 w-full rounded-xl bg-[#0F9D8F] py-2.5 font-semibold text-white">
              Got it
            </button>
          </div>
        </div>
      )}
    </Ctx.Provider>
  );
}

/** Small button for the top bar */
export function InstallButton() {
  const { canInstall, install } = useInstall();
  if (!canInstall) return null;
  return (
    <button onClick={install} className="flex items-center gap-1.5 rounded-lg bg-[#0F9D8F] px-3 py-1.5 text-sm font-semibold text-white shadow-sm active:scale-95">
      <Download size={16} /> Install
    </button>
  );
}

/** Card for the sign-in page */
export function InstallCard() {
  const { canInstall, install } = useInstall();
  if (!canInstall) return null;
  return (
    <button onClick={install} className="mt-4 flex w-full items-center gap-3 rounded-xl border border-[#0F9D8F]/30 bg-[#0F9D8F]/5 p-3 text-left">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#0F9D8F] text-white">
        <Download size={20} />
      </span>
      <span className="text-sm text-slate-700">
        <b className="block text-slate-900">Install the Medixo Delivery app</b>
        Open it from your home screen, like a normal app.
      </span>
    </button>
  );
}
