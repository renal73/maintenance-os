"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CategoriesManager } from "@/components/admin/categories-manager";
import { PurposesManager } from "@/components/admin/purposes-manager";
import { CsvImport } from "@/components/admin/csv-import";
import { DatabaseManager } from "@/components/admin/database-manager";
import { UsersManager } from "@/components/admin/users-manager";

type TabKey = "categories" | "purposes" | "import" | "database" | "users";

const TABS: { key: TabKey; label: string; icon: string }[] = [
  { key: "categories", label: "Kategori", icon: "📁" },
  { key: "purposes", label: "Tujuan Penggunaan", icon: "🎯" },
  { key: "import", label: "Import CSV", icon: "📤" },
  { key: "database", label: "Database", icon: "🗄️" },
  { key: "users", label: "Manajemen User", icon: "👥" },
];

export default function AdminPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabKey>("categories");

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    }
  }, [status, router]);

  if (status === "loading") {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-v-red"></div>
      </div>
    );
  }

  if (!session?.user || session.user.role !== "ADMIN") {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-center">
        <div className="text-6xl mb-4">🚫</div>
        <h2 className="text-xl font-semibold text-foreground mb-2">Akses Ditolak</h2>
        <p className="text-v-body">Halaman ini hanya untuk Administrator.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-card-bg border border-card-border rounded-xl p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">⚙️ Panel Administrator</h1>
            <p className="text-v-body mt-1">Kelola kategori, tujuan, data, dan pengguna sistem</p>
          </div>
          <div className="text-right">
            <p className="text-sm text-v-body">Logged in as</p>
            <p className="font-medium text-foreground">{session.user.name}</p>
            <span className="text-xs px-2 py-0.5 bg-purple-500/20 text-purple-400 rounded">Admin</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-card-bg border border-card-border rounded-xl overflow-hidden">
        <div className="flex overflow-x-auto border-b border-card-border">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`px-6 py-4 text-sm font-medium whitespace-nowrap transition-colors ${
                activeTab === tab.key
                  ? "text-v-red border-b-2 border-v-red bg-v-red/5"
                  : "text-v-body hover:text-foreground hover:bg-muted-bg"
              }`}
            >
              {tab.icon} {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="p-6">
          {activeTab === "categories" && <CategoriesManager />}
          {activeTab === "purposes" && <PurposesManager />}
          {activeTab === "import" && <CsvImport />}
          {activeTab === "database" && <DatabaseManager />}
          {activeTab === "users" && <UsersManager />}
        </div>
      </div>
    </div>
  );
}
