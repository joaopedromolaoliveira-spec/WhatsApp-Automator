import { useState } from "react";
import { useCreateKnowledgeItem, useUpdateKnowledgeItem, useDeleteKnowledgeItem } from "@workspace/api-client-react";
import { useListKnowledgeItems, getListKnowledgeItemsQueryKey } from "@/lib/api";
import { useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Plus, Pencil, Trash2, BookOpen, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { KnowledgeItem } from "@workspace/api-client-react";

function ItemDialog({ open, onClose, item }: { open: boolean; onClose: () => void; item?: KnowledgeItem | null }) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const create = useCreateKnowledgeItem();
  const update = useUpdateKnowledgeItem();
  const [form, setForm] = useState({ title: item?.title || "", content: item?.content || "", category: item?.category || "geral" });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (item) {
      update.mutate({ id: item.id, data: form }, {
        onSuccess: () => { queryClient.invalidateQueries({ queryKey: getListKnowledgeItemsQueryKey() }); toast({ title: "Item atualizado" }); onClose(); },
        onError: () => toast({ title: "Erro", variant: "destructive" }),
      });
    } else {
      create.mutate({ data: form }, {
        onSuccess: () => { queryClient.invalidateQueries({ queryKey: getListKnowledgeItemsQueryKey() }); toast({ title: "Item criado" }); onClose(); },
        onError: () => toast({ title: "Erro", variant: "destructive" }),
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>{item ? "Editar Item" : "Novo Item"}</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Titulo</Label>
            <Input data-testid="input-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          </div>
          <div className="space-y-1.5">
            <Label>Categoria</Label>
            <Input data-testid="input-category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="geral, produto..." />
          </div>
          <div className="space-y-1.5">
            <Label>Conteudo</Label>
            <Textarea data-testid="textarea-content" value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} rows={5} required />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
            <Button data-testid="button-save-item" type="submit" disabled={create.isPending || update.isPending}>
              {(create.isPending || update.isPending) && <Loader2 className="w-4 h-4 animate-spin mr-2" />}Salvar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function Knowledge() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<KnowledgeItem | null>(null);

  const { data: items, isLoading } = useListKnowledgeItems();
  const deleteItem = useDeleteKnowledgeItem();

  const handleDelete = (id: number) => {
    deleteItem.mutate({ id } as any, {
      onSuccess: () => { queryClient.invalidateQueries({ queryKey: getListKnowledgeItemsQueryKey() }); toast({ title: "Item removido" }); }
    });
  };

  return (
    <Layout>
      <div className="p-6 max-w-3xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-bold">Base de Conhecimento</h1>
            <p className="text-sm text-muted-foreground mt-0.5">Ensine a IA sobre seus produtos</p>
          </div>
          <Button data-testid="button-new-item" onClick={() => { setEditing(null); setDialogOpen(true); }}>
            <Plus className="w-4 h-4 mr-2" />Novo Item
          </Button>
        </div>

        {isLoading ? (
          <div className="space-y-3">{Array(4).fill(0).map((_, i) => <Skeleton key={i} className="h-20" />)}</div>
        ) : !items?.length ? (
          <div className="text-center py-16">
            <BookOpen className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <p className="font-medium">Nenhum item ainda</p>
            <p className="text-sm text-muted-foreground mt-1">Adicione informacoes sobre sua empresa</p>
            <Button className="mt-4" onClick={() => { setEditing(null); setDialogOpen(true); }}>
              <Plus className="w-4 h-4 mr-2" />Criar primeiro item
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((item) => (
              <Card key={item.id} data-testid={`card-knowledge-${item.id}`}>
                <CardContent className="pt-4 pb-4">
                  <div className="flex items-start gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-medium text-sm">{item.title}</p>
                        <Badge variant="secondary" className="text-xs">{item.category}</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-2">{item.content}</p>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <Button data-testid={`button-edit-${item.id}`} variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setEditing(item); setDialogOpen(true); }}>
                        <Pencil className="w-3.5 h-3.5" />
                      </Button>
                      <Button data-testid={`button-delete-${item.id}`} variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => handleDelete(item.id)} disabled={deleteItem.isPending}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <ItemDialog open={dialogOpen} onClose={() => { setDialogOpen(false); setEditing(null); }} item={editing} />
      </div>
    </Layout>
  );
}
