import { ReactNode, useEffect } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/lib/auth-context";
import { Loader2 } from "lucide-react";

interface AuthGuardProps {
  children: ReactNode;
  adminOnly?: boolean;
}

export function AuthGuard({ children, adminOnly = false }: AuthGuardProps) {
  const [, setLocation] = useLocation();
  const { user, isLoading, isError } = useAuth();

  useEffect(() => {
    if (isLoading) return;

    if (isError || !user) {
      setLocation("/login");
      return;
    }

    if (user.isBlocked) {
      setLocation("/blocked");
      return;
    }

    if (user.trialEndsAt) {
      const trialEnds = new Date(user.trialEndsAt);
      if (trialEnds < new Date() && !user.planId) {
        setLocation("/blocked");
        return;
      }
    }

    if (adminOnly && user.role !== "admin") {
      setLocation("/dashboard");
      return;
    }
  }, [user, isLoading, isError, setLocation, adminOnly]);

  if (isLoading || isError || !user || user.isBlocked) {
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return <>{children}</>;
}
