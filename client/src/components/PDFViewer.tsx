import { useState, useEffect, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Download, Printer, X } from "lucide-react";
import { useRecommendation } from "@/hooks/useRecommendations";
import * as pdfjsLib from 'pdfjs-dist';

interface PDFViewerProps {
  recommendationId: number;
  onClose: () => void;
}

// Set up PDF.js worker - match the version with the installed package
pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/5.3.31/pdf.worker.min.js`;

export default function PDFViewer({ recommendationId, onClose }: PDFViewerProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { data: recommendation } = useRecommendation(recommendationId);

  useEffect(() => {
    const loadAndRenderPDF = async () => {
      setIsLoading(true);
      setError(null);
      
      try {
        const response = await fetch(`/api/recommendations/${recommendationId}/pdf`);
        if (!response.ok) {
          throw new Error('Failed to load PDF');
        }
        
        const arrayBuffer = await response.arrayBuffer();
        const pdf = await pdfjsLib.getDocument(arrayBuffer).promise;
        const page = await pdf.getPage(1);
        
        if (canvasRef.current) {
          const canvas = canvasRef.current;
          const context = canvas.getContext('2d');
          const viewport = page.getViewport({ scale: 1.5 });
          
          canvas.height = viewport.height;
          canvas.width = viewport.width;
          
          await page.render({
            canvasContext: context!,
            viewport: viewport
          }).promise;
        }
        
        setIsLoading(false);
      } catch (error) {
        console.error('Error loading PDF:', error);
        setError('Erro ao carregar PDF');
        setIsLoading(false);
      }
    };

    loadAndRenderPDF();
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
      const response = await fetch(`/api/recommendations/${recommendationId}/pdf`);
      if (!response.ok) {
        throw new Error('Failed to load PDF for printing');
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const printWindow = window.open(url, '_blank');
      if (printWindow) {
        printWindow.addEventListener('load', () => {
          printWindow.print();
        });
      }
      URL.revokeObjectURL(url);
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
        <div className="w-full h-[70vh] border border-gray-300 overflow-auto">
          {isLoading && (
            <div className="flex items-center justify-center h-full">
              <p className="text-gray-600">Carregando PDF...</p>
            </div>
          )}
          
          {error && (
            <div className="flex flex-col items-center justify-center h-full space-y-4">
              <p className="text-red-600">{error}</p>
              <Button onClick={handleDownload}>
                <Download className="mr-2 h-4 w-4" />
                Baixar PDF
              </Button>
            </div>
          )}
          
          {!isLoading && !error && (
            <canvas
              ref={canvasRef}
              className="w-full"
              style={{ maxWidth: '100%', height: 'auto' }}
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}