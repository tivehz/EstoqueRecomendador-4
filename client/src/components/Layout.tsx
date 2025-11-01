import { Link, useLocation } from "wouter";
import { Bell, User, LogOut, Shield } from "lucide-react"; // Import Shield
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const [location] = useLocation();
  const { user, logout } = useAuth();

  const isActive = (path: string) => {
    if (path === "/" && (location === "/" || location === "/dashboard")) {
      return true;
    }
    return location.startsWith(path) && path !== "/";
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Navigation Header */}
      <nav className="bg-stock-blue shadow-sm">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 justify-between">
            <div className="flex items-center">
              <div className="flex-shrink-0 flex items-center">
                <div className="bg-white px-3 py-2 rounded mr-3">
                  <span className="text-gray-600 text-xs font-medium">(LOGO AQUI)</span>
                </div>
                <span className="text-white text-xl font-bold">TheStock</span>
              </div>
              <div className="hidden md:ml-10 md:flex md:space-x-8">
                <Link
                  href="/"
                  className={`px-3 py-2 text-sm font-medium transition-colors ${
                    isActive("/") ? "text-white" : "text-white/80 hover:text-white"
                  }`}
                >
                  Início
                </Link>
                <Link
                  href="/items"
                  className={`px-3 py-2 text-sm font-medium transition-colors ${
                    isActive("/items") ? "text-white" : "text-white/80 hover:text-white"
                  }`}
                >
                  Itens
                </Link>
                <Link
                  href="/recommendations"
                  className={`px-3 py-2 text-sm font-medium transition-colors ${
                    isActive("/recommendations") ? "text-white" : "text-white/80 hover:text-white"
                  }`}
                >
                  Recomendações
                </Link>
                <Link
                  href="/email-test"
                  className={`px-3 py-2 text-sm font-medium transition-colors ${
                    isActive("/email-test") ? "text-white" : "text-white/80 hover:text-white"
                  }`}
                >
                  Teste Email
                </Link>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-white/80 text-sm">{user?.name || 'Usuário'}</span>
              <div className="flex items-center space-x-2">
                <button className="text-white/80 hover:text-white transition-colors">
                  <Bell size={20} />
                </button>
                <Link
                  href="/profile"
                  className="text-white/80 hover:text-white transition-colors"
                  title="Meu Perfil"
                >
                  <User size={20} />
                </Link>
                {user?.role === "gestor" && (
                  <Link
                    href="/license"
                    className={`px-3 py-2 text-sm font-medium transition-colors ${
                      isActive("/license") ? "text-white" : "text-white/80 hover:text-white"
                    }`}
                    title="Status da Licença"
                  >
                    <Shield size={20} />
                  </Link>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    logout();
                    window.location.reload();
                  }}
                  className="text-white/80 hover:text-white hover:bg-white/10"
                  title="Sair"
                >
                  <LogOut size={16} className="mr-1" />
                  Sair
                </Button>
              </div>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 py-4">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-center text-sm text-gray-600 select-none pointer-events-none">
            Criado e Desenvolvido por Steven Robert
          </p>
        </div>
      </footer>
    </div>
  );
}