import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Layout from "@/components/Layout";
import Dashboard from "@/pages/Dashboard";
import Items from "@/pages/Items";
import Recommendations from "@/pages/Recommendations";
import CreateItem from "@/pages/CreateItem";
import BulkCreateItems from "@/pages/BulkCreateItems";
import BulkImportErp from "@/pages/BulkImportErp";
import CreateRecommendation from "@/pages/CreateRecommendation";
import EditItem from "@/pages/EditItem";
import EditItemCode from "@/pages/EditItemCode";
import EmailSettings from "@/pages/EmailSettings";
import EmailTest from "@/pages/EmailTest";
import Login from "@/pages/Login";
import Profile from "@/pages/Profile";
import LicenseStatus from "./pages/LicenseStatus";
import NotFound from "./pages/not-found";
import { useAuth } from "@/hooks/useAuth";

function Router() {
  const { isAuthenticated, isLoading, login } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p>Carregando...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Login onLogin={login} />;
  }

  return (
    <Layout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/dashboard" component={Dashboard} />
        <Route path="/items" component={Items} />
        <Route path="/recommendations" component={Recommendations} />
        <Route path="/create-item" component={CreateItem} />
        <Route path="/bulk-create-items" component={BulkCreateItems} />
        <Route path="/bulk-import-erp" component={BulkImportErp} />
        <Route path="/create-recommendation" component={CreateRecommendation} />
        <Route path="/edit-item/:itemId">
          {(params) => <EditItem itemId={params.itemId} />}
        </Route>
        <Route path="/edit-item-code/:itemId">
          {(params) => <EditItemCode itemId={params.itemId} />}
        </Route>
        <Route path="/email-settings" component={EmailSettings} />
        <Route path="/email-test" component={EmailTest} />
        <Route path="/profile" component={Profile} />
        <Route path="/license" component={LicenseStatus} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;