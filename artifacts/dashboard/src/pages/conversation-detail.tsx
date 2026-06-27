import { useState, useEffect, useRef } from "react";
import { useParams } from "wouter";
import { useSendMessage, useTakeoverConversation, useReleaseConversation } from "@workspace/api-client-react";
import { useGetConversation, getGetConversationQueryKey } from "@/lib/api";
import { useQueryClient } from "@tanstack/react-query";
import { useSse } from "@/hooks/use-sse";
import { Layout } from "@/components/layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Send, Bot, User, ArrowLeft, Loader2 } from "lucide-react";
import { Link } from "wouter";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

export default function ConversationDetail() {
  const params = useParams<{ id: string }>();
  const id = parseInt(params.id || "0", 10);
  const [message, setMessage] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: conversation, isLoading } = useGetConversation(id, {
    query: { enabled: !!id }
  });

  useSse((event) => {
    if (event.type === "message.new" && event.conversationId === id) {
      queryClient.invalidateQueries({ queryKey: getGetConversationQueryKey(id) });
    }
  });

  const sendMessage = useSendMessage();
  const takeover = useTakeoverConversation();
  const release = useReleaseConversation();

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [conversation?.messages?.length]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    sendMessage.mutate(
      { id, data: { content: message } },
      {
        onSuccess: () => {
          setMessage("");
          queryClient.invalidateQueries({ queryKey: getGetConversationQueryKey(id) });
        },
        onError: () => toast({ title: "Erro ao enviar", variant: "destructive" }),
      }
    );
  };

  const handleTakeover = () => {
    takeover.mutate({ id } as any, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetConversationQueryKey(id) });
        toast({ title: "Atendimento assumido" });
      }
    });
  };

  const handleRelease = () => {
    release.mutate({ id } as any, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetConversationQueryKey(id) });
        toast({ title: "IA reativada" });
      }
    });
  };

  const senderBg: Record<string, string> = {
    customer: "bg-muted text-foreground",
    ai: "bg-primary text-primary-foreground",
    agent: "bg-secondary text-secondary-foreground",
  };

  return (
    <Layout>
      <div className="flex flex-col h-full">
        <div className="px-6 py-4 border-b border-border bg-card flex items-center gap-4 shrink-0">
          <Link href="/conversations" className="p-1 rounded hover:bg-muted transition-colors"><ArrowLeft className="w-4 h-4" /></Link>
          {isLoading ? <Skeleton className="h-8 w-48" /> : (
            <>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <p className="font-semibold">{conversation?.contactName}</p>
                  <Badge variant={conversation?.isAiActive ? "default" : "secondary"} className="text-xs py-0">
                    {conversation?.isAiActive ? "IA ativa" : "Humano"}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">{conversation?.contactPhone}</p>
              </div>
              <div className="flex gap-2">
                {conversation?.isAiActive ? (
                  <Button data-testid="button-takeover" size="sm" variant="outline" onClick={handleTakeover} disabled={takeover.isPending}>
                    {takeover.isPending ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <User className="w-3 h-3 mr-1" />}Assumir
                  </Button>
                ) : (
                  <Button data-testid="button-release" size="sm" variant="outline" onClick={handleRelease} disabled={release.isPending}>
                    {release.isPending ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <Bot className="w-3 h-3 mr-1" />}Liberar IA
                  </Button>
                )}
              </div>
            </>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-3">
          {isLoading ? (
            Array(5).fill(0).map((_, i) => (
              <div key={i} className={cn("flex", i % 2 === 0 ? "justify-start" : "justify-end")}>
                <Skeleton className="h-12 w-48 rounded-xl" />
              </div>
            ))
          ) : !conversation?.messages?.length ? (
            <div className="flex items-center justify-center h-full text-sm text-muted-foreground">Nenhuma mensagem ainda</div>
          ) : (
            conversation.messages.map((msg) => (
              <div key={msg.id} data-testid={`msg-${msg.id}`} className={cn("flex", msg.sender === "customer" ? "justify-start" : "justify-end")}>
                <div className="flex flex-col gap-1 max-w-xs lg:max-w-md">
                  <div className="flex items-center gap-1 px-1">
                    {msg.sender === "ai" && <Bot className="w-3 h-3 text-primary" />}
                    {msg.sender === "agent" && <User className="w-3 h-3 text-muted-foreground" />}
                    <span className="text-xs text-muted-foreground">
                      {msg.sender === "customer" ? "Cliente" : msg.sender === "ai" ? "IA" : "Atendente"}
                    </span>
                  </div>
                  <div className={cn("px-4 py-2.5 rounded-2xl text-sm", senderBg[msg.sender])}>{msg.content}</div>
                  <span className="text-xs text-muted-foreground px-1">
                    {new Date(msg.createdAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>
              </div>
            ))
          )}
          <div ref={bottomRef} />
        </div>

        <div className="px-6 py-4 border-t border-border bg-card shrink-0">
          <form onSubmit={handleSend} className="flex gap-2">
            <Input data-testid="input-message" placeholder="Digite uma mensagem..." value={message} onChange={(e) => setMessage(e.target.value)} className="flex-1" />
            <Button data-testid="button-send" type="submit" disabled={sendMessage.isPending || !message.trim()}>
              {sendMessage.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </Button>
          </form>
        </div>
      </div>
    </Layout>
  );
}
