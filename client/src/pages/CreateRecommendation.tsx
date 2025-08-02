import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Plus, Package, X, Send, Search, Filter } from "lucide-react";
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
  const [searchTerm, setSearchTerm] = useState("");
  const [materialTypeFilter, setMaterialTypeFilter] = useState("");
  const [criticalityFilter, setCriticalityFilter] = useState("");
  const { data: itemsData } = useItems();
  const items = itemsData?.items || [];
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

  const availableItems = items.filter(item => {
    // Exclude already selected items
    if (selectedItems.find(si => si.item.id === item.id)) {
      return false;
    }

    // Apply search filter
    const matchesSearch = !searchTerm || 
      item.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.code?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.erpCode?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.commercialReference?.toLowerCase().includes(searchTerm.toLowerCase());

    // Apply material type filter
    const matchesMaterialType = !materialTypeFilter || 
      materialTypeFilter === "all" || 
      materialTypeFilter === "" ||
      item.materialType.toLowerCase().includes(materialTypeFilter.toLowerCase());

    // Apply criticality filter
    const matchesCriticality = !criticalityFilter || 
      criticalityFilter === "all" || 
      criticalityFilter === "" ||
      item.criticality === criticalityFilter;

    return matchesSearch && matchesMaterialType && matchesCriticality;
  });

  // Get unique material types and criticality levels for filters
  const materialTypesSet = new Set<string>();
  items.forEach(item => {
    if (item.materialType) {
      materialTypesSet.add(item.materialType);
    }
  });
  const uniqueMaterialTypes = Array.from(materialTypesSet);
  const criticalityLevels = [
    { value: "baixa", label: "Baixa" },
    { value: "media", label: "Média" },
    { value: "alta", label: "Alta" },
    { value: "critica", label: "Crítica" }
  ];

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
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h4 className="font-medium">Selecionar Itens</h4>
                        <div className="flex items-center space-x-2 text-sm text-gray-500">
                          <Filter className="h-4 w-4" />
                          <span>{availableItems.length} item(s) disponível(is)</span>
                        </div>
                      </div>

                      {/* Search and Filters */}
                      <div className="space-y-3">
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                          <Input
                            placeholder="Buscar por descrição, código, código ERP..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-10"
                          />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <Label className="text-xs text-gray-600">Tipo de Material</Label>
                            <Select value={materialTypeFilter} onValueChange={setMaterialTypeFilter}>
                              <SelectTrigger className="h-8">
                                <SelectValue placeholder="Todos os tipos" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="all">Todos os tipos</SelectItem>
                                {uniqueMaterialTypes.map((type) => (
                                  <SelectItem key={type} value={type}>
                                    {type}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="space-y-1">
                            <Label className="text-xs text-gray-600">Criticidade</Label>
                            <Select value={criticalityFilter} onValueChange={setCriticalityFilter}>
                              <SelectTrigger className="h-8">
                                <SelectValue placeholder="Todas as criticidades" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="all">Todas as criticidades</SelectItem>
                                {criticalityLevels.map((level) => (
                                  <SelectItem key={level.value} value={level.value}>
                                    {level.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        </div>

                        {(searchTerm || (materialTypeFilter && materialTypeFilter !== "all") || (criticalityFilter && criticalityFilter !== "all")) && (
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-2 text-sm text-gray-600">
                              <span>Filtros ativos:</span>
                              {searchTerm && (
                                <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs">
                                  "{searchTerm}"
                                </span>
                              )}
                              {materialTypeFilter && materialTypeFilter !== "all" && (
                                <span className="bg-green-100 text-green-800 px-2 py-1 rounded text-xs">
                                  {materialTypeFilter}
                                </span>
                              )}
                              {criticalityFilter && criticalityFilter !== "all" && (
                                <span className="bg-orange-100 text-orange-800 px-2 py-1 rounded text-xs">
                                  {criticalityLevels.find(l => l.value === criticalityFilter)?.label}
                                </span>
                              )}
                            </div>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setSearchTerm("");
                                setMaterialTypeFilter("all");
                                setCriticalityFilter("all");
                              }}
                              className="text-xs"
                            >
                              Limpar filtros
                            </Button>
                          </div>
                        )}
                      </div>

                      {/* Items List */}
                      <div className="grid grid-cols-1 gap-2 max-h-80 overflow-y-auto border rounded-lg p-2">
                        {availableItems.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
                            onClick={() => addItem(item)}
                          >
                            <div className="flex items-center space-x-3 flex-1">
                              <Package className="h-4 w-4 text-gray-500 flex-shrink-0" />
                              <div className="flex-1 min-w-0">
                                <p className="font-medium truncate">{item.description}</p>
                                <div className="flex items-center space-x-2 text-sm text-gray-500">
                                  <span>{item.code || item.erpCode || "Sem código"}</span>
                                  <span>•</span>
                                  <span>{item.unitOfMeasure}</span>
                                  <span>•</span>
                                  <span className={`px-1.5 py-0.5 rounded text-xs ${
                                    item.criticality === 'critica' ? 'bg-red-100 text-red-700' :
                                    item.criticality === 'alta' ? 'bg-orange-100 text-orange-700' :
                                    item.criticality === 'media' ? 'bg-yellow-100 text-yellow-700' :
                                    'bg-green-100 text-green-700'
                                  }`}>
                                    {item.criticality === 'critica' ? 'Crítica' :
                                     item.criticality === 'alta' ? 'Alta' :
                                     item.criticality === 'media' ? 'Média' : 'Baixa'}
                                  </span>
                                </div>
                                <p className="text-xs text-gray-400 truncate">{item.materialType}</p>
                              </div>
                            </div>
                            <Button size="sm" variant="outline" className="flex-shrink-0">
                              <Plus className="h-3 w-3 mr-1" />
                              Adicionar
                            </Button>
                          </div>
                        ))}
                        {availableItems.length === 0 && (
                          <div className="text-center text-gray-500 py-8">
                            {items.length === selectedItems.length ? (
                              <div>
                                <Package className="h-8 w-8 mx-auto mb-2 text-gray-300" />
                                <p>Todos os itens foram selecionados</p>
                              </div>
                            ) : (
                              <div>
                                <Search className="h-8 w-8 mx-auto mb-2 text-gray-300" />
                                <p>Nenhum item encontrado</p>
                                <p className="text-sm">Tente ajustar os filtros de busca</p>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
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