import { useState, useEffect } from "react";
import { Navigate } from "@/lib/router-compat";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import Auth from "@/pages/Auth";
import AoriChat from "@/components/AoriChat";

export function AoriChatDashboard() {
  return (
    <div className="h-screen w-screen relative">
      <AoriChat />
    </div>
  );
}

/** /auth: signed-in users go straight home. */
export function AuthPage() {
  const { user } = useAuth();
  return user ? <Navigate to="/" replace /> : <Auth />;
}

export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="h-screen w-screen bg-background" />;
  if (!user) return <Navigate to="/auth" replace />;
  return <>{children}</>;
}

export function RequireOnboarding({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [checking, setChecking] = useState(true);
  const [onboarded, setOnboarded] = useState(false);

  useEffect(() => {
    const check = async () => {
      if (localStorage.getItem("aori-onboarded") === "true") {
        setOnboarded(true);
        setChecking(false);
        return;
      }
      if (user) {
        const { data } = await supabase
          .from("user_profiles")
          .select("id, name")
          .eq("user_id", user.id)
          .maybeSingle();
        if (data?.name) {
          localStorage.setItem("aori-onboarded", "true");
          localStorage.setItem("aori-user-name", data.name);
          setOnboarded(true);
        }
      }
      setChecking(false);
    };
    check();
  }, [user]);

  if (checking) return <div className="h-screen w-screen bg-background" />;
  if (!onboarded) return <Navigate to="/onboarding" replace />;
  return <>{children}</>;
}

export function RedirectIfOnboarded({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [checking, setChecking] = useState(true);
  const [onboarded, setOnboarded] = useState(false);

  useEffect(() => {
    const check = async () => {
      if (localStorage.getItem("aori-onboarded") === "true") {
        setOnboarded(true);
        setChecking(false);
        return;
      }
      if (user) {
        const { data } = await supabase
          .from("user_profiles")
          .select("id, name")
          .eq("user_id", user.id)
          .maybeSingle();
        if (data?.name) {
          localStorage.setItem("aori-onboarded", "true");
          localStorage.setItem("aori-user-name", data.name);
          setOnboarded(true);
        }
      }
      setChecking(false);
    };
    check();
  }, [user]);

  if (checking) return <div className="h-screen w-screen bg-background" />;
  if (onboarded) return <Navigate to="/" replace />;
  return <>{children}</>;
}

/** Blank screen until sign-in state and the onboarding check have resolved. */
export function AppBootScreen({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const [checkingOnboard, setCheckingOnboard] = useState(true);

  useEffect(() => {
    const check = async () => {
      if (localStorage.getItem("aori-onboarded") === "true") {
        setCheckingOnboard(false);
        return;
      }
      if (user) {
        const { data } = await supabase
          .from("user_profiles")
          .select("id, name")
          .eq("user_id", user.id)
          .maybeSingle();
        if (data?.name) {
          localStorage.setItem("aori-onboarded", "true");
          localStorage.setItem("aori-user-name", data.name);
          }
      }
      setCheckingOnboard(false);
    };
    if (!loading) check();
  }, [user, loading]);

  if (loading || checkingOnboard) return <div className="h-screen w-screen bg-background" />;

  return <>{children}</>;
}
