import { getServerSession } from "@/lib/server";
import { redirect } from "next/navigation";
import { view } from "@/lib/server";
import MissingClient from "@/components/deliveryboy/MissingClient";

export default async function MissingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getServerSession();
  if (!session?.user || session.user.role !== "DELIVERY_BOY") {
    redirect("/login");
  }

  const { id } = await params;

  // Fetch the order with items
  const order = await view("public-orders-id-missing-order-findUnique", { id });

  if (!order) {
    return <div>Order not found</div>;
  }

  // Security: ensure this delivery boy is allowed
  const deliveryBoy = await view("public-orders-id-missing-user-findUnique");

  if (
    !deliveryBoy?.deliveryCodeId ||
    order.deliveryCodeId !== deliveryBoy.deliveryCodeId
  ) {
    return <div>Unauthorized</div>;
  }

  return <MissingClient order={order} />;
}
