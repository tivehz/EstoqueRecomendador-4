import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Database } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface LoginProps {
  onLogin: (user: any, token: string) => void;
}

export default function Login({ onLogin }: LoginProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const { toast } = useToast();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();
      
      if (response.ok) {
        onLogin(data.user, data.token);
        toast({
          title: "Login realizado com sucesso",
          description: `Bem-vindo, ${data.user.name}!`,
        });
      } else {
        toast({
          title: "Erro no login",
          description: data.message || "Credenciais inválidas",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Erro de conexão",
        description: "Não foi possível conectar ao servidor",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      toast({
        title: "Email necessário",
        description: "Por favor, digite seu email",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();
      
      if (data.resetLink) {
        // Show the reset link directly in the toast for development
        const linkElement = document.createElement('a');
        linkElement.href = data.resetLink;
        linkElement.textContent = 'Clique aqui para redefinir sua senha';
        linkElement.className = 'text-blue-600 underline block mt-2';
        linkElement.onclick = (e) => {
          e.preventDefault();
          window.location.href = data.resetLink;
        };
        
        toast({
          title: "Link de recuperação gerado!",
          description: data.resetLink,
          duration: 10000,
        });
        
        // Also redirect directly to reset page
        setTimeout(() => {
          window.location.href = data.resetLink;
        }, 1000);
      } else {
        toast({
          title: "Atenção",
          description: data.message || "Verifique se o email está correto",
        });
      }
      setShowForgotPassword(false);
    } catch (error) {
      toast({
        title: "Erro",
        description: "Não foi possível processar a solicitação",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-r from-gray-50 to-blue-500 flex">
      {/* Left Side - Login Form */}
      <div className="w-1/2 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <div className="flex items-center justify-center mb-4">
              <Database className="h-12 w-12 text-blue-600" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">
              Sistema de Gerenciamento de Estoque
            </h1>
            <p className="text-gray-600">
              Gerencie recomendações de estoque de forma eficiente
            </p>
          </div>

          <Card>
            <CardContent className="p-6">
              {!showForgotPassword ? (
                <form onSubmit={handleLogin} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Email Corporativo
                    </label>
                    <Input
                      type="email"
                      placeholder="seu.email@empresa.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      data-testid="input-email"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Senha
                    </label>
                    <Input
                      type="password"
                      placeholder="••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      data-testid="input-password"
                      required
                    />
                  </div>

                  <Button
                    type="submit"
                    className="w-full bg-blue-600 hover:bg-blue-700"
                    disabled={isLoading}
                    data-testid="button-login"
                  >
                    {isLoading ? "Entrando..." : "Entrar"}
                  </Button>

                  <button
                    type="button"
                    onClick={() => setShowForgotPassword(true)}
                    className="w-full text-sm text-blue-600 hover:underline"
                    data-testid="link-forgot-password"
                  >
                    Esqueci minha senha
                  </button>
                </form>
              ) : (
                <div>
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Recuperar Senha</h3>
                  <form onSubmit={handleForgotPassword} className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Email
                      </label>
                      <Input
                        type="email"
                        placeholder="seu.email@empresa.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                      />
                    </div>

                    <Button
                      type="submit"
                      className="w-full bg-blue-600 hover:bg-blue-700"
                      disabled={isLoading}
                    >
                      {isLoading ? "Enviando..." : "Enviar Link de Recuperação"}
                    </Button>

                    <button
                      type="button"
                      onClick={() => setShowForgotPassword(false)}
                      className="w-full text-sm text-gray-600 hover:underline"
                    >
                      Voltar ao login
                    </button>
                  </form>
                </div>
              )}

              <div className="mt-6 text-sm text-gray-600">
                <p className="font-medium mb-2">Conta de teste:</p>
                <div className="space-y-1 text-xs">
                  <p><strong>Email:</strong> steven_martins@live.com</p>
                  <p><strong>Senha:</strong> senha123</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Right Side - Features */}
      <div className="w-1/2 bg-blue-600 text-white p-8 flex items-center">
        <div className="max-w-lg">
          <h2 className="text-3xl font-bold mb-6">
            Gerencie seu estoque de forma inteligente
          </h2>
          <p className="text-blue-100 mb-8">
            Um sistema completo para gerenciar recomendações de estoque com fluxo de aprovações, histórico de decisões e geração de relatórios.
          </p>

          <div className="space-y-6">
            <div className="flex items-start space-x-4">
              <div className="bg-white bg-opacity-20 rounded-full p-2 flex-shrink-0">
                <span className="text-white font-bold">1</span>
              </div>
              <div>
                <h3 className="font-semibold mb-1">
                  Cadastre itens com informações detalhadas e níveis de criticidade
                </h3>
              </div>
            </div>

            <div className="flex items-start space-x-4">
              <div className="bg-white bg-opacity-20 rounded-full p-2 flex-shrink-0">
                <span className="text-white font-bold">2</span>
              </div>
              <div>
                <h3 className="font-semibold mb-1">
                  Crie recomendações para reposição, ajuste ou classificação de obsoletos
                </h3>
              </div>
            </div>

            <div className="flex items-start space-x-4">
              <div className="bg-white bg-opacity-20 rounded-full p-2 flex-shrink-0">
                <span className="text-white font-bold">3</span>
              </div>
              <div>
                <h3 className="font-semibold mb-1">
                  Aprove ou rejeite solicitações com comentários e assinatura digital
                </h3>
              </div>
            </div>

            <div className="flex items-start space-x-4">
              <div className="bg-white bg-opacity-20 rounded-full p-2 flex-shrink-0">
                <span className="text-white font-bold">4</span>
              </div>
              <div>
                <h3 className="font-semibold mb-1">
                  Gere relatórios detalhados em PDF para documentação e auditoria
                </h3>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}