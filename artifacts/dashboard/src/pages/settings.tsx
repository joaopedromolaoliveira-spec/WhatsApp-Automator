import { useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { User, Shield, Clock } from "lucide-react";

export default function Settings() {
  const { user } = useAuth();

  const trialEnd = user?.trialEndsAt ? new Date(user.trialEndsAt) : null;
  const daysLeft = trialEnd ? Math.max(0, Math.ceil((trialEnd.getTime() - Date.now()) / 86400000)) : 0;
  const trialActive = trialEnd && trialEnd > new Date() && !user?.planId;

  return (
    <Layout>
      <div className="p-6 max-w-2xl mx-auto">
        <div className="mb-6">
          <h1 className="text-xl font-bold">Configuracoes</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Informacoes da sua conta</p>
        </div>

        <div className="space-y-4">
          {/* Profile */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <User className="w-4 h-4" />
                Perfil
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label>Nome</Label>
                <Input data-testid="input-name" defaultValue={user?.name || ""} disabled />
              </div>
              <div className="space-y-1.5">
                <Label>Email</Label>
                <Input data-testid="input-email" defaultValue={user?.email || ""} disabled />
              </div>
              <div className="space-y-1.5">
                <Label>Funcao</Label>
                <div>
                  <Badge variant={user?.role === "admin" ? "default" : "secondary"}>
                    {user?.role === "admin" ? "Administrador" : "Usuario"}
                  </Badge>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">Para alterar seu nome ou email, entre em contato com o suporte.</p>
            </CardContent>
          </Card>

          {/* Account status */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <Clock className="w-4 h-4" />
                Situacao da Conta
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">Status</p>
                <Badge variant={user?.isBlocked ? "destructive" : "default"}>
                  {user?.isBlocked ? "Bloqueado" : "Ativo"}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">Plano</p>
                <Badge variant="outline">{user?.planName || "Sem plano"}</Badge>
              </div>
              {trialActive && (
                <div className="flex items-center justify-between">
                  <p className="text-sm text-muted-foreground">Trial</p>
                  <Badge variant="secondary">{daysLeft} dia(s) restante(s)</Badge>
                </div>
              )}
              {user?.trialEndsAt && (
                <div className="flex items-center justify-between">
                  <p className="text-sm text-muted-foreground">Trial expira em</p>
                  <p className="text-sm">{new Date(user.trialEndsAt).toLocaleDateString("pt-BR")}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Security */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <Shield className="w-4 h-4" />
                Seguranca
              </CardTitle>
              <CardDescription className="text-xs">
                Membro desde {user?.createdAt ? new Date(user.createdAt).toLocaleDateString("pt-BR") : "-"}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">Para alterar sua senha, entre em contato com o suporte ou use a opcao de recuperacao de senha na tela de login.</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
