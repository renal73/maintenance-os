"use client";

import React, { useState } from "react";
import { useTheme } from "next-themes";
import { useSession, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useMaintenance } from "@/lib/store";
import { SpeechmarkLogo } from "./speechmark-logo";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  ClipboardList,
  Wrench,
  BarChart3,
  Calendar,
  Users,
  Settings,
  Sun,
  Moon,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Shield,
  User,
  RotateCcw,
  Activity,
  FileText,
  CheckSquare,
  Package,
  ArrowLeftRight,
  Cog,
  LayoutGrid,
} from "lucide-react";

interface NavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  badge?: number | string;
  roles: ("ADMIN" | "TECHNICIAN" | "USER")[];
  section?: "maintenance" | "inventory";
}

// Section Header component
const SectionHeader = ({ title, icon }: { title: string; icon: React.ReactNode }) => (
  <div className="px-3 py-2 flex items-center gap-2 text-[10px] uppercase tracking-wider font-bold text-v-body/60">
    <span className="shrink-0">{icon}</span>
    <span>{title}</span>
  </div>
);

const NAV_ITEMS: NavItem[] = [
  // === MAINTENANCE SECTION ===
  {
    id: "section-header-maint",
    label: "MAINTENANCE OS",
    icon: <LayoutGrid className="w-3.5 h-3.5" />,
    roles: ["ADMIN", "TECHNICIAN", "USER"],
    section: "maintenance",
  },
  {
    id: "dashboard",
    label: "Dashboard",
    icon: <LayoutDashboard className="w-5 h-5" />,
    roles: ["ADMIN", "TECHNICIAN", "USER"],
    section: "maintenance",
  },
  {
    id: "kanban",
    label: "Work Orders",
    icon: <ClipboardList className="w-5 h-5" />,
    roles: ["ADMIN", "TECHNICIAN", "USER"],
    section: "maintenance",
  },
  {
    id: "pm",
    label: "Preventive Maintenance",
    icon: <Calendar className="w-5 h-5" />,
    roles: ["ADMIN", "TECHNICIAN"],
    section: "maintenance",
  },
  {
    id: "analytics",
    label: "Analitik & Laporan",
    icon: <BarChart3 className="w-5 h-5" />,
    roles: ["ADMIN"],
    section: "maintenance",
  },
  {
    id: "workload",
    label: "Beban Teknisi",
    icon: <Activity className="w-5 h-5" />,
    roles: ["ADMIN"],
    section: "maintenance",
  },
  {
    id: "technicians",
    label: "Tim Teknisi",
    icon: <Users className="w-5 h-5" />,
    roles: ["ADMIN"],
    section: "maintenance",
  },
  {
    id: "reports",
    label: "Laporan Saya",
    icon: <FileText className="w-5 h-5" />,
    roles: ["USER"],
    section: "maintenance",
  },
  {
    id: "tasks",
    label: "Tugas Saya",
    icon: <CheckSquare className="w-5 h-5" />,
    roles: ["TECHNICIAN"],
    section: "maintenance",
  },
  // === DIVIDER ===
  { id: "divider-inv", label: "---", icon: <div className="w-full h-px bg-card-border" />, roles: ["ADMIN", "TECHNICIAN", "USER"], section: "inventory" },
  // === INVENTORY SECTION ===
  {
    id: "section-header-inv",
    label: "INVENTORY SYSTEM",
    icon: <Package className="w-3.5 h-3.5" />,
    roles: ["ADMIN", "TECHNICIAN", "USER"],
    section: "inventory",
  },
  {
    id: "inv-dashboard",
    label: "Dashboard",
    icon: <LayoutDashboard className="w-5 h-5" />,
    roles: ["ADMIN", "TECHNICIAN", "USER"],
    section: "inventory",
  },
  {
    id: "inventory",
    label: "Data Barang",
    icon: <Package className="w-5 h-5" />,
    roles: ["ADMIN", "TECHNICIAN", "USER"],
    section: "inventory",
  },
  {
    id: "transactions",
    label: "Transaksi",
    icon: <ArrowLeftRight className="w-5 h-5" />,
    roles: ["ADMIN", "TECHNICIAN", "USER"],
    section: "inventory",
  },
  {
    id: "machines",
    label: "Mesin",
    icon: <Cog className="w-5 h-5" />,
    roles: ["ADMIN", "TECHNICIAN", "USER"],
    section: "inventory",
  },
  // === SETTINGS (Bottom) ===
  {
    id: "settings",
    label: "Pengaturan",
    icon: <Settings className="w-5 h-5" />,
    roles: ["ADMIN"],
    section: "maintenance",
  },
];

interface SidebarProps {
  activeSection: string;
  onNavigate: (section: string) => void;
  isMobileOpen?: boolean;
  onClose?: () => void;
}

export function Sidebar({ activeSection, onNavigate, isMobileOpen, onClose }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const { theme, setTheme } = useTheme();
  const { data: session } = useSession();
  const router = useRouter();
  const { role, resetAllData } = useMaintenance();

  const userRole = (session?.user?.role as "ADMIN" | "TECHNICIAN" | "USER") || role;
  const filteredNav = NAV_ITEMS.filter((item) => item.roles.includes(userRole));

  // Separate navigation items from bottom settings
  const bottomItems = filteredNav.filter((item) => item.id === "settings");
  const mainNavItems = filteredNav.filter((item) => item.id !== "settings");

  const handleSignOut = () => {
    signOut({ callbackUrl: "/login" });
  };

  const handleReset = () => {
    if (confirm("Reset semua data ke kondisi awal?")) {
      resetAllData();
      window.location.reload();
    }
  };

  const roleLabel = {
    ADMIN: { label: "Administrator", icon: <Shield className="w-3.5 h-3.5" />, color: "text-v-red" },
    TECHNICIAN: { label: "Teknisi", icon: <Wrench className="w-3.5 h-3.5" />, color: "text-amber-400" },
    USER: { label: "Operator / Pemohon", icon: <User className="w-3.5 h-3.5" />, color: "text-blue-400" },
  };

  const currentRole = roleLabel[userRole] || roleLabel.USER;
  const userName = session?.user?.name || "Guest User";
  const userDept = (session?.user as any)?.department || "Maintenance Dept.";
  const avatarInitial = userName.charAt(0).toUpperCase();

  return (
    <>
      {/* Mobile Backdrop */}
      {isMobileOpen && (
        <div 
          className="fixed inset-0 bg-black/60 z-45 lg:hidden"
          onClick={onClose}
        />
      )}

      <motion.aside
        animate={{ width: collapsed ? 72 : 260 }}
        transition={{ duration: 0.25, ease: "easeInOut" }}
        className={`fixed lg:relative inset-y-0 left-0 flex flex-col h-full bg-card-bg border-r border-card-border z-50 lg:z-40 shrink-0 overflow-hidden transition-transform duration-300 lg:transition-none ${
          isMobileOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full lg:translate-x-0"
        }`}
        style={{ minHeight: "100vh" }}
      >
      {/* Top brand area */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-card-border min-h-[68px]">
        <SpeechmarkLogo className="w-8 h-8 shrink-0" />
        <AnimatePresence initial={false}>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.18 }}
              className="flex flex-col overflow-hidden"
            >
              <span className="font-extrabold text-base tracking-tighter uppercase text-foreground leading-none whitespace-nowrap">
                MAINTENANCE<span className="text-v-red">OS</span>
              </span>
              <span className="text-[9px] tracking-wider text-v-body uppercase font-semibold mt-0.5 leading-none whitespace-nowrap">
                Dari Laporan Ke Solusi
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Collapse toggle */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute -right-3.5 top-[52px] z-50 w-7 h-7 rounded-full bg-card-bg border border-card-border flex items-center justify-center text-v-body hover:text-v-red hover:border-v-red transition-colors duration-150 cursor-pointer shadow-sm hidden lg:flex"
        title={collapsed ? "Perluas Sidebar" : "Ciutkan Sidebar"}
      >
        {collapsed ? (
          <ChevronRight className="w-3.5 h-3.5" />
        ) : (
          <ChevronLeft className="w-3.5 h-3.5" />
        )}
      </button>

      {/* Navigation items */}
      <nav className="flex-1 px-2 py-3 space-y-0.5 overflow-y-auto">
        {mainNavItems.map((item) => {
          // Handle divider
          if (item.id.startsWith("divider-")) {
            return (
              <div key={item.id} className="my-2 mx-3">
                <div className="border-t border-card-border" />
              </div>
            );
          }

          // Handle section headers
          if (item.id.startsWith("section-header-")) {
            return (
              <div key={item.id} className="px-3 py-2 mt-1">
                <AnimatePresence initial={false}>
                  {!collapsed && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="flex items-center gap-2 text-[10px] uppercase tracking-wider font-bold text-v-body/50"
                    >
                      <span className="shrink-0">{item.icon}</span>
                      <span>{item.label}</span>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          }

          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                onNavigate(item.id);
                if (onClose) onClose();
              }}
              title={collapsed ? item.label : undefined}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 cursor-pointer group relative ${
                isActive
                  ? "bg-v-red text-white shadow-sm"
                  : "text-v-body hover:bg-muted-bg hover:text-foreground"
              }`}
            >
              {/* Active indicator bar */}
              {isActive && (
                <span className="absolute left-0 top-1.5 bottom-1.5 w-0.5 bg-white/40 rounded-r-full" />
              )}

              <span className="shrink-0">{item.icon}</span>

              <AnimatePresence initial={false}>
                {!collapsed && (
                  <motion.span
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -8 }}
                    transition={{ duration: 0.15 }}
                    className="truncate whitespace-nowrap"
                  >
                    {item.label}
                  </motion.span>
                )}
              </AnimatePresence>

              {!collapsed && item.badge && (
                <span className="ml-auto shrink-0 bg-v-red text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full leading-none">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom utility actions */}
      <div className="px-2 pb-3 space-y-0.5 border-t border-card-border pt-3">
        {/* Theme Toggle */}
        <button
          onClick={() => {
            setTheme(theme === "dark" ? "light" : "dark");
            if (onClose) onClose();
          }}
          title={collapsed ? "Ganti Tema" : undefined}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-v-body hover:bg-muted-bg hover:text-foreground transition-all duration-150 cursor-pointer"
        >
          <span className="shrink-0">
            {theme === "dark" ? (
              <Sun className="w-5 h-5 text-amber-400" />
            ) : (
              <Moon className="w-5 h-5 text-slate-400" />
            )}
          </span>
          <AnimatePresence initial={false}>
            {!collapsed && (
              <motion.span
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                transition={{ duration: 0.15 }}
                className="truncate whitespace-nowrap"
              >
                {theme === "dark" ? "Mode Terang" : "Mode Gelap"}
              </motion.span>
            )}
          </AnimatePresence>
        </button>

        {/* Reset Data */}
        <button
          onClick={() => {
            handleReset();
            if (onClose) onClose();
          }}
          title={collapsed ? "Reset Data" : undefined}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-v-body hover:bg-muted-bg hover:text-amber-500 transition-all duration-150 cursor-pointer"
        >
          <span className="shrink-0">
            <RotateCcw className="w-5 h-5" />
          </span>
          <AnimatePresence initial={false}>
            {!collapsed && (
              <motion.span
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                transition={{ duration: 0.15 }}
                className="truncate whitespace-nowrap"
              >
                Reset Data
              </motion.span>
            )}
          </AnimatePresence>
        </button>

        {/* Panel Admin - Navigate to /admin */}
        {userRole === "ADMIN" && (
          <button
            onClick={() => {
              router.push("/admin");
              if (onClose) onClose();
            }}
            title={collapsed ? "Panel Admin" : undefined}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 cursor-pointer ${
              activeSection === "admin"
                ? "bg-v-red text-white shadow-sm"
                : "text-v-body hover:bg-muted-bg hover:text-foreground"
            }`}
          >
            <span className="shrink-0">{<Settings className="w-5 h-5" />}</span>
            <AnimatePresence initial={false}>
              {!collapsed && (
                <motion.span
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -8 }}
                  transition={{ duration: 0.15 }}
                  className="truncate whitespace-nowrap"
                >
                  Panel Admin
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        )}

        {/* Settings - Bottom of sidebar */}
        {bottomItems.map((item) => {
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                onNavigate(item.id);
                if (onClose) onClose();
              }}
              title={collapsed ? item.label : undefined}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 cursor-pointer ${
                isActive
                  ? "bg-v-red text-white shadow-sm"
                  : "text-v-body hover:bg-muted-bg hover:text-foreground"
              }`}
            >
              <span className="shrink-0">{item.icon}</span>
              <AnimatePresence initial={false}>
                {!collapsed && (
                  <motion.span
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -8 }}
                    transition={{ duration: 0.15 }}
                    className="truncate whitespace-nowrap"
                  >
                    {item.label}
                  </motion.span>
                )}
              </AnimatePresence>
            </button>
          );
        })}

        {/* Sign Out */}
        <button
          onClick={() => {
            handleSignOut();
            if (onClose) onClose();
          }}
          title={collapsed ? "Keluar" : undefined}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-v-body hover:bg-red-500/10 hover:text-red-500 transition-all duration-150 cursor-pointer"
        >
          <span className="shrink-0">
            <LogOut className="w-5 h-5" />
          </span>
          <AnimatePresence initial={false}>
            {!collapsed && (
              <motion.span
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                transition={{ duration: 0.15 }}
                className="truncate whitespace-nowrap"
              >
                Keluar
              </motion.span>
            )}
          </AnimatePresence>
        </button>
      </div>

      {/* User Profile Card at bottom */}
      <div className="mx-2 mb-3 p-3 rounded-xl bg-muted-bg border border-card-border">
        <div className="flex items-center gap-3 min-w-0">
          {/* Avatar */}
          {session?.user?.image ? (
            <img
              src={session.user.image}
              alt={userName}
              className="w-8 h-8 rounded-full border border-card-border shrink-0 object-cover"
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-v-red flex items-center justify-center text-xs font-bold text-white shrink-0">
              {avatarInitial}
            </div>
          )}

          <AnimatePresence initial={false}>
            {!collapsed && (
              <motion.div
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                transition={{ duration: 0.15 }}
                className="flex flex-col min-w-0 overflow-hidden"
              >
                <span className="text-xs font-bold text-foreground truncate">{userName}</span>
                <div className={`flex items-center gap-1 text-[10px] font-semibold mt-0.5 ${currentRole.color}`}>
                  {currentRole.icon}
                  <span className="truncate">{currentRole.label}</span>
                </div>
                <span className="text-[9px] text-v-body truncate">{userDept}</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
      </motion.aside>
    </>
  );
}
