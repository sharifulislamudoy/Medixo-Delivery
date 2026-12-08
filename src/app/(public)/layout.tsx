import Link from "next/link";
import {Logout} from "@/lib/session-client";
export default function Layout({children}:{children:React.ReactNode}){return <><header className="flex flex-wrap items-center gap-5 border-b bg-white px-6 py-3 text-sm text-slate-800"><Link href="/" className="mr-auto font-bold">Medixo · Delivery</Link><Link href="/orders">Orders</Link><Link href="/cash">Cash</Link><Link href="/delivery-boy-history">History</Link><Link href="/delivery-boy-leaderboard">Leaderboard</Link><Link href="/earning">Earnings</Link><Logout/></header>{children}</>}
