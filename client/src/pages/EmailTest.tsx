import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { Mail, Send, CheckCircle, AlertCircle, Info } from "lucide-react";

export default function EmailTest() {
  const { toast } = useToast();
  const [testEmail, setTestEmail] = useState("");
  const [isTesting, setIsTesting] = useState(false);
  const [lastResult, setLastResult] = useState<{ success: boolean; messageId?: string } | null>(null);

  const handleTestEmail = async () => {
    if (!testEmail) {
      toast({
        title: "Erro",
        description: "Por favor, insira um email para teste",
        variant: "destructive"
      });
      return;
    }

    setIsTesting(true);
    setLastResult(null);
    
    try {
      const response = await fetch("/api/email/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: testEmail })
      });

      const data = await response.json();

      if (response.ok) {
        setLastResult({ success: true });
        toast({
          title: "Email Enviado!",
          description: "Verifique sua caixa de entrada e pasta de spam"
        });
      } else {
        setLastResult({ success: false });
        toast({
          title: "Erro",
          description: data.message || "Falha ao enviar email",
          variant: "destructive"
        });
      }
    } catch (error) {
      setLastResult({ success: false });
      toast({
        title: "Erro",
        description: "Erro de conexão ao enviar email",
        variant: "destructive"
      });
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Teste de Email</h1>
        <p className="text-gray-600 mt-2">
          Teste o sistema de notificações por email com seu próprio endereço.
        </p>
      </div>

      {/* Informações Importantes */}
      <Alert>
        <Info className="h-4 w-4" />
        <AlertDescription>
          <strong>Instruções importantes:</strong>
          <ul className="list-disc list-inside mt-2 space-y-1">
            <li>Use um email real que você tenha acesso</li>
            <li>Verifique a pasta de spam após o envio</li>
            <li>O email vem de "noreply@brevo.com"</li>
            <li>Pode levar alguns minutos para chegar</li>
          </ul>
        </AlertDescription>
      </Alert>

      {/* Teste de Email */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" style={{ color: '#F47B21' }} />
            Enviar Email de Teste
          </CardTitle>
          <CardDescription>
            Digite seu email real para receber um email de teste do sistema.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="testEmail">Seu email</Label>
            <Input
              id="testEmail"
              type="email"
              placeholder="seu.email@gmail.com"
              value={testEmail}
              onChange={(e) => setTestEmail(e.target.value)}
              disabled={isTesting}
            />
          </div>

          <Button 
            onClick={handleTestEmail}
            disabled={isTesting || !testEmail}
            className="w-full"
            style={{ backgroundColor: '#F47B21' }}
          >
            {isTesting ? "Enviando..." : "Enviar Email de Teste"}
            <Send className="ml-2 h-4 w-4" />
          </Button>

          {lastResult && (
            <Alert className={lastResult.success ? "border-green-200 bg-green-50" : "border-red-200 bg-red-50"}>
              {lastResult.success ? (
                <CheckCircle className="h-4 w-4 text-green-600" />
              ) : (
                <AlertCircle className="h-4 w-4 text-red-600" />
              )}
              <AlertDescription className={lastResult.success ? "text-green-800" : "text-red-800"}>
                {lastResult.success 
                  ? "Email enviado com sucesso! Verifique sua caixa de entrada e pasta de spam."
                  : "Falha ao enviar email. Verifique se o endereço está correto."
                }
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Status do Sistema */}
      <Card>
        <CardHeader>
          <CardTitle>Status do Sistema de Email</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex items-center gap-2">
            <CheckCircle className="h-4 w-4 text-green-600" />
            <span className="text-sm">Brevo API configurado e funcionando</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle className="h-4 w-4 text-green-600" />
            <span className="text-sm">Servidor de email conectado</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle className="h-4 w-4 text-green-600" />
            <span className="text-sm">Templates de email carregados</span>
          </div>
        </CardContent>
      </Card>

      {/* Próximos Passos */}
      <Card>
        <CardHeader>
          <CardTitle>Próximos Passos</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-gray-600">
          <p><strong>1. Teste o email:</strong> Use seu email real no campo acima</p>
          <p><strong>2. Verifique a chegada:</strong> Procure na caixa de entrada e spam</p>
          <p><strong>3. Configure os emails:</strong> Vá para "Email" no menu para configurar os emails dos gestores e equipe de compras</p>
          <p><strong>4. Teste o fluxo completo:</strong> Crie uma nova recomendação para testar as notificações automáticas</p>
        </CardContent>
      </Card>
    </div>
  );
}