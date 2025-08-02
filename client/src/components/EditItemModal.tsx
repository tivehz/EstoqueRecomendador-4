import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Save, X, Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { insertItemSchema, type Item, type InsertItem } from "@shared/schema";

interface EditItemModalProps {
  item: Item | null;
  onClose: () => void;
}

export default function EditItemModal({ item, onClose }: EditItemModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setValue,
    watch,
  } = useForm<InsertItem>({
    resolver: zodResolver(insertItemSchema),
    defaultValues: {
      code: item?.code || "",
      erpCode: item?.erpCode || "",
      description: item?.description || "",
      commercialReference: item?.commercialReference || "",
      materialType: item?.materialType || "sobressalente",
      usageArea: item?.usageArea || "",
      unitOfMeasure: item?.unitOfMeasure || "UN",
      minQuantity: item?.minQuantity || 0,
      maxQuantity: item?.maxQuantity || 0,
      status: item?.status || "em_uso",
      criticality: item?.criticality || "baixa",
      origin: item?.origin || "",
      purpose: item?.purpose || "",
      city: item?.city || "",
      state: item?.state || "",
    },
  });

  const updateItemMutation = useMutation({
    mutationFn: async (data: InsertItem) => {
      if (!item) throw new Error("Item não encontrado");
      return apiRequest("PATCH", `/api/items/${item.id}`, data);
    },
    onSuccess: () => {
      // Invalidate all items queries to refresh the list
      queryClient.invalidateQueries({ queryKey: ["/api/items"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      // Also invalidate the specific item query if it exists
      if (item?.id) {
        queryClient.invalidateQueries({ queryKey: ["/api/items", item.id] });
      }
      toast({
        title: "Item atualizado com sucesso!",
        description: "As alterações foram salvas.",
      });
      onClose();
    },
    onError: (error: any) => {
      toast({
        title: "Erro ao atualizar item",
        description: error.message || "Ocorreu um erro inesperado.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: InsertItem) => {
    updateItemMutation.mutate(data);
  };

  if (!item) return null;

  return (
    <Dialog open={!!item} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            Editar Item - {item.code}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* Basic Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="code">Código do Item *</Label>
              <Input
                id="code"
                {...register("code")}
                className={errors.code ? "border-red-500" : ""}
              />
              {errors.code && (
                <p className="text-sm text-red-500">{errors.code.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="erpCode">Código ERP</Label>
              <Input
                id="erpCode"
                {...register("erpCode")}
                className={errors.erpCode ? "border-red-500" : ""}
              />
              {errors.erpCode && (
                <p className="text-sm text-red-500">{errors.erpCode.message}</p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Descrição *</Label>
            <Textarea
              id="description"
              {...register("description")}
              rows={3}
              className={errors.description ? "border-red-500" : ""}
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
              className={errors.commercialReference ? "border-red-500" : ""}
            />
            {errors.commercialReference && (
              <p className="text-sm text-red-500">{errors.commercialReference.message}</p>
            )}
          </div>

          {/* Categories and Classification */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="materialType">Tipo de Material *</Label>
              <Select
                value={watch("materialType")}
                onValueChange={(value) => setValue("materialType", value)}
              >
                <SelectTrigger className={errors.materialType ? "border-red-500" : ""}>
                  <SelectValue placeholder="Selecione o tipo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="sobressalente">Sobressalente</SelectItem>
                  <SelectItem value="consumivel">Consumível</SelectItem>
                  <SelectItem value="equipamento">Equipamento</SelectItem>
                </SelectContent>
              </Select>
              {errors.materialType && (
                <p className="text-sm text-red-500">{errors.materialType.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="status">Status *</Label>
              <Select
                value={watch("status")}
                onValueChange={(value) => setValue("status", value)}
              >
                <SelectTrigger className={errors.status ? "border-red-500" : ""}>
                  <SelectValue placeholder="Selecione o status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="em_uso">Em uso</SelectItem>
                  <SelectItem value="manutencao">Manutenção</SelectItem>
                  <SelectItem value="inativo">Inativo</SelectItem>
                </SelectContent>
              </Select>
              {errors.status && (
                <p className="text-sm text-red-500">{errors.status.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="criticality">Criticidade *</Label>
              <Select
                value={watch("criticality")}
                onValueChange={(value) => setValue("criticality", value)}
              >
                <SelectTrigger className={errors.criticality ? "border-red-500" : ""}>
                  <SelectValue placeholder="Selecione a criticidade" />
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
          </div>

          {/* Usage and Unit */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="usageArea">Área de Uso</Label>
              <Input
                id="usageArea"
                {...register("usageArea")}
                placeholder="Ex: Produção, Manutenção, Qualidade"
                className={errors.usageArea ? "border-red-500" : ""}
              />
              {errors.usageArea && (
                <p className="text-sm text-red-500">{errors.usageArea.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="unitOfMeasure">Unidade *</Label>
              <Input
                id="unitOfMeasure"
                {...register("unitOfMeasure")}
                placeholder="Ex: UN, KG, M, L"
                className={errors.unitOfMeasure ? "border-red-500" : ""}
              />
              {errors.unitOfMeasure && (
                <p className="text-sm text-red-500">{errors.unitOfMeasure.message}</p>
              )}
            </div>
          </div>

          {/* Additional Fields */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="origin">Origem *</Label>
              <Input
                id="origin"
                {...register("origin")}
                placeholder="Ex: Nacional, Importado"
                className={errors.origin ? "border-red-500" : ""}
              />
              {errors.origin && (
                <p className="text-sm text-red-500">{errors.origin.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="purpose">Finalidade *</Label>
              <Input
                id="purpose"
                {...register("purpose")}
                placeholder="Ex: Produção, Manutenção"
                className={errors.purpose ? "border-red-500" : ""}
              />
              {errors.purpose && (
                <p className="text-sm text-red-500">{errors.purpose.message}</p>
              )}
            </div>
          </div>

          {/* Quantities */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

            <div className="space-y-2">
              <Label htmlFor="minQuantity">Quantidade Mínima</Label>
              <Input
                id="minQuantity"
                type="number"
                min="0"
                step="0.01"
                {...register("minQuantity", { valueAsNumber: true })}
                className={errors.minQuantity ? "border-red-500" : ""}
              />
              {errors.minQuantity && (
                <p className="text-sm text-red-500">{errors.minQuantity.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="maxQuantity">Quantidade Máxima</Label>
              <Input
                id="maxQuantity"
                type="number"
                min="0"
                step="0.01"
                {...register("maxQuantity", { valueAsNumber: true })}
                className={errors.maxQuantity ? "border-red-500" : ""}
              />
              {errors.maxQuantity && (
                <p className="text-sm text-red-500">{errors.maxQuantity.message}</p>
              )}
            </div>
          </div>

          {/* Location */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="city">Cidade</Label>
              <Input
                id="city"
                {...register("city")}
                placeholder="Ex: São Paulo"
                className={errors.city ? "border-red-500" : ""}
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
                placeholder="Ex: SP"
                className={errors.state ? "border-red-500" : ""}
              />
              {errors.state && (
                <p className="text-sm text-red-500">{errors.state.message}</p>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end space-x-3 pt-6 border-t">
            <Button type="button" variant="outline" onClick={onClose}>
              <X className="mr-2 h-4 w-4" />
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || updateItemMutation.isPending}
              className="bg-stock-blue hover:bg-stock-blue-dark"
            >
              {(isSubmitting || updateItemMutation.isPending) ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Save className="mr-2 h-4 w-4" />
              )}
              Salvar Alterações
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}