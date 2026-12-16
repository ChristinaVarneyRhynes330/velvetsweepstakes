import { createFileRoute } from "@tanstack/react-router";
import { getTransparency } from "@/lib/account-fns";
import TransparencyPanel from "@/components/account/TransparencyPanel";
import ActivityChart from "@/components/account/ActivityChart";
import RoomBreakdown from "@/components/account/RoomBreakdown";
import LedgerTable from "@/components/account/LedgerTable";

export const Route = createFileRoute("/_authed/account/")({
  ssr: false,
  loader: () => getTransparency(),
  head: () => ({ meta: [{ title: "The record — Aurum House" }] }),
  component: RecordPage,
});

function RecordPage() {
  const data = Route.useLoaderData();

  return (
    <div className="space-y-6">
      <TransparencyPanel totals={data.totals} />

      <div className="grid gap-6 lg:grid-cols-2">
        <ActivityChart entries={data.entries} />
        <RoomBreakdown rows={data.byGame} />
      </div>

      <LedgerTable entries={data.entries} />
    </div>
  );
}