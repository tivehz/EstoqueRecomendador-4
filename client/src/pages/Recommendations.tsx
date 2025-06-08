import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Link } from "wouter";
import { Plus, Search, Eye, FileDown, Edit, Clock, CheckCircle, XCircle, FileText } from "lucide-react";
import { useRecommendations, useApproveRecommendation, useRejectRecommendation } from "@/hooks/useRecommendations";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import RecommendationModal from "@/components/RecommendationModal";
import PDFViewer from "@/components/PDFViewer";
import RejectModal from "@/components/RejectModal";

export default function Recommendations() {
  const { data: recommendations = [], isLoading } = useRecommendations();
  const { user } = useAuth();
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [selectedRecommendation, setSelectedRecommendation] = useState<number | null>(null);
  const [pdfViewerRecommendation, setPdfViewerRecommendation] = useState<number | null>(null);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [recommendationToReject, setRecommendationToReject] = useState<number | null>(null);

  const approveMutation = useApproveRecommendation();
  const rejectMutation = useRejectRecommendation();

  const filteredRecommendations = recommendations.filter(rec => {
    const matchesSearch = rec.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         rec.id.toString().includes(searchTerm);
    
    const matchesStatus = !statusFilter || statusFilter === "all" || rec.status === statusFilter;
    const matchesType = !typeFilter || typeFilter === "all" || rec.type === typeFilter;

    return matchesSearch && matchesStatus && matchesType;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return <Badge variant="outline" className="bg-orange-100 text-orange-800"><Clock className="w-3 h-3 mr-1" />Aguardando aprovação</Badge>;
      case "approved":
        return <Badge variant="outline" className="bg-green-100 text-green-800"><CheckCircle className="w-3 h-3 mr-1" />Aprovada</Badge>;
      case "rejected":
        return <Badge variant="outline" className="bg-red-100 text-red-800"><XCircle className="w-3 h-3 mr-1" />Rejeitada</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getTypeBadge = (type: string) => {
    const typeMap: Record<string, string> = {
      reposicao: "Reposição",
      emergencia: "Emergência",
      projeto: "Projeto",
      manutencao: "Manutenção"
    };
    
    return <Badge variant="secondary" className="bg-blue-100 text-blue-800">{typeMap[type] || type}</Badge>;
  };

  const handleDownloadPDF = async (id: number) => {
    try {
      const response = await fetch(`/api/recommendations/${id}/pdf`);
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = url;
        a.download = `recomendacao-${id}.pdf`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
      }
    } catch (error) {
      console.error("Error downloading PDF:", error);
    }
  };

  const handleApprove = async (id: number) => {
    try {
      await approveMutation.mutateAsync({ 
        id, 
        approverId: user?.username || "gestor" 
      });
      toast({
        title: "Recomendação aprovada!",
        description: "A recomendação foi aprovada com sucesso.",
      });
    } catch (error) {
      toast({
        title: "Erro ao aprovar",
        description: "Ocorreu um erro ao aprovar a recomendação.",
        variant: "destructive",
      });
    }
  };

  const handleRejectClick = (id: number) => {
    setRecommendationToReject(id);
    setRejectModalOpen(true);
  };

  const handleRejectConfirm = async (rejectionReason: string) => {
    if (!recommendationToReject) return;
    
    try {
      await rejectMutation.mutateAsync({ 
        id: recommendationToReject, 
        approverId: user?.username || "gestor",
        rejectionReason
      });
      toast({
        title: "Recomendação rejeitada!",
        description: "A recomendação foi rejeitada e o motivo foi enviado ao solicitante.",
      });
      setRecommendationToReject(null);
    } catch (error) {
      toast({
        title: "Erro ao rejeitar",
        description: "Ocorreu um erro ao rejeitar a recomendação.",
        variant: "destructive",
      });
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <FileText className="mx-auto h-12 w-12 text-gray-400 animate-pulse" />
          <p className="mt-4 text-gray-600">Carregando recomendações...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Recomendações de Estoque</h1>
          <p className="text-gray-600">Gerencie todas as recomendações do sistema</p>
        </div>
        <div className="flex space-x-3">
          <Link href="/create-recommendation">
            <Button className="bg-stock-blue hover:bg-stock-blue-dark">
              <Plus className="mr-2 h-4 w-4" />
              Nova Recomendação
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
                  placeholder="Pesquisar recomendações..."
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
                  <SelectItem value="pending">Pendente</SelectItem>
                  <SelectItem value="approved">Aprovado</SelectItem>
                  <SelectItem value="rejected">Rejeitado</SelectItem>
                </SelectContent>
              </Select>
              
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Todos os Tipos" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os Tipos</SelectItem>
                  <SelectItem value="reposicao">Reposição</SelectItem>
                  <SelectItem value="emergencia">Emergência</SelectItem>
                  <SelectItem value="projeto">Projeto</SelectItem>
                  <SelectItem value="manutencao">Manutenção</SelectItem>
                </SelectContent>
              </Select>
              
              <Button 
                variant="outline" 
                onClick={() => {
                  setSearchTerm("");
                  setStatusFilter("all");
                  setTypeFilter("all");
                }}
                className="bg-stock-blue text-white hover:bg-stock-blue-dark"
              >
                Limpar Filtros
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Recommendations Table */}
      {filteredRecommendations.length > 0 ? (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left py-4 px-6 text-sm font-medium text-gray-700">Recomendação</th>
                  <th className="text-left py-4 px-6 text-sm font-medium text-gray-700">Tipo</th>
                  <th className="text-left py-4 px-6 text-sm font-medium text-gray-700">Solicitante</th>
                  <th className="text-left py-4 px-6 text-sm font-medium text-gray-700">Data</th>
                  <th className="text-left py-4 px-6 text-sm font-medium text-gray-700">Status</th>
                  <th className="text-left py-4 px-6 text-sm font-medium text-gray-700">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredRecommendations.map((recommendation) => (
                  <tr key={recommendation.id} className="hover:bg-gray-50">
                    <td className="py-4 px-6">
                      <div>
                        <p className="font-medium text-gray-900">#{recommendation.id}</p>
                        <p className="text-sm text-gray-600">{recommendation.name}</p>
                        {(() => {
                          const itemsWithoutErp = recommendation.items.filter(item => !item.item.erpCode).length;
                          return itemsWithoutErp > 0 ? (
                            <div className="flex items-center gap-1 mt-1">
                              <div className="h-3 w-3 rounded-full bg-yellow-400 flex items-center justify-center">
                                <span className="text-white text-xs font-bold">!</span>
                              </div>
                              <span className="text-xs text-yellow-600 font-medium">
                                {itemsWithoutErp} item(ns) precisam código ERP
                              </span>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1 mt-1">
                              <CheckCircle className="h-3 w-3 text-green-500" />
                              <span className="text-xs text-green-600 font-medium">
                                Todos os códigos ERP definidos
                              </span>
                            </div>
                          );
                        })()}
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      {getTypeBadge(recommendation.type)}
                    </td>
                    <td className="py-4 px-6">
                      <p className="text-gray-900">{recommendation.requesterId}</p>
                    </td>
                    <td className="py-4 px-6">
                      <p className="text-gray-900">
                        {recommendation.createdAt ? new Date(recommendation.createdAt).toLocaleDateString("pt-BR") : ""}
                      </p>
                      <p className="text-sm text-gray-600">
                        {recommendation.createdAt ? new Date(recommendation.createdAt).toLocaleTimeString("pt-BR") : ""}
                      </p>
                    </td>
                    <td className="py-4 px-6">
                      {getStatusBadge(recommendation.status)}
                    </td>
                    <td className="py-4 px-6">
                      <div className="flex space-x-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setPdfViewerRecommendation(recommendation.id)}
                          title="Visualizar PDF"
                        >
                          <Eye className="h-4 w-4 text-stock-blue" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDownloadPDF(recommendation.id)}
                          title="Download PDF"
                        >
                          <FileDown className="h-4 w-4 text-green-600" />
                        </Button>
                        
                        {/* Botões de aprovação para gestores */}
                        {user?.role === "gestor" && recommendation.status === "pending" && (
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleApprove(recommendation.id)}
                              title="Aprovar"
                              className="hover:bg-green-100"
                              disabled={approveMutation.isPending}
                            >
                              <CheckCircle className="h-4 w-4 text-green-600" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleRejectClick(recommendation.id)}
                              title="Rejeitar"
                              className="hover:bg-red-100"
                              disabled={rejectMutation.isPending}
                            >
                              <XCircle className="h-4 w-4 text-red-600" />
                            </Button>
                          </>
                        )}
                        
                        <Button
                          variant="ghost"
                          size="sm"
                          title="Editar"
                        >
                          <Edit className="h-4 w-4 text-gray-600" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="px-6 py-4 border-t border-gray-200">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-700">
                Mostrando <span className="font-medium">1</span> a{" "}
                <span className="font-medium">{filteredRecommendations.length}</span> de{" "}
                <span className="font-medium">{filteredRecommendations.length}</span> resultados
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
          </div>
        </Card>
      ) : (
        <Card>
          <CardContent className="text-center py-12">
            <FileText className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-4 text-lg font-medium text-gray-900">
              {searchTerm || statusFilter || typeFilter ? "Nenhuma recomendação encontrada" : "Nenhuma recomendação cadastrada"}
            </h3>
            <p className="mt-2 text-gray-600">
              {searchTerm || statusFilter || typeFilter 
                ? "Tente ajustar os filtros para encontrar o que procura." 
                : "Crie sua primeira recomendação de estoque."}
            </p>
            {!searchTerm && !statusFilter && !typeFilter && (
              <Link href="/create-recommendation">
                <Button className="mt-4 bg-stock-blue hover:bg-stock-blue-dark">
                  <Plus className="mr-2 h-4 w-4" />
                  Nova Recomendação
                </Button>
              </Link>
            )}
          </CardContent>
        </Card>
      )}

      {/* Recommendation Detail Modal */}
      {selectedRecommendation && (
        <RecommendationModal
          recommendationId={selectedRecommendation}
          onClose={() => setSelectedRecommendation(null)}
        />
      )}

      {pdfViewerRecommendation && (
        <PDFViewer
          recommendationId={pdfViewerRecommendation}
          onClose={() => setPdfViewerRecommendation(null)}
        />
      )}

      {/* Reject Modal */}
      <RejectModal
        isOpen={rejectModalOpen}
        onClose={() => {
          setRejectModalOpen(false);
          setRecommendationToReject(null);
        }}
        onReject={handleRejectConfirm}
        isLoading={rejectMutation.isPending}
      />
    </div>
  );
}
