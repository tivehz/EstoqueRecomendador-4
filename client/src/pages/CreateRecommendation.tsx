import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Plus, Package, X, Send, Paperclip } from "lucide-react";
import { useLocation } from "wouter";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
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
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const { data: items = [] } = useItems();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm<InsertRecommendation>({
    resolver: zodResolver(insertRecommendationSchema),
    defaultValues: {
      requesterId: "usuario_solicitante",
      status: "pending",
    },
  });

  const createRecommendationMutation = useMutation({
    mutationFn: async (data: InsertRecommendation) => {
      const formData = new FormData();
      
      // Append recommendation data
      Object.entries(data).forEach(([key, value]) => {
        if (value !== undefined) {
          formData.append(key, value.toString());
        }
      });

      // Append items data
      const itemsData = selectedItems.map(selectedItem => ({
        itemId: selectedItem.item.id,
        suggestedQuantity: selectedItem.suggestedQuantity,
      }));
      formData.append('items', JSON.stringify(itemsData));

      // Append files
      selectedFiles.forEach(file => {
        formData.append('attachments', file);
      });

      return apiRequest("POST", "/api/recommendations", formData);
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

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files) {
      const fileArray = Array.from(files);
      const validFiles = fileArray.filter(file => {
        if (file.size > 5 * 1024 * 1024) {
          toast({
            title: "Arquivo muito grande",
            description: `O arquivo ${file.name} deve ter no máximo 5MB.`,
            variant: "destructive",
          });
          return false;
        }
        return true;
      });
      setSelectedFiles(prev => [...prev, ...validFiles]);
    }
  };

  const removeFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex items-center space-x-4">
        <Button
          variant="ghost"
          onClick={() => setLocation("/recommendations")}
          className="text-gray-400 hover:text-gray-600"
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Nova Recomendação</h1>
          <p className="text-gray-600">Crie uma nova recomendação de estoque</p>
        </div>
        <Button
          onClick={() => setShowItemSelection(true)}
          variant="outline"
          className="ml-auto text-stock-blue border-stock-blue hover:bg-stock-blue-light"
        >
          <Plus className="mr-2 h-4 w-4" />
          Adicionar Mais Itens
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Side - Item Selection */}
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Itens Selecionados</h3>
              <Button
                onClick={() => setShowItemSelection(true)}
                variant="ghost"
                size="sm"
                className="text-stock-blue hover:text-stock-blue-dark"
              >
                <Plus className="mr-1 h-4 w-4" />
                Adicionar Itens
              </Button>
            </div>
            <p className="text-sm text-gray-600 mb-6">Defina a quantidade sugerida para cada item</p>
            
            <div className="space-y-4">
              {selectedItems.length === 0 ? (
                <div className="text-center py-8 border-2 border-dashed border-gray-300 rounded-lg">
                  <Package className="mx-auto h-12 w-12 text-gray-400 mb-3" />
                  <p className="text-gray-600 mb-4">Nenhum item selecionado</p>
                  <Button 
                    onClick={() => setShowItemSelection(true)}
                    variant="outline"
                    className="text-stock-blue border-stock-blue hover:bg-stock-blue-light"
                  >
                    Selecionar Itens
                  </Button>
                </div>
              ) : (
                selectedItems.map((selectedItem) => (
                  <div key={selectedItem.item.id} className="bg-gray-50 p-4 rounded-lg border">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <h4 className="font-medium text-gray-900">{selectedItem.item.description}</h4>
                        <p className="text-sm text-gray-600">Ref: {selectedItem.item.commercialReference}</p>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeItem(selectedItem.item.id)}
                        className="text-red-500 hover:text-red-600"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="grid grid-cols-3 gap-3 text-sm">
                      <div>
                        <label className="block text-gray-600 mb-1">Mín.</label>
                        <p className="font-medium">{selectedItem.item.minQuantity} {selectedItem.item.unitOfMeasure}</p>
                      </div>
                      <div>
                        <label className="block text-gray-600 mb-1">Máx.</label>
                        <p className="font-medium">{selectedItem.item.maxQuantity} {selectedItem.item.unitOfMeasure}</p>
                      </div>
                      <div>
                        <label className="block text-gray-600 mb-1">Quantidade Sugerida</label>
                        <Input
                          type="number"
                          min="1"
                          value={selectedItem.suggestedQuantity}
                          onChange={(e) => updateQuantity(selectedItem.item.id, parseInt(e.target.value) || 1)}
                          className="text-sm"
                        />
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Right Side - Recommendation Details */}
        <Card>
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-6">Detalhes da Recomendação</h3>
            
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              <div>
                <Label htmlFor="name">Nome da Recomendação <span className="text-red-500">*</span></Label>
                <Input
                  id="name"
                  {...register("name")}
                  placeholder="Ex: PRODUÇÃO"
                  required
                />
                {errors.name && <p className="text-red-500 text-sm mt-1">{errors.name.message}</p>}
              </div>
              
              <div>
                <Label htmlFor="costCenter">Centro de Custo</Label>
                <Input
                  id="costCenter"
                  {...register("costCenter")}
                  placeholder="1.01.0001"
                />
                {errors.costCenter && <p className="text-red-500 text-sm mt-1">{errors.costCenter.message}</p>}
              </div>
              
              <div>
                <Label htmlFor="type">Tipo de Recomendação <span className="text-red-500">*</span></Label>
                <Select onValueChange={(value) => setValue("type", value)} required>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="reposicao">Reposição</SelectItem>
                    <SelectItem value="emergencia">Emergência</SelectItem>
                    <SelectItem value="projeto">Projeto</SelectItem>
                    <SelectItem value="manutencao">Manutenção Preventiva</SelectItem>
                  </SelectContent>
                </Select>
                {errors.type && <p className="text-red-500 text-sm mt-1">{errors.type.message}</p>}
              </div>
              
              <div>
                <Label htmlFor="justification">Justificativa <span className="text-red-500">*</span></Label>
                <Textarea
                  id="justification"
                  {...register("justification")}
                  placeholder="Explique o motivo desta recomendação"
                  required
                  rows={4}
                />
                {errors.justification && <p className="text-red-500 text-sm mt-1">{errors.justification.message}</p>}
              </div>
              
              {/* File Upload */}
              <div>
                <Label>Anexos (opcional)</Label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center hover:border-gray-400 transition-colors">
                  {selectedFiles.length > 0 ? (
                    <div className="space-y-2">
                      {selectedFiles.map((file, index) => (
                        <div key={index} className="flex items-center justify-center space-x-2">
                          <Paperclip className="h-4 w-4 text-stock-blue" />
                          <span className="text-sm text-gray-700">{file.name}</span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => removeFile(index)}
                            className="text-red-500 hover:text-red-700"
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        </div>
                      ))}
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => document.getElementById('file-upload')?.click()}
                      >
                        Adicionar Mais Arquivos
                      </Button>
                    </div>
                  ) : (
                    <>
                      <Paperclip className="mx-auto h-8 w-8 text-gray-400 mb-2" />
                      <p className="text-sm text-gray-600">PDF ou imagem (máx. 5MB)</p>
                      <Button
                        type="button"
                        variant="outline"
                        className="mt-2"
                        onClick={() => document.getElementById('file-upload')?.click()}
                      >
                        Selecionar Arquivos
                      </Button>
                    </>
                  )}
                  <input
                    id="file-upload"
                    type="file"
                    multiple
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </div>
              </div>
              
              {/* Form Actions */}
              <div className="flex justify-end space-x-4 pt-6 border-t border-gray-200">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setLocation("/recommendations")}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  className="bg-stock-blue hover:bg-stock-blue-dark"
                  disabled={createRecommendationMutation.isPending}
                >
                  <Send className="mr-2 h-4 w-4" />
                  {createRecommendationMutation.isPending ? "Criando..." : "Criar Recomendação"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Item Selection Modal */}
      {showItemSelection && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-hidden">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-semibold text-gray-800">Selecionar Itens</h3>
                <Button
                  variant="ghost"
                  onClick={() => setShowItemSelection(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="h-6 w-6" />
                </Button>
              </div>
            </div>
            <div className="p-6 overflow-y-auto max-h-[60vh]">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {items
                  .filter(item => !selectedItems.find(si => si.item.id === item.id))
                  .map((item) => (
                  <div key={item.id} className="border border-gray-200 rounded-lg p-4 hover:border-stock-blue transition-colors cursor-pointer" onClick={() => addItem(item)}>
                    <div className="flex items-center space-x-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium text-gray-800">{item.code}</span>
                          <span className={`px-2 py-1 rounded text-xs ${
                            item.criticality === "alta" ? "bg-red-100 text-red-800" :
                            item.criticality === "media" ? "bg-yellow-100 text-yellow-800" :
                            "bg-green-100 text-green-800"
                          }`}>
                            {item.criticality === "alta" ? "Alta" : 
                             item.criticality === "media" ? "Média" : "Baixa"}
                          </span>
                        </div>
                        <h4 className="font-medium text-gray-800">{item.description}</h4>
                        <p className="text-sm text-gray-600">Ref: {item.commercialReference}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
