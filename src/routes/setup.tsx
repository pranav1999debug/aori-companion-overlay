import { createFileRoute } from "@tanstack/react-router";
import { RequireAuth, RequireOnboarding } from "@/components/AuthGuards";
import SetupGuide from "@/pages/SetupGuide";

export const Route = createFileRoute("/setup")({
  component: () => (
    <RequireAuth>
      <RequireOnboarding>
        <SetupGuide />
      </RequireOnboarding>
    </RequireAuth>
  ),
});
