import { useCreateCheckoutSession } from "@workspace/api-client-react";
import { useListPlans } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Check, Loader2, Crown, Zap } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

export default function Plans() {
  const { user } = useAuth();
  const { toast } = useToast();

  const { data: plans, isLoading } = useListPlans();
  const checkout = useCreateCheckoutSession();

  const handleSubscribe = (planId: number) => {
    checkout.mutate({ data: { planId } }, {
      onSuccess: (data) => { if (data?.url) window.location.href = data.url; },
      onError: (err: any) => toast({ title: "Erro", description: err?.data?.error, variant: "destructive" }),
    });
  };

  const trialEnd = user?.trialEndsAt ? new Date(user.trialEndsAt) : null;
  const trialActive = trialEnd && trialEnd > new Date() && !user?.planId;
  const daysLeft = trialEnd ? Math.max(0, Math.ceil((trialEnd.getTime() - Date.now()) / 86400000)) : 0;

  return (
    <Layout>
      <div className="p-6 max-w-4xl mx-auto">
        <div className="mb-6">
          <h1 className="text-xl font-bold">Planos</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Escolha o plano ideal para o seu negocio</p>
        </div>

        {trialActive && (
          <div className="mb-6 p-4 bg-primary/10 border border-primary/20 rounded-xl flex items-center gap-3">
            <Zap className="w-5 h-5 text-primary shrink-0" />
            <div>
              <p className="text-sm font-semibold text-primary">Trial gratuito ativo</p>
              <p className="text-xs text-muted-foreground">{daysLeft} dia(s) restante(s)</p>
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="grid md:grid-cols-3 gap-4">{Array(3).fill(0).map((_, i) => <Skeleton key={i} className="h-72" />)}</div>
        ) : !plans?.length ? (
          <div className="text-center py-16">
            <Crown className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <p className="font-medium">Nenhum plano disponivel</p>
            <p className="text-sm text-muted-foreground mt-1">Os planos serao configurados em breve</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-3 gap-4">
            {plans.map((plan, i) => {
              const isCurrent = user?.planId === plan.id;
              const isPopular = i === 1;
              return (
                <Card key={plan.id} data-testid={`card-plan-${plan.id}`} className={cn("relative flex flex-col", isPopular && "border-primary shadow-md", isCurrent && "ring-2 ring-primary")}>
                  {isPopular && <div className="absolute -top-3 left-1/2 -translate-x-1/2"><Badge className="bg-primary text-primary-foreground px-3">Popular</Badge></div>}
                  {isCurrent && <div className="absolute -top-3 right-4"><Badge variant="outline" className="border-primary text-primary">Seu plano</Badge></div>}
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base">{plan.name}</CardTitle>
                    {plan.description && <CardDescription className="text-xs">{plan.description}</CardDescription>}
                    <div className="flex items-baseline gap-1 mt-2">
                      <span className="text-3xl font-bold">R${((plan.price || 0) / 100).toFixed(2).replace(".", ",")}</span>
                      <span className="text-sm text-muted-foreground">/{plan.interval === "month" ? "mes" : "ano"}</span>
                    </div>
                  </CardHeader>
                  <CardContent className="flex-1 flex flex-col gap-4">
                    <ul className="space-y-2 flex-1">
                      {plan.maxConversations && <li className="flex items-center gap-2 text-sm"><Check className="w-4 h-4 text-primary shrink-0" />Ate {plan.maxConversations} conversas/mes</li>}
                      {plan.maxKnowledgeItems && <li className="flex items-center gap-2 text-sm"><Check className="w-4 h-4 text-primary shrink-0" />Ate {plan.maxKnowledgeItems} itens de conhecimento</li>}
                      {plan.aiEnabled && <li className="flex items-center gap-2 text-sm"><Check className="w-4 h-4 text-primary shrink-0" />Respostas automaticas com IA</li>}
                      <li className="flex items-center gap-2 text-sm"><Check className="w-4 h-4 text-primary shrink-0" />Suporte via email</li>
                    </ul>
                    <Button data-testid={`button-subscribe-${plan.id}`} variant={isPopular ? "default" : "outline"} className="w-full" disabled={isCurrent || checkout.isPending} onClick={() => handleSubscribe(plan.id)}>
                      {checkout.isPending && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                      {isCurrent ? "Plano atual" : "Assinar"}
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </Layout>
  );
}
