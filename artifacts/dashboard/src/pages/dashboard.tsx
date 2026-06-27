import { useGetDashboardStats, useGetRecentConversations, getGetDashboardStatsQueryKey, getGetRecentConversationsQueryKey } from "@/lib/api";
import { useQueryClient } from "@tanstack/react-query";
import { useSse } from "@/hooks/use-sse";
import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { MessageSquare, Users, Bot, TrendingUp, Clock } from "lucide-react";
import { Link } from "wouter";
import { cn } from "@/lib/utils";

function StatCard({ title, value, icon: Icon, description }: {
  title: string; value: string | number; icon: any; description?: string;
}) {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-medium text-muted-foreground">{title}</span>
          <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center">
            <Icon className="w-4 h-4 text-primary" />
          </div>
        </div>
        <p className="text-2xl font-bold">{value}</p>
        {description && <p className="text-xs text-muted-foreground mt-1">{description}</p>}
      </CardContent>
    </Card>
  );
}

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useGetDashboardStats();
  const { data: recent, isLoading: recentLoading } = useGetRecentConversations();

  return (
    <Layout>
      <div className="p-6 max-w-6xl mx-auto">
        <div className="mb-6">
          <h1 className="text-xl font-bold">Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Visao geral da sua plataforma</p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
          {statsLoading ? (
            Array(6).fill(0).map((_, i) => <Skeleton key={i} className="h-28 rounded-lg" />)
          ) : (
            <>
              <StatCard title="Total Conversas" value={stats?.totalConversations ?? 0} icon={MessageSquare} />
              <StatCard title="Em Aberto" value={stats?.openConversations ?? 0} icon={Users} description="aguardando" />
              <StatCard title="Taxa IA" value={`${stats?.aiResponseRate ?? 0}%`} icon={Bot} description="respostas auto" />
              <StatCard title="Mensagens" value={stats?.totalMessages ?? 0} icon={TrendingUp} />
              <StatCard title="Atend. Humanos" value={stats?.humanTakeovers ?? 0} icon={Users} />
              <StatCard title="Resp. Media" value={`${stats?.avgResponseTime ?? 0}s`} icon={Clock} />
            </>
          )}
        </div>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold">Conversas Recentes</CardTitle>
              <Link href="/conversations" className="text-xs text-primary hover:underline">Ver todas</Link>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {recentLoading ? (
              <div className="px-6 py-4 space-y-3">
                {Array(4).fill(0).map((_, i) => <Skeleton key={i} className="h-12" />)}
              </div>
            ) : !recent?.length ? (
              <div className="px-6 py-8 text-center text-sm text-muted-foreground">
                Nenhuma conversa ainda. Conecte seu WhatsApp para comecar.
              </div>
            ) : (
              <div className="divide-y divide-border">
                {recent.map((c) => (
                  <Link key={c.id} href={`/conversations/${c.id}`} className="flex items-center gap-4 px-6 py-3 hover:bg-muted/40 transition-colors cursor-pointer">
                      <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                        <span className="text-xs font-semibold text-primary">{c.contactName.charAt(0).toUpperCase()}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium truncate">{c.contactName}</p>
                          <Badge variant={c.status === "open" ? "default" : c.status === "human" ? "secondary" : "outline"} className="text-xs py-0">
                            {c.status === "open" ? "Aberto" : c.status === "human" ? "Humano" : "Fechado"}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground truncate">{c.lastMessage || "Sem mensagens"}</p>
                      </div>
                      <p className="text-xs text-muted-foreground shrink-0">
                        {new Date(c.lastMessageAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                      </p>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
