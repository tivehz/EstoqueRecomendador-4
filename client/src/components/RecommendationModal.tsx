import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest } from "@/lib/queryClient";
import { 
  FileDown, 
  Clock, 
  CheckCircle, 
  XCircle, 
  Download,
  Eye 
} from "lucide-react";
import type { RecommendationWithItems } from "@shared/schema";
import PDFViewer from "./PDFViewer";

interface RecommendationModalProps {
  recommendationId: number;
  onClose: () => void;
}

export default function RecommendationModal({ recommendationId, onClose }: RecommendationModalProps) {
  const [showPDF, setShowPDF] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const { data: recommendation, isLoading } = useQuery<RecommendationWithItems>({
    queryKey: [`/api/recommendations/${recommendationId}`],
  });

  const approveMutation = useMutation({
    mutationFn: () => apiRequest("POST", `/api/recommendations/${recommendationId}/approve`, {
      approverId: user?.username || "gestor"
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/recommendations"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      toast({
        title: "Recomendação aprovada!",
        description: "A recomendação foi aprovada com sucesso.",
      });
      onClose();
    },
    onError: () => {
      toast({
        title: "Erro ao aprovar",
        description: "Ocorreu um erro ao aprovar a recomendação.",
        variant: "destructive",
      });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: () => apiRequest("POST", `/api/recommendations/${recommendationId}/reject`, {
      approverId: user?.username || "gestor"
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/recommendations"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      toast({
        title: "Recomendação rejeitada!",
        description: "A recomendação foi rejeitada.",
      });
      onClose();
    },
    onError: () => {
      toast({
        title: "Erro ao rejeitar",
        description: "Ocorreu um erro ao rejeitar a recomendação.",
        variant: "destructive",
      });
    },
  });

  const handleDownloadPDF = async () => {
    try {
      const response = await fetch(`/api/recommendations/${recommendationId}/pdf`);
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = url;
        a.download = `recomendacao-${recommendationId}.pdf`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
      }
    } catch (error) {
      toast({
        title: "Erro ao baixar PDF",
        description: "Ocorreu um erro ao tentar baixar o PDF.",
        variant: "destructive",
      });
    }
  };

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

  const getTypeLabel = (type: string) => {
    const typeMap: Record<string, string> = {
      reposicao: "Reposição",
      emergencia: "Emergência",
      projeto: "Projeto",
      manutencao: "Manutenção"
    };
    return typeMap[type] || type;
  };

  if (isLoading) {
    return (
      <Dialog open onOpenChange={onClose}>
        <DialogContent className="max-w-4xl">
          <div className="flex items-center justify-center py-8">
            <div className="text-center">
              <Clock className="mx-auto h-8 w-8 text-gray-400 animate-pulse" />
              <p className="mt-2 text-gray-600">Carregando recomendação...</p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  if (!recommendation) {
    return (
      <Dialog open onOpenChange={onClose}>
        <DialogContent className="max-w-4xl">
          <div className="text-center py-8">
            <XCircle className="mx-auto h-8 w-8 text-red-500" />
            <p className="mt-2 text-gray-600">Recomendação não encontrada.</p>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  if (showPDF) {
    return (
      <PDFViewer 
        recommendationId={recommendationId} 
        onClose={() => setShowPDF(false)} 
      />
    );
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle>Recomendação #{recommendation.id}</DialogTitle>
              <p className="text-sm text-gray-600">
                Criado em {recommendation.createdAt ? new Date(recommendation.createdAt).toLocaleDateString("pt-BR") : ""}, {recommendation.createdAt ? new Date(recommendation.createdAt).toLocaleTimeString("pt-BR") : ""}
              </p>
            </div>
            <div className="flex items-center space-x-3">
              <Button
                variant="outline"
                onClick={() => setShowPDF(true)}
                className="bg-blue-100 text-blue-700 hover:bg-blue-200"
              >
                <Eye className="mr-2 h-4 w-4" />
                Visualizar PDF
              </Button>
              <Button
                variant="outline"
                onClick={handleDownloadPDF}
                className="bg-green-100 text-green-700 hover:bg-green-200"
              >
                <Download className="mr-2 h-4 w-4" />
                Download PDF
              </Button>
            </div>
          </div>
        </DialogHeader>
        
        <div className="space-y-8">
          {/* Status Banner */}
          <Card className={`${
            recommendation.status === "pending" ? "bg-orange-50 border-orange-200" :
            recommendation.status === "approved" ? "bg-green-50 border-green-200" :
            "bg-red-50 border-red-200"
          }`}>
            <CardContent className="p-4">
              <div className="flex items-center">
                {recommendation.status === "pending" && <Clock className="text-orange-500 h-6 w-6 mr-3" />}
                {recommendation.status === "approved" && <CheckCircle className="text-green-500 h-6 w-6 mr-3" />}
                {recommendation.status === "rejected" && <XCircle className="text-red-500 h-6 w-6 mr-3" />}
                <div>
                  <h3 className="font-medium text-gray-900">
                    {getStatusBadge(recommendation.status)}
                  </h3>
                  <p className="text-sm text-gray-700">Tipo: {getTypeLabel(recommendation.type)}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Items Recommended */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Itens Recomendados</h3>
              <p className="text-sm text-gray-600 mb-4">Total de {recommendation.items.length} item(ns) nesta recomendação</p>
              
              <div className="space-y-4">
                {recommendation.items.map((recItem) => (
                  <Card key={recItem.id} className={`${!recItem.item.erpCode ? 'bg-yellow-50 border-yellow-200' : 'bg-gray-50'}`}>
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className="font-medium text-gray-900">{recItem.item.description}</h4>
                            {!recItem.item.erpCode && (
                              <Badge variant="outline" className="bg-yellow-100 text-yellow-800 text-xs">
                                Precisa Código ERP
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-gray-600">
                            {recItem.item.criticality === "alta" ? "Alta" : 
                             recItem.item.criticality === "media" ? "Média" : "Baixa"} • {" "}
                            {recItem.item.status === "em_uso" ? "Em uso" : recItem.item.status}
                          </p>
                          {recItem.item.erpCode && (
                            <p className="text-sm text-green-600 font-medium">
                              Código ERP: {recItem.item.erpCode}
                            </p>
                          )}
                        </div>
                        <div className="text-right">
                          <p className="text-sm text-gray-600">Quantidade sugerida</p>
                          <p className="font-medium text-gray-900">{recItem.suggestedQuantity} {recItem.item.unitOfMeasure}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>

            {/* Recommendation Details */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Justificativa</h3>
              <Card className="bg-gray-50 mb-6">
                <CardContent className="p-4">
                  <p className="text-gray-700">{recommendation.justification}</p>
                </CardContent>
              </Card>

              {/* Manager Actions - Only show to gestores */}
              {recommendation.status === "pending" && user?.role === "gestor" && (
                <Card className="bg-blue-50 border-blue-200">
                  <CardContent className="p-4">
                    <h4 className="font-medium text-blue-900 mb-3">Ações do Gestor</h4>
                    <p className="text-sm text-blue-700 mb-4">Aprove ou rejeite esta recomendação</p>
                    
                    <div className="flex space-x-3">
                      <Button
                        onClick={() => approveMutation.mutate()}
                        disabled={approveMutation.isPending}
                        className="flex-1 bg-green-600 hover:bg-green-700"
                      >
                        <CheckCircle className="mr-2 h-4 w-4" />
                        {approveMutation.isPending ? "Aprovando..." : "Aprovar"}
                      </Button>
                      <Button
                        onClick={() => rejectMutation.mutate()}
                        disabled={rejectMutation.isPending}
                        variant="destructive"
                        className="flex-1"
                      >
                        <XCircle className="mr-2 h-4 w-4" />
                        {rejectMutation.isPending ? "Rejeitando..." : "Rejeitar"}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Rejection reason display */}
              {recommendation.status === "rejected" && recommendation.rejectionReason && (
                <Card className="bg-red-50 border-red-200 mb-6">
                  <CardContent className="p-4">
                    <h4 className="font-medium text-red-900 mb-2">Motivo da Rejeição</h4>
                    <p className="text-red-700">{recommendation.rejectionReason}</p>
                    <p className="text-sm text-red-600 mt-2">
                      Revise as informações e crie uma nova recomendação com as correções necessárias.
                    </p>
                  </CardContent>
                </Card>
              )}

              {/* Status info for solicitantes */}
              {recommendation.status === "pending" && user?.role === "solicitante" && (
                <Card className="bg-orange-50 border-orange-200">
                  <CardContent className="p-4">
                    <h4 className="font-medium text-orange-900 mb-2">Aguardando Aprovação</h4>
                    <p className="text-sm text-orange-700">
                      Esta recomendação está aguardando aprovação do gestor.
                    </p>
                  </CardContent>
                </Card>
              )}

              {recommendation.status === "approved" && (
                <Card className="bg-green-50 border-green-200">
                  <CardContent className="p-4">
                    <h4 className="font-medium text-green-900 mb-2">Recomendação Aprovada</h4>
                    <p className="text-sm text-green-700">
                      Aprovada por {recommendation.approverId} em {" "}
                      {recommendation.approvedAt ? new Date(recommendation.approvedAt).toLocaleDateString("pt-BR") : ""}
                    </p>
                  </CardContent>
                </Card>
              )}

              {recommendation.status === "rejected" && (
                <Card className="bg-red-50 border-red-200">
                  <CardContent className="p-4">
                    <h4 className="font-medium text-red-900 mb-2">Recomendação Rejeitada</h4>
                    <p className="text-sm text-red-700">
                      Rejeitada por {recommendation.approverId}
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
