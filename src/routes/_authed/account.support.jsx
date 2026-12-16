import { createFileRoute, useRouter } from "@tanstack/react-router";
import { getSupportCases } from "@/lib/account-fns";
import SupportCaseForm from "@/components/support/SupportCaseForm";
import SupportCaseCard from "@/components/support/SupportCaseCard";

export const Route = createFileRoute("/_authed/account/support")({
  ssr: false,
  loader: () => getSupportCases(),
  head: () => ({ meta: [{ title: "Support — Aurum House" }] }),
  component: SupportPage,
});

function SupportPage() {
  const { items } = Route.useLoaderData();
  const router = useRouter();

  return (
    <div className="space-y-6">
      <div className="rounded-sm border border-primary/25 bg-card/50 px-5 py-4">
        <p className="label-caps">A case you can follow</p>
        <p className="mt-2 max-w-2xl text-[0.7rem] leading-relaxed text-muted-foreground">
          Every case gets a reference, a named owner and a status you can check. Replies land on the
          case itself rather than in a queue you cannot see.
        </p>
      </div>

      <SupportCaseForm onCreated={() => router.invalidate()} />

      <div className="space-y-4">
        <p className="label-caps">Your cases</p>
        {items.length === 0 ? (
          <p className="rounded-sm border border-border/70 bg-card/40 px-5 py-8 text-center text-xs text-muted-foreground">
            No cases yet. If something goes wrong, open one above and it stays visible until it is
            resolved.
          </p>
        ) : (
          items.map((item) => <SupportCaseCard key={item.id} item={item} />)
        )}
      </div>
    </div>
  );
}