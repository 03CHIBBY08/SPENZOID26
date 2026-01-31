import { Switch, Route, Redirect, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import NotFound from "@/pages/not-found";
import Landing from "@/pages/Landing";
import Login from "@/pages/Login";
import Layout from "@/components/Layout";
import Dashboard from "@/pages/Dashboard";
import AddExpense from "@/pages/AddExpense";
import AIChat from "@/pages/AIChat";
import Learn from "@/pages/Learn";
import Reports from "@/pages/Reports";
import Onboarding from "@/pages/Onboarding";
import Questionnaire from "@/pages/Questionnaire";

function AuthenticatedRouter() {
  const [location] = useLocation();
  const { data: user, isLoading } = useQuery({
    queryKey: ['/api/auth/user'],
    enabled: true
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">Loading profile...</div>
      </div>
    );
  }

  // Check if user has completed their profile questionnaire  
  const userData = user as any;
  const profileIncomplete = !userData?.monthlyIncomeRange || !userData?.financialGoal || !userData?.riskAppetite;

  // Global route protection - enforce profile completion
  if (profileIncomplete && location !== '/questionnaire') {
    return <Redirect to="/questionnaire" />;
  }
  
  if (!profileIncomplete && location === '/questionnaire') {
    return <Redirect to="/dashboard" />;
  }

  return (
    <Layout>
      <Switch>
        <Route path="/">
          <Redirect to={profileIncomplete ? "/questionnaire" : "/dashboard"} />
        </Route>
        <Route path="/questionnaire" component={Questionnaire} />
        <Route path="/dashboard" component={Dashboard} />
        <Route path="/add-expense" component={AddExpense} />
        <Route path="/ai-chat" component={AIChat} />
        <Route path="/learn" component={Learn} />
        <Route path="/reports" component={Reports} />
        <Route path="/onboarding" component={Onboarding} />
      </Switch>
    </Layout>
  );
}

function Router() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }

  return (
    <Switch>
      <Route path="/login" component={Login} />
      {!isAuthenticated ? (
        <Route path="/" component={Landing} />
      ) : (
        <AuthenticatedRouter />
      )}
      <Route component={NotFound} />
    </Switch>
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
