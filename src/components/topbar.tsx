"use client";

import React from "react";
import { Bell, Search, Menu } from "lucide-react";
import { useSession } from "next-auth/react";
import { useMaintenance } from "@/lib/store";

interface TopbarProps {
  title: string;
  subtitle?: string;
  onMenuClick?: () => void;
}

const SECTION_META: Record<string, { title: string; subtitle: string }> = {
  // Inventory Module
  inventory: { title: "Data Barang", subtitle: "Kelola inventaris suku cadang dan part" },
  transactions: { title: "Transaksi", subtitle: "Pencatatan barang masuk dan keluar" },
  machines: { title: "Mesin", subtitle: "Manajemen mesin produksi dan spare parts" },
  // Maintenance Module
  dashboard: { title: "Dashboard", subtitle: "Ringkasan performa sistem pemeliharaan" },
  kanban: { title: "Work Orders", subtitle: "Manajemen dan pemantauan perintah kerja" },
  pm: { title: "Preventive Maintenance", subtitle: "Jadwal dan template PM aset" },
  analytics: { title: "Analitik & Laporan", subtitle: "Data performa, MTTR, dan SLA" },
  workload: { title: "Beban Teknisi", subtitle: "Distribusi dan kapasitas tim lapangan" },
  technicians: { title: "Tim Teknisi", subtitle: "Manajemen profil dan ketersediaan teknisi" },
  reports: { title: "Laporan Saya", subtitle: "Riwayat permintaan perbaikan" },
  tasks: { title: "Tugas Saya", subtitle: "Work order dan PM yang ditugaskan" },
  settings: { title: "Pengaturan", subtitle: "Konfigurasi sistem dan akun" },
};

export function Topbar({ title, subtitle, onMenuClick }: TopbarProps) {
  const { data: session } = useSession();
  const { workOrders } = useMaintenance();

  // Count pending items needing attention
  const pendingCount = workOrders.filter(
    (wo) => wo.status === "SUBMITTED" || wo.status === "PENDING_CHECK"
  ).length;

  return (
    <header className="h-[56px] px-4 md:px-6 flex items-center justify-between border-b border-card-border bg-background/80 backdrop-blur-sm sticky top-0 z-30 shrink-0">
      {/* Mobile Menu Button & Page Title */}
      <div className="flex items-center gap-3">
        {onMenuClick && (
          <button 
            onClick={onMenuClick}
            className="p-2 -ml-2 rounded-lg text-v-body hover:bg-muted-bg hover:text-foreground transition-colors cursor-pointer lg:hidden"
            title="Menu Utama"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}
        <div className="flex flex-col justify-center">
          <h1 className="text-base font-bold text-foreground leading-tight">{title}</h1>
          {subtitle && (
            <p className="text-[11px] text-v-body leading-none mt-0.5">{subtitle}</p>
          )}
        </div>
      </div>

      {/* Right Actions */}
      <div className="flex items-center gap-2">
        {/* Search */}
        <button className="p-2 rounded-lg text-v-body hover:bg-muted-bg hover:text-foreground transition-colors cursor-pointer" title="Cari">
          <Search className="w-4 h-4" />
        </button>

        {/* Notifications */}
        <button
          className="relative p-2 rounded-lg text-v-body hover:bg-muted-bg hover:text-foreground transition-colors cursor-pointer"
          title="Notifikasi"
        >
          <Bell className="w-4 h-4" />
          {pendingCount > 0 && (
            <span className="absolute top-1 right-1 w-2 h-2 bg-v-red rounded-full" />
          )}
        </button>

        {/* Divider */}
        <div className="w-px h-5 bg-card-border mx-1" />

        {/* Date */}
        <span className="text-[11px] text-v-body font-mono hidden sm:block">
          {new Date().toLocaleDateString("id-ID", {
            weekday: "short",
            day: "numeric",
            month: "short",
            year: "numeric",
          })}
        </span>
      </div>
    </header>
  );
}

export { SECTION_META };
