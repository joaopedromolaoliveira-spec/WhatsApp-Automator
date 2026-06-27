import { useState, useEffect } from "react";
import { useUpdateAiConfig } from "@workspace/api-client-react";
import { useGetAiConfig, getGetAiConfigQueryKey } from "@/lib/api";
import { useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { Loader2, Save } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function AiConfig() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: config, isLoading } = useGetAiConfig();
  const update = useUpdateAiConfig();

  const [form, setForm] = useState({
    systemPrompt: "",
    isEnabled: true,
    model: "openai/gpt-4o-mini",
    temperature: 0.7,
    humanTransferKeywords: "",
  });

  useEffect(() => {
    if (config) {
      setForm({
        systemPrompt: config.systemPrompt || "",
        isEnabled: config.isEnabled ?? true,
        model: config.model || "openai/gpt-4o-mini",
        temperature: config.temperature ?? 0.7,
        humanTransferKeywords: config.humanTransferKeywords || "",
      });
    }
  }, [config]);

  const handleSave = () => {
    update.mutate({ data: form }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetAiConfigQueryKey() });
        toast({ title: "Configuracoes salvas" });
      },
      onError: () => toast({ title: "Erro ao salvar", variant: "destructive" }),
    });
  };

  const MODELS = [
    { value: "openai/gpt-4o-mini", label: "GPT-4o Mini (rapido)" },
    { value: "openai/gpt-4o", label: "GPT-4o (poderoso)" },
    { value: "anthropic/claude-3-haiku", label: "Claude 3 Haiku" },
    { value: "anthropic/claude-3.5-sonnet", label: "Claude 3.5 Sonnet" },
    { value: "google/gemini-flash-1.5", label: "Gemini Flash 1.5" },
  ];

  return (
    <Layout>
      <div className="p-6 max-w-2xl mx-auto">
        <div className="mb-6">
          <h1 className="text-xl font-bold">Configuracao da IA</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Personalize o comportamento da assistente</p>
        </div>

        {isLoading ? (
          <div className="space-y-4">{Array(4).fill(0).map((_, i) => <Skeleton key={i} className="h-24" />)}</div>
        ) : (
          <div className="space-y-4">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-sm">IA Ativada</p>
                    <p className="text-xs text-muted-foreground mt-0.5">Responde automaticamente as mensagens</p>
                  </div>
                  <Switch data-testid="switch-enabled" checked={form.isEnabled} onCheckedChange={(v) => setForm({ ...form, isEnabled: v })} />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Prompt do Sistema</CardTitle>
                <CardDescription className="text-xs">Descreva como a IA deve se comportar</CardDescription>
              </CardHeader>
              <CardContent>
                <Textarea data-testid="textarea-prompt" placeholder="Ex: Voce e um assistente da empresa XYZ..." value={form.systemPrompt} onChange={(e) => setForm({ ...form, systemPrompt: e.target.value })} rows={6} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3"><CardTitle className="text-sm">Modelo de IA</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <Label>Modelo</Label>
                  <select data-testid="select-model" value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                    {MODELS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                  </select>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <Label>Criatividade (Temperature)</Label>
                    <span className="text-sm text-muted-foreground">{form.temperature}</span>
                  </div>
                  <input data-testid="range-temperature" type="range" min="0" max="1" step="0.1" value={form.temperature} onChange={(e) => setForm({ ...form, temperature: parseFloat(e.target.value) })} className="w-full accent-primary" />
                  <div className="flex justify-between text-xs text-muted-foreground"><span>Preciso</span><span>Criativo</span></div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Palavras de Transferencia para Humano</CardTitle>
                <CardDescription className="text-xs">Quando o cliente escrever estas palavras, a IA transfere para um humano</CardDescription>
              </CardHeader>
              <CardContent>
                <Input data-testid="input-keywords" placeholder="humano, atendente, pessoa, suporte" value={form.humanTransferKeywords} onChange={(e) => setForm({ ...form, humanTransferKeywords: e.target.value })} />
                <p className="text-xs text-muted-foreground mt-2">Separe por virgula</p>
              </CardContent>
            </Card>

            <Button data-testid="button-save" onClick={handleSave} disabled={update.isPending} className="w-full">
              {update.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
              Salvar Configuracoes
            </Button>
          </div>
        )}
      </div>
    </Layout>
  );
}
