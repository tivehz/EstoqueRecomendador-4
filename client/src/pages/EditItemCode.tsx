import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useLocation } from "wouter";
import { ArrowLeft, Package, Save } from "lucide-react";
import { useItem, useUpdateItem } from "@/hooks/useItems";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";

const editCodeSchema = z.object({
  erpCode: z.string().min(1, "Código ERP é obrigatório"),
});

type EditCodeFormData = z.infer<typeof editCodeSchema>;

interface EditItemCodeProps {
  itemId?: string;
}

export default function EditItemCode({ itemId }: EditItemCodeProps) {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const id = itemId ? parseInt(itemId) : 0;
  
  console.log("EditItemCode - itemId:", itemId, "parsed id:", id);
  
  const { data: item, isLoading, error } = useItem(id);
  const updateMutation = useUpdateItem(id);
  
  console.log("EditItemCode - item:", item, "isLoading:", isLoading, "error:", error);

  const form = useForm<EditCodeFormData>({
    resolver: zodResolver(editCodeSchema),
    defaultValues: {
      erpCode: "",
    },
  });

  useEffect(() => {
    if (item) {
      form.reset({
        erpCode: item.erpCode || "",
      });
    }
  }, [item, form]);

  const onSubmit = async (data: EditCodeFormData) => {
    try {
      await updateMutation.mutateAsync({ erpCode: data.erpCode });
      toast({
        title: "Código ERP atualizado!",
        description: "O código ERP foi atualizado com sucesso.",
      });
      setLocation("/items");
    } catch (error) {
      toast({
        title: "Erro ao atualizar",
        description: "Ocorreu um erro ao atualizar o código ERP.",
        variant: "destructive",
      });
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Package className="mx-auto h-12 w-12 text-gray-400 animate-pulse" />
          <p className="mt-4 text-gray-600">Carregando item...</p>
        </div>
      </div>
    );
  }

  if (!item) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Package className="mx-auto h-12 w-12 text-gray-400" />
          <p className="mt-4 text-gray-600">Item não encontrado</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setLocation("/items")}
          className="flex items-center gap-2"
        >
          <ArrowLeft size={16} />
          Voltar
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Atualizar Código ERP</h1>
          <p className="text-gray-600">Adicione ou edite o código ERP do item</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            {item.description}
          </CardTitle>
          <p className="text-sm text-gray-600">
            Código: {item.code || "N/A"} • Status: {item.status}
          </p>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div>
              <h3 className="font-medium text-gray-900 mb-2">Informações do Item</h3>
              <div className="space-y-2 text-sm">
                <div>
                  <span className="text-gray-500">Descrição:</span>
                  <span className="ml-2 font-medium">{item.description}</span>
                </div>
                <div>
                  <span className="text-gray-500">Referência:</span>
                  <span className="ml-2 font-medium">{item.commercialReference || "N/A"}</span>
                </div>
                <div>
                  <span className="text-gray-500">Unidade:</span>
                  <span className="ml-2 font-medium">{item.unitOfMeasure}</span>
                </div>
                <div>
                  <span className="text-gray-500">Criticidade:</span>
                  <span className="ml-2 font-medium">
                    {item.criticality === "alta" ? "Alta" : 
                     item.criticality === "media" ? "Média" :
                     item.criticality === "baixa" ? "Baixa" : 
                     item.criticality === "critica" ? "Crítica" : item.criticality}
                  </span>
                </div>
              </div>
            </div>
            
            <div>
              <h3 className="font-medium text-gray-900 mb-2">Quantidades</h3>
              <div className="space-y-2 text-sm">
                <div>
                  <span className="text-gray-500">Mínima:</span>
                  <span className="ml-2 font-medium">{item.minQuantity} {item.unitOfMeasure}</span>
                </div>
                <div>
                  <span className="text-gray-500">Máxima:</span>
                  <span className="ml-2 font-medium">{item.maxQuantity} {item.unitOfMeasure}</span>
                </div>
                <div>
                  <span className="text-gray-500">Área de Uso:</span>
                  <span className="ml-2 font-medium">{item.usageArea}</span>
                </div>
              </div>
            </div>
          </div>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="erpCode"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Código ERP <span className="text-red-500">*</span>
                    </FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Digite o código ERP (ex: ERP123456)" 
                        {...field} 
                        className="max-w-md"
                      />
                    </FormControl>
                    <FormMessage />
                    <p className="text-sm text-gray-500">
                      Este código será utilizado para integração com o sistema ERP após aprovação.
                    </p>
                  </FormItem>
                )}
              />

              <div className="flex justify-end gap-4 pt-6">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setLocation("/items")}
                  disabled={updateMutation.isPending}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={updateMutation.isPending}
                  className="bg-stock-blue hover:bg-stock-blue-dark"
                >
                  <Save className="mr-2 h-4 w-4" />
                  {updateMutation.isPending ? "Salvando..." : "Salvar Código ERP"}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}