import { Link, useLocation } from "wouter";
import { Bell, User, LogOut } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import logoPath from "@assets/thumbnail_image001_1754110910229.png";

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
    <div className="min-h-screen bg-gray-50">
      {/* Navigation Header */}
      <nav className="bg-stock-blue shadow-sm">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 justify-between">
            <div className="flex items-center">
              <div className="flex-shrink-0 flex items-center">
                <img 
                  src={logoPath} 
                  alt="ITF Chemical" 
                  className="h-10 w-auto mr-3 bg-white p-1 rounded"
                />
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
                  href="/email-settings"
                  className={`px-3 py-2 text-sm font-medium transition-colors ${
                    isActive("/email-settings") ? "text-white" : "text-white/80 hover:text-white"
                  }`}
                >
                  Email
                </Link>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-white/80 text-sm">{user?.name || 'Usuário'}</span>
              <div className="flex items-center space-x-2">
                <button className="text-white/80 hover:text-white transition-colors">
                  <Bell size={20} />
                </button>
                <button className="text-white/80 hover:text-white transition-colors">
                  <User size={20} />
                </button>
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
      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
    </div>
  );
}
