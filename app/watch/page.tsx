import LiveBoard from "@/components/LiveBoard";

export default function Watch() {
  return (
    <main>
      <LiveBoard showAdminControls={false} readOnly />
    </main>
  );
}
