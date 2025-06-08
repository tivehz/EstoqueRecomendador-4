import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Plus, Package, X, Send } from "lucide-react";
import { useLocation } from "wouter";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest } from "@/lib/queryClient";
import { useItems } from "@/hooks/useItems";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertRecommendationSchema } from "@shared/schema";
import type { InsertRecommendation, Item } from "@shared/schema";

interface SelectedItem {
  item: Item;
  suggestedQuantity: number;
}

export default function CreateRecommendation() {
  const [, setLocation] = useLocation();
  const [selectedItems, setSelectedItems] = useState<SelectedItem[]>([]);
  const [showItemSelection, setShowItemSelection] = useState(false);
  const { data: items = [] } = useItems();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm<InsertRecommendation>({
    resolver: zodResolver(insertRecommendationSchema),
    defaultValues: {
      requesterId: user?.username || "solicitante",
      status: "pending",
    },
  });

  // Update requesterId when user changes
  useEffect(() => {
    if (user?.username) {
      setValue("requesterId", user.username);
    }
  }, [user?.username, setValue]);

  const createRecommendationMutation = useMutation({
    mutationFn: async (data: InsertRecommendation) => {
      const recommendationItems = selectedItems.map(({ item, suggestedQuantity }) => ({
        itemId: item.id,
        suggestedQuantity,
      }));

      return apiRequest("POST", "/api/recommendations", {
        ...data,
        items: recommendationItems,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/recommendations"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      toast({
        title: "Recomendação criada com sucesso!",
        description: "A recomendação foi enviada para aprovação.",
      });
      setLocation("/recommendations");
    },
    onError: (error) => {
      toast({
        title: "Erro ao criar recomendação",
        description: "Ocorreu um erro ao tentar criar a recomendação. Tente novamente.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: InsertRecommendation) => {
    if (selectedItems.length === 0) {
      toast({
        title: "Nenhum item selecionado",
        description: "Selecione pelo menos um item para a recomendação.",
        variant: "destructive",
      });
      return;
    }
    createRecommendationMutation.mutate(data);
  };

  const addItem = (item: Item) => {
    if (!selectedItems.find(si => si.item.id === item.id)) {
      setSelectedItems([...selectedItems, { item, suggestedQuantity: item.minQuantity }]);
    }
    setShowItemSelection(false);
  };

  const removeItem = (itemId: number) => {
    setSelectedItems(selectedItems.filter(si => si.item.id !== itemId));
  };

  const updateQuantity = (itemId: number, quantity: number) => {
    setSelectedItems(selectedItems.map(si => 
      si.item.id === itemId ? { ...si, suggestedQuantity: quantity } : si
    ));
  };

  const availableItems = items.filter(item => 
    !selectedItems.find(si => si.item.id === item.id)
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-4">
        <Button variant="outline" size="icon" onClick={() => setLocation("/recommendations")}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <h1 className="text-2xl font-bold">Nova Recomendação de Estoque</h1>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <Card>
          <CardContent className="p-6">
            <div className="space-y-4">
              <h3 className="text-lg font-medium">Informações da Recomendação</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Nome da Recomendação *</Label>
                  <Input
                    id="name"
                    {...register("name")}
                    placeholder="Ex: Compra de peças para manutenção"
                  />
                  {errors.name && (
                    <p className="text-sm text-red-500">{errors.name.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="type">Tipo *</Label>
                  <Select onValueChange={(value) => setValue("type", value)} defaultValue={watch("type")}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione o tipo" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="urgent">Urgente</SelectItem>
                      <SelectItem value="normal">Normal</SelectItem>
                      <SelectItem value="maintenance">Manutenção</SelectItem>
                      <SelectItem value="project">Projeto</SelectItem>
                    </SelectContent>
                  </Select>
                  {errors.type && (
                    <p className="text-sm text-red-500">{errors.type.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="costCenter">Centro de Custo</Label>
                  <Input
                    id="costCenter"
                    {...register("costCenter")}
                    placeholder="Ex: CC-001"
                  />
                  {errors.costCenter && (
                    <p className="text-sm text-red-500">{errors.costCenter.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="requesterId">Solicitante *</Label>
                  <Input
                    id="requesterId"
                    {...register("requesterId")}
                    placeholder="Nome do solicitante"
                  />
                  {errors.requesterId && (
                    <p className="text-sm text-red-500">{errors.requesterId.message}</p>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="justification">Justificativa *</Label>
                <Textarea
                  id="justification"
                  {...register("justification")}
                  placeholder="Descreva a justificativa para esta recomendação..."
                  rows={4}
                />
                {errors.justification && (
                  <p className="text-sm text-red-500">{errors.justification.message}</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-medium">Itens Selecionados</h3>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowItemSelection(!showItemSelection)}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Adicionar Item
                </Button>
              </div>

              {showItemSelection && (
                <Card className="border-dashed">
                  <CardContent className="p-4">
                    <h4 className="font-medium mb-3">Selecionar Itens</h4>
                    <div className="grid grid-cols-1 gap-2 max-h-64 overflow-y-auto">
                      {availableItems.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50 cursor-pointer"
                          onClick={() => addItem(item)}
                        >
                          <div className="flex items-center space-x-3">
                            <Package className="h-4 w-4 text-gray-500" />
                            <div>
                              <p className="font-medium">{item.description}</p>
                              <p className="text-sm text-gray-500">
                                {item.code} • {item.unitOfMeasure}
                              </p>
                            </div>
                          </div>
                          <Button size="sm" variant="outline">
                            Adicionar
                          </Button>
                        </div>
                      ))}
                      {availableItems.length === 0 && (
                        <p className="text-center text-gray-500 py-4">
                          Todos os itens foram selecionados
                        </p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )}

              {selectedItems.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Package className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p>Nenhum item selecionado</p>
                  <p className="text-sm">Clique em "Adicionar Item" para começar</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {selectedItems.map(({ item, suggestedQuantity }) => (
                    <div key={item.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center space-x-3 flex-1">
                        <Package className="h-4 w-4 text-gray-500" />
                        <div className="flex-1">
                          <p className="font-medium">{item.description}</p>
                          <p className="text-sm text-gray-500">
                            {item.code} • {item.unitOfMeasure} • 
                            Min: {item.minQuantity} | Max: {item.maxQuantity}
                          </p>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Label htmlFor={`quantity-${item.id}`} className="text-sm">
                            Qtd:
                          </Label>
                          <Input
                            id={`quantity-${item.id}`}
                            type="number"
                            value={suggestedQuantity}
                            onChange={(e) => updateQuantity(item.id, parseInt(e.target.value) || 0)}
                            className="w-20"
                            min="1"
                          />
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => removeItem(item.id)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end space-x-2">
          <Button 
            type="button" 
            variant="outline" 
            onClick={() => setLocation("/recommendations")}
          >
            Cancelar
          </Button>
          <Button 
            type="submit" 
            disabled={createRecommendationMutation.isPending || selectedItems.length === 0}
          >
            <Send className="h-4 w-4 mr-2" />
            {createRecommendationMutation.isPending ? "Criando..." : "Criar Recomendação"}
          </Button>
        </div>
      </form>
    </div>
  );
}