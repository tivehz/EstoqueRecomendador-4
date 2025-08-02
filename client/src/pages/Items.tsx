import { useState, useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Link } from "wouter";
import { Plus, Search, Package, FileText, ChevronLeft, ChevronRight } from "lucide-react";
import { useItems } from "@/hooks/useItems";
import { useDebounce } from "@/hooks/useDebounce";
import ItemCard from "@/components/ItemCard";
import ItemDetailsModal from "@/components/ItemDetailsModal";
import EditItemModal from "@/components/EditItemModal";
import type { Item } from "@shared/schema";

export default function Items() {
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [selectedItem, setSelectedItem] = useState<Item | null>(null);
  const [editingItem, setEditingItem] = useState<Item | null>(null);
  const [itemsPerPage] = useState(50);

  // Debounce search to avoid too many API calls
  const debouncedSearch = useDebounce(searchTerm, 500);

  const { data: itemsData, isLoading } = useItems(
    currentPage,
    itemsPerPage,
    debouncedSearch,
    statusFilter === 'all' ? '' : statusFilter,
    typeFilter === 'all' ? '' : typeFilter
  );

  const items = itemsData?.items || [];
  const totalPages = itemsData?.totalPages || 1;
  const totalItems = itemsData?.total || 0;

  // Reset to first page when filters change
  const handleFilterChange = (filterType: string, value: string) => {
    setCurrentPage(1);
    if (filterType === 'status') setStatusFilter(value === 'all' ? '' : value);
    if (filterType === 'type') setTypeFilter(value === 'all' ? '' : value);
    if (filterType === 'search') setSearchTerm(value);
  };

  // Generate page numbers to show
  const pageNumbers = useMemo(() => {
    const delta = 2;
    const range = [];
    const rangeWithDots = [];

    for (let i = Math.max(2, currentPage - delta); 
         i <= Math.min(totalPages - 1, currentPage + delta); 
         i++) {
      range.push(i);
    }

    if (currentPage - delta > 2) {
      rangeWithDots.push(1, '...');
    } else {
      rangeWithDots.push(1);
    }

    rangeWithDots.push(...range);

    if (currentPage + delta < totalPages - 1) {
      rangeWithDots.push('...', totalPages);
    } else if (totalPages > 1) {
      rangeWithDots.push(totalPages);
    }

    return rangeWithDots;
  }, [currentPage, totalPages]);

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
                  onChange={(e) => handleFilterChange('search', e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="flex space-x-3">
              <Select value={statusFilter} onValueChange={(value) => handleFilterChange('status', value)}>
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
              
              <Select value={typeFilter} onValueChange={(value) => handleFilterChange('type', value)}>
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
                  setCurrentPage(1);
                }}
              >
                Limpar Filtros
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Results Summary */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-700">
          Mostrando <span className="font-medium">{items.length}</span> de{" "}
          <span className="font-medium">{totalItems}</span> itens
        </p>
      </div>

      {/* Items Grid */}
      {items.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((item) => (
            <ItemCard 
              key={item.id} 
              item={item} 
              onViewDetails={setSelectedItem}
              onEdit={setEditingItem}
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

      {/* Pagination */}
      {totalPages > 1 && (
        <Card>
          <CardContent className="px-6 py-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-700">
                Página <span className="font-medium">{currentPage}</span> de{" "}
                <span className="font-medium">{totalPages}</span>
              </p>
              <div className="flex items-center space-x-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setCurrentPage(1)}
                  disabled={currentPage === 1}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Primeira
                </Button>
                
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setCurrentPage(currentPage - 1)}
                  disabled={currentPage === 1}
                >
                  Anterior
                </Button>

                {pageNumbers.map((pageNum, index) => (
                  pageNum === '...' ? (
                    <span key={index} className="px-2 text-gray-500">...</span>
                  ) : (
                    <Button
                      key={index}
                      size="sm"
                      variant={currentPage === pageNum ? "default" : "outline"}
                      onClick={() => setCurrentPage(pageNum as number)}
                      className={currentPage === pageNum ? "bg-stock-blue hover:bg-stock-blue-dark" : ""}
                    >
                      {pageNum}
                    </Button>
                  )
                ))}

                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setCurrentPage(currentPage + 1)}
                  disabled={currentPage === totalPages}
                >
                  Próximo
                </Button>
                
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setCurrentPage(totalPages)}
                  disabled={currentPage === totalPages}
                >
                  Última
                  <ChevronRight className="h-4 w-4" />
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

      {/* Edit Item Modal */}
      {editingItem && (
        <EditItemModal
          item={editingItem}
          onClose={() => setEditingItem(null)}
        />
      )}
    </div>
  );
}
