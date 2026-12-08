import { getServerSession } from "@/lib/server";
import { redirect } from "next/navigation";
import { view } from "@/lib/server";
import LeaderboardClient from "@/components/deliveryboy/LeaderboardClient";


export default async function DeliveryBoyLeaderboardPage() {
  const session = await getServerSession();
  if (!session?.user) {
    redirect("/login");
  }

  // Get all delivery boys with their delivery code
  const deliveryBoys = await view("public-delivery-boy-leaderboard-user-findMany");

  // Get aggregated stats per delivery code for DELIVERED orders
  const statsByCode = await view("public-delivery-boy-leaderboard-order-groupBy");

  // Build a map for quick lookup: deliveryCodeId -> { count, total }
  const statsMap = new Map();
  statsByCode.forEach((stat) => {
    statsMap.set(stat.deliveryCodeId, {
      orderCount: stat._count.id,
      totalAmount: stat._sum.totalAmount || 0,
    });
  });

  // Combine boy info with stats
  const leaderboard = deliveryBoys.map((boy) => {
    const codeId = boy.deliveryCode?.id;
    const stats = codeId ? statsMap.get(codeId) : null;
    return {
      name: boy.name,
      code: boy.deliveryCode?.code || "—",
      orderCount: stats?.orderCount || 0,
      totalAmount: stats?.totalAmount || 0,
    };
  });

  // Sort by orderCount descending for initial display
  leaderboard.sort((a, b) => b.orderCount - a.orderCount);

  return <LeaderboardClient initialData={leaderboard} />;
}
