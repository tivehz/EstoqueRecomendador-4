import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Mail, Send, Users, ShoppingCart, TestTube2, Trash2 } from "lucide-react";

export default function EmailSettings() {
  const { toast } = useToast();
  const [testEmail, setTestEmail] = useState("");
  const [isTestingSingleEmail, setIsTestingSingleEmail] = useState(false);
  const [isTestingManagerEmail, setIsTestingManagerEmail] = useState(false);
  const [isTestingPurchaseEmail, setIsTestingPurchaseEmail] = useState(false);

  // Estado dos emails dos gestores
  const [managerEmails, setManagerEmails] = useState([
    "teste1@gmail.com",
    "teste2@hotmail.com"
  ]);
  const [newManagerEmail, setNewManagerEmail] = useState("");

  // Estado dos emails da equipe de compras
  const [purchaseEmails, setPurchaseEmails] = useState([
    "compras.teste@gmail.com",
    "suprimentos.teste@outlook.com"
  ]);
  const [newPurchaseEmail, setNewPurchaseEmail] = useState("");

  const handleTestSingleEmail = async () => {
    if (!testEmail) {
      toast({
        title: "Erro",
        description: "Por favor, insira um email para teste",
        variant: "destructive"
      });
      return;
    }

    setIsTestingSingleEmail(true);
    try {
      const response = await fetch("/api/email/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: testEmail })
      });

      const data = await response.json();

      if (response.ok) {
        toast({
          title: "Sucesso",
          description: "Email de teste enviado com sucesso!"
        });
      } else {
        toast({
          title: "Erro",
          description: data.message || "Falha ao enviar email de teste",
          variant: "destructive"
        });
      }
    } catch (error) {
      toast({
        title: "Erro",
        description: "Erro de conexão ao enviar email",
        variant: "destructive"
      });
    } finally {
      setIsTestingSingleEmail(false);
    }
  };

  const handleTestManagerNotification = async () => {
    setIsTestingManagerEmail(true);
    try {
      const response = await fetch("/api/email/notify-managers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recommendationId: 8, // Usar recomendação de exemplo
          emails: managerEmails
        })
      });

      const data = await response.json();

      if (response.ok) {
        toast({
          title: "Sucesso",
          description: "Notificação de teste enviada para gestores!"
        });
      } else {
        toast({
          title: "Erro",
          description: data.message || "Falha ao enviar notificação",
          variant: "destructive"
        });
      }
    } catch (error) {
      toast({
        title: "Erro",
        description: "Erro de conexão ao enviar notificação",
        variant: "destructive"
      });
    } finally {
      setIsTestingManagerEmail(false);
    }
  };

  const handleTestPurchaseNotification = async () => {
    setIsTestingPurchaseEmail(true);
    try {
      const response = await fetch("/api/email/notify-purchase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recommendationId: 8, // Usar recomendação de exemplo
          emails: purchaseEmails
        })
      });

      const data = await response.json();

      if (response.ok) {
        toast({
          title: "Sucesso",
          description: "Notificação de teste enviada para equipe de compras!"
        });
      } else {
        toast({
          title: "Erro",
          description: data.message || "Falha ao enviar notificação",
          variant: "destructive"
        });
      }
    } catch (error) {
      toast({
        title: "Erro",
        description: "Erro de conexão ao enviar notificação",
        variant: "destructive"
      });
    } finally {
      setIsTestingPurchaseEmail(false);
    }
  };

  const addManagerEmail = () => {
    if (newManagerEmail && !managerEmails.includes(newManagerEmail)) {
      setManagerEmails([...managerEmails, newManagerEmail]);
      setNewManagerEmail("");
    }
  };

  const removeManagerEmail = (email: string) => {
    setManagerEmails(managerEmails.filter(e => e !== email));
  };

  const addPurchaseEmail = () => {
    if (newPurchaseEmail && !purchaseEmails.includes(newPurchaseEmail)) {
      setPurchaseEmails([...purchaseEmails, newPurchaseEmail]);
      setNewPurchaseEmail("");
    }
  };

  const removePurchaseEmail = (email: string) => {
    setPurchaseEmails(purchaseEmails.filter(e => e !== email));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Configurações de Email</h1>
        <p className="text-gray-600 mt-2">
          Configure os emails para notificações automáticas do sistema de recomendações.
        </p>
      </div>

      {/* Teste de Email Simples */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TestTube2 className="h-5 w-5 text-blue-600" />
            Teste de Email
          </CardTitle>
          <CardDescription>
            Envie um email de teste para verificar se a configuração está funcionando.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <p className="text-sm text-amber-600 bg-amber-50 p-2 rounded">
              <strong>Importante:</strong> Use um email real que você possa verificar. Verifique também a pasta de spam.
            </p>
            <div className="flex gap-4">
              <div className="flex-1">
                <Label htmlFor="testEmail">Email para teste</Label>
                <Input
                  id="testEmail"
                  type="email"
                  placeholder="seu.email@gmail.com"
                  value={testEmail}
                  onChange={(e) => setTestEmail(e.target.value)}
                />
              </div>
              <div className="flex items-end">
                <Button 
                  onClick={handleTestSingleEmail}
                  disabled={isTestingSingleEmail}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  {isTestingSingleEmail ? "Enviando..." : "Testar Email"}
                  <Send className="ml-2 h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Configuração de Emails dos Gestores */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" style={{ color: '#F47B21' }} />
            Emails dos Gestores
          </CardTitle>
          <CardDescription>
            Configure os emails que receberão notificações de novas recomendações para aprovação.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {managerEmails.map((email) => (
              <Badge key={email} variant="secondary" className="text-sm">
                <Mail className="h-3 w-3 mr-1" />
                {email}
                <button
                  onClick={() => removeManagerEmail(email)}
                  className="ml-2 text-red-500 hover:text-red-700"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </Badge>
            ))}
          </div>
          
          <div className="flex gap-2">
            <Input
              placeholder="novo@gestor.com"
              value={newManagerEmail}
              onChange={(e) => setNewManagerEmail(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && addManagerEmail()}
            />
            <Button onClick={addManagerEmail} variant="outline">
              Adicionar
            </Button>
          </div>

          <Button 
            onClick={handleTestManagerNotification}
            disabled={isTestingManagerEmail || managerEmails.length === 0}
            className="w-full"
            style={{ backgroundColor: '#F47B21' }}
          >
            {isTestingManagerEmail ? "Enviando..." : "Testar Notificação para Gestores"}
            <Send className="ml-2 h-4 w-4" />
          </Button>
        </CardContent>
      </Card>

      {/* Configuração de Emails da Equipe de Compras */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShoppingCart className="h-5 w-5" style={{ color: '#F47B21' }} />
            Emails da Equipe de Compras
          </CardTitle>
          <CardDescription>
            Configure os emails que receberão notificações de recomendações aprovadas para compra.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {purchaseEmails.map((email) => (
              <Badge key={email} variant="secondary" className="text-sm">
                <Mail className="h-3 w-3 mr-1" />
                {email}
                <button
                  onClick={() => removePurchaseEmail(email)}
                  className="ml-2 text-red-500 hover:text-red-700"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </Badge>
            ))}
          </div>
          
          <div className="flex gap-2">
            <Input
              placeholder="compras@itfchemical.com"
              value={newPurchaseEmail}
              onChange={(e) => setNewPurchaseEmail(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && addPurchaseEmail()}
            />
            <Button onClick={addPurchaseEmail} variant="outline">
              Adicionar
            </Button>
          </div>

          <Button 
            onClick={handleTestPurchaseNotification}
            disabled={isTestingPurchaseEmail || purchaseEmails.length === 0}
            className="w-full"
            style={{ backgroundColor: '#F47B21' }}
          >
            {isTestingPurchaseEmail ? "Enviando..." : "Testar Notificação para Equipe de Compras"}
            <Send className="ml-2 h-4 w-4" />
          </Button>
        </CardContent>
      </Card>

      {/* Informações sobre o Sistema */}
      <Card>
        <CardHeader>
          <CardTitle>Como Funciona</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-gray-600">
          <p><strong>Notificação de Nova Recomendação:</strong> Quando uma nova recomendação é criada, os gestores configurados receberão um email automaticamente.</p>
          <p><strong>Notificação de Aprovação:</strong> Quando um gestor aprova uma recomendação, a equipe de compras receberá um email com as informações para processar a compra.</p>
          <p><strong>Configuração:</strong> Os emails podem ser alterados a qualquer momento nesta página. As alterações entram em vigor imediatamente.</p>
        </CardContent>
      </Card>
    </div>
  );
}