"use client";

import { useEffect, useState } from "react";
import { useSession } from "@/lib/session-client";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import toast from "react-hot-toast";

interface EarningData {
  month: string;
  name: string;
  vehicle: string | null;
  deliveryCode: string;
  totalDeliveredValue: number;
  deliveryCount: number;
  perDeliveryBonus: number;
  baseSalary: number;
  thresholdBonus: number;
  totalEarnings: number;
}

export default function DeliveryBoyEarningPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [data, setData] = useState<EarningData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  });

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login");
    if (status === "authenticated" && session?.user.role !== "DELIVERY_BOY") {
      router.push("/");
    }
    if (status === "authenticated") fetchEarnings();
  }, [status, session, selectedMonth]);

  const fetchEarnings = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/deliveryboy/earnings?month=${selectedMonth}`);
      if (!res.ok) throw new Error("Failed to fetch earnings");
      const json = await res.json();
      setData(json);
    } catch (error) {
      toast.error("Could not load your earnings");
    } finally {
      setLoading(false);
    }
  };

  const handleMonthChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSelectedMonth(e.target.value);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#0F9D8F]"></div>
      </div>
    );
  }

  if (!data) {
    return <div className="text-center py-12 text-gray-500">No data available.</div>;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900">Earnings</h1>
        <input
          type="month"
          value={selectedMonth}
          onChange={handleMonthChange}
          className="rounded-xl bg-white px-3 py-2 text-slate-900 shadow-sm ring-1 ring-slate-100 outline-none"
        />
      </div>
      <section className="rounded-2xl bg-gradient-to-br from-[#156A98] to-[#0F9D8F] p-5 text-white shadow-md">
        <p className="text-sm text-white/80">Total for {data.month}</p>
        <p className="mt-1 text-4xl font-bold">৳{data.totalEarnings.toLocaleString("en-IN")}</p>
        <p className="mt-1 text-xs text-white/80">
          {data.deliveryCount} deliveries · ৳{data.totalDeliveredValue.toLocaleString("en-IN", { maximumFractionDigits: 0 })} delivered
        </p>
      </section>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-100 space-y-6"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h2 className="text-lg font-semibold text-gray-700 mb-2">Delivery Info</h2>
            <p><span className="font-medium text-gray-600">Name:</span> <span className="text-gray-600">{data.name}</span></p>
            <p><span className="font-medium text-gray-600">Vehicle:</span> <span className="text-gray-600">{data.vehicle || "—"}</span></p>
            <p><span className="font-medium text-gray-600">Delivery Code:</span> <span className="text-gray-600">{data.deliveryCode}</span></p>
            <p><span className="font-medium text-gray-600">Month:</span> <span className="text-gray-600">{data.month}</span></p>
          </div>
          <div>
            <h2 className="text-lg font-semibold text-gray-700 mb-2">Performance</h2>
            <p><span className="font-medium text-gray-600">Total Delivered Value:</span> <span className="text-gray-600">৳{data.totalDeliveredValue.toFixed(2)}</span></p>
            <p><span className="font-medium text-gray-600">Number of Deliveries:</span> <span className="text-gray-600">{data.deliveryCount}</span></p>
          </div>
        </div>

        <div className="border-t pt-4">
          <h2 className="text-lg font-semibold text-gray-700 mb-2">Earnings Breakdown</h2>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-gray-600">Base Salary</span>
              <span className="font-medium text-gray-600">৳{data.baseSalary.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Per‑Delivery Bonus ({data.deliveryCount} × {data.vehicle === "BIKE" ? "10" : data.vehicle === "CYCLE" ? "5" : "0"})</span>
              <span className="font-medium text-gray-600">৳{data.perDeliveryBonus.toFixed(2)}</span>
            </div>
            {data.thresholdBonus > 0 && (
              <div className="flex justify-between text-green-600">
                <span>Threshold Bonus (≥ 12,00,000 ৳)</span>
                <span className="font-bold">+ ৳{data.thresholdBonus.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-lg font-bold pt-2 border-t">
              <span className="text-black">Total Earnings</span>
              <span className="text-[#0F9D8F]">৳{data.totalEarnings.toFixed(2)}</span>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
