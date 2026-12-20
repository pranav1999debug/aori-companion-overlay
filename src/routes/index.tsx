import { createFileRoute } from "@tanstack/react-router";
import { RequireAuth, RequireOnboarding, AoriChatDashboard } from "@/components/AuthGuards";

export const Route = createFileRoute("/")({
  component: () => (
    <RequireAuth>
      <RequireOnboarding>
        <AoriChatDashboard />
      </RequireOnboarding>
    </RequireAuth>
  ),
});
