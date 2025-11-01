
import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Shield, Users, Calendar, RefreshCw, AlertTriangle, CheckCircle } from "lucide-react";

interface LicenseStatus {
  isValid: boolean;
  expiresAt?: string;
  maxUsers: number;
  currentUsers: number;
  remainingUsers: number;
  message?: string;
}

export default function LicenseStatus() {
  const [license, setLicense] = useState<LicenseStatus | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchLicense = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/license/status");
      const data = await response.json();
      setLicense(data);
    } catch (error) {
      console.error("Erro ao carregar licença:", error);
    } finally {
      setLoading(false);
    }
  };

  const validateLicense = async () => {
    setLoading(true);
    try {
      await fetch("/api/license/validate");
      await fetchLicense();
    } catch (error) {
      console.error("Erro ao validar licença:", error);
    }
  };

  useEffect(() => {
    fetchLicense();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Status da Licença</h1>
          <p className="text-gray-600">Informações sobre a licença do sistema</p>
        </div>
        <Button onClick={validateLicense} disabled={loading}>
          <RefreshCw className="mr-2 h-4 w-4" />
          Validar Agora
        </Button>
      </div>

      {!license?.isValid && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <strong>Sistema Bloqueado</strong>
            <br />
            {license?.message || "Licença inválida ou expirada"}
            <br />
            <span className="text-sm">Entre em contato: steven_martins@live.com</span>
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Status</CardTitle>
            <Shield className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="flex items-center space-x-2">
              {license?.isValid ? (
                <>
                  <CheckCircle className="h-5 w-5 text-green-600" />
                  <Badge className="bg-green-600">Ativa</Badge>
                </>
              ) : (
                <>
                  <AlertTriangle className="h-5 w-5 text-red-600" />
                  <Badge variant="destructive">Bloqueada</Badge>
                </>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Usuários</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {license?.currentUsers} / {license?.maxUsers}
            </div>
            <p className="text-xs text-muted-foreground">
              {license?.remainingUsers} disponíveis
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Validade</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {license?.expiresAt
                ? new Date(license.expiresAt).toLocaleDateString("pt-BR")
                : "Indefinida"}
            </div>
            <p className="text-xs text-muted-foreground">Data de expiração</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Informações da Licença</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <h3 className="text-sm font-medium text-gray-700">Empresa</h3>
              <p className="text-sm text-gray-900">ITF Chemical - TALFARMACO GROUP</p>
            </div>
            <div>
              <h3 className="text-sm font-medium text-gray-700">ID da Empresa</h3>
              <p className="text-sm text-gray-900 font-mono">ITF-001</p>
            </div>
            <div>
              <h3 className="text-sm font-medium text-gray-700">Plano Contratado</h3>
              <p className="text-sm text-gray-900">{license?.maxUsers} usuários</p>
            </div>
            <div>
              <h3 className="text-sm font-medium text-gray-700">Suporte</h3>
              <p className="text-sm text-blue-600">steven_martins@live.com</p>
            </div>
          </div>

          {license?.message && (
            <Alert>
              <AlertDescription>{license.message}</AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Como Funciona o Licenciamento</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-gray-600">
          <p>• O sistema valida a licença automaticamente a cada 24 horas</p>
          <p>• Em caso de falha de conexão, o sistema funciona por até 7 dias usando cache local</p>
          <p>• O número de usuários é contado automaticamente no banco de dados local</p>
          <p>• Para adicionar mais usuários, faça upgrade do plano entrando em contato</p>
          <p>• Todos os dados ficam armazenados no servidor da empresa (100% privado)</p>
        </CardContent>
      </Card>
    </div>
  );
}
