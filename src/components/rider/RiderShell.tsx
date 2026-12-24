"use client";
// Delivery app frame. Phones: slim top bar + bottom navigation (thumb reach). Desktop: top navigation.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Banknote, History, LogOut, Package, Trophy, Wallet } from "lucide-react";
import { signOut, useSession } from "@/lib/session-client";
import { InstallButton } from "./InstallApp";
import { LiveLocationChip, LiveLocationProvider } from "./LiveLocation";

const NAV = [
  { href: "/orders", label: "Orders", icon: Package },
  { href: "/cash", label: "Cash", icon: Banknote },
  { href: "/delivery-boy-history", label: "History", icon: History },
  { href: "/delivery-boy-leaderboard", label: "Ranking", icon: Trophy },
  { href: "/earning", label: "Earnings", icon: Wallet },
];

export default function RiderShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { data } = useSession();
  const active = (href: string) => path === href || path.startsWith(href + "/");
  const initial = data?.user?.name?.charAt(0).toUpperCase() ?? "R";
  return (
    // while signed in and the app is open, the phone's position goes to the office's live map
    <LiveLocationProvider enabled={!!data?.user}>
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-40 bg-white/95 shadow-sm backdrop-blur">
        <div className="h-1 w-full bg-gradient-to-r from-[#156A98] via-[#0F9D8F] to-[#156A98]" />
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-2.5">
          <Link href="/orders" className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/Logo.png" alt="Medixo" className="h-9 w-auto" />
            <span className="leading-tight">
              <span className="block bg-gradient-to-r from-[#156A98] to-[#0F9D8F] bg-clip-text text-lg font-bold text-transparent">Medixo</span>
              <span className="block text-[11px] font-medium uppercase tracking-wider text-slate-400">Delivery</span>
            </span>
          </Link>
          <nav className="ml-6 hidden items-center gap-1 md:flex">
            {NAV.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                  active(href) ? "bg-[#0F9D8F]/10 text-[#0b7268]" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Icon size={17} /> {label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <LiveLocationChip />
            <InstallButton />
            <span className="hidden text-right text-sm sm:block">
              <span className="block font-medium text-slate-800">{data?.user?.name}</span>
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#156A98] to-[#0F9D8F] font-bold text-white">{initial}</span>
            <button onClick={() => signOut()} className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600" aria-label="Sign out" title="Sign out">
              <LogOut size={19} />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-28 pt-5 md:pb-10">{children}</main>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        <div className="grid grid-cols-5">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className={`flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${active(href) ? "text-[#0F9D8F]" : "text-slate-500"}`}>
              <span className={`rounded-full px-3 py-1 ${active(href) ? "bg-[#0F9D8F]/12" : ""}`}>
                <Icon size={21} />
              </span>
              {label}
            </Link>
          ))}
        </div>
      </nav>
    </div>
    </LiveLocationProvider>
  );
}
