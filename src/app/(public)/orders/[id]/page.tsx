import { getServerSession } from "@/lib/server";
import { redirect } from "next/navigation";
import { view } from "@/lib/server";
import Image from "next/image";
import Link from "next/link";

export default async function DeliveryBoyOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getServerSession();
  if (!session) redirect("/login");
  if (session.user.role !== "DELIVERY_BOY") {
    return <div className="text-center py-12 text-red-600">Unauthorized</div>;
  }

  const { id } = await params;

  // Get delivery boy's assigned delivery code
  const deliveryBoy = await view("public-orders-id-user-findUnique");

  if (!deliveryBoy?.deliveryCodeId) {
    return <div className="text-center py-12">No delivery code assigned.</div>;
  }

  const order = await view("public-orders-id-order-findUnique", { id });

  if (!order || order.deliveryCodeId !== deliveryBoy.deliveryCodeId) {
    return <div className="text-center py-12">Order not found or not assigned to you.</div>;
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link href="/orders" className="text-[#0F9D8F] hover:underline mb-4 inline-block">
        ← Back to orders
      </Link>

      <h1 className="text-3xl font-bold text-gray-800 mb-6">Order #{order.invoiceNo}</h1>

      <div className="bg-white rounded-xl shadow p-6 space-y-6">
        {/* Customer Info */}
        <div>
          <h2 className="text-lg font-semibold text-gray-700 mb-2">Customer Details</h2>
          <p><span className="font-medium">Name:</span> {order.customerName}</p>
          {order.customerShopName && <p><span className="font-medium">Shop:</span> {order.customerShopName}</p>}
          <p><span className="font-medium">Phone:</span> {order.customerPhone}</p>
          <p><span className="font-medium">Address:</span> {order.customerAddress}</p>
        </div>

        {/* Items */}
        <div>
          <h2 className="text-lg font-semibold text-gray-700 mb-2">Items</h2>
          <div className="space-y-3">
            {order.items.map((item) => (
              <div key={item.id} className="flex items-center gap-4 p-2 bg-gray-50 rounded">
                <div className="relative w-12 h-12 flex-shrink-0">
                  <Image src={item.product.image} alt={item.product.name} fill className="object-contain" />
                </div>
                <div className="flex-1">
                  <p className="font-medium text-gray-800">{item.product.name}</p>
                  <p className="text-sm text-gray-500">
                    Qty: {item.quantity}
                    {item.shortQuantity > 0 && <span className="text-orange-600"> · Not found: {item.shortQuantity}</span>}
                    {item.missingQuantity > 0 && <span className="text-purple-600"> · Missing: {item.missingQuantity}</span>}
                    {item.returnedQuantity + item.faultReturnQuantity > 0 && (
                      <span className="text-red-600"> · Returned: {item.returnedQuantity + item.faultReturnQuantity}</span>
                    )}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-[#0F9D8F]">৳{((Math.round(item.price * 100) * item.quantity) / 100).toFixed(2)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Total: worked out on the server from the lines (same as the invoice) */}
        <div className="border-t pt-4 space-y-1">
          {order.originalTotal != null && order.originalTotal !== order.totalAmount && (
            <div className="flex justify-between text-sm text-gray-600">
              <span>Ordered</span>
              <span>৳{order.originalTotal.toFixed(2)}</span>
            </div>
          )}
          {order.discountAmount > 0 && (
            <div className="flex justify-between text-sm text-gray-600">
              <span>Offer</span>
              <span>−৳{order.discountAmount.toFixed(2)}</span>
            </div>
          )}
          <div className="flex justify-between font-bold text-lg">
            <span>Collect</span>
            <span className="text-[#0F9D8F]">৳{order.totalAmount.toFixed(2)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
