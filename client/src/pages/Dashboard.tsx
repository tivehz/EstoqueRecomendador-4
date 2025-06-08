import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { 
  Package, 
  Clock, 
  CheckCircle, 
  AlertTriangle, 
  Plus,
  FileText,
  Eye,
  ArrowRight 
} from "lucide-react";
import { useRecommendations } from "@/hooks/useRecommendations";
import { useAuth } from "@/hooks/useAuth";

export default function Dashboard() {
  const { user } = useAuth();
  const { data: stats } = useQuery({
    queryKey: ["/api/stats"],
  });

  const { data: recommendations } = useRecommendations();
  const recentRecommendations = recommendations?.slice(0, 3) || [];

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Painel de Controle - {user?.role === "gestor" ? "Gestor" : "Solicitante"}
          </h1>
          <p className="text-gray-600">
            {user?.role === "gestor" 
              ? "Aprove recomendações e monitore o sistema de estoque"
              : "Crie recomendações e gerencie itens de estoque"
            }
          </p>
        </div>
        <div className="flex space-x-3">
          {user?.role === "solicitante" && (
            <Link href="/create-recommendation">
              <Button className="bg-stock-blue hover:bg-stock-blue-dark">
                <Plus className="mr-2 h-4 w-4" />
                Nova Recomendação
              </Button>
            </Link>
          )}
          <Link href="/create-item">
            <Button variant="outline" className="text-stock-blue border-stock-blue hover:bg-stock-blue-light">
              <Package className="mr-2 h-4 w-4" />
              Novo Item
            </Button>
          </Link>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="p-3 bg-blue-100 rounded-lg">
                <Package className="text-stock-blue h-6 w-6" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total de Itens</p>
                <p className="text-2xl font-bold text-gray-900">{stats?.totalItems || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="p-3 bg-orange-100 rounded-lg">
                <Clock className="text-warning h-6 w-6" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Recomendações Pendentes</p>
                <p className="text-2xl font-bold text-gray-900">{stats?.pendingRecommendations || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="p-3 bg-green-100 rounded-lg">
                <CheckCircle className="text-success h-6 w-6" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Recomendações Aprovadas</p>
                <p className="text-2xl font-bold text-gray-900">{stats?.approvedRecommendations || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="p-3 bg-red-100 rounded-lg">
                <AlertTriangle className="text-error h-6 w-6" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Itens de Alta Criticidade</p>
                <p className="text-2xl font-bold text-gray-900">{stats?.criticalItems || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Recommendations */}
      <Card>
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Recomendações Recentes</h2>
          <p className="text-sm text-gray-600">As últimas recomendações criadas no sistema</p>
        </div>
        <CardContent className="p-6">
          {recentRecommendations.length > 0 ? (
            <div className="space-y-4">
              {recentRecommendations.map((recommendation) => (
                <div key={recommendation.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center space-x-4">
                    <div className="p-2 bg-stock-blue-light rounded-lg">
                      <FileText className="text-stock-blue h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-medium text-gray-900">Recomendação #{recommendation.id}</h3>
                      <p className="text-sm text-gray-600">
                        Tipo: {recommendation.type === "reposicao" ? "Reposição" : recommendation.type} • {" "}
                        {recommendation.createdAt ? new Date(recommendation.createdAt).toLocaleDateString("pt-BR") : ""}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    <span className="px-3 py-1 bg-orange-100 text-orange-800 rounded-full text-sm font-medium">
                      {recommendation.status === "pending" ? "Pendente" : 
                       recommendation.status === "approved" ? "Aprovado" : "Rejeitado"}
                    </span>
                    <Link href="/recommendations">
                      <Button variant="ghost" size="sm">
                        <Eye className="h-4 w-4" />
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <FileText className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">Nenhuma recomendação</h3>
              <p className="mt-1 text-sm text-gray-500">Comece criando sua primeira recomendação.</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="hover:shadow-md transition-shadow cursor-pointer">
          <CardContent className="p-6">
            <Link href="/items">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Itens</h3>
                  <p className="text-gray-600 text-sm">Gerencie os itens cadastrados no sistema</p>
                </div>
                <Package className="text-stock-blue h-8 w-8" />
              </div>
              <div className="mt-4">
                <Button variant="ghost" className="text-stock-blue hover:text-stock-blue-dark">
                  Ver Todos os Itens <ArrowRight className="ml-1 h-4 w-4" />
                </Button>
              </div>
            </Link>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow cursor-pointer">
          <CardContent className="p-6">
            <Link href="/recommendations">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Recomendações</h3>
                  <p className="text-gray-600 text-sm">Visualize e crie novas recomendações</p>
                </div>
                <FileText className="text-stock-blue h-8 w-8" />
              </div>
              <div className="mt-4">
                <Button variant="ghost" className="text-stock-blue hover:text-stock-blue-dark">
                  Ver Todas as Recomendações <ArrowRight className="ml-1 h-4 w-4" />
                </Button>
              </div>
            </Link>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow cursor-pointer">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Relatórios</h3>
                <p className="text-gray-600 text-sm">Exporte dados para Excel (.xlsx)</p>
              </div>
              <FileText className="text-stock-blue h-8 w-8" />
            </div>
            <div className="mt-4">
              <Button variant="ghost" className="text-stock-blue hover:text-stock-blue-dark">
                Exportar Dados <ArrowRight className="ml-1 h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
