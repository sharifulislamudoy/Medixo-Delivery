import { redirect } from "next/navigation";

// Missing and returns are now recorded on the one delivery screen
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/orders/${id}`);
}
