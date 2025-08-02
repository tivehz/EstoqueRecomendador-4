import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Link } from "wouter";
import { Plus, Search, Package, FileText } from "lucide-react";
import { useItems } from "@/hooks/useItems";
import ItemCard from "@/components/ItemCard";
import ItemDetailsModal from "@/components/ItemDetailsModal";
import type { Item } from "@shared/schema";

export default function Items() {
  const { data: items = [], isLoading } = useItems();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [selectedItem, setSelectedItem] = useState<Item | null>(null);

  const filteredItems = items.filter(item => {
    const matchesSearch = item.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         item.code?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         item.commercialReference?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = !statusFilter || statusFilter === "all" || item.status === statusFilter;
    const matchesType = !typeFilter || typeFilter === "all" || item.materialType === typeFilter;

    return matchesSearch && matchesStatus && matchesType;
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Package className="mx-auto h-12 w-12 text-gray-400 animate-pulse" />
          <p className="mt-4 text-gray-600">Carregando itens...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Itens Cadastrados</h1>
          <p className="text-gray-600">Gerencie todos os itens do sistema</p>
        </div>
        <div className="flex space-x-3">
          <Link href="/create-item">
            <Button className="bg-stock-blue hover:bg-stock-blue-dark">
              <Plus className="mr-2 h-4 w-4" />
              Novo Item
            </Button>
          </Link>
          <Link href="/bulk-create-items">
            <Button variant="outline" className="text-stock-blue border-stock-blue hover:bg-stock-blue-light">
              <Package className="mr-2 h-4 w-4" />
              Cadastro em Lote
            </Button>
          </Link>
          <Link href="/bulk-import-erp">
            <Button variant="outline" className="text-green-600 border-green-600 hover:bg-green-50">
              <Package className="mr-2 h-4 w-4" />
              Importar do ERP
            </Button>
          </Link>
          <Link href="/create-recommendation">
            <Button variant="outline" className="text-stock-blue border-stock-blue hover:bg-stock-blue-light">
              <FileText className="mr-2 h-4 w-4" />
              Criar Recomendação
            </Button>
          </Link>
        </div>
      </div>

      {/* Search and Filters */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
            <div className="flex-1 max-w-lg">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  type="text"
                  placeholder="Pesquisar por código, descrição ou referência..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="flex space-x-3">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Todos os Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os Status</SelectItem>
                  <SelectItem value="em_uso">Em uso</SelectItem>
                  <SelectItem value="manutencao">Manutenção</SelectItem>
                  <SelectItem value="inativo">Inativo</SelectItem>
                </SelectContent>
              </Select>
              
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Tipo de Material" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tipo de Material</SelectItem>
                  <SelectItem value="sobressalente">Sobressalente</SelectItem>
                  <SelectItem value="consumivel">Consumível</SelectItem>
                  <SelectItem value="equipamento">Equipamento</SelectItem>
                </SelectContent>
              </Select>
              
              <Button 
                variant="outline" 
                onClick={() => {
                  setSearchTerm("");
                  setStatusFilter("all");
                  setTypeFilter("all");
                }}
              >
                Limpar Filtros
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Items Grid */}
      {filteredItems.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredItems.map((item) => (
            <ItemCard 
              key={item.id} 
              item={item} 
              onViewDetails={setSelectedItem}
            />
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="text-center py-12">
            <Package className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-4 text-lg font-medium text-gray-900">
              {searchTerm || statusFilter || typeFilter ? "Nenhum item encontrado" : "Nenhum item cadastrado"}
            </h3>
            <p className="mt-2 text-gray-600">
              {searchTerm || statusFilter || typeFilter 
                ? "Tente ajustar os filtros para encontrar o que procura." 
                : "Comece cadastrando seu primeiro item no sistema."}
            </p>
            {!searchTerm && !statusFilter && !typeFilter && (
              <Link href="/create-item">
                <Button className="mt-4 bg-stock-blue hover:bg-stock-blue-dark">
                  <Plus className="mr-2 h-4 w-4" />
                  Cadastrar Primeiro Item
                </Button>
              </Link>
            )}
          </CardContent>
        </Card>
      )}

      {/* Pagination - Placeholder for future implementation */}
      {filteredItems.length > 0 && (
        <Card>
          <CardContent className="px-6 py-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-700">
                Mostrando <span className="font-medium">1</span> a{" "}
                <span className="font-medium">{filteredItems.length}</span> de{" "}
                <span className="font-medium">{filteredItems.length}</span> resultados
              </p>
              <div className="flex space-x-2">
                <Button variant="outline" size="sm" disabled>
                  Anterior
                </Button>
                <Button size="sm" className="bg-stock-blue hover:bg-stock-blue-dark">
                  1
                </Button>
                <Button variant="outline" size="sm" disabled>
                  Próximo
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Item Details Modal */}
      {selectedItem && (
        <ItemDetailsModal
          item={selectedItem}
          onClose={() => setSelectedItem(null)}
        />
      )}
    </div>
  );
}
