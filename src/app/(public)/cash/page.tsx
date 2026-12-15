import { getServerSession } from "@/lib/server";
import { redirect } from "next/navigation";
import { view } from "@/lib/server";
import { startOfToday, endOfToday } from "date-fns";
import CashSummaryClient from "@/components/deliveryboy/CashSummaryClient";


export default async function CashPage() {
  const session = await getServerSession();
  if (!session?.user || session.user.role !== "DELIVERY_BOY") {
    redirect("/login");
  }

  // Get delivery boy's assigned delivery code
  const deliveryBoy = await view("public-cash-user-findUnique");

  if (!deliveryBoy?.deliveryCodeId) {
    // No delivery code – show empty state
    return (
      <div className="p-6">
        <h1 className="text-2xl font-bold mb-4">Today's Cash Summary</h1>
        <p className="text-gray-500">
          You are not assigned to any delivery code yet.
        </p>
      </div>
    );
  }

  const todayStart = startOfToday();
  const todayEnd = endOfToday();

  // Fetch orders for today
  const orders = await view("public-cash-order-findMany");

  // Compute totals and returned items
  let assignedTotal = 0;
  let collectedTotal = 0;
  let returnedTotal = 0;
  const returnedItemsMap = new Map<
    string,
    {
      productName: string;
      productImage: string;
      totalReturned: number;
      totalValue: number;
    }
  >();

  for (const order of orders) {
    const orderReturnedValue = order.items.reduce(
      (sum, item) => sum + (item.returnedQuantity + item.faultReturnQuantity) * item.price,
      0
    );

    if (orderReturnedValue > 0) {
      returnedTotal += orderReturnedValue;
      for (const item of order.items) {
        const back = item.returnedQuantity + item.faultReturnQuantity;
        if (back > 0) {
          const key = item.productId;
          const value = back * item.price;
          const existing = returnedItemsMap.get(key);
          if (existing) {
            existing.totalReturned += back;
            existing.totalValue += value;
          } else {
            returnedItemsMap.set(key, {
              productName: item.product.name,
              productImage: item.product.image,
              totalReturned: back,
              totalValue: value,
            });
          }
        }
      }
    }

    if (order.status === "SHIPPED") {
      assignedTotal += order.totalAmount;
    }

    if (order.status === "DELIVERED" && order.paymentStatus === "PAID") {
      // totalAmount is already the amount to collect (returns, missing and offer taken out)
      collectedTotal += order.totalAmount;
    }
  }

  const returnedItems = Array.from(returnedItemsMap.values());

  return (
    <CashSummaryClient
      assignedTotal={assignedTotal}
      collectedTotal={collectedTotal}
      returnedTotal={returnedTotal}
      returnedItems={returnedItems}
    />
  );
}
