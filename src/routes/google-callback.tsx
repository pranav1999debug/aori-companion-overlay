import { createFileRoute } from "@tanstack/react-router";
import { RequireAuth } from "@/components/AuthGuards";
import GoogleCallback from "@/pages/GoogleCallback";

export const Route = createFileRoute("/google-callback")({
  component: () => (
    <RequireAuth>
      <GoogleCallback />
    </RequireAuth>
  ),
});
