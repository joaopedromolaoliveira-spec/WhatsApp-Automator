import { useState } from "react";
import { useAdminBlockUser, useAdminUnblockUser } from "@workspace/api-client-react";
import { useAdminListUsers, getAdminListUsersQueryKey } from "@/lib/api";
import { useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Search, Shield, Ban, CheckCircle2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Admin() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [search, setSearch] = useState("");

  const { data: users, isLoading } = useAdminListUsers();
  const blockUser = useAdminBlockUser();
  const unblockUser = useAdminUnblockUser();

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

  const filtered = users?.filter((u) =>
    !search || u.email.toLowerCase().includes(search.toLowerCase()) || (u.name || "").toLowerCase().includes(search.toLowerCase())
  ) || [];

  return (
    <Layout>
      <div className="p-6 max-w-5xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center">
            <Shield className="w-4 h-4 text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-bold">Painel Administrativo</h1>
            <p className="text-sm text-muted-foreground">{users?.length ?? 0} usuarios</p>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <Card><CardContent className="pt-4 pb-4"><p className="text-xs text-muted-foreground">Total</p><p className="text-xl font-bold">{users?.length ?? 0}</p></CardContent></Card>
          <Card><CardContent className="pt-4 pb-4"><p className="text-xs text-muted-foreground">Com plano</p><p className="text-xl font-bold">{users?.filter((u) => u.planId).length ?? 0}</p></CardContent></Card>
          <Card><CardContent className="pt-4 pb-4"><p className="text-xs text-muted-foreground">Em trial</p><p className="text-xl font-bold">{users?.filter((u) => !u.planId && u.trialEndsAt && new Date(u.trialEndsAt) > new Date()).length ?? 0}</p></CardContent></Card>
          <Card><CardContent className="pt-4 pb-4"><p className="text-xs text-muted-foreground">Bloqueados</p><p className="text-xl font-bold text-destructive">{users?.filter((u) => u.isBlocked).length ?? 0}</p></CardContent></Card>
        </div>

        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input data-testid="input-search-users" placeholder="Buscar por email ou nome..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>

        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-4 space-y-3">{Array(5).fill(0).map((_, i) => <Skeleton key={i} className="h-16" />)}</div>
            ) : !filtered.length ? (
              <div className="py-12 text-center text-sm text-muted-foreground">Nenhum usuario encontrado</div>
            ) : (
              <div className="divide-y divide-border">
                {filtered.map((u) => {
                  const days = u.trialEndsAt ? Math.ceil((new Date(u.trialEndsAt).getTime() - Date.now()) / 86400000) : null;
                  const trialActive = !u.planId && days !== null && days > 0;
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
                        </div>
                        <p className="text-xs text-muted-foreground">{u.email}</p>
                        <p className="text-xs text-muted-foreground">Desde {new Date(u.createdAt).toLocaleDateString("pt-BR")}</p>
                      </div>
                      <div className="shrink-0">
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
      </div>
    </Layout>
  );
}
