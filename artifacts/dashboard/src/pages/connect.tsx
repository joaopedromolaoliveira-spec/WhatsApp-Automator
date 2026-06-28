import { useEffect, useCallback } from "react";
import { useDisconnectWhatsapp } from "@workspace/api-client-react";
import { useGetWhatsappStatus, useGetWhatsappQr, getGetWhatsappStatusQueryKey, getGetWhatsappQrQueryKey } from "@/lib/api";
import { useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Loader2, CheckCircle2, WifiOff, RefreshCw, Smartphone, Unplug } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useSse } from "@/hooks/use-sse";
import { cn } from "@/lib/utils";

async function callAutoConnect() {
  await fetch("/api/whatsapp/auto-connect", { method: "POST", credentials: "include" });
}

export default function Connect() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: status, isLoading: statusLoading } = useGetWhatsappStatus({
    query: { refetchInterval: 5000 }
  });

  const { data: qrData, isLoading: qrLoading, refetch: refetchQr } = useGetWhatsappQr({
    query: {
      refetchInterval: status?.status === "connecting" || status?.status === "qr_ready" ? 8000 : false,
      enabled: !!status && status.status !== "connected",
    }
  });

  const disconnect = useDisconnectWhatsapp();

  const isConnected = status?.status === "connected";

  // Auto-create session on mount — user never configures anything manually
  useEffect(() => {
    callAutoConnect().then(() => {
      queryClient.invalidateQueries({ queryKey: getGetWhatsappStatusQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetWhatsappQrQueryKey() });
    });
  }, []);

  // SSE: real-time status updates without polling
  useSse(useCallback((event) => {
    if (event.type === "session.status") {
      queryClient.invalidateQueries({ queryKey: getGetWhatsappStatusQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetWhatsappQrQueryKey() });
      if (event.status === "connected") {
        toast({ title: "WhatsApp conectado!", description: "Seu numero esta ativo e pronto para receber mensagens." });
      }
    }
  }, [queryClient, toast]));

  const handleRefreshQr = async () => {
    await callAutoConnect();
    queryClient.invalidateQueries({ queryKey: getGetWhatsappStatusQueryKey() });
    refetchQr();
  };

  const handleDisconnect = () => {
    disconnect.mutate({} as any, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetWhatsappStatusQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetWhatsappQrQueryKey() });
        toast({ title: "Desconectado com sucesso" });
      }
    });
  };

  const statusMap: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
    connected:    { label: "Conectado",       variant: "default" },
    connecting:   { label: "Conectando...",   variant: "secondary" },
    qr_ready:     { label: "Aguardando QR",   variant: "secondary" },
    pairing:      { label: "Pareando...",     variant: "secondary" },
    disconnected: { label: "Desconectado",    variant: "outline" },
  };

  const statusCfg = statusMap[status?.status ?? "disconnected"] ?? statusMap.disconnected;
  const qrSrc = qrData?.qrCode
    ? (qrData.qrCode.startsWith("data:") ? qrData.qrCode : `data:image/png;base64,${qrData.qrCode}`)
    : null;

  return (
    <Layout>
      <div className="p-6 max-w-lg mx-auto">
        <div className="mb-6">
          <h1 className="text-xl font-bold">Conexao WhatsApp</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Escaneie o QR code para conectar seu numero</p>
        </div>

        {/* Status bar */}
        <Card className="mb-5">
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center gap-4">
              <div className={cn("w-11 h-11 rounded-full flex items-center justify-center shrink-0", isConnected ? "bg-primary/10" : "bg-muted")}>
                {statusLoading
                  ? <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
                  : isConnected
                    ? <CheckCircle2 className="w-5 h-5 text-primary" />
                    : status
                      ? <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
                      : <WifiOff className="w-5 h-5 text-muted-foreground" />}
              </div>

              <div className="flex-1 min-w-0">
                {statusLoading ? (
                  <><Skeleton className="h-4 w-28 mb-1" /><Skeleton className="h-3 w-20" /></>
                ) : (
                  <>
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-sm">{isConnected ? (status?.profileName || "WhatsApp") : "WhatsApp"}</p>
                      <Badge variant={statusCfg.variant} className="text-xs py-0">{statusCfg.label}</Badge>
                    </div>
                    {isConnected && status?.phoneNumber && (
                      <p className="text-xs text-muted-foreground">+{status.phoneNumber}</p>
                    )}
                  </>
                )}
              </div>

              {isConnected && (
                <Button data-testid="button-disconnect" variant="outline" size="sm" onClick={handleDisconnect} disabled={disconnect.isPending} className="text-destructive border-destructive hover:bg-destructive/10 shrink-0">
                  {disconnect.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Unplug className="w-3.5 h-3.5 mr-1.5" />Desconectar</>}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* QR code panel */}
        {!isConnected && (
          <Card>
            <CardContent className="pt-6 pb-6">
              <div className="flex flex-col items-center gap-5">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <Smartphone className="w-5 h-5 text-primary" />
                </div>

                <div className="text-center space-y-1">
                  <p className="font-semibold text-sm">Como conectar</p>
                  <ol className="text-xs text-muted-foreground text-left list-decimal list-inside space-y-0.5">
                    <li>Abra o WhatsApp no seu celular</li>
                    <li>Toque em <strong>Aparelhos conectados</strong></li>
                    <li>Toque em <strong>Conectar um aparelho</strong></li>
                    <li>Aponte a camera para o QR code abaixo</li>
                  </ol>
                </div>

                <div className="inline-block p-3 bg-white rounded-2xl border shadow-sm">
                  {qrLoading || !qrSrc ? (
                    <div className="w-56 h-56 flex flex-col items-center justify-center gap-3">
                      <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
                      <p className="text-xs text-muted-foreground">Gerando QR code...</p>
                    </div>
                  ) : (
                    <img data-testid="img-qr-code" src={qrSrc} alt="QR Code WhatsApp" className="w-56 h-56" />
                  )}
                </div>

                <p className="text-xs text-muted-foreground">O QR code expira em alguns minutos</p>

                <Button data-testid="button-refresh-qr" variant="outline" size="sm" onClick={handleRefreshQr} className="gap-2">
                  <RefreshCw className="w-3.5 h-3.5" />
                  Atualizar QR Code
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Connected state */}
        {isConnected && (
          <Card className="border-primary/30 bg-primary/5">
            <CardContent className="pt-6 pb-6 text-center">
              <CheckCircle2 className="w-12 h-12 text-primary mx-auto mb-3" />
              <p className="font-semibold">WhatsApp conectado!</p>
              <p className="text-sm text-muted-foreground mt-1">Pronto para receber e enviar mensagens.</p>
            </CardContent>
          </Card>
        )}
      </div>
    </Layout>
  );
}
