import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { ArrowLeft, Plus, Trash2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { InsertItem } from "@shared/schema";

interface BulkItem extends Omit<InsertItem, 'createdAt'> {
  tempId: string;
}

const initialItem: BulkItem = {
  tempId: '',
  code: null,
  erpCode: null,
  description: '',
  commercialReference: null,
  unitOfMeasure: 'UN',
  minQuantity: 1,
  maxQuantity: 100,
  materialType: '',
  origin: '',
  usageArea: '',
  purpose: '',
  criticality: 'baixa',
  status: 'em_uso',
  city: null,
  state: null,
};

export default function BulkCreateItems() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [items, setItems] = useState<BulkItem[]>([
    { ...initialItem, tempId: '1' }
  ]);

  const createBulkMutation = useMutation({
    mutationFn: async (itemsData: Omit<InsertItem, 'createdAt'>[]) => {
      const results = [];
      for (const item of itemsData) {
        const result = await apiRequest("POST", "/api/items", item);
        results.push(result);
      }
      return results;
    },
    onSuccess: (results) => {
      queryClient.invalidateQueries({ queryKey: ["/api/items"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      toast({
        title: "Itens cadastrados com sucesso!",
        description: `${results.length} ${results.length === 1 ? 'item foi adicionado' : 'itens foram adicionados'} ao sistema.`,
      });
      setLocation("/items");
    },
    onError: (error) => {
      toast({
        title: "Erro ao cadastrar itens",
        description: "Ocorreu um erro ao tentar cadastrar os itens. Verifique os dados e tente novamente.",
        variant: "destructive",
      });
    },
  });

  const addNewRow = () => {
    const newTempId = (Math.max(...items.map(item => parseInt(item.tempId))) + 1).toString();
    setItems([...items, { ...initialItem, tempId: newTempId }]);
  };

  const removeRow = (tempId: string) => {
    if (items.length > 1) {
      setItems(items.filter(item => item.tempId !== tempId));
    }
  };

  const updateItem = (tempId: string, field: keyof BulkItem, value: any) => {
    setItems(items.map(item => 
      item.tempId === tempId ? { ...item, [field]: value } : item
    ));
  };

  const handleSubmit = () => {
    // Validar se pelo menos um item tem descrição preenchida
    const validItems = items.filter(item => 
      item.description.trim() !== '' && 
      item.purpose.trim() !== '' &&
      item.materialType.trim() !== '' &&
      item.origin.trim() !== '' &&
      item.usageArea.trim() !== ''
    );

    if (validItems.length === 0) {
      toast({
        title: "Nenhum item válido",
        description: "Preencha pelo menos um item com todos os campos obrigatórios.",
        variant: "destructive",
      });
      return;
    }

    // Remover tempId antes de enviar
    const itemsToSubmit = validItems.map(({ tempId, ...item }) => item);
    createBulkMutation.mutate(itemsToSubmit);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-4">
        <Button variant="outline" size="icon" onClick={() => setLocation("/items")}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold">Cadastro em Lote de Itens</h1>
          <p className="text-gray-600">Adicione vários itens de uma vez preenchendo a tabela</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Itens para Cadastrar</span>
            <Button onClick={addNewRow} size="sm" className="bg-stock-blue hover:bg-stock-blue-dark">
              <Plus className="h-4 w-4 mr-1" />
              Adicionar Linha
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <div className="grid gap-4">
              {items.map((item, index) => (
                <div key={item.tempId} className="border rounded-lg p-4 bg-gray-50">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-medium text-gray-900">Item {index + 1}</h3>
                    {items.length > 1 && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => removeRow(item.tempId)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Código</label>
                      <Input
                        value={item.code || ''}
                        onChange={(e) => updateItem(item.tempId, 'code', e.target.value)}
                        placeholder="Ex: IT001"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium">Código ERP</label>
                      <Input
                        value={item.erpCode || ''}
                        onChange={(e) => updateItem(item.tempId, 'erpCode', e.target.value)}
                        placeholder="Ex: ERP001"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium">Descrição *</label>
                      <Input
                        value={item.description}
                        onChange={(e) => updateItem(item.tempId, 'description', e.target.value)}
                        placeholder="Descrição do item"
                        className={!item.description ? 'border-red-300' : ''}
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium">Referência Comercial</label>
                      <Input
                        value={item.commercialReference || ''}
                        onChange={(e) => updateItem(item.tempId, 'commercialReference', e.target.value)}
                        placeholder="Referência comercial"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium">Unidade de Medida</label>
                      <Select value={item.unitOfMeasure} onValueChange={(value) => updateItem(item.tempId, 'unitOfMeasure', value)}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="UN">Unidade</SelectItem>
                          <SelectItem value="KG">Quilograma</SelectItem>
                          <SelectItem value="L">Litro</SelectItem>
                          <SelectItem value="M">Metro</SelectItem>
                          <SelectItem value="M2">Metro Quadrado</SelectItem>
                          <SelectItem value="M3">Metro Cúbico</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium">Quantidade Mín.</label>
                      <Input
                        type="number"
                        value={item.minQuantity}
                        onChange={(e) => updateItem(item.tempId, 'minQuantity', parseInt(e.target.value) || 0)}
                        min="0"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium">Quantidade Máx.</label>
                      <Input
                        type="number"
                        value={item.maxQuantity}
                        onChange={(e) => updateItem(item.tempId, 'maxQuantity', parseInt(e.target.value) || 0)}
                        min="0"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium">Tipo de Material *</label>
                      <Input
                        value={item.materialType}
                        onChange={(e) => updateItem(item.tempId, 'materialType', e.target.value)}
                        placeholder="Ex: Parafuso, Chapa, etc."
                        className={!item.materialType ? 'border-red-300' : ''}
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium">Origem *</label>
                      <Input
                        value={item.origin}
                        onChange={(e) => updateItem(item.tempId, 'origin', e.target.value)}
                        placeholder="Ex: Nacional, Importado"
                        className={!item.origin ? 'border-red-300' : ''}
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium">Área de Uso *</label>
                      <Input
                        value={item.usageArea}
                        onChange={(e) => updateItem(item.tempId, 'usageArea', e.target.value)}
                        placeholder="Ex: Produção, Manutenção"
                        className={!item.usageArea ? 'border-red-300' : ''}
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium">Criticidade</label>
                      <Select value={item.criticality} onValueChange={(value) => updateItem(item.tempId, 'criticality', value)}>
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
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium">Cidade</label>
                      <Input
                        value={item.city || ''}
                        onChange={(e) => updateItem(item.tempId, 'city', e.target.value)}
                        placeholder="Ex: São Paulo"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium">Estado</label>
                      <Input
                        value={item.state || ''}
                        onChange={(e) => updateItem(item.tempId, 'state', e.target.value)}
                        placeholder="Ex: SP"
                      />
                    </div>
                  </div>

                  <div className="mt-4">
                    <label className="text-sm font-medium">Finalidade *</label>
                    <Textarea
                      value={item.purpose}
                      onChange={(e) => updateItem(item.tempId, 'purpose', e.target.value)}
                      placeholder="Descreva a finalidade do item"
                      rows={2}
                      className={!item.purpose ? 'border-red-300' : ''}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end space-x-2 mt-6 pt-4 border-t">
            <Button 
              variant="outline" 
              onClick={() => setLocation("/items")}
              disabled={createBulkMutation.isPending}
            >
              Cancelar
            </Button>
            <Button 
              onClick={handleSubmit}
              disabled={createBulkMutation.isPending}
              className="bg-stock-blue hover:bg-stock-blue-dark"
            >
              <Save className="mr-2 h-4 w-4" />
              {createBulkMutation.isPending ? "Cadastrando..." : `Cadastrar ${items.length} ${items.length === 1 ? 'Item' : 'Itens'}`}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}