import { createFileRoute, redirect } from "@tanstack/react-router";

import { AppShell } from "@/components/app/app-shell";
import { resolveSession } from "@/lib/session-cache";

export const Route = createFileRoute("/_app")({
  staleTime: 60 * 1000,
  beforeLoad: async ({ location }) => {
    const session = await resolveSession();
    if (!session.data) {
      throw redirect({ search: { redirect: location.href }, to: "/login" });
    }
    return { session };
  },
  headers: () => ({ "Cache-Control": "private, no-store" }),
  head: () => ({ meta: [{ content: "noindex, nofollow", name: "robots" }] }),
  component: AppLayout,
});

function AppLayout() {
  return <AppShell />;
}
