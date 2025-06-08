import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft } from "lucide-react";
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
    mutationFn: async (data: InsertItem) => {
      return apiRequest("POST", "/api/items", data);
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
    createItemMutation.mutate(data);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-4">
        <Button variant="outline" size="icon" onClick={() => setLocation("/items")}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <h1 className="text-2xl font-bold">Cadastrar Novo Item</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Informações do Item</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            {/* Basic Information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="code">Código</Label>
                <Input
                  id="code"
                  {...register("code")}
                  placeholder="Ex: IT001"
                />
                {errors.code && (
                  <p className="text-sm text-red-500">{errors.code.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Descrição *</Label>
                <Input
                  id="description"
                  {...register("description")}
                  placeholder="Descrição do item"
                />
                {errors.description && (
                  <p className="text-sm text-red-500">{errors.description.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="commercialReference">Referência Comercial</Label>
                <Input
                  id="commercialReference"
                  {...register("commercialReference")}
                  placeholder="Ex: REF-6876-A"
                />
                {errors.commercialReference && (
                  <p className="text-sm text-red-500">{errors.commercialReference.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="unitOfMeasure">Unidade de Medida *</Label>
                <Select onValueChange={(value) => setValue("unitOfMeasure", value)} defaultValue={watch("unitOfMeasure")}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Unidade">Unidade</SelectItem>
                    <SelectItem value="Metro">Metro</SelectItem>
                    <SelectItem value="Quilograma">Quilograma</SelectItem>
                    <SelectItem value="Litro">Litro</SelectItem>
                    <SelectItem value="Caixa">Caixa</SelectItem>
                    <SelectItem value="Pacote">Pacote</SelectItem>
                  </SelectContent>
                </Select>
                {errors.unitOfMeasure && (
                  <p className="text-sm text-red-500">{errors.unitOfMeasure.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="minQuantity">Quantidade Mínima *</Label>
                <Input
                  id="minQuantity"
                  type="number"
                  {...register("minQuantity", { valueAsNumber: true })}
                  placeholder="0"
                />
                {errors.minQuantity && (
                  <p className="text-sm text-red-500">{errors.minQuantity.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="maxQuantity">Quantidade Máxima *</Label>
                <Input
                  id="maxQuantity"
                  type="number"
                  {...register("maxQuantity", { valueAsNumber: true })}
                  placeholder="0"
                />
                {errors.maxQuantity && (
                  <p className="text-sm text-red-500">{errors.maxQuantity.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="materialType">Tipo de Material *</Label>
                <Select onValueChange={(value) => setValue("materialType", value)} defaultValue={watch("materialType")}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="sobressalente">Sobressalente</SelectItem>
                    <SelectItem value="equipamento">Equipamento</SelectItem>
                    <SelectItem value="ferramenta">Ferramenta</SelectItem>
                    <SelectItem value="consumivel">Consumível</SelectItem>
                    <SelectItem value="materia_prima">Matéria-prima</SelectItem>
                  </SelectContent>
                </Select>
                {errors.materialType && (
                  <p className="text-sm text-red-500">{errors.materialType.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="origin">Origem *</Label>
                <Select onValueChange={(value) => setValue("origin", value)} defaultValue={watch("origin")}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="nacional">Nacional</SelectItem>
                    <SelectItem value="importado">Importado</SelectItem>
                  </SelectContent>
                </Select>
                {errors.origin && (
                  <p className="text-sm text-red-500">{errors.origin.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="usageArea">Área de Uso *</Label>
                <Input
                  id="usageArea"
                  {...register("usageArea")}
                  placeholder="Ex: Manutenção, Produção"
                />
                {errors.usageArea && (
                  <p className="text-sm text-red-500">{errors.usageArea.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="criticality">Criticidade *</Label>
                <Select onValueChange={(value) => setValue("criticality", value)} defaultValue={watch("criticality")}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="baixa">Baixa</SelectItem>
                    <SelectItem value="media">Média</SelectItem>
                    <SelectItem value="alta">Alta</SelectItem>
                    <SelectItem value="critica">Crítica</SelectItem>
                  </SelectContent>
                </Select>
                {errors.criticality && (
                  <p className="text-sm text-red-500">{errors.criticality.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <Select onValueChange={(value) => setValue("status", value)} defaultValue={watch("status")}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="em_uso">Em Uso</SelectItem>
                    <SelectItem value="descontinuado">Descontinuado</SelectItem>
                    <SelectItem value="obsoleto">Obsoleto</SelectItem>
                  </SelectContent>
                </Select>
                {errors.status && (
                  <p className="text-sm text-red-500">{errors.status.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="city">Cidade</Label>
                <Input
                  id="city"
                  {...register("city")}
                  placeholder="Ex: Maceió"
                />
                {errors.city && (
                  <p className="text-sm text-red-500">{errors.city.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="state">Estado</Label>
                <Input
                  id="state"
                  {...register("state")}
                  placeholder="Ex: AL"
                />
                {errors.state && (
                  <p className="text-sm text-red-500">{errors.state.message}</p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="purpose">Finalidade *</Label>
              <Textarea
                id="purpose"
                {...register("purpose")}
                placeholder="Descreva a finalidade do item"
                rows={3}
              />
              {errors.purpose && (
                <p className="text-sm text-red-500">{errors.purpose.message}</p>
              )}
            </div>

            <div className="flex justify-end space-x-2">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => setLocation("/items")}
              >
                Cancelar
              </Button>
              <Button 
                type="submit" 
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