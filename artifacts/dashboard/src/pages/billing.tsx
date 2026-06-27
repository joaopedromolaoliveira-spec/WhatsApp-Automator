import { useCreateBillingPortal } from "@workspace/api-client-react";
import { useGetSubscription } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { CreditCard, ExternalLink, Loader2, CheckCircle2, XCircle, Clock } from "lucide-react";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";

export default function Billing() {
  const { user } = useAuth();
  const { toast } = useToast();
  const { data: subscription, isLoading } = useGetSubscription();
  const portal = useCreateBillingPortal();

  const handlePortal = () => {
    portal.mutate({} as any, {
      onSuccess: (data) => { if (data?.url) window.location.href = data.url; },
      onError: () => toast({ title: "Erro ao abrir portal", variant: "destructive" }),
    });
  };

  const statusConfig: Record<string, { label: string; icon: any; variant: any }> = {
    trial: { label: "Trial Gratuito", icon: Clock, variant: "secondary" },
    active: { label: "Ativo", icon: CheckCircle2, variant: "default" },
    canceled: { label: "Cancelado", icon: XCircle, variant: "destructive" },
    expired: { label: "Expirado", icon: XCircle, variant: "destructive" },
    none: { label: "Sem assinatura", icon: XCircle, variant: "outline" },
  };

  const status = subscription?.status || "none";
  const cfg = statusConfig[status] || statusConfig.none;
  const StatusIcon = cfg.icon;
  const trialDaysLeft = subscription?.trialEndsAt ? Math.max(0, Math.ceil((new Date(subscription.trialEndsAt).getTime() - Date.now()) / 86400000)) : 0;

  return (
    <Layout>
      <div className="p-6 max-w-2xl mx-auto">
        <div className="mb-6">
          <h1 className="text-xl font-bold">Faturamento</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Gerencie sua assinatura e pagamentos</p>
        </div>

        {isLoading ? (
          <div className="space-y-4"><Skeleton className="h-32" /><Skeleton className="h-24" /></div>
        ) : (
          <div className="space-y-4">
            <Card>
              <CardHeader className="pb-3"><CardTitle className="text-sm">Status da Assinatura</CardTitle></CardHeader>
              <CardContent>
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-muted rounded-full flex items-center justify-center">
                    <StatusIcon className="w-6 h-6 text-foreground" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-semibold">{subscription?.planName || "Sem plano"}</p>
                      <Badge variant={cfg.variant as any} className="text-xs">{cfg.label}</Badge>
                    </div>
                    {status === "trial" && <p className="text-sm text-muted-foreground">{trialDaysLeft} dia(s) restante(s) no trial</p>}
                    {status === "active" && subscription?.currentPeriodEnd && (
                      <p className="text-sm text-muted-foreground">Renova em {new Date(subscription.currentPeriodEnd).toLocaleDateString("pt-BR")}</p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3"><CardTitle className="text-sm">Acoes</CardTitle></CardHeader>
              <CardContent>
                {status === "none" || status === "trial" ? (
                  <div className="flex flex-col gap-2">
                    <p className="text-sm text-muted-foreground">Voce ainda nao tem uma assinatura ativa.</p>
                    <Link href="/plans"><Button data-testid="button-see-plans" className="w-full">Ver Planos Disponiveis</Button></Link>
                  </div>
                ) : (
                  <Button data-testid="button-portal" variant="outline" className="w-full" onClick={handlePortal} disabled={portal.isPending}>
                    {portal.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <ExternalLink className="w-4 h-4 mr-2" />}
                    Gerenciar Assinatura no Stripe
                  </Button>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <CreditCard className="w-5 h-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium">Metodos de pagamento</p>
                    <p className="text-xs text-muted-foreground">{user?.stripeCustomerId ? "Gerencie no portal do Stripe" : "Nenhum metodo cadastrado"}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </Layout>
  );
}
