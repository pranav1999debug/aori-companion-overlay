import { createFileRoute } from "@tanstack/react-router";
import { RequireAuth, RedirectIfOnboarded } from "@/components/AuthGuards";
import Onboarding from "@/pages/Onboarding";

export const Route = createFileRoute("/onboarding")({
  component: () => (
    <RequireAuth>
      <RedirectIfOnboarded>
        <Onboarding />
      </RedirectIfOnboarded>
    </RequireAuth>
  ),
});
