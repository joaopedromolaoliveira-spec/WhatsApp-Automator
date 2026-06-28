import { useState } from "react";
import { useAdminBlockUser, useAdminUnblockUser, useCreatePlan, useUpdatePlan, useDeletePlan } from "@workspace/api-client-react";
import { useAdminListUsers, getAdminListUsersQueryKey, useListPlans, getListPlansQueryKey, useAdminSetUserPlan } from "@/lib/api";
import { useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Search, Shield, Ban, CheckCircle2, Plus, Pencil, Trash2, Users, Package, CreditCard, Loader2, Crown } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

type Tab = "users" | "plans";

interface Plan {
  id: number;
  name: string;
  description: string | null;
  price: number;
  interval: string;
  stripePriceId: string | null;
  maxConversations: number | null;
  maxKnowledgeItems: number | null;
  aiEnabled: boolean;
  isActive: boolean;
}

interface UserRow {
  id: number;
  email: string;
  name: string;
  role: string;
  planId: number | null;
  planName: string | null;
  isBlocked: boolean;
  trialEndsAt: string | null;
  stripeCustomerId: string | null;
}

const emptyForm = { name: "", description: "", price: 0, interval: "month", stripePriceId: "", maxConversations: 100, maxKnowledgeItems: 50, aiEnabled: true, isActive: true };

