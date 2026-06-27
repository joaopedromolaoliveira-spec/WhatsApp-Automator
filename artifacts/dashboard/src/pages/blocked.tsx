import { Link } from "wouter";
import { useAuth } from "@/lib/auth-context";
import { useLogout } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MessageSquare, Ban, CreditCard, LogOut } from "lucide-react";

export default function Blocked() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const logout = useLogout();

  const handleLogout = () => {
    logout.mutate({} as any, {
      onSuccess: () => {
        queryClient.clear();
        window.location.href = "/login";
      },
    });
  };

  const isBlocked = user?.isBlocked;
  const trialEnd = user?.trialEndsAt ? new Date(user.trialEndsAt) : null;
  const trialExpired = trialEnd && trialEnd < new Date() && !user?.planId;

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm">
        <div className="flex items-center justify-center gap-2 mb-8">
          <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center">
            <MessageSquare className="w-5 h-5 text-primary-foreground" />
          </div>
          <span className="text-xl font-bold">WhatsAI Pro</span>
        </div>

        <Card>
          <CardHeader className="pb-4 text-center">
            <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center mx-auto mb-4">
              {isBlocked ? (
                <Ban className="w-8 h-8 text-destructive" />
              ) : (
                <CreditCard className="w-8 h-8 text-destructive" />
              )}
            </div>
            <CardTitle className="text-lg">
              {isBlocked ? "Conta Bloqueada" : "Trial Expirado"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-center">
            <p className="text-sm text-muted-foreground">
              {isBlocked
                ? "Sua conta foi bloqueada pelo administrador. Entre em contato com o suporte para mais informacoes."
                : "Seu periodo de trial gratuito expirou. Assine um plano para continuar usando a plataforma."}
            </p>
            <div className="flex flex-col gap-2">
              {!isBlocked && (
                <Link href="/plans" className="w-full">
                  <Button data-testid="button-view-plans" className="w-full">
                    <CreditCard className="w-4 h-4 mr-2" />
                    Ver Planos
                  </Button>
                </Link>
              )}
              <Button
                data-testid="button-logout"
                variant="outline"
                onClick={handleLogout}
                className="w-full"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Sair da Conta
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
