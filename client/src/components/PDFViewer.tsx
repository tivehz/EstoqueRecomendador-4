import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Download, Printer, X } from "lucide-react";
import { useRecommendation } from "@/hooks/useRecommendations";

interface PDFViewerProps {
  recommendationId: number;
  onClose: () => void;
}

export default function PDFViewer({ recommendationId, onClose }: PDFViewerProps) {
  const [pdfUrl, setPdfUrl] = useState<string>("");
  const { data: recommendation } = useRecommendation(recommendationId);

  useEffect(() => {
    const loadPDF = async () => {
      try {
        const response = await fetch(`/api/recommendations/${recommendationId}/pdf`);
        if (!response.ok) {
          throw new Error('Failed to load PDF');
        }
        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        setPdfUrl(url);
      } catch (error) {
        console.error('Error loading PDF:', error);
      }
    };

    loadPDF();

    // Cleanup function to revoke the object URL
    return () => {
      if (pdfUrl) {
        URL.revokeObjectURL(pdfUrl);
      }
    };
  }, [recommendationId]);

  const handleDownload = async () => {
    try {
      const response = await fetch(`/api/recommendations/${recommendationId}/pdf`);
      if (!response.ok) {
        throw new Error('Failed to download PDF');
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `recomendacao-${recommendationId}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error downloading PDF:', error);
    }
  };

  const handlePrint = async () => {
    try {
      if (pdfUrl) {
        const printWindow = window.open(pdfUrl, '_blank');
        if (printWindow) {
          printWindow.addEventListener('load', () => {
            printWindow.print();
          });
        }
      }
    } catch (error) {
      console.error('Error printing PDF:', error);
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
        
        {/* PDF Viewer */}
        <div className="w-full h-[70vh] border border-gray-300">
          {pdfUrl ? (
            <object
              data={pdfUrl}
              type="application/pdf"
              width="100%"
              height="100%"
            >
              <div className="flex flex-col items-center justify-center h-full space-y-4">
                <p className="text-gray-600">Seu navegador não suporta visualização inline de PDF.</p>
                <Button onClick={handleDownload}>
                  <Download className="mr-2 h-4 w-4" />
                  Baixar PDF
                </Button>
              </div>
            </object>
          ) : (
            <div className="flex items-center justify-center h-full">
              <p className="text-gray-600">Carregando PDF...</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}