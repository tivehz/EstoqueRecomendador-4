import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Edit, CheckCircle, Eye } from "lucide-react";
import { Link } from "wouter";
import type { Item } from "@shared/schema";

interface ItemCardProps {
  item: Item;
  onSelect?: (item: Item) => void;
  selected?: boolean;
  onViewDetails?: (item: Item) => void;
  onEdit?: (item: Item) => void;
}

export default function ItemCard({ item, onSelect, selected, onViewDetails, onEdit }: ItemCardProps) {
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
        return "text-success";
      case "manutencao":
        return "text-warning";
      case "inativo":
        return "text-error";
      default:
        return "text-gray-600";
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "em_uso":
        return "Em uso";
      case "manutencao":
        return "Manutenção";
      case "inativo":
        return "Inativo";
      default:
        return status;
    }
  };

  return (
    <Card className={`hover:shadow-md transition-shadow ${selected ? 'ring-2 ring-stock-blue' : ''}`}>
      <CardContent className="p-6">
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-lg font-bold text-gray-800">{item.code || "N/A"}</span>
              <Badge className={getCriticalityColor(item.criticality)}>
                {getCriticalityLabel(item.criticality)}
              </Badge>
            </div>
            <h3 className="font-semibold text-gray-800 mb-1">{item.description}</h3>
            <p className="text-sm text-gray-600">Ref: {item.commercialReference || "N/A"}</p>
          </div>
          {onSelect && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onSelect(item)}
              className={selected ? "text-stock-blue" : "text-gray-400 hover:text-stock-blue"}
            >
              <CheckCircle className="h-5 w-5" />
            </Button>
          )}
        </div>
        
        <div className="grid grid-cols-2 gap-4 text-sm mb-4">
          <div>
            <span className="text-gray-500">Mín:</span>
            <span className="font-medium ml-1">{item.minQuantity} {item.unitOfMeasure}</span>
          </div>
          <div>
            <span className="text-gray-500">Máx:</span>
            <span className="font-medium ml-1">{item.maxQuantity} {item.unitOfMeasure}</span>
          </div>
          <div>
            <span className="text-gray-500">Área:</span>
            <span className="font-medium ml-1">{item.usageArea}</span>
          </div>
          <div>
            <span className="text-gray-500">Status:</span>
            <span className={`font-medium ml-1 ${getStatusColor(item.status)}`}>
              {getStatusLabel(item.status)}
            </span>
          </div>
        </div>

        {/* ERP Code Status */}
        <div className="mb-4">
          {item.erpCode ? (
            <div className="flex items-center gap-2 text-sm">
              <CheckCircle className="h-4 w-4 text-green-500" />
              <span className="text-green-600 font-medium">Código ERP: {item.erpCode}</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-sm">
              <div className="h-4 w-4 rounded-full bg-yellow-400 flex items-center justify-center">
                <span className="text-white text-xs font-bold">!</span>
              </div>
              <span className="text-yellow-600 font-medium">Código ERP necessário</span>
            </div>
          )}
        </div>

        <div className="flex space-x-2">
          <Button
            variant="outline"
            size="sm"
            className="flex-1 bg-stock-blue-light text-stock-blue hover:bg-blue-200"
            onClick={() => onViewDetails?.(item)}
          >
            <Eye className="h-4 w-4 mr-1" />
            Ver Detalhes
          </Button>
          {onEdit && (
            <Button
              variant="outline"
              size="sm"
              className="text-green-600 hover:bg-green-50 border-green-200"
              onClick={() => onEdit(item)}
              title="Editar Item"
            >
              <Edit className="h-4 w-4" />
            </Button>
          )}
          <Link href={`/edit-item-code/${item.id}`}>
            <Button
              variant="outline"
              size="sm"
              className="text-gray-600 hover:bg-gray-50"
              title="Editar Código ERP"
            >
              <Edit className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
