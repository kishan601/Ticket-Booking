import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/lib/auth-context";
import { Layout } from "@/components/Layout";
import RoleSelect from "@/pages/RoleSelect";
import Home from "@/pages/Home";
import Admin from "@/pages/Admin";
import Booking from "@/pages/Booking";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function AppRoutes() {
  const { role, isAdmin } = useAuth();

  // No role selected yet — show the role selection screen (fullscreen, no layout)
  if (!role) {
    return <RoleSelect />;
  }

  // Admin experience: only the admin dashboard is accessible
  if (isAdmin) {
    return (
      <Layout>
        <Switch>
          <Route path="/admin" component={Admin} />
          {/* Redirect everything else to /admin for admins */}
          <Route>
            <Redirect to="/admin" />
          </Route>
        </Switch>
      </Layout>
    );
  }

  // User experience: browse shows and book
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/booking/:id" component={Booking} />
        {/* Redirect /admin to / for non-admins */}
        <Route path="/admin">
          <Redirect to="/" />
        </Route>
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <AppRoutes />
          </WouterRouter>
          <Toaster />
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
