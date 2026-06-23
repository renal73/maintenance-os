"use client";

import React, { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { MaintenanceProvider, useMaintenance } from "@/lib/store";
import { Sidebar } from "@/components/sidebar";
import { Topbar, SECTION_META } from "@/components/topbar";
import { AdminDashboard } from "@/components/dashboards/admin-dashboard";
import { TechnicianDashboard } from "@/components/dashboards/technician-dashboard";
import { UserDashboard } from "@/components/dashboards/user-dashboard";
import { GridBackground } from "@/components/animations/grid-background";
import { Loader2 } from "lucide-react";

// Inventory pages
import InventoryPage from "./inventory/page";
import TransactionsPage from "./transactions/page";
import MachinesPage from "./machines/page";
import { InventoryDashboard } from "@/components/inventory-dashboard";

// Default sections per role
const DEFAULT_SECTION: Record<string, string> = {
  ADMIN: "dashboard",
  TECHNICIAN: "dashboard",
  USER: "dashboard",
};

// Extended section meta for inventory
const INVENTORY_SECTION_META: Record<string, { title: string; subtitle: string }> = {
  "inv-dashboard": { title: "Dashboard Inventory", subtitle: "Monitoring inventaris suku cadang" },
  "inventory": { title: "Data Barang", subtitle: "Kelola suku cadang dan spare parts" },
  "transactions": { title: "Transaksi", subtitle: "Barang masuk dan keluar" },
  "machines": { title: "Mesin", subtitle: "Manajemen mesin produksi" },
};

function MainAppContent() {
  const { role } = useMaintenance();
  const [activeSection, setActiveSection] = useState(DEFAULT_SECTION[role] || "dashboard");
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Reset active section when role changes (simulator)
  useEffect(() => {
    setActiveSection(DEFAULT_SECTION[role] || "dashboard");
  }, [role]);

  // Determine which meta to use
  const meta = INVENTORY_SECTION_META[activeSection] || SECTION_META[activeSection] || { title: "MaintenanceOS", subtitle: "" };

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Sidebar */}
      <Sidebar 
        activeSection={activeSection} 
        onNavigate={setActiveSection} 
        isMobileOpen={isMobileSidebarOpen}
        onClose={() => setIsMobileSidebarOpen(false)}
      />

      {/* Main content area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top bar */}
        <Topbar 
          title={meta.title} 
          subtitle={meta.subtitle} 
          onMenuClick={() => setIsMobileSidebarOpen(true)}
        />

        {/* Page content */}
        <main className="flex-1 overflow-y-auto relative">
          <GridBackground />
          <div className="relative z-10 h-full">
            {/* Inventory module sections */}
            {activeSection === "inv-dashboard" && <InventoryDashboard />}
            {activeSection === "inventory" && <InventoryPage />}
            {activeSection === "transactions" && <TransactionsPage />}
            {activeSection === "machines" && <MachinesPage />}
            
            {/* Maintenance sections */}
            {(activeSection === "dashboard" || !["inv-dashboard", "inventory", "transactions", "machines"].includes(activeSection)) && (
              <>
                {role === "ADMIN" && (
                  <AdminDashboard activeSection={activeSection} onNavigate={setActiveSection} />
                )}
                {role === "TECHNICIAN" && (
                  <TechnicianDashboard activeSection={activeSection} onNavigate={setActiveSection} />
                )}
                {role === "USER" && (
                  <UserDashboard activeSection={activeSection} onNavigate={setActiveSection} />
                )}
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

function AuthenticationGuard({ children }: { children: React.ReactNode }) {
  const { status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    }
  }, [status, router]);

  if (status === "loading") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background relative">
        <GridBackground />
        <div className="flex flex-col items-center gap-3 z-10">
          <Loader2 className="w-10 h-10 text-v-red animate-spin" />
          <span className="text-sm font-bold uppercase tracking-wider text-v-body font-mono">
            Memuat Autentikasi...
          </span>
        </div>
      </div>
    );
  }

  if (status === "unauthenticated") {
    return null;
  }

  return <>{children}</>;
}

export default function Home() {
  return (
    <AuthenticationGuard>
      <MaintenanceProvider>
        <MainAppContent />
      </MaintenanceProvider>
    </AuthenticationGuard>
  );
}
