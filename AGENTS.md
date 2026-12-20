# Project rules

- Stack: TanStack Start (file routes in `src/routes/`, Tailwind v4 in `src/styles.css`). Why: migrated from the Vite + React Router SPA so a native mobile app can be added.
- Pages keep react-router-style navigation through `@/lib/router-compat`; never import `navigate`/`useParams` call sites straight from `@tanstack/react-router` without converting them. Why: bare-string `navigate()` is a silent no-op there.
- Colour variables in `src/styles.css` stay bare HSL triplets, wrapped as `hsl(var(--x))` in `@theme inline`. Why: existing components read `hsl(var(--x))` directly.
- Route protection lives in `src/components/AuthGuards.tsx` and is applied per route file, not in `__root.tsx`. Why: keeps each page's sign-in and onboarding gate explicit.
- New server-side logic goes in `src/lib/<name>.functions.ts` (`createServerFn`); existing functions under `supabase/functions/` stay until migrated one by one. Why: one runtime over time without breaking live URLs.
- The phone app is the Expo app in `expo/`; it reads and writes data only through typed operations under `src/routes/api/public/` (generated client), never direct table calls. Why: installed builds keep calling the shapes they shipped with.
