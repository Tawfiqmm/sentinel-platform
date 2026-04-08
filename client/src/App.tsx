import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import Admin from "./pages/Admin";
import Landing from "./pages/Landing";
import Preferences from "./pages/Preferences";
import { useAuth } from "./_core/hooks/useAuth";

// ─── Smart root route: Landing for guests, Dashboard for authenticated users ──
function RootRoute() {
  const { isAuthenticated, loading } = useAuth();

  // While auth state is loading, show the landing page (avoids flash of dashboard)
  if (loading || !isAuthenticated) {
    return <Landing />;
  }

  return <Home />;
}

function Router() {
  return (
    <Switch>
      <Route path={"/"} component={RootRoute} />
      <Route path={"/dashboard"} component={Home} />
      <Route path={"/admin"} component={Admin} />
      <Route path={"/preferences"} component={Preferences} />
      <Route path={"/404"} component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="dark">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
