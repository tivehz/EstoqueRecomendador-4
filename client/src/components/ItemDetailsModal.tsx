import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Package, Edit, X } from "lucide-react";
import { Link } from "wouter";
import type { Item } from "@shared/schema";

interface ItemDetailsModalProps {
  item: Item;
  onClose: () => void;
}

export default function ItemDetailsModal({ item, onClose }: ItemDetailsModalProps) {
  const getCriticalityColor = (criticality: string) => {
    switch (criticality) {
      case "alta":
      case "critica":
        return "bg-red-100 text-red-800";
      case "media":
        return "bg-yellow-100 text-yellow-800";
      case "baixa":
        return "bg-green-100 text-green-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getCriticalityLabel = (criticality: string) => {
    switch (criticality) {
      case "alta":
        return "Alta";
      case "media":
        return "Média";
      case "baixa":
        return "Baixa";
      case "critica":
        return "Crítica";
      default:
        return criticality;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "em_uso":
        return "bg-green-100 text-green-800";
      case "manutencao":
        return "bg-yellow-100 text-yellow-800";
      case "inativo":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "em_uso":
        return "Em Uso";
      case "manutencao":
        return "Manutenção";
      case "inativo":
        return "Inativo";
      default:
        return status;
    }
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Package className="h-6 w-6 text-stock-blue" />
              <div>
                <DialogTitle>Detalhes do Item</DialogTitle>
                <p className="text-sm text-gray-600">
                  Código: {item.code || "N/A"}
                  {item.erpCode && (
                    <span className="ml-2 text-stock-blue font-medium">
                      • ERP: {item.erpCode}
                    </span>
                  )}
                </p>
              </div>
            </div>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </DialogHeader>

        <div className="space-y-6">
          {/* Status and Criticality */}
          <div className="flex gap-3">
            <Badge className={getCriticalityColor(item.criticality)}>
              {getCriticalityLabel(item.criticality)}
            </Badge>
            <Badge className={getStatusColor(item.status)}>
              {getStatusLabel(item.status)}
            </Badge>
          </div>

          {/* Basic Information */}
          <Card>
            <CardContent className="p-4">
              <h3 className="font-semibold text-gray-900 mb-3">Informações Básicas</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-500">Descrição:</span>
                  <p className="font-medium mt-1">{item.description}</p>
                </div>
                <div>
                  <span className="text-gray-500">Referência Comercial:</span>
                  <p className="font-medium mt-1">{item.commercialReference || "N/A"}</p>
                </div>
                <div>
                  <span className="text-gray-500">Unidade de Medida:</span>
                  <p className="font-medium mt-1">{item.unitOfMeasure}</p>
                </div>
                <div>
                  <span className="text-gray-500">Tipo de Material:</span>
                  <p className="font-medium mt-1">
                    {item.materialType === "materia_prima" ? "Matéria Prima" :
                     item.materialType === "produto_acabado" ? "Produto Acabado" :
                     item.materialType === "material_consumo" ? "Material de Consumo" :
                     item.materialType === "embalagem" ? "Embalagem" : item.materialType}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Quantities */}
          <Card>
            <CardContent className="p-4">
              <h3 className="font-semibold text-gray-900 mb-3">Quantidades</h3>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-500">Quantidade Mínima:</span>
                  <p className="font-medium mt-1">{item.minQuantity} {item.unitOfMeasure}</p>
                </div>
                <div>
                  <span className="text-gray-500">Quantidade Máxima:</span>
                  <p className="font-medium mt-1">{item.maxQuantity} {item.unitOfMeasure}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Additional Information */}
          <Card>
            <CardContent className="p-4">
              <h3 className="font-semibold text-gray-900 mb-3">Informações Adicionais</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-500">Origem:</span>
                  <p className="font-medium mt-1">{item.origin}</p>
                </div>
                <div>
                  <span className="text-gray-500">Área de Uso:</span>
                  <p className="font-medium mt-1">{item.usageArea}</p>
                </div>
                <div>
                  <span className="text-gray-500">Finalidade:</span>
                  <p className="font-medium mt-1">{item.purpose}</p>
                </div>
                <div>
                  <span className="text-gray-500">Localização:</span>
                  <p className="font-medium mt-1">
                    {item.city && item.state ? `${item.city}, ${item.state}` : 
                     item.city || item.state || "N/A"}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* ERP Code Section */}
          <Card className="bg-blue-50 border-blue-200">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-blue-900 mb-1">Código ERP</h3>
                  <p className="text-sm text-blue-700">
                    {item.erpCode ? 
                      `Código atual: ${item.erpCode}` : 
                      "Nenhum código ERP definido"
                    }
                  </p>
                </div>
                <Link href={`/edit-item-code/${item.id}`}>
                  <Button 
                    size="sm" 
                    className="bg-blue-600 hover:bg-blue-700"
                    onClick={onClose}
                  >
                    <Edit className="mr-2 h-4 w-4" />
                    {item.erpCode ? "Editar Código" : "Adicionar Código"}
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>

          {/* Actions */}
          <div className="flex justify-end">
            <Button variant="outline" onClick={onClose}>
              Fechar
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}