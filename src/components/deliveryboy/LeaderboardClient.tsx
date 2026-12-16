"use client";

import { useState } from "react";
import { motion } from "framer-motion";

interface LeaderboardEntry {
  name: string;
  code: string;
  orderCount: number;
  totalAmount: number;
}

interface Props {
  initialData: LeaderboardEntry[];
}

type SortBy = "orders" | "amount";

export default function LeaderboardClient({ initialData }: Props) {
  const [sortBy, setSortBy] = useState<SortBy>("orders");

  const sortedData = [...initialData].sort((a, b) => {
    if (sortBy === "orders") {
      return b.orderCount - a.orderCount;
    } else {
      return b.totalAmount - a.totalAmount;
    }
  });

  const formatCurrency = (amount: number) => `৳${amount.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;

  const max = Math.max(1, ...sortedData.map((d) => (sortBy === "orders" ? d.orderCount : d.totalAmount)));
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">Ranking</h1>
      <div className="inline-flex rounded-xl bg-white p-1 shadow-sm ring-1 ring-slate-100">
        {(["orders", "amount"] as const).map((k) => (
          <button
            key={k}
            onClick={() => setSortBy(k)}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${sortBy === k ? "bg-[#0F9D8F] text-white" : "text-slate-600"}`}
          >
            {k === "orders" ? "Most deliveries" : "Most value"}
          </button>
        ))}
      </div>
      <ol className="space-y-2">
        {sortedData.map((d, i) => {
          const v = sortBy === "orders" ? d.orderCount : d.totalAmount;
          return (
            <motion.li
              key={d.code + d.name}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
              className="rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-100"
            >
              <div className="flex items-center gap-3">
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold ${i === 0 ? "bg-amber-400 text-white" : i === 1 ? "bg-slate-300 text-slate-800" : i === 2 ? "bg-orange-300 text-white" : "bg-slate-100 text-slate-600"}`}>
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-slate-900">{d.name}</p>
                  <p className="text-xs text-slate-500">Route {d.code}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-slate-900">{sortBy === "orders" ? d.orderCount : formatCurrency(d.totalAmount)}</p>
                  <p className="text-[11px] text-slate-500">{sortBy === "orders" ? formatCurrency(d.totalAmount) : `${d.orderCount} deliveries`}</p>
                </div>
              </div>
              <div className="mt-2 h-1.5 rounded-full bg-slate-100">
                <div className="h-1.5 rounded-full bg-gradient-to-r from-[#156A98] to-[#0F9D8F]" style={{ width: `${(v / max) * 100}%` }} />
              </div>
            </motion.li>
          );
        })}
      </ol>
    </div>
  );
}
