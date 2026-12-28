"use client";
// Delivery app frame. Phones and tablets: slim top bar + bottom navigation (thumb reach). Desktop (lg): top navigation.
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
        <div className="mx-auto flex max-w-6xl items-center gap-2 px-3 py-2 sm:gap-4 sm:px-4 sm:py-2.5">
          <Link href="/orders" className="flex min-w-0 items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/Logo.png" alt="Medixo" className="h-7 w-auto shrink-0 sm:h-9" />
            <span className="leading-tight max-[359px]:hidden">
              <span className="block bg-gradient-to-r from-[#156A98] to-[#0F9D8F] bg-clip-text text-base font-bold text-transparent sm:text-lg">Medixo</span>
              <span className="block text-[10px] font-medium uppercase tracking-wide text-slate-400 sm:text-[11px] sm:tracking-wider">Delivery</span>
            </span>
          </Link>
          <nav className="hidden items-center lg:flex xl:ml-4 xl:gap-1">
            {NAV.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-2 text-sm font-medium transition xl:px-3 ${
                  active(href) ? "bg-[#0F9D8F]/10 text-[#0b7268]" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Icon size={17} /> {label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
            <LiveLocationChip />
            <InstallButton />
            <span className="hidden max-w-44 text-right text-sm sm:block lg:hidden xl:block">
              <span className="block truncate font-medium text-slate-800">{data?.user?.name}</span>
            </span>
            <span className="hidden min-[400px]:flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#156A98] to-[#0F9D8F] font-bold text-white">{initial}</span>
            <button onClick={() => signOut()} className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600" aria-label="Sign out" title="Sign out">
              <LogOut size={19} />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-3 pb-28 pt-4 sm:px-4 sm:pt-5 lg:pb-10">{children}</main>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        <div className="mx-auto grid max-w-2xl grid-cols-5">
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
