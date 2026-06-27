import { useState } from "react";
import { useListConversations, getListConversationsQueryKey } from "@/lib/api";
import { useQueryClient } from "@tanstack/react-query";
import { useSse } from "@/hooks/use-sse";
import { Layout } from "@/components/layout";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, MessageSquare, Bot, User } from "lucide-react";
import { Link } from "wouter";
import { cn } from "@/lib/utils";

const statusTabs = [
  { value: "all", label: "Todas" },
  { value: "open", label: "Abertas" },
  { value: "human", label: "Humano" },
  { value: "closed", label: "Fechadas" },
];

export default function Conversations() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");

  const { data, isLoading } = useListConversations(
    { status: status !== "all" ? status as any : undefined, search: search || undefined },
    { query: { refetchInterval: 5000 } }
  );

  const conversations = data?.conversations || [];

  return (
    <Layout>
      <div className="p-6 max-w-4xl mx-auto">
        <div className="mb-6">
          <h1 className="text-xl font-bold">Conversas</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{data?.total ?? 0} conversas</p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 mb-5">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input data-testid="input-search" placeholder="Buscar..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
          </div>
          <div className="flex gap-1 p-1 bg-muted rounded-lg">
            {statusTabs.map((t) => (
              <button key={t.value} data-testid={`tab-status-${t.value}`} onClick={() => setStatus(t.value)} className={cn("px-3 py-1.5 rounded-md text-xs font-medium transition-colors", status === t.value ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground")}>
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-4 space-y-3">{Array(6).fill(0).map((_, i) => <Skeleton key={i} className="h-16" />)}</div>
            ) : conversations.length === 0 ? (
              <div className="py-12 text-center">
                <MessageSquare className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                <p className="text-sm font-medium">Nenhuma conversa encontrada</p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {conversations.map((c) => (
                  <Link key={c.id} href={`/conversations/${c.id}`} data-testid={`row-conversation-${c.id}`} className="flex items-center gap-4 px-5 py-3.5 hover:bg-muted/40 transition-colors cursor-pointer">
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                        <span className="text-sm font-semibold text-primary">{c.contactName.charAt(0).toUpperCase()}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <p className="text-sm font-semibold truncate">{c.contactName}</p>
                          <Badge variant={c.status === "open" ? "default" : c.status === "human" ? "secondary" : "outline"} className="text-xs py-0">
                            {c.status === "open" ? "Aberto" : c.status === "human" ? "Humano" : "Fechado"}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground truncate">{c.lastMessage || "Sem mensagens"}</p>
                        <p className="text-xs text-muted-foreground">{c.contactPhone}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xs text-muted-foreground">{new Date(c.lastMessageAt).toLocaleDateString("pt-BR")}</p>
                        <div className="flex items-center justify-end gap-1 mt-1">
                          {c.isAiActive ? <span className="flex items-center gap-1 text-xs text-primary"><Bot className="w-3 h-3" />IA</span> : <span className="flex items-center gap-1 text-xs text-muted-foreground"><User className="w-3 h-3" />Humano</span>}
                        </div>
                      </div>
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
