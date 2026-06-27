import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";

import { AuthProvider } from "@/lib/auth-context";
import { AuthGuard } from "@/components/auth-guard";

import Login from "@/pages/login";
import Register from "@/pages/register";
import Dashboard from "@/pages/dashboard";
import Connect from "@/pages/connect";
import Conversations from "@/pages/conversations";
import ConversationDetail from "@/pages/conversation-detail";
import AiConfig from "@/pages/ai-config";
import Knowledge from "@/pages/knowledge";
import Plans from "@/pages/plans";
import Billing from "@/pages/billing";
import Admin from "@/pages/admin";
import Blocked from "@/pages/blocked";
import Settings from "@/pages/settings";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route path="/register" component={Register} />
      
      <Route path="/blocked" component={Blocked} />
      
      {/* Protected Routes */}
      <Route path="/">
        <AuthGuard>
          <Dashboard />
        </AuthGuard>
      </Route>
      <Route path="/dashboard">
        <AuthGuard>
          <Dashboard />
        </AuthGuard>
      </Route>
      <Route path="/connect">
        <AuthGuard>
          <Connect />
        </AuthGuard>
      </Route>
      <Route path="/conversations">
        <AuthGuard>
          <Conversations />
        </AuthGuard>
      </Route>
      <Route path="/conversations/:id">
        <AuthGuard>
          <ConversationDetail />
        </AuthGuard>
      </Route>
      <Route path="/ai-config">
        <AuthGuard>
          <AiConfig />
        </AuthGuard>
      </Route>
      <Route path="/knowledge">
        <AuthGuard>
          <Knowledge />
        </AuthGuard>
      </Route>
      <Route path="/plans">
        <AuthGuard>
          <Plans />
        </AuthGuard>
      </Route>
      <Route path="/billing">
        <AuthGuard>
          <Billing />
        </AuthGuard>
      </Route>
      <Route path="/admin">
        <AuthGuard adminOnly>
          <Admin />
        </AuthGuard>
      </Route>
      <Route path="/settings">
        <AuthGuard>
          <Settings />
        </AuthGuard>
      </Route>
      
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AuthProvider>
            <Router />
          </AuthProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
