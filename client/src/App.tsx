import { lazy, Suspense } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { Route, Switch } from "wouter";
import { queryClient } from "./lib/queryClient";
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "@/components/ThemeProvider";
import { AccessibilityProvider } from "@/contexts/AccessibilityContext";
import AccessibilityPanel from "@/components/AccessibilityPanel";
import Home from "@/pages/Home";
import NotFound from "@/pages/not-found";

// Everything but the homepage is split out so visitors don't download admin/three.js code.
const AdminLogin = lazy(() => import("@/pages/AdminLogin"));
const AdminDashboard = lazy(() => import("@/pages/AdminDashboard"));
const Learn = lazy(() => import("@/pages/Learn"));
const Prompts = lazy(() => import("@/pages/Prompts"));
const Desk = lazy(() => import("@/pages/Desk"));

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AccessibilityProvider>
          <Suspense fallback={<div className="route-fallback" />}>
            <Switch>
              <Route path="/maglogin">
                <AdminLogin />
              </Route>
              <Route path="/admin">
                <AdminDashboard />
              </Route>
              <Route path="/learn">
                <Learn />
              </Route>
              <Route path="/prompts">
                <Prompts />
              </Route>
              <Route path="/desk">
                <Desk />
              </Route>
              <Route path="/">
                <Home />
              </Route>
              <Route>
                <NotFound />
              </Route>
            </Switch>
          </Suspense>
          <AccessibilityPanel />
          <Toaster />
        </AccessibilityProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