export default function Admin() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [tab, setTab] = useState<Tab>("users");
  const [search, setSearch] = useState("");
  const [planDialog, setPlanDialog] = useState<{ open: boolean; editing: Plan | null }>({ open: false, editing: null });
  const [planForm, setPlanForm] = useState(emptyForm);

  // Plan assignment dialog state
  const [assignDialog, setAssignDialog] = useState<{ open: boolean; user: UserRow | null; selectedPlanId: string }>({ open: false, user: null, selectedPlanId: "" });

  const { data: users, isLoading: usersLoading } = useAdminListUsers();
  const blockUser = useAdminBlockUser();
  const unblockUser = useAdminUnblockUser();
  const setUserPlan = useAdminSetUserPlan();

  const { data: plans, isLoading: plansLoading } = useListPlans();
  const createPlan = useCreatePlan();
  const updatePlan = useUpdatePlan();
  const deletePlan = useDeletePlan();

  const handleBlock = (id: number) => {
    blockUser.mutate({ id } as any, {
      onSuccess: () => { queryClient.invalidateQueries({ queryKey: getAdminListUsersQueryKey() }); toast({ title: "Usuario bloqueado" }); }
    });
  };

  const handleUnblock = (id: number) => {
    unblockUser.mutate({ id } as any, {
      onSuccess: () => { queryClient.invalidateQueries({ queryKey: getAdminListUsersQueryKey() }); toast({ title: "Usuario desbloqueado" }); }
    });
  };

  const openAssignPlan = (user: UserRow) => {
    setAssignDialog({ open: true, user, selectedPlanId: user.planId ? String(user.planId) : "" });
  };

  const handleAssignPlan = () => {
    if (!assignDialog.user) return;
    const planId = assignDialog.selectedPlanId ? Number(assignDialog.selectedPlanId) : null;
    setUserPlan.mutate({ userId: assignDialog.user.id, planId }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getAdminListUsersQueryKey() });
        setAssignDialog({ open: false, user: null, selectedPlanId: "" });
        toast({ title: planId ? "Plano atribuido com sucesso" : "Plano removido" });
      },
      onError: () => toast({ title: "Erro ao atribuir plano", variant: "destructive" }),
    });
  };

  const openCreate = () => {
    setPlanForm(emptyForm);
    setPlanDialog({ open: true, editing: null });
  };

  const openEdit = (plan: Plan) => {
    setPlanForm({ name: plan.name, description: plan.description ?? "", price: plan.price, interval: plan.interval, stripePriceId: plan.stripePriceId ?? "", maxConversations: plan.maxConversations ?? 100, maxKnowledgeItems: plan.maxKnowledgeItems ?? 50, aiEnabled: plan.aiEnabled, isActive: plan.isActive });
    setPlanDialog({ open: true, editing: plan });
  };

  const handleSavePlan = () => {
    const payload = { ...planForm, price: Number(planForm.price), maxConversations: Number(planForm.maxConversations), maxKnowledgeItems: Number(planForm.maxKnowledgeItems), description: planForm.description || null, stripePriceId: planForm.stripePriceId || null };
    if (planDialog.editing) {
      updatePlan.mutate({ id: planDialog.editing.id, data: payload } as any, {
        onSuccess: () => { queryClient.invalidateQueries({ queryKey: getListPlansQueryKey() }); setPlanDialog({ open: false, editing: null }); toast({ title: "Plano atualizado" }); },
        onError: () => toast({ title: "Erro ao atualizar plano", variant: "destructive" }),
      });
    } else {
      createPlan.mutate({ data: payload } as any, {
        onSuccess: () => { queryClient.invalidateQueries({ queryKey: getListPlansQueryKey() }); setPlanDialog({ open: false, editing: null }); toast({ title: "Plano criado" }); },
        onError: () => toast({ title: "Erro ao criar plano", variant: "destructive" }),
      });
    }
  };

  const handleDeletePlan = (id: number, name: string) => {
    if (!confirm(`Excluir o plano "${name}"?`)) return;
    deletePlan.mutate({ id } as any, {
      onSuccess: () => { queryClient.invalidateQueries({ queryKey: getListPlansQueryKey() }); toast({ title: "Plano excluido" }); },
      onError: () => toast({ title: "Erro ao excluir plano", variant: "destructive" }),
    });
  };

  const filtered = (users as UserRow[] | undefined)?.filter((u) => !search || u.email.toLowerCase().includes(search.toLowerCase()) || (u.name || "").toLowerCase().includes(search.toLowerCase())) || [];
  const isPlanSaving = createPlan.isPending || updatePlan.isPending;
  const activePlans = (plans as Plan[] | undefined)?.filter((p) => p.isActive) ?? [];

  return (
    <Layout>
      <div className="p-6 max-w-5xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center"><Shield className="w-4 h-4 text-primary" /></div>
          <div><h1 className="text-xl font-bold">Painel Administrativo</h1><p className="text-sm text-muted-foreground">{users?.length ?? 0} usuarios · {plans?.length ?? 0} planos</p></div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <Card><CardContent className="pt-4 pb-4"><p className="text-xs text-muted-foreground">Total</p><p className="text-xl font-bold">{users?.length ?? 0}</p></CardContent></Card>
          <Card><CardContent className="pt-4 pb-4"><p className="text-xs text-muted-foreground">Com plano</p><p className="text-xl font-bold">{(users as UserRow[] | undefined)?.filter((u) => u.planId).length ?? 0}</p></CardContent></Card>
          <Card><CardContent className="pt-4 pb-4"><p className="text-xs text-muted-foreground">Em trial</p><p className="text-xl font-bold">{(users as UserRow[] | undefined)?.filter((u) => !u.planId && u.trialEndsAt && new Date(u.trialEndsAt) > new Date()).length ?? 0}</p></CardContent></Card>
          <Card><CardContent className="pt-4 pb-4"><p className="text-xs text-muted-foreground">Bloqueados</p><p className="text-xl font-bold text-destructive">{(users as UserRow[] | undefined)?.filter((u) => u.isBlocked).length ?? 0}</p></CardContent></Card>
        </div>

        <div className="flex gap-1 p-1 bg-muted rounded-lg mb-5 w-fit">
          <button onClick={() => setTab("users")} className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${tab === "users" ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
            <Users className="w-4 h-4" />Usuarios
          </button>
          <button onClick={() => setTab("plans")} className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${tab === "plans" ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
            <Package className="w-4 h-4" />Planos
          </button>
        </div>

        {tab === "users" && (
          <>
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input data-testid="input-search-users" placeholder="Buscar por email ou nome..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
            </div>
            <Card>
              <CardContent className="p-0">
                {usersLoading ? (
                  <div className="p-4 space-y-3">{Array(5).fill(0).map((_, i) => <Skeleton key={i} className="h-16" />)}</div>
                ) : !filtered.length ? (
                  <div className="py-12 text-center text-sm text-muted-foreground">Nenhum usuario encontrado</div>
                ) : (
                  <div className="divide-y divide-border">
                    {filtered.map((u) => {
                      const days = u.trialEndsAt ? Math.ceil((new Date(u.trialEndsAt).getTime() - Date.now()) / 86400000) : null;
                      const trialActive = !u.planId && days !== null && days > 0;
                      const trialExpired = !u.planId && days !== null && days <= 0;
                      return (
                        <div key={u.id} data-testid={`row-user-${u.id}`} className="flex items-center gap-4 px-5 py-3.5">
                          <div className="w-9 h-9 rounded-full bg-muted flex items-center justify-center shrink-0">
                            <span className="text-xs font-semibold">{((u.name || u.email) || "?").charAt(0).toUpperCase()}</span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="text-sm font-medium truncate">{u.name || u.email}</p>
                              {u.role === "admin" && <Badge variant="default" className="text-xs py-0">Admin</Badge>}
                              {u.isBlocked && <Badge variant="destructive" className="text-xs py-0">Bloqueado</Badge>}
                              {u.planId && <Badge variant="secondary" className="text-xs py-0">{u.planName || "Plano"}</Badge>}
                              {trialActive && <Badge variant="outline" className="text-xs py-0">{days}d trial</Badge>}
                              {trialExpired && !u.isBlocked && <Badge variant="outline" className="text-xs py-0 text-amber-600 border-amber-400">Trial expirado</Badge>}
                            </div>
                            <p className="text-xs text-muted-foreground">{u.email}</p>
                          </div>
                          <div className="shrink-0 flex items-center gap-2">
                            <Button
                              data-testid={`button-assign-plan-${u.id}`}
                              size="sm"
                              variant="outline"
                              onClick={() => openAssignPlan(u)}
                              className="gap-1 text-xs"
                            >
                              <Crown className="w-3 h-3" />
                              {u.planId ? "Plano" : "Atribuir"}
                            </Button>
                            {u.isBlocked ? (
                              <Button data-testid={`button-unblock-${u.id}`} size="sm" variant="outline" onClick={() => handleUnblock(u.id)} disabled={unblockUser.isPending} className="text-primary border-primary hover:bg-primary/10">
                                <CheckCircle2 className="w-3 h-3 mr-1" />Desbloquear
                              </Button>
                            ) : (
                              <Button data-testid={`button-block-${u.id}`} size="sm" variant="outline" onClick={() => handleBlock(u.id)} disabled={blockUser.isPending} className="text-destructive border-destructive hover:bg-destructive/10">
                                <Ban className="w-3 h-3 mr-1" />Bloquear
                              </Button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}

        {tab === "plans" && (
          <>
            <div className="flex justify-between items-center mb-4">
              <p className="text-sm text-muted-foreground">{plans?.length ?? 0} plano(s)</p>
              <Button data-testid="button-create-plan" size="sm" onClick={openCreate} className="gap-2"><Plus className="w-4 h-4" />Novo Plano</Button>
            </div>
            {plansLoading ? (
              <div className="space-y-3">{Array(3).fill(0).map((_, i) => <Skeleton key={i} className="h-24" />)}</div>
            ) : !plans?.length ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <CreditCard className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground mb-4">Nenhum plano cadastrado.</p>
                  <Button size="sm" onClick={openCreate} className="gap-2"><Plus className="w-4 h-4" />Criar Plano</Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {(plans as Plan[]).map((plan) => (
                  <Card key={plan.id} className={!plan.isActive ? "opacity-60" : ""}>
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <CardTitle className="text-sm">{plan.name}</CardTitle>
                          {plan.description && <p className="text-xs text-muted-foreground mt-0.5">{plan.description}</p>}
                        </div>
                        <Badge variant={plan.isActive ? "default" : "secondary"} className="text-xs shrink-0">{plan.isActive ? "Ativo" : "Inativo"}</Badge>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <p className="text-2xl font-bold mb-2">
                        R${(plan.price / 100).toFixed(2)}<span className="text-xs font-normal text-muted-foreground">/{plan.interval === "month" ? "mês" : "ano"}</span>
                      </p>
                      <div className="text-xs text-muted-foreground space-y-0.5 mb-4">
                        <p>{plan.maxConversations ?? "∞"} conversas/mês</p>
                        <p>{plan.maxKnowledgeItems ?? "∞"} itens de conhecimento</p>
                        <p>IA: {plan.aiEnabled ? "Ativada" : "Desativada"}</p>
                        {plan.stripePriceId && <p className="truncate text-xs">Stripe: {plan.stripePriceId}</p>}
                      </div>
                      <div className="flex gap-2">
                        <Button data-testid={`button-edit-plan-${plan.id}`} size="sm" variant="outline" className="flex-1 gap-1" onClick={() => openEdit(plan)}>
                          <Pencil className="w-3 h-3" />Editar
                        </Button>
                        <Button data-testid={`button-delete-plan-${plan.id}`} size="sm" variant="outline" className="text-destructive border-destructive hover:bg-destructive/10" onClick={() => handleDeletePlan(plan.id, plan.name)}>
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* Assign Plan Dialog */}
      <Dialog open={assignDialog.open} onOpenChange={(open) => { if (!open) setAssignDialog({ open: false, user: null, selectedPlanId: "" }); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Crown className="w-4 h-4 text-primary" />Atribuir Plano</DialogTitle>
          </DialogHeader>
          {assignDialog.user && (
            <div className="py-2 space-y-4">
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-sm font-medium">{assignDialog.user.name || assignDialog.user.email}</p>
                <p className="text-xs text-muted-foreground">{assignDialog.user.email}</p>
                {assignDialog.user.planId && (
                  <p className="text-xs text-primary mt-1">Plano atual: {assignDialog.user.planName}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label>Selecionar plano</Label>
                <select
                  value={assignDialog.selectedPlanId}
                  onChange={(e) => setAssignDialog((d) => ({ ...d, selectedPlanId: e.target.value }))}
                  className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-sm"
                >
                  <option value="">— Sem plano (remover) —</option>
                  {activePlans.map((p) => (
                    <option key={p.id} value={String(p.id)}>
                      {p.name} — R${(p.price / 100).toFixed(2)}/{p.interval === "month" ? "mês" : "ano"}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-muted-foreground">
                  {assignDialog.selectedPlanId
                    ? "O usuario tera acesso imediato ao plano selecionado."
                    : "O usuario ficara sem plano e sera bloqueado pelo trial enforcement se o trial expirou."}
                </p>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setAssignDialog({ open: false, user: null, selectedPlanId: "" })}>Cancelar</Button>
            <Button onClick={handleAssignPlan} disabled={setUserPlan.isPending}>
              {setUserPlan.isPending && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
              Confirmar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Plan CRUD Dialog */}
      <Dialog open={planDialog.open} onOpenChange={(open) => setPlanDialog({ open, editing: planDialog.editing })}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{planDialog.editing ? "Editar Plano" : "Novo Plano"}</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1">
              <Label>Nome</Label>
              <Input data-testid="input-plan-name" value={planForm.name} onChange={(e) => setPlanForm((f) => ({ ...f, name: e.target.value }))} placeholder="Ex: Plano Basico" />
            </div>
            <div className="space-y-1">
              <Label>Descricao</Label>
              <Input value={planForm.description} onChange={(e) => setPlanForm((f) => ({ ...f, description: e.target.value }))} placeholder="Descricao breve" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Preco (centavos)</Label>
                <Input data-testid="input-plan-price" type="number" min={0} value={planForm.price} onChange={(e) => setPlanForm((f) => ({ ...f, price: Number(e.target.value) }))} />
                <p className="text-xs text-muted-foreground">R${(planForm.price / 100).toFixed(2)}</p>
              </div>
              <div className="space-y-1">
                <Label>Intervalo</Label>
                <select value={planForm.interval} onChange={(e) => setPlanForm((f) => ({ ...f, interval: e.target.value }))} className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-sm">
                  <option value="month">Mensal</option>
                  <option value="year">Anual</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Max conversas</Label>
                <Input type="number" value={planForm.maxConversations} onChange={(e) => setPlanForm((f) => ({ ...f, maxConversations: Number(e.target.value) }))} />
              </div>
              <div className="space-y-1">
                <Label>Max conhecimento</Label>
                <Input type="number" value={planForm.maxKnowledgeItems} onChange={(e) => setPlanForm((f) => ({ ...f, maxKnowledgeItems: Number(e.target.value) }))} />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Stripe Price ID</Label>
              <Input value={planForm.stripePriceId} onChange={(e) => setPlanForm((f) => ({ ...f, stripePriceId: e.target.value }))} placeholder="price_xxxxxxxxxxxxxxxx" />
            </div>
            <div className="flex items-center gap-6 pt-1">
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" checked={planForm.aiEnabled} onChange={(e) => setPlanForm((f) => ({ ...f, aiEnabled: e.target.checked }))} />
                IA ativada
              </label>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" checked={planForm.isActive} onChange={(e) => setPlanForm((f) => ({ ...f, isActive: e.target.checked }))} />
                Plano ativo
              </label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPlanDialog({ open: false, editing: null })}>Cancelar</Button>
            <Button data-testid="button-save-plan" onClick={handleSavePlan} disabled={isPlanSaving || !planForm.name}>
              {isPlanSaving && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
              {planDialog.editing ? "Salvar" : "Criar Plano"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
