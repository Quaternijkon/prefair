import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { Router } from "../../app/router";

export function AppShell() {
  return (
    <div className="h-screen flex bg-md-surface overflow-hidden">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Header />
        <main className="flex-1 overflow-auto p-6">
          <Router />
        </main>
      </div>
    </div>
  );
}
