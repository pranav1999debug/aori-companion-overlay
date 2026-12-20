import { createFileRoute } from "@tanstack/react-router";
import { RequireAuth, RequireOnboarding } from "@/components/AuthGuards";
import ProfileSettings from "@/pages/ProfileSettings";

export const Route = createFileRoute("/profile")({
  component: () => (
    <RequireAuth>
      <RequireOnboarding>
        <ProfileSettings />
      </RequireOnboarding>
    </RequireAuth>
  ),
});
