import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ArrowLeft, Database, Upload, CheckCircle, AlertTriangle } from "lucide-react";
import { Link, useLocation } from "wouter";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function BulkImportErp() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [isImporting, setIsImporting] = useState(false);
  const [importProgress, setImportProgress] = useState(0);
  const [importResult, setImportResult] = useState<{
    success: number;
    errors: any[];
    total: number;
    message: string;
  } | null>(null);

  const handleImportErpItems = async () => {
    setIsImporting(true);
    setImportProgress(0);
    setImportResult(null);

    try {
      // Fetch the converted ERP items from the API
      const erpItems = (await apiRequest("GET", "/api/erp-items")) as any[];
      
      setImportProgress(10);

      // Import in batches of 500 to avoid timeout
      const batchSize = 500;
      const batches = [];
      for (let i = 0; i < erpItems.length; i += batchSize) {
        batches.push(erpItems.slice(i, i + batchSize));
      }

      let totalSuccess = 0;
      let totalErrors: any[] = [];

      for (let i = 0; i < batches.length; i++) {
        const batch = batches[i];
        const batchProgress = 10 + (i / batches.length) * 80;
        setImportProgress(batchProgress);

        try {
          const result = await apiRequest("POST", "/api/items/bulk-import", {
            items: batch
          }) as any;

          totalSuccess += result.success;
          totalErrors = [...totalErrors, ...result.errors];
          
          // Small delay between batches
          await new Promise(resolve => setTimeout(resolve, 100));
        } catch (error) {
          console.error(`Error importing batch ${i + 1}:`, error);
          totalErrors.push({
            batch: i + 1,
            error: error instanceof Error ? error.message : 'Unknown error'
          });
        }
      }

      setImportProgress(100);
      setImportResult({
        success: totalSuccess,
        errors: totalErrors,
        total: erpItems.length,
        message: `Successfully imported ${totalSuccess} items from ERP`
      });

      if (totalSuccess > 0) {
        toast({
          title: "Items importados com sucesso!",
          description: `${totalSuccess} itens do ERP foram adicionados ao sistema.`,
        });
      }

    } catch (error) {
      console.error('Import failed:', error);
      toast({
        title: "Erro na importação",
        description: "Falha ao importar itens do ERP. Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setLocation("/items")}
          className="flex items-center gap-2"
        >
          <ArrowLeft size={16} />
          Voltar
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Importar Itens do ERP</h1>
          <p className="text-gray-600">Importar todos os itens do sistema ERP para o estoque</p>
        </div>
      </div>

      {/* Import Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            Importação em Lote do ERP
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              Esta operação importará aproximadamente 3.306 itens do sistema ERP.
              O processo pode demorar alguns minutos para ser concluído.
            </AlertDescription>
          </Alert>

          {isImporting && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Upload className="h-4 w-4 animate-pulse" />
                <span className="text-sm font-medium">Importando itens...</span>
              </div>
              <Progress value={importProgress} className="w-full" />
              <p className="text-sm text-gray-600">
                Progresso: {Math.round(importProgress)}%
              </p>
            </div>
          )}

          {importResult && (
            <div className="space-y-4">
              <Alert className={importResult.success > 0 ? "border-green-200 bg-green-50" : "border-red-200 bg-red-50"}>
                <CheckCircle className="h-4 w-4" />
                <AlertDescription>
                  <strong>Resultado da Importação:</strong>
                  <br />
                  • Itens importados com sucesso: {importResult.success}
                  <br />
                  • Total de itens processados: {importResult.total}
                  {importResult.errors.length > 0 && (
                    <>
                      <br />
                      • Erros encontrados: {importResult.errors.length}
                    </>
                  )}
                </AlertDescription>
              </Alert>

              {importResult.errors.length > 0 && (
                <details className="text-sm">
                  <summary className="cursor-pointer text-gray-600 hover:text-gray-800">
                    Ver detalhes dos erros ({importResult.errors.length})
                  </summary>
                  <div className="mt-2 p-3 bg-gray-50 rounded max-h-48 overflow-y-auto">
                    <pre className="text-xs">
                      {JSON.stringify(importResult.errors.slice(0, 10), null, 2)}
                      {importResult.errors.length > 10 && '\n... e mais ' + (importResult.errors.length - 10) + ' erros'}
                    </pre>
                  </div>
                </details>
              )}
            </div>
          )}

          <div className="flex gap-3">
            <Button
              onClick={handleImportErpItems}
              disabled={isImporting}
              className="bg-stock-blue hover:bg-stock-blue-dark"
            >
              <Database className="mr-2 h-4 w-4" />
              {isImporting ? "Importando..." : "Iniciar Importação"}
            </Button>
            
            {importResult && importResult.success > 0 && (
              <Link href="/items">
                <Button variant="outline">
                  Ver Itens Importados
                </Button>
              </Link>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Information Card */}
      <Card>
        <CardHeader>
          <CardTitle>Informações sobre a Importação</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 text-sm text-gray-600">
            <p>
              <strong>Dados incluídos:</strong> Código ERP, descrição, classificação ABC, 
              criticidade, status, quantidades mínimas/máximas sugeridas.
            </p>
            <p>
              <strong>Mapeamento automático:</strong> Os dados são automaticamente 
              categorizados por tipo de material e área de uso baseado na descrição.
            </p>
            <p>
              <strong>Duplicatas:</strong> Itens com códigos existentes serão ignorados 
              para evitar duplicação no sistema.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}