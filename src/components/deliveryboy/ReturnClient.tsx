"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, RotateCcw, Truck, XCircle } from "lucide-react";
import toast from "react-hot-toast";
import { taka, useInvoicePreview } from "@/lib/useInvoicePreview";

type Reason = "CUSTOMER" | "OUR_FAULT";

interface OrderItem {
  id: string;
  productId: string;
  quantity: number;
  returnedQuantity: number;
  missingQuantity: number;
  shortQuantity: number;
  faultReturnQuantity: number;
  price: number;
  product: {
    id: string;
    name: string;
    image: string;
    sellPrice: number;
  };
}

interface Order {
  id: string;
  invoiceNo: string;
  items: OrderItem[];
}

interface Props {
  order: Order;
}

export default function ReturnClient({ order }: Props) {
  const router = useRouter();
  const [returnQuantities, setReturnQuantities] = useState<Record<string, number>>(
    Object.fromEntries(order.items.map((item) => [item.productId, 0]))
  );
  const [loading, setLoading] = useState(false);
  const [showDeliverConfirm, setShowDeliverConfirm] = useState(false);
  const [showFullReturnConfirm, setShowFullReturnConfirm] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<"DUE" | "PAID">("PAID");
  // Why each product came back: decides whether the customer keeps the 1% offer
  const [reasons, setReasons] = useState<Record<string, Reason>>({});

  // Boxes still with the customer (not found / missing / already returned are not counted)
  const maxReturnable = (item: OrderItem) =>
    item.quantity - item.returnedQuantity - item.missingQuantity - item.shortQuantity - item.faultReturnQuantity;

  const updateQuantity = (productId: string, delta: number) => {
    setReturnQuantities((prev) => {
      const current = prev[productId] || 0;
      const item = order.items.find((i) => i.productId === productId)!;
      const max = maxReturnable(item);
      const newVal = Math.min(max, Math.max(0, current + delta));
      return { ...prev, [productId]: newVal };
    });
  };

  const anyReturn = Object.values(returnQuantities).some((q) => q > 0);
  const totalRefund = order.items.reduce(
    (sum, item) => sum + Math.round(item.price * 100) * (returnQuantities[item.productId] || 0),
    0
  ) / 100;
  const itemsToReturn = Object.entries(returnQuantities)
    .filter(([_, qty]) => qty > 0)
    .map(([productId, returnedQuantity]) => ({ productId, returnedQuantity, reason: reasons[productId] ?? "CUSTOMER" }));
  const { preview } = useInvoicePreview(`/api/deliveryboy/orders/${order.id}/deliver-with-return`, { items: itemsToReturn });

  // Handle full return (without delivery)
  const handleFullReturn = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/deliveryboy/orders/${order.id}/full-return`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to process full return");
      toast.success("Order fully returned");
      router.push("/orders");
      router.refresh();
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setLoading(false);
      setShowFullReturnConfirm(false);
    }
  };

  // Handle partial return + delivery
  const handleDeliver = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/deliveryboy/orders/${order.id}/deliver-with-return`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentStatus, items: itemsToReturn }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to deliver");
      toast.success("Order delivered successfully");
      router.push("/orders");
      router.refresh();
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setLoading(false);
      setShowDeliverConfirm(false);
    }
  };

  return (
    <>
      <button
        onClick={() => router.back()}
        className="flex items-center gap-1 sm:gap-2 text-[#0F9D8F] hover:underline mb-3 sm:mb-4 text-sm sm:text-base"
      >
        <ArrowLeft size={18} /> Back to orders
      </button>

      <div className="bg-white rounded-xl shadow p-4 sm:p-6">
        {/* Header with Full Return button */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4 mb-4 sm:mb-6">
          <h1 className="text-lg sm:text-2xl font-bold text-gray-800">
            Return Items – Order #{order.invoiceNo}
          </h1>
          <button
            onClick={() => setShowFullReturnConfirm(true)}
            className="flex items-center gap-2 px-3 py-2 sm:px-4 sm:py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition text-sm sm:text-base w-full sm:w-auto justify-center"
          >
            <XCircle size={18} /> Full Return (no delivery)
          </button>
        </div>

        {/* Order items list */}
        <div className="space-y-3 sm:space-y-4">
          {order.items.map((item) => {
            const maxQty = maxReturnable(item);
            const currentQty = returnQuantities[item.productId] || 0;
            return (
              <div
                key={item.id}
                className="flex flex-wrap sm:flex-nowrap items-center gap-3 p-3 bg-gray-50 rounded-lg"
              >
                {/* Image - smaller on mobile */}
                <div className="relative w-12 h-12 sm:w-16 sm:h-16 flex-shrink-0">
                  <Image
                    src={item.product.image}
                    alt={item.product.name}
                    fill
                    className="object-contain rounded"
                  />
                </div>

                {/* Details - takes full width on mobile, then grows */}
                <div className="flex-1 min-w-[160px]">
                  <p className="font-medium text-gray-800 text-sm sm:text-base">
                    {item.product.name}
                  </p>
                  <p className="text-xs sm:text-sm text-gray-500">
                    Ordered: {item.quantity} | With customer: {maxQty}
                    {item.returnedQuantity + item.faultReturnQuantity > 0 && ` | Returned: ${item.returnedQuantity + item.faultReturnQuantity}`}
                    {item.missingQuantity > 0 && ` | Missing: ${item.missingQuantity}`}
                  </p>
                  <p className="text-xs sm:text-sm text-gray-500">৳{item.price}</p>
                </div>

                {/* Quantity controls and price - aligned right on mobile */}
                <div className="flex items-center gap-1 sm:gap-2 ml-auto">
                  <button
                    onClick={() => updateQuantity(item.productId, -1)}
                    disabled={currentQty === 0}
                    className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gray-200 flex items-center justify-center hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed text-sm sm:text-base"
                  >
                    –
                  </button>
                  <span className="w-8 sm:w-12 text-center text-black font-medium text-sm sm:text-base">
                    {currentQty}
                  </span>
                  <button
                    onClick={() => updateQuantity(item.productId, 1)}
                    disabled={currentQty >= maxQty}
                    className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gray-200 flex items-center justify-center hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed text-sm sm:text-base"
                  >
                    +
                  </button>
                </div>
                <div className="text-right w-16 sm:w-24">
                  <p className="font-semibold text-[#0F9D8F] text-sm sm:text-base">
                    {taka((Math.round(item.price * 100) * currentQty) / 100)}
                  </p>
                </div>
                {currentQty > 0 && (
                  <div className="w-full flex gap-2 text-xs sm:text-sm">
                    {([
                      ["CUSTOMER", "Customer doesn't want"],
                      ["OUR_FAULT", "Our mistake (wrong / damaged / expiry)"],
                    ] as [Reason, string][]).map(([value, label]) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setReasons((prev) => ({ ...prev, [item.productId]: value }))}
                        className={`flex-1 rounded-lg border px-2 py-1.5 ${
                          (reasons[item.productId] ?? "CUSTOMER") === value
                            ? "border-[#0F9D8F] bg-[#0F9D8F]/10 text-[#0F9D8F] font-medium"
                            : "border-gray-300 text-gray-600"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* What to collect, worked out by the server */}
        <div className="border-t mt-4 sm:mt-6 pt-3 sm:pt-4 space-y-1 text-sm sm:text-base">
          {anyReturn && (
            <div className="flex justify-between text-gray-600">
              <span>Returned value</span>
              <span>−{taka(totalRefund)}</span>
            </div>
          )}
          {preview && preview.invoice.discount > 0 && (
            <div className="flex justify-between text-gray-600">
              <span>Offer (1%)</span>
              <span>−{taka(preview.invoice.discount)}</span>
            </div>
          )}
          {preview && preview.before.offerApplies && !preview.invoice.offerApplies && (
            <p className="text-xs text-amber-700">
              Customer's own returns bring the order to ৳4,000 or less, so the 1% offer is removed.
            </p>
          )}
          <div className="flex justify-between items-center font-bold text-base sm:text-lg">
            <span className="text-gray-800">Collect from customer</span>
            <span className="text-[#0F9D8F]">{preview ? taka(preview.invoice.total) : "…"}</span>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 sm:gap-3 mt-4 sm:mt-6">
          <button
            onClick={() => router.back()}
            className="px-4 py-2 sm:px-6 sm:py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 text-sm sm:text-base"
          >
            Cancel
          </button>
          <button
            onClick={() => setShowDeliverConfirm(true)}
            disabled={loading}
            className="flex items-center justify-center gap-2 px-4 py-2 sm:px-6 sm:py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 text-sm sm:text-base"
          >
            <Truck size={18} />
            Deliver (with returns)
          </button>
        </div>
      </div>

      {/* Full Return Confirmation Modal */}
      <AnimatePresence>
        {showFullReturnConfirm && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
              onClick={() => !loading && setShowFullReturnConfirm(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white rounded-2xl shadow-2xl p-5 sm:p-6 z-50 max-w-md w-full mx-4"
            >
              <h3 className="text-lg sm:text-xl font-bold text-gray-800 mb-3 sm:mb-4">
                Confirm Full Return
              </h3>
              <p className="text-sm sm:text-base text-gray-600 mb-4 sm:mb-6">
                This will return all items in order{" "}
                <span className="font-semibold">{order.invoiceNo}</span> and mark it as{" "}
                <strong>RETURNED</strong> (not delivered). Are you sure?
              </p>
              <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
                <button
                  onClick={() => setShowFullReturnConfirm(false)}
                  disabled={loading}
                  className="px-4 py-2 sm:flex-1 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 text-sm sm:text-base"
                >
                  Cancel
                </button>
                <button
                  onClick={handleFullReturn}
                  disabled={loading}
                  className="px-4 py-2 sm:flex-1 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 text-sm sm:text-base"
                >
                  {loading ? "Processing..." : "Confirm Full Return"}
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Deliver Confirmation Modal */}
      <AnimatePresence>
        {showDeliverConfirm && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
              onClick={() => !loading && setShowDeliverConfirm(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white rounded-2xl shadow-2xl p-5 sm:p-6 z-50 max-w-md w-full mx-4"
            >
              <h3 className="text-lg sm:text-xl font-bold text-gray-800 mb-3 sm:mb-4">
                Confirm Delivery
              </h3>
              <p className="text-sm sm:text-base text-gray-600 mb-4">
                Mark order <span className="font-semibold">{order.invoiceNo}</span> as delivered
                {anyReturn ? " with selected returns" : ""}?
              </p>
              {preview && (
                <p className="text-sm text-gray-700 mb-4">
                  Collect: <span className="font-bold text-[#0F9D8F]">{taka(preview.invoice.total)}</span>
                </p>
              )}
              <div className="mb-4 sm:mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Payment Status
                </label>
                <select
                  value={paymentStatus}
                  onChange={(e) => setPaymentStatus(e.target.value as "DUE" | "PAID")}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-[#0F9D8F] focus:border-[#0F9D8F] outline-none text-black text-sm sm:text-base"
                >
                  <option value="PAID">Paid</option>
                  <option value="DUE">Due</option>
                </select>
              </div>
              <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
                <button
                  onClick={() => showDeliverConfirm ? setShowDeliverConfirm(false) : null}
                  disabled={loading}
                  className="px-4 py-2 sm:flex-1 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 text-sm sm:text-base"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeliver}
                  disabled={loading}
                  className="px-4 py-2 sm:flex-1 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 text-sm sm:text-base"
                >
                  {loading ? "Processing..." : "Confirm"}
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
