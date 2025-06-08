import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Upload, X } from "lucide-react";
import { useLocation } from "wouter";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertItemSchema } from "@shared/schema";
import type { InsertItem } from "@shared/schema";

export default function CreateItem() {
  const [, setLocation] = useLocation();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm<InsertItem>({
    resolver: zodResolver(insertItemSchema),
    defaultValues: {
      status: "em_uso",
      criticality: "media",
    },
  });

  const createItemMutation = useMutation({
    mutationFn: async (data: InsertItem & { photo?: File }) => {
      const formData = new FormData();
      
      // Append all form fields
      Object.entries(data).forEach(([key, value]) => {
        if (key !== 'photo' && value !== undefined) {
          formData.append(key, value.toString());
        }
      });

      // Append photo if selected
      if (selectedFile) {
        formData.append('photo', selectedFile);
      }

      return apiRequest("POST", "/api/items", formData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/items"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      toast({
        title: "Item cadastrado com sucesso!",
        description: "O item foi adicionado ao sistema.",
      });
      setLocation("/items");
    },
    onError: (error) => {
      toast({
        title: "Erro ao cadastrar item",
        description: "Ocorreu um erro ao tentar cadastrar o item. Tente novamente.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: InsertItem) => {
    createItemMutation.mutate({ ...data, photo: selectedFile || undefined });
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast({
          title: "Arquivo muito grande",
          description: "O arquivo deve ter no máximo 5MB.",
          variant: "destructive",
        });
        return;
      }
      setSelectedFile(file);
    }
  };

  const removeFile = () => {
    setSelectedFile(null);
    const fileInput = document.getElementById('photo-upload') as HTMLInputElement;
    if (fileInput) {
      fileInput.value = '';
    }
  };

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex items-center space-x-4">
        <Button
          variant="ghost"
          onClick={() => setLocation("/items")}
          className="text-gray-400 hover:text-gray-600"
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Cadastrar Novo Item</h1>
          <p className="text-gray-600">Preencha as informações do item para cadastro no sistema</p>
        </div>
      </div>

      <Card>
        <CardContent className="p-6">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
            {/* Item Information */}
            <div>
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Informações do Item</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="code">Código do Item (opcional inicialmente)</Label>
                  <Input
                    id="code"
                    {...register("code")}
                    placeholder="Ex: IT001"
                  />
                  <p className="text-xs text-gray-500 mt-1">Será preenchido após a aprovação do gestor</p>
                  {errors.code && <p className="text-red-500 text-sm mt-1">{errors.code.message}</p>}
                </div>
                
                <div>
                  <Label htmlFor="description">Descrição <span className="text-red-500">*</span></Label>
                  <Input
                    id="description"
                    {...register("description")}
                    placeholder="Descrição detalhada do item"
                    required
                  />
                  {errors.description && <p className="text-red-500 text-sm mt-1">{errors.description.message}</p>}
                </div>
                
                <div>
                  <Label htmlFor="commercialReference">Referência Comercial</Label>
                  <Input
                    id="commercialReference"
                    {...register("commercialReference")}
                    placeholder="Ex: REF-6876-A"
                  />
                  {errors.commercialReference && <p className="text-red-500 text-sm mt-1">{errors.commercialReference.message}</p>}
                </div>
                
                <div>
                  <Label htmlFor="unitOfMeasure">Unidade de Medida <span className="text-red-500">*</span></Label>
                  <Input
                    id="unitOfMeasure"
                    {...register("unitOfMeasure")}
                    placeholder="Ex: Unidade, Kg, Litro, Metro"
                    required
                  />
                  {errors.unitOfMeasure && <p className="text-red-500 text-sm mt-1">{errors.unitOfMeasure.message}</p>}
                </div>
                
                <div>
                  <Label htmlFor="minQuantity">Quantidade Mínima <span className="text-red-500">*</span></Label>
                  <Input
                    id="minQuantity"
                    type="number"
                    {...register("minQuantity", { valueAsNumber: true })}
                    placeholder="0"
                    min="0"
                    required
                  />
                  {errors.minQuantity && <p className="text-red-500 text-sm mt-1">{errors.minQuantity.message}</p>}
                </div>
                
                <div>
                  <Label htmlFor="maxQuantity">Quantidade Máxima <span className="text-red-500">*</span></Label>
                  <Input
                    id="maxQuantity"
                    type="number"
                    {...register("maxQuantity", { valueAsNumber: true })}
                    placeholder="0"
                    min="0"
                    required
                  />
                  {errors.maxQuantity && <p className="text-red-500 text-sm mt-1">{errors.maxQuantity.message}</p>}
                </div>
                
                <div>
                  <Label htmlFor="materialType">Tipo de Material <span className="text-red-500">*</span></Label>
                  <Select onValueChange={(value) => setValue("materialType", value)} required>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="sobressalente">Sobressalente</SelectItem>
                      <SelectItem value="consumivel">Consumível</SelectItem>
                      <SelectItem value="equipamento">Equipamento</SelectItem>
                    </SelectContent>
                  </Select>
                  {errors.materialType && <p className="text-red-500 text-sm mt-1">{errors.materialType.message}</p>}
                </div>
                
                <div>
                  <Label htmlFor="origin">Procedência <span className="text-red-500">*</span></Label>
                  <Select onValueChange={(value) => setValue("origin", value)} required>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="nacional">Nacional</SelectItem>
                      <SelectItem value="importado">Importado</SelectItem>
                    </SelectContent>
                  </Select>
                  {errors.origin && <p className="text-red-500 text-sm mt-1">{errors.origin.message}</p>}
                </div>
              </div>
            </div>

            {/* Usage Information */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Informações de Uso</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="usageArea">Área de Uso/Setor <span className="text-red-500">*</span></Label>
                  <Input
                    id="usageArea"
                    {...register("usageArea")}
                    placeholder="Ex: Manutenção, Produção, Administrativo"
                    required
                  />
                  {errors.usageArea && <p className="text-red-500 text-sm mt-1">{errors.usageArea.message}</p>}
                </div>
                
                <div>
                  <Label htmlFor="status">Status</Label>
                  <Select onValueChange={(value) => setValue("status", value)} defaultValue="em_uso">
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="em_uso">Em uso</SelectItem>
                      <SelectItem value="manutencao">Manutenção</SelectItem>
                      <SelectItem value="inativo">Inativo</SelectItem>
                    </SelectContent>
                  </Select>
                  {errors.status && <p className="text-red-500 text-sm mt-1">{errors.status.message}</p>}
                </div>

                <div>
                  <Label htmlFor="criticality">Criticidade <span className="text-red-500">*</span></Label>
                  <Select onValueChange={(value) => setValue("criticality", value)} defaultValue="media">
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="baixa">Baixa</SelectItem>
                      <SelectItem value="media">Média</SelectItem>
                      <SelectItem value="alta">Alta</SelectItem>
                      <SelectItem value="critica">Crítica</SelectItem>
                    </SelectContent>
                  </Select>
                  {errors.criticality && <p className="text-red-500 text-sm mt-1">{errors.criticality.message}</p>}
                </div>
                
                <div className="md:col-span-2">
                  <Label htmlFor="purpose">Finalidade de Uso <span className="text-red-500">*</span></Label>
                  <Textarea
                    id="purpose"
                    {...register("purpose")}
                    placeholder="Para que o item é utilizado"
                    required
                    rows={3}
                  />
                  {errors.purpose && <p className="text-red-500 text-sm mt-1">{errors.purpose.message}</p>}
                </div>
              </div>
            </div>

            {/* Location Information */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Localização</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="city">Cidade</Label>
                  <Input
                    id="city"
                    {...register("city")}
                    placeholder="Ex: Maceió"
                  />
                  {errors.city && <p className="text-red-500 text-sm mt-1">{errors.city.message}</p>}
                </div>
                
                <div>
                  <Label htmlFor="state">Estado</Label>
                  <Select onValueChange={(value) => setValue("state", value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="AL">Alagoas</SelectItem>
                      <SelectItem value="SP">São Paulo</SelectItem>
                      <SelectItem value="RJ">Rio de Janeiro</SelectItem>
                      <SelectItem value="MG">Minas Gerais</SelectItem>
                    </SelectContent>
                  </Select>
                  {errors.state && <p className="text-red-500 text-sm mt-1">{errors.state.message}</p>}
                </div>
              </div>
            </div>

            {/* Photo Upload */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Foto do Item</h3>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-gray-400 transition-colors">
                {selectedFile ? (
                  <div className="flex items-center justify-center space-x-2">
                    <Upload className="h-5 w-5 text-stock-blue" />
                    <span className="text-sm text-gray-700">{selectedFile.name}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={removeFile}
                      className="text-red-500 hover:text-red-700"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ) : (
                  <>
                    <Upload className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                    <p className="text-gray-600 mb-2">Clique para enviar uma foto (opcional)</p>
                    <p className="text-sm text-gray-400">PNG ou JPG (máx. 5MB)</p>
                    <input
                      id="photo-upload"
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      className="mt-2"
                      onClick={() => document.getElementById('photo-upload')?.click()}
                    >
                      Selecionar Arquivo
                    </Button>
                  </>
                )}
              </div>
            </div>

            {/* Form Actions */}
            <div className="flex justify-end space-x-4 pt-6 border-t border-gray-200">
              <Button
                type="button"
                variant="outline"
                onClick={() => setLocation("/items")}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                className="bg-stock-blue hover:bg-stock-blue-dark"
                disabled={createItemMutation.isPending}
              >
                {createItemMutation.isPending ? "Cadastrando..." : "Cadastrar Item"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
