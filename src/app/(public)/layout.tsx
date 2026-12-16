import RiderShell from "@/components/rider/RiderShell";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <RiderShell>{children}</RiderShell>;
}
