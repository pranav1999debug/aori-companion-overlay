import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "@/components/AuthGuards";

export const Route = createFileRoute("/auth")({
  component: AuthPage,
});
