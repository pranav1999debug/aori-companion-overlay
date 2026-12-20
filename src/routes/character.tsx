import { createFileRoute } from "@tanstack/react-router";
import { RequireAuth, RequireOnboarding } from "@/components/AuthGuards";
import CharacterStudio from "@/pages/CharacterStudio";

export const Route = createFileRoute("/character")({
  component: () => (
    <RequireAuth>
      <RequireOnboarding>
        <CharacterStudio />
      </RequireOnboarding>
    </RequireAuth>
  ),
});
