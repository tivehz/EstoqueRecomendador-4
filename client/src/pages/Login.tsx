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
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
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
        body: JSON.stringify({ username, password }),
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

  const handleDemoLogin = (role: "solicitante" | "gestor") => {
    setUsername(role);
    setPassword("senha123");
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
              <div className="flex space-x-2 mb-6">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => handleDemoLogin("solicitante")}
                >
                  Login Demo
                </Button>
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => handleDemoLogin("gestor")}
                >
                  Trocar Empresa
                </Button>
              </div>

              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nome de Usuário
                  </label>
                  <Input
                    type="text"
                    placeholder="nomeusuario"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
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
                    required
                  />
                </div>

                <Button
                  type="submit"
                  className="w-full bg-blue-600 hover:bg-blue-700"
                  disabled={isLoading}
                >
                  {isLoading ? "Entrando..." : "Entrar"}
                </Button>
              </form>

              <div className="mt-6 text-sm text-gray-600">
                <p className="font-medium mb-2">Usuários de demonstração por base de dados:</p>
                <div className="space-y-1 text-xs">
                  <p><strong>EMPRESA1:</strong> solicitante / senha123</p>
                  <p><strong>EMPRESA2:</strong> solicitante_brasaen / senha123</p>
                  <p><strong>EMPRESA3:</strong> solicitante_tech / senha123</p>
                  <p><strong>EMPRESA4:</strong> solicitante_eco / senha123</p>
                </div>
                <p className="text-blue-600 mt-2 cursor-pointer hover:underline">
                  Opções de verificação
                </p>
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