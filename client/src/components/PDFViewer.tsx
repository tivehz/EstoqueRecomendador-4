import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import { X, Printer, Download } from "lucide-react";
import type { RecommendationWithItems } from "@shared/schema";

interface PDFViewerProps {
  recommendationId: number;
  onClose: () => void;
}

export default function PDFViewer({ recommendationId, onClose }: PDFViewerProps) {
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);

  const { data: recommendation } = useQuery<RecommendationWithItems>({
    queryKey: ["/api/recommendations", recommendationId],
  });

  useEffect(() => {
    const generatePDF = async () => {
      try {
        // Clean up previous PDF URL
        if (pdfUrl) {
          window.URL.revokeObjectURL(pdfUrl);
          setPdfUrl(null);
        }

        // Force fresh data with multiple cache busting strategies
        const timestamp = new Date().getTime();
        const randomId = Math.random().toString(36).substring(7);
        const response = await fetch(`/api/recommendations/${recommendationId}/pdf?t=${timestamp}&r=${randomId}&nocache=${Date.now()}`, {
          cache: 'no-cache',
          headers: {
            'Cache-Control': 'no-cache, no-store, must-revalidate',
            'Pragma': 'no-cache',
            'Expires': '0'
          }
        });
        
        if (response.ok) {
          const blob = await response.blob();
          const url = window.URL.createObjectURL(blob);
          setPdfUrl(url);
        }
      } catch (error) {
        console.error("Error generating PDF:", error);
      }
    };

    generatePDF();

    return () => {
      if (pdfUrl) {
        window.URL.revokeObjectURL(pdfUrl);
      }
    };
  }, [recommendationId, recommendation]);

  const handleDownload = () => {
    if (pdfUrl) {
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = pdfUrl;
      a.download = `recomendacao-${recommendationId}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
  };

  const handlePrint = () => {
    if (pdfUrl) {
      const printWindow = window.open(pdfUrl);
      if (printWindow) {
        printWindow.onload = () => {
          printWindow.print();
        };
      }
    }
  };

  if (!recommendation) {
    return (
      <Dialog open onOpenChange={onClose}>
        <DialogContent className="max-w-5xl max-h-[90vh]">
          <div className="flex items-center justify-center py-8">
            <p className="text-gray-600">Carregando...</p>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-hidden">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle>Relatório da Recomendação #{recommendationId}</DialogTitle>
            <div className="flex items-center space-x-3">
              <Button variant="outline" onClick={handlePrint}>
                <Printer className="mr-2 h-4 w-4" />
                Imprimir
              </Button>
              <Button variant="outline" onClick={handleDownload}>
                <Download className="mr-2 h-4 w-4" />
                Download
              </Button>
              <Button variant="ghost" onClick={onClose}>
                <X className="h-5 w-5" />
              </Button>
            </div>
          </div>
        </DialogHeader>
        
        {/* PDF Content Preview */}
        <div className="p-8 bg-white overflow-y-auto max-h-[70vh]" style={{ fontFamily: 'Arial, sans-serif' }}>
          {/* Company Header */}
          <div className="text-center mb-8">
            <h1 className="text-2xl font-bold text-gray-900 mb-2">ITF CHEMICAL</h1>
            <h2 className="text-lg font-semibold text-stock-blue mb-4">RECOMENDAÇÃO - EMPRESA1</h2>
          </div>

          {/* Report Info */}
          <div className="grid grid-cols-3 gap-4 mb-6 text-sm">
            <div className="border border-gray-300 p-2">
              <strong>DATA</strong><br />
              {recommendation.createdAt ? new Date(recommendation.createdAt).toLocaleDateString('pt-BR') : ''}
            </div>
            <div className="border border-gray-300 p-2">
              <strong>SUBSCA</strong><br />
              Usuário Gestor
            </div>
            <div className="border border-gray-300 p-2 text-right">
              <Button 
                size="sm" 
                variant="outline" 
                onClick={onClose}
                className="text-xs"
              >
                Fechar PDF
              </Button>
            </div>
          </div>

          {/* Management Info Table */}
          <div className="mb-6">
            <table className="w-full border-collapse border border-gray-300 text-sm">
              <thead>
                <tr className="bg-gray-100">
                  <th className="border border-gray-300 p-2 text-left">GESTÃO EMITENTE</th>
                  <th className="border border-gray-300 p-2 text-left">CENTRO DE CUSTO</th>
                  <th className="border border-gray-300 p-2 text-left">INSPEÇÃO RECEBIMENTO</th>
                  <th className="border border-gray-300 p-2 text-left">ACEITA SIMILAR</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border border-gray-300 p-2">{recommendation.costCenter || 'N/A'}</td>
                  <td className="border border-gray-300 p-2">{recommendation.costCenter || 'N/A'}</td>
                  <td className="border border-gray-300 p-2">SIM</td>
                  <td className="border border-gray-300 p-2">NÃO</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Material Details Table */}
          <table className="w-full border-collapse border border-gray-300 text-sm mb-6">
            <thead>
              <tr className="bg-gray-100">
                <th className="border border-gray-300 p-2">ITEM</th>
                <th className="border border-gray-300 p-2">DESCRIÇÃO DO MATERIAL</th>
                <th className="border border-gray-300 p-2">REFERÊNCIA</th>
                <th className="border border-gray-300 p-2">FABRICANTE</th>
                <th className="border border-gray-300 p-2">QTD MÍN</th>
                <th className="border border-gray-300 p-2">QTD MÁX</th>
                <th className="border border-gray-300 p-2">Nº ESTOQUE</th>
                <th className="border border-gray-300 p-2">OBS</th>
              </tr>
            </thead>
            <tbody>
              {recommendation.items.map((recItem, index) => (
                <tr key={recItem.id}>
                  <td className="border border-gray-300 p-2">{index + 1}</td>
                  <td className="border border-gray-300 p-2">{recItem.item.description}</td>
                  <td className="border border-gray-300 p-2">{recItem.item.commercialReference || 'N/A'}</td>
                  <td className="border border-gray-300 p-2">{recItem.item.materialType}</td>
                  <td className="border border-gray-300 p-2">{recItem.item.minQuantity}</td>
                  <td className="border border-gray-300 p-2">{recItem.item.maxQuantity}</td>
                  <td className="border border-gray-300 p-2">{recItem.suggestedQuantity}</td>
                  <td className="border border-gray-300 p-2">{recItem.item.code || 'N/A'}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Bottom Sections */}
          <div className="grid grid-cols-3 gap-6 mb-8">
            <div>
              <h4 className="font-bold mb-2">TIPO DO MATERIAL</h4>
              <div className="space-y-1 text-sm">
                <label>
                  <input 
                    type="checkbox" 
                    checked={recommendation.items.some(item => item.item.materialType === "sobressalente")}
                    readOnly
                    className="mr-2" 
                  /> 
                  SOBRESSALENTE
                </label><br />
                <label>
                  <input 
                    type="checkbox" 
                    checked={recommendation.items.some(item => item.item.origin === "nacional")}
                    readOnly
                    className="mr-2" 
                  /> 
                  MAT. PADRONIZADO
                </label><br />
              </div>
            </div>
            <div>
              <h4 className="font-bold mb-2">PROCEDÊNCIA</h4>
              <div className="space-y-1 text-sm">
                <label>
                  <input 
                    type="checkbox" 
                    checked={recommendation.items.some(item => item.item.origin === "nacional")}
                    readOnly
                    className="mr-2" 
                  /> 
                  NACIONAL
                </label><br />
                <label>
                  <input 
                    type="checkbox" 
                    checked={recommendation.items.some(item => item.item.origin === "nacionalizado")}
                    readOnly
                    className="mr-2" 
                  /> 
                  NACIONALIZADO
                </label><br />
                <label>
                  <input 
                    type="checkbox" 
                    checked={recommendation.items.some(item => item.item.origin === "importado")}
                    readOnly
                    className="mr-2" 
                  /> 
                  IMPORTADO
                </label><br />
              </div>
            </div>
            <div>
              <h4 className="font-bold mb-2">APLICAÇÃO</h4>
              <div className="text-sm border border-gray-300 p-2 min-h-16 bg-gray-50">
                USO EXCLUSIVO ITF Chemical
              </div>
            </div>
          </div>

          {/* Signatures */}
          <div className="grid grid-cols-2 gap-8 mb-8">
            <div>
              <h4 className="font-bold mb-2">SOLICITANTE</h4>
              <p className="text-sm">
                {recommendation.requesterId} - {recommendation.createdAt ? new Date(recommendation.createdAt).toLocaleDateString('pt-BR') : ''}
              </p>
            </div>
            <div>
              <h4 className="font-bold mb-2">GESTOR APROVADOR</h4>
              <p className="text-sm">
                {recommendation.status === 'approved' && recommendation.approverId && recommendation.approvedAt
                  ? `${recommendation.approverId} - ${new Date(recommendation.approvedAt).toLocaleDateString('pt-BR')}`
                  : 'Aguardando aprovação'}
              </p>
            </div>
          </div>

          {/* Footer */}
          <div className="text-center text-xs text-gray-500 mt-8 pt-4 border-t border-gray-300">
            TheStock © 2025 — um produto oficial da ThePrompt | A1620-01-M010-001
            <div className="mt-2 text-right">
              <span className="inline-flex items-center">
                <Download className="mr-1 h-3 w-3" />
                PDF gerado com sucesso!
              </span>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
