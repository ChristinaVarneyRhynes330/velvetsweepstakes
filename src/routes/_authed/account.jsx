import { createFileRoute, Outlet } from "@tanstack/react-router";
import AccountShell from "@/components/account/AccountShell";

export const Route = createFileRoute("/_authed/account")({
  ssr: false,
  head: () => ({ meta: [{ title: "Account — Aurum House" }] }),
  component: AccountLayout,
});

function AccountLayout() {
  return (
    <AccountShell>
      <Outlet />
    </AccountShell>
  );
}