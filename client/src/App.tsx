import { lazy, Suspense } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { Route, Switch } from "wouter";
import { queryClient } from "./lib/queryClient";
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "@/components/ThemeProvider";
import Home from "@/pages/Home";
import NotFound from "@/pages/not-found";
import CommandPalette from "@/components/CommandPalette";

// Everything but the homepage is split out so visitors don't download admin/three.js code.
const AdminLogin = lazy(() => import("@/pages/AdminLogin"));
const AdminDashboard = lazy(() => import("@/pages/AdminDashboard"));
const Learn = lazy(() => import("@/pages/Learn"));
const Prompts = lazy(() => import("@/pages/Prompts"));
const Desk = lazy(() => import("@/pages/Desk"));
const Hub = lazy(() => import("@/pages/Hub"));
const Stack = lazy(() => import("@/pages/Stack"));

/** /trending is the Playbook's trending view. */
function TrendingRedirect() {
  window.history.replaceState(null, "", "/learn#trending");
  return <Learn />;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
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
            <Route path="/trending">
              <TrendingRedirect />
            </Route>
            <Route path="/prompts">
              <Prompts />
            </Route>
            <Route path="/stack">
              <Stack />
            </Route>
            <Route path="/hub">
              <Hub />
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
        <CommandPalette />
        <Toaster />
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
