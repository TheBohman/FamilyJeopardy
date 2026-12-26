import { Suspense } from "react";
import Board from "@/components/Board";
import { readBoard } from "@/lib/db";

async function LoadedBoard({ showAdminControls, readOnly }: { showAdminControls: boolean; readOnly: boolean }) {
  const data = await readBoard();
  return <Board data={data} showAdminControls={showAdminControls} readOnly={readOnly} />;
}

export default function LiveBoard({
  showAdminControls = true,
  readOnly = false,
}: {
  showAdminControls?: boolean;
  readOnly?: boolean;
}) {
  return (
    <Suspense fallback={<div className="jd_container loading">Loading…</div>}>
      <LoadedBoard showAdminControls={showAdminControls} readOnly={readOnly} />
    </Suspense>
  );
}
