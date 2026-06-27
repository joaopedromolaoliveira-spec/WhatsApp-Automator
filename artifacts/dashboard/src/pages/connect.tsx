import { useState } from "react";
import { useConnectWhatsapp, useDisconnectWhatsapp } from "@workspace/api-client-react";
import { useGetWhatsappStatus, useGetWhatsappQr, getGetWhatsappStatusQueryKey, getGetWhatsappQrQueryKey } from "@/lib/api";
import { useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Loader2, Smartphone, QrCode, CheckCircle2, WifiOff, PhoneCall } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

export default function Connect() {
  const [method, setMethod] = useState<"qr" | "phone">("qr");
  const [phoneNumber, setPhoneNumber] = useState("");
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: status } = useGetWhatsappStatus({
    query: { refetchInterval: 3000 }
  });

  const { data: qrData } = useGetWhatsappQr({
    query: {
      refetchInterval: status?.status === "qr_ready" || status?.status === "connecting" ? 5000 : false,
      enabled: status?.status !== "connected",
    }
  });

  const connect = useConnectWhatsapp();
  const disconnect = useDisconnectWhatsapp();

  const handleConnect = () => {
    connect.mutate(
      { data: { method, phoneNumber: method === "phone" ? phoneNumber : null } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetWhatsappStatusQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetWhatsappQrQueryKey() });
          toast({ title: "Conexao iniciada", description: "Aguarde o QR code ou codigo de pareamento" });
        },
        onError: (err: any) => {
          toast({ title: "Erro ao conectar", description: err?.data?.error || "Tente novamente", variant: "destructive" });
        }
      }
    );
  };

  const handleDisconnect = () => {
    disconnect.mutate({} as any, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetWhatsappStatusQueryKey() });
        toast({ title: "Desconectado" });
      }
    });
  };

  const isConnected = status?.status === "connected";
  const isConnecting = status?.status === "connecting" || status?.status === "qr_ready" || status?.status === "pairing";

  const statusLabel: Record<string, string> = {
    connected: "Conectado",
    connecting: "Conectando...",
    qr_ready: "Aguardando QR",
    pairing: "Aguardando codigo",
    disconnected: "Desconectado",
  };

  return (
    <Layout>
      <div className="p-6 max-w-2xl mx-auto">
        <div className="mb-6">
          <h1 className="text-xl font-bold">Conexao WhatsApp</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Conecte sua conta para comecar a atender</p>
        </div>

        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className={cn("w-12 h-12 rounded-full flex items-center justify-center", isConnected ? "bg-primary/10" : "bg-muted")}>
                {isConnected ? <CheckCircle2 className="w-6 h-6 text-primary" /> : isConnecting ? <Loader2 className="w-6 h-6 text-muted-foreground animate-spin" /> : <WifiOff className="w-6 h-6 text-muted-foreground" />}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <p className="font-semibold">{isConnected ? (status?.profileName || "WhatsApp") : "WhatsApp"}</p>
                  <Badge variant={isConnected ? "default" : "secondary"} className="text-xs">
                    {statusLabel[status?.status || "disconnected"] || "Desconectado"}
                  </Badge>
                </div>
                {isConnected && status?.phoneNumber && <p className="text-sm text-muted-foreground">+{status.phoneNumber}</p>}
              </div>
              {isConnected && (
                <Button variant="destructive" size="sm" onClick={handleDisconnect} disabled={disconnect.isPending} data-testid="button-disconnect">
                  {disconnect.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Desconectar"}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {!isConnected && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Conectar WhatsApp</CardTitle>
              <CardDescription>Escolha como deseja conectar sua conta</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex gap-2 p-1 bg-muted rounded-lg">
                <button data-testid="tab-qr" onClick={() => setMethod("qr")} className={cn("flex-1 flex items-center justify-center gap-2 py-2 rounded-md text-sm font-medium transition-colors", method === "qr" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground")}>
                  <QrCode className="w-4 h-4" /> QR Code
                </button>
                <button data-testid="tab-phone" onClick={() => setMethod("phone")} className={cn("flex-1 flex items-center justify-center gap-2 py-2 rounded-md text-sm font-medium transition-colors", method === "phone" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground")}>
                  <PhoneCall className="w-4 h-4" /> Numero
                </button>
              </div>

              {method === "qr" && (
                <div className="text-center space-y-4">
                  {qrData?.qrCode ? (
                    <div className="inline-block p-3 bg-white rounded-xl border">
                      <img
                        src={qrData.qrCode.startsWith("data:") ? qrData.qrCode : `data:image/png;base64,${qrData.qrCode}`}
                        alt="QR Code WhatsApp" className="w-52 h-52" data-testid="img-qr-code"
                      />
                    </div>
                  ) : isConnecting ? (
                    <div className="w-52 h-52 mx-auto border-2 border-dashed border-border rounded-xl flex items-center justify-center">
                      <div className="text-center">
                        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground mx-auto mb-2" />
                        <p className="text-xs text-muted-foreground">Gerando QR Code...</p>
                      </div>
                    </div>
                  ) : null}
                  <p className="text-sm text-muted-foreground">Abra o WhatsApp e escaneie o codigo</p>
                </div>
              )}

              {method === "phone" && (
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="phone">Numero com DDI</Label>
                    <Input id="phone" data-testid="input-phone" placeholder="+55 11 99999-9999" value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} />
                  </div>
                  <p className="text-xs text-muted-foreground">Voce recebera um codigo no WhatsApp</p>
                </div>
              )}

              <Button data-testid="button-connect" onClick={handleConnect} disabled={connect.isPending || isConnecting || (method === "phone" && !phoneNumber)} className="w-full">
                {connect.isPending || isConnecting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Smartphone className="w-4 h-4 mr-2" />}
                {isConnecting ? "Aguardando conexao..." : "Conectar WhatsApp"}
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </Layout>
  );
}
