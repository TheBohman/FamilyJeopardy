import Link from "next/link";
import LiveBoard from "@/components/LiveBoard";

export default function Home() {
  return (
    <main>
      <LiveBoard />
      <Link href="/admin" className="admin_link">
        Admin
      </Link>
    </main>
  );
}