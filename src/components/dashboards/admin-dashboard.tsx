"use client";

import React, { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useMaintenance, WorkOrder, User, WOPriority, WOClassification, WOStatus, PmTemplate } from "@/lib/store";
import { SpotlightCard } from "@/components/animations/spotlight-card";
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend,
  PieChart, Pie, Cell, LineChart, Line 
} from "recharts";
import { 
  Users, CheckCircle, Clock, AlertTriangle, Shield, 
  Calendar, Wrench, Download, Plus, X, UserPlus, CheckSquare 
} from "lucide-react";

import { motion, AnimatePresence } from "framer-motion";

interface AdminDashboardProps {
  activeSection: string;
  onNavigate: (section: string) => void;
}

export function AdminDashboard({ activeSection, onNavigate }: AdminDashboardProps) {
  const { data: session } = useSession();
  const userName = session?.user?.name || "Admin Supervisor";

  const { 
    workOrders, technicians, users = [], pmTemplates, pmSchedules, 
    assignWorkOrder, updateWorkOrderStatus, verifyAndCloseWorkOrder, createPmTemplate, addUser 
  } = useMaintenance();

  const [activeKanbanCol, setActiveKanbanCol] = useState<WOStatus>("SUBMITTED");

  // User Management State
  const [isAddUserOpen, setIsAddUserOpen] = useState(false);
  const [newUserName, setNewUserName] = useState("");
  const [newUserEmail, setNewUserEmail] = useState("");
  const [newUserPassword, setNewUserPassword] = useState("");
  const [newUserRole, setNewUserRole] = useState<"ADMIN" | "TECHNICIAN" | "USER">("USER");
  const [newUserDept, setNewUserDept] = useState("");
  const [userFormError, setUserFormError] = useState("");
  const [userFormSuccess, setUserFormSuccess] = useState("");

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setUserFormError("");
    setUserFormSuccess("");

    if (!newUserName.trim() || !newUserEmail.trim() || !newUserPassword.trim()) {
      setUserFormError("Harap lengkapi nama, email, dan password!");
      return;
    }

    try {
      await addUser({
        name: newUserName,
        email: newUserEmail,
        password: newUserPassword,
        role: newUserRole,
        department: newUserDept || null,
      });

      setUserFormSuccess(`Pengguna ${newUserName} berhasil ditambahkan!`);
      setNewUserName("");
      setNewUserEmail("");
      setNewUserPassword("");
      setNewUserRole("USER");
      setNewUserDept("");
      setTimeout(() => {
        setIsAddUserOpen(false);
        setUserFormSuccess("");
      }, 1500);
    } catch (err: any) {
      setUserFormError(err.message || "Gagal menambahkan pengguna.");
    }
  };
  
  // Mounted check to prevent Recharts SSR errors
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  // Modal States
  const [selectedWO, setSelectedWO] = useState<WorkOrder | null>(null);
  const [isAssignOpen, setIsAssignOpen] = useState(false);
  const [isAddPmOpen, setIsAddPmOpen] = useState(false);

  // Edit WO Form State
  const [editPriority, setEditPriority] = useState<WOPriority>("MEDIUM");
  const [editClassification, setEditClassification] = useState<WOClassification>("ELECTRIC");
  const [editTechs, setEditTechs] = useState<string[]>([]);
  const [editNotes, setEditNotes] = useState("");
  const [editStatus, setEditStatus] = useState<WOStatus>("SUBMITTED");

  // New PM Template Form State
  const [pmName, setPmName] = useState("");
  const [pmEquip, setPmEquip] = useState("");
  const [pmDesc, setPmDesc] = useState("");
  const [pmFreq, setPmFreq] = useState<"DAILY" | "WEEKLY" | "MONTHLY" | "QUARTERLY" | "YEARLY">("MONTHLY");
  const [pmClass, setPmClass] = useState<WOClassification>("ELECTRIC");
  const [pmTech, setPmTech] = useState("");
  const [pmSteps, setPmSteps] = useState<string[]>(["Pengecekan Kebersihan Aset", "Uji Operasi Standar"]);
  const [newStep, setNewStep] = useState("");

  // Populate Edit states when selecting a WO
  const handleSelectWO = (wo: WorkOrder) => {
    setSelectedWO(wo);
    setEditPriority(wo.priority);
    setEditClassification(wo.classification);
    setEditTechs(wo.assignedTo);
    setEditNotes(wo.adminNotes || "");
    setEditStatus(wo.status);
    setIsAssignOpen(true);
  };

  const handleSaveAssignment = () => {
    if (!selectedWO) return;
    
    // Call assignWorkOrder
    assignWorkOrder(selectedWO.id, editTechs, editPriority, editClassification, editNotes);
    
    // If status was changed manually
    if (editStatus !== selectedWO.status) {
      updateWorkOrderStatus(selectedWO.id, editStatus, `Status disesuaikan oleh Admin menjadi: ${editStatus}`);
    }

    setIsAssignOpen(false);
    setSelectedWO(null);
  };

  // PM Template submission
  const handleAddPmTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pmName.trim() || !pmEquip.trim() || !pmTech) {
      alert("Harap lengkapi Nama Pekerjaan, Aset, dan Teknisi!");
      return;
    }

    const stepsArray = pmSteps.map((step, idx) => ({
      id: `c-${Date.now()}-${idx}`,
      label: step,
      required: true
    }));

    createPmTemplate({
      name: pmName,
      equipmentName: pmEquip,
      description: pmDesc,
      classification: pmClass,
      frequency: pmFreq,
      estimatedDuration: 60,
      defaultTechnicianId: pmTech,
      checklistItems: stepsArray
    });

    // Reset Form
    setPmName("");
    setPmEquip("");
    setPmDesc("");
    setPmSteps(["Pengecekan Kebersihan Aset", "Uji Operasi Standar"]);
    setPmTech("");
    setIsAddPmOpen(false);
  };

  const addStepItem = () => {
    if (newStep.trim()) {
      setPmSteps([...pmSteps, newStep.trim()]);
      setNewStep("");
    }
  };

  const removeStepItem = (idx: number) => {
    setPmSteps(pmSteps.filter((_, i) => i !== idx));
  };

  // Mock CSV Data Export
  const handleExportExcel = () => {
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "No Tiket,Judul Gangguan,Lokasi,Klasifikasi,Prioritas,Status,Dilaporkan Oleh,Tanggal Masuk\n";
    
    workOrders.forEach(wo => {
      const row = [
        wo.woNumber,
        `"${wo.title.replace(/"/g, '""')}"`,
        `"${wo.location.replace(/"/g, '""')}"`,
        wo.classification,
        wo.priority,
        wo.status,
        `"${wo.requestedBy.replace(/"/g, '""')}"`,
        wo.createdAt.split("T")[0]
      ].join(",");
      csvContent += row + "\n";
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Laporan_WorkOrders_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Mock PDF Export
  const handleExportPDF = () => {
    alert("Men-generate Ringkasan Laporan Bulanan PDF...\nUnduhan akan otomatis dimulai setelah penataan layout siap.");
    // Trigger mock file download
    const blob = new Blob(["Simulasi Dokumen Laporan Bulanan MaintenanceOS\nDibuat: Juni 2026\nSLA: 96%\nMTTR Rata-rata: 52 menit\nTotal Work Orders: " + workOrders.length], { type: "application/pdf" });
    const link = document.createElement("a");
    link.href = window.URL.createObjectURL(blob);
    link.download = `Laporan_Bulanan_Maintenance_${new Date().toISOString().split("T")[0]}.pdf`;
    link.click();
  };

  // Toggle tech selection for WO assignment
  const handleToggleTech = (techId: string) => {
    if (editTechs.includes(techId)) {
      setEditTechs(editTechs.filter(id => id !== techId));
    } else {
      setEditTechs([...editTechs, techId]);
    }
  };

  // Group work orders by status for Kanban swimlanes
  const kanbanColumns: { id: WOStatus; label: string; style: string }[] = [
    { id: "SUBMITTED", label: "Laporan Masuk", style: "border-t-4 border-t-v-mute bg-v-soft/40" },
    { id: "ASSIGNED", label: "Ditugaskan", style: "border-t-4 border-t-blue-500 bg-blue-500/5" },
    { id: "IN_PROGRESS", label: "Dikerjakan", style: "border-t-4 border-t-amber-500 bg-amber-500/5" },
    { id: "ON_HOLD", label: "Ditangguhkan", style: "border-t-4 border-t-purple-500 bg-purple-500/5" },
    { id: "PENDING_CHECK", label: "Perlu Verifikasi", style: "border-t-4 border-t-cyan-500 bg-cyan-500/5" },
  ];

  // Helper colors
  const getPrioColor = (prio: WOPriority) => {
    const colors = {
      LOW: "text-emerald-500 bg-emerald-500/10",
      MEDIUM: "text-amber-500 bg-amber-500/10",
      HIGH: "text-orange-500 bg-orange-500/10",
      CRITICAL: "text-red-500 bg-red-500/10",
    };
    return colors[prio] || "text-v-body";
  };

  // Analytics Helpers (Pre-aggregated data based on active state)
  const activeWOs = workOrders.filter(w => w.status !== "CLOSED");
  const overdueCount = workOrders.filter(w => ["SUBMITTED", "ASSIGNED"].includes(w.status)).length; // Mock overdue definition
  const completionRate = Math.round((workOrders.filter(w => ["COMPLETED", "CLOSED"].includes(w.status)).length / workOrders.length) * 100) || 0;

  // Chart 1: Volume WO per Bulan (12 Months - Mock)
  const monthlyData = [
    { name: "Jul 25", volume: 42 },
    { name: "Agu 25", volume: 38 },
    { name: "Sep 25", volume: 49 },
    { name: "Okt 25", volume: 55 },
    { name: "Nov 25", volume: 62 },
    { name: "Des 25", volume: 40 },
    { name: "Jan 26", volume: 45 },
    { name: "Feb 26", volume: 51 },
    { name: "Mar 26", volume: 58 },
    { name: "Apr 26", volume: 60 },
    { name: "Mei 26", volume: 64 },
    { name: "Jun 26", volume: workOrders.length }
  ];

  // Chart 2: Distribusi Klasifikasi (Troubles)
  const electricCount = workOrders.filter(w => w.classification === "ELECTRIC").length;
  const mechanicCount = workOrders.filter(w => w.classification === "MECHANIC").length;
  const otherCount = workOrders.filter(w => w.classification === "OTHER").length;

  const classificationData = [
    { name: "Listrik (Electric)", value: electricCount, color: "#3B82F6" },
    { name: "Mekanik (Mechanic)", value: mechanicCount, color: "#F97316" },
    { name: "Lain-lain", value: otherCount, color: "#8B5CF6" }
  ];

  // Chart 3: Tren MTTR Bulanan (menit)
  const mttrData = [
    { name: "Jan", mttr: 85 },
    { name: "Feb", mttr: 78 },
    { name: "Mar", mttr: 70 },
    { name: "Apr", mttr: 62 },
    { name: "Mei", mttr: 58 },
    { name: "Jun", mttr: 48 } // MTTR targets down
  ];

  // Chart 4: Top Area (Troubles)
  const areaCounts = workOrders.reduce((acc: Record<string, number>, curr) => {
    const area = curr.location.split("-")[0].trim();
    acc[area] = (acc[area] || 0) + 1;
    return acc;
  }, {});

  const areaData = Object.entries(areaCounts)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  // Chart 5: Stacked PM vs WO
  const completionComparisonData = [
    { name: "Mar", "Tiket Perbaikan": 45, "Perawatan Preventif": 30 },
    { name: "Apr", "Tiket Perbaikan": 52, "Perawatan Preventif": 32 },
    { name: "Mei", "Tiket Perbaikan": 58, "Perawatan Preventif": 35 },
    { name: "Jun", "Tiket Perbaikan": workOrders.filter(w => w.classification !== "OTHER").length, "Perawatan Preventif": pmSchedules.length },
  ];

  return (
    <div className="w-full px-4 md:px-6 py-6">

      {/* Section: Dashboard Overview */}
      {(activeSection === "dashboard") && (
        <div className="space-y-6">
          {/* Welcome Header Caption */}
          <div className="border-l-2 border-v-red pl-4 py-1.5 mb-6">
            <h2 className="text-xl font-bold tracking-tight text-v-ink">Selamat Datang, {userName}</h2>
            <p className="text-xs text-v-body mt-1 max-w-2xl leading-relaxed">
              Pantau kinerja tim, kelola jadwal preventif, dan distribusikan tiket perbaikan secara real-time dari satu dasbor pusat.
            </p>
          </div>
          {/* Headline KPI Row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-card-bg border border-card-border p-5 rounded-card hover:border-v-red/40 transition-colors">
              <span className="text-v-body text-xs font-bold uppercase tracking-wider block mb-3">Total Tiket Aktif</span>
              <div className="flex items-end justify-between">
                <span className="text-4xl font-extrabold text-foreground">{activeWOs.length}</span>
                <span className="text-xs text-v-body bg-muted-bg px-2 py-1 rounded font-semibold">WO Aktif</span>
              </div>
            </div>
            <div className="bg-card-bg border border-card-border p-5 rounded-card hover:border-emerald-500/40 transition-colors">
              <span className="text-v-body text-xs font-bold uppercase tracking-wider block mb-3">SLA Compliance</span>
              <div className="flex items-end justify-between">
                <span className="text-4xl font-extrabold text-emerald-500">{completionRate}%</span>
                <span className="text-xs text-emerald-600 bg-emerald-500/10 px-2 py-1 rounded font-bold uppercase">Target</span>
              </div>
            </div>
            <div className="bg-card-bg border border-card-border p-5 rounded-card hover:border-blue-500/40 transition-colors">
              <span className="text-v-body text-xs font-bold uppercase tracking-wider block mb-3">MTTR Rata-rata</span>
              <div className="flex items-end justify-between">
                <span className="text-4xl font-extrabold text-foreground">52<span className="text-xl font-medium ml-1 text-v-body">min</span></span>
                <span className="text-xs text-v-body bg-muted-bg px-2 py-1 rounded font-semibold">Mean Time</span>
              </div>
            </div>
            <div className="bg-card-bg border border-card-border p-5 rounded-card hover:border-red-500/40 transition-colors">
              <span className="text-v-body text-xs font-bold uppercase tracking-wider block mb-3">Perlu Tindakan</span>
              <div className="flex items-end justify-between">
                <span className="text-4xl font-extrabold text-v-red">{overdueCount}</span>
                <span className="text-xs text-v-red bg-v-red/10 px-2 py-1 rounded font-bold uppercase">Overdue</span>
              </div>
            </div>
          </div>

          {/* Quick action shortcuts */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: "Papan Kanban", desc: "Lihat status work orders", section: "kanban", color: "text-v-red" },
              { label: "Analitik & KPI", desc: "Grafik performa & laporan", section: "analytics", color: "text-blue-500" },
              { label: "Preventive PM", desc: "Template & jadwal PM", section: "pm", color: "text-emerald-500" },
              { label: "Beban Tim", desc: "Kapasitas & distribusi teknisi", section: "workload", color: "text-amber-500" },
            ].map((item) => (
              <button
                key={item.section}
                onClick={() => onNavigate(item.section)}
                className="text-left p-4 bg-card-bg border border-card-border rounded-card hover:border-v-red/40 hover:bg-muted-bg transition-all duration-200 cursor-pointer group"
              >
                <p className={`text-sm font-bold ${item.color} mb-1`}>{item.label}</p>
                <p className="text-xs text-v-body">{item.desc}</p>
              </button>
            ))}
          </div>

          {/* Recent Work Orders summary table */}
          <div className="bg-card-bg border border-card-border rounded-card overflow-hidden">
            <div className="px-5 py-4 border-b border-card-border flex items-center justify-between">
              <h3 className="text-sm font-bold uppercase tracking-wider text-foreground">Tiket Terbaru</h3>
              <button onClick={() => onNavigate("kanban")} className="text-xs text-v-red font-bold hover:underline cursor-pointer">Lihat Semua →</button>
            </div>
            <div className="divide-y divide-card-border">
              {workOrders.slice(0, 5).map(wo => (
                <div key={wo.id} className="px-5 py-3 flex items-center gap-4 hover:bg-muted-bg transition-colors">
                  <span className="text-[10px] font-mono font-bold text-v-red w-24 shrink-0">{wo.woNumber}</span>
                  <span className="text-sm font-semibold text-foreground truncate flex-1">{wo.title}</span>
                  <span className="text-xs text-v-body hidden sm:block w-32 shrink-0 truncate">{wo.location}</span>
                  <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded shrink-0 ${getPrioColor(wo.priority)}`}>{wo.priority}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Dynamic Section Renders */}

      {/* 1. Kanban Board */}
      {activeSection === "kanban" && (
        <div className="flex flex-col gap-4 w-full">
          {/* Mobile column selection pills */}
          <div className="flex lg:hidden bg-v-soft dark:bg-card-raised p-1 rounded-pill-lg border border-v-mute/25 mb-2 overflow-x-auto w-full gap-1">
            {kanbanColumns.map(col => {
              const count = workOrders.filter(w => w.status === col.id).length;
              const isActive = activeKanbanCol === col.id;
              return (
                <button
                  key={col.id}
                  onClick={() => setActiveKanbanCol(col.id)}
                  className={`px-3 py-2 rounded-pill-lg text-[10px] font-bold uppercase tracking-wider whitespace-nowrap transition-all duration-200 cursor-pointer ${
                    isActive
                      ? "bg-v-red text-v-ondark shadow-none"
                      : "text-v-body hover:text-v-ink"
                  }`}
                >
                  {col.label.split(" ")[0]} ({count})
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 items-start w-full pb-4">
            {kanbanColumns.map(col => {
              const colWOs = workOrders.filter(w => w.status === col.id);
              return (
                <div 
                  key={col.id} 
                  className={`flex-col gap-4 p-4 rounded-card border border-card-border h-[650px] overflow-y-auto ${col.style} ${
                    activeKanbanCol === col.id ? "flex" : "hidden lg:flex"
                  }`}
                >
                  {/* Column header */}
                  <div className="flex justify-between items-center pb-2 border-b border-card-border">
                    <span className="text-xs font-bold uppercase tracking-wider text-v-ink">{col.label}</span>
                    <span className="font-mono text-xs font-bold bg-v-soft dark:bg-v-canvas/35 px-2 py-0.5 rounded text-v-body">
                      {colWOs.length}
                    </span>
                  </div>

                  {/* Cards List */}
                  <div className="flex flex-col gap-3 flex-1">
                    {colWOs.map(wo => (
                      <div
                        key={wo.id}
                        onClick={() => handleSelectWO(wo)}
                        className="bg-v-canvas p-4 rounded-card border border-card-border cursor-pointer hover:border-v-red transition-all duration-200 select-none shadow-none"
                      >
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="text-[10px] font-mono font-bold text-v-red tracking-wider leading-none">
                            {wo.woNumber}
                          </span>
                          <span className={`text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded ${getPrioColor(wo.priority)}`}>
                            {wo.priority}
                          </span>
                        </div>
                        <h4 className="text-sm font-bold text-v-ink leading-snug mb-1.5 line-clamp-2">{wo.title}</h4>
                        <p className="text-[10px] text-v-body line-clamp-1">{wo.location}</p>
                        
                        {wo.assignedTo.length > 0 ? (
                          <div className="flex items-center gap-1.5 mt-3 pt-2.5 border-t border-card-border/60">
                            <div className="w-4 h-4 rounded-full bg-v-red/10 text-v-red flex items-center justify-center text-[9px] font-bold">
                              T
                            </div>
                            <span className="text-[9px] font-bold text-v-body uppercase leading-none">
                              {wo.assignedTo.map(tid => technicians.find(t => t.id === tid)?.name.split(" ")[0]).join(", ")}
                            </span>
                          </div>
                        ) : (
                          <div className="mt-3 pt-2.5 border-t border-card-border/60 flex justify-between items-center">
                            <span className="text-[9px] text-red-500 font-bold uppercase tracking-wider flex items-center gap-1">
                              <UserPlus className="w-3 h-3" /> Belum Ditugaskan
                            </span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. Analytics Dashboard */}
      {activeSection === "analytics" && (
        <div className="space-y-8">
          {/* KPI Mini-Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-v-canvas border border-card-border p-5 rounded-card">
              <span className="text-v-body text-xs font-bold uppercase tracking-wider block mb-1">Tiket Aktif Pabrik</span>
              <div className="flex items-baseline justify-between mt-2">
                <span className="text-3xl font-extrabold text-v-ink">{activeWOs.length}</span>
                <span className="text-xs text-v-body font-semibold">Total WO Aktif</span>
              </div>
            </div>
            <div className="bg-v-canvas border border-card-border p-5 rounded-card">
              <span className="text-v-body text-xs font-bold uppercase tracking-wider block mb-1">Penyelesaian PM</span>
              <div className="flex items-baseline justify-between mt-2">
                <span className="text-3xl font-extrabold text-emerald-500">{completionRate}%</span>
                <span className="text-xs text-emerald-500 font-bold uppercase">SLA Target</span>
              </div>
            </div>
            <div className="bg-v-canvas border border-card-border p-5 rounded-card">
              <span className="text-v-body text-xs font-bold uppercase tracking-wider block mb-1">Rata-rata MTTR</span>
              <div className="flex items-baseline justify-between mt-2">
                <span className="text-3xl font-extrabold text-v-ink">52m</span>
                <span className="text-xs text-v-body font-semibold">Mean Time to Res</span>
              </div>
            </div>
            <div className="bg-v-canvas border border-card-border p-5 rounded-card">
              <span className="text-v-body text-xs font-bold uppercase tracking-wider block mb-1">Tiket Overdue (H-3)</span>
              <div className="flex items-baseline justify-between mt-2">
                <span className="text-3xl font-extrabold text-red-500">{overdueCount}</span>
                <span className="text-xs text-red-500 font-bold uppercase">Tindak Lanjut</span>
              </div>
            </div>
          </div>

          {/* Charts Grid */}
          {mounted ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Chart 1: Volume Per Bulan */}
              <div className="bg-v-canvas border border-card-border p-6 rounded-card">
                <h3 className="text-sm font-bold uppercase tracking-wider text-v-ink mb-6">Volume Gangguan (12 Bulan)</h3>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={monthlyData} margin={{ left: -20, right: 10, top: 10, bottom: 0 }}>
                      <XAxis dataKey="name" stroke="currentColor" className="text-[10px] text-v-mute" />
                      <YAxis stroke="currentColor" className="text-[10px] text-v-mute" />
                      <Tooltip contentStyle={{ background: "var(--card-bg)", borderColor: "var(--card-border)", color: "var(--v-ink)" }} />
                      <Bar dataKey="volume" fill="#e60000" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Chart 2: Klasifikasi Donut */}
              <div className="bg-v-canvas border border-card-border p-6 rounded-card">
                <h3 className="text-sm font-bold uppercase tracking-wider text-v-ink mb-6">Distribusi Klasifikasi Kerusakan</h3>
                <div className="h-72 flex flex-col md:flex-row items-center justify-around gap-4">
                  <div className="w-52 h-52">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={classificationData}
                          innerRadius={60}
                          outerRadius={80}
                          paddingAngle={5}
                          dataKey="value"
                        >
                          {classificationData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={{ background: "var(--card-bg)", borderColor: "var(--card-border)", color: "var(--v-ink)" }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex flex-col gap-3">
                    {classificationData.map((item, idx) => (
                      <div key={idx} className="flex items-center gap-3">
                        <div className="w-4 h-4 rounded-full" style={{ backgroundColor: item.color }} />
                        <div>
                          <p className="text-xs font-bold text-v-ink uppercase leading-none">{item.name}</p>
                          <p className="text-[10px] text-v-body mt-1">{item.value} Laporan Gangguan</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Chart 3: MTTR Line */}
              <div className="bg-v-canvas border border-card-border p-6 rounded-card">
                <h3 className="text-sm font-bold uppercase tracking-wider text-v-ink mb-6">Tren Penurunan MTTR Rata-rata (Menit)</h3>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={mttrData} margin={{ left: -20, right: 10, top: 10, bottom: 0 }}>
                      <XAxis dataKey="name" stroke="currentColor" className="text-[10px] text-v-mute" />
                      <YAxis stroke="currentColor" className="text-[10px] text-v-mute" />
                      <Tooltip contentStyle={{ background: "var(--card-bg)", borderColor: "var(--card-border)", color: "var(--v-ink)" }} />
                      <Line type="monotone" dataKey="mttr" stroke="#e60000" strokeWidth={3} activeDot={{ r: 6 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Chart 4: Top Area Horizontal Bar */}
              <div className="bg-v-canvas border border-card-border p-6 rounded-card">
                <h3 className="text-sm font-bold uppercase tracking-wider text-v-ink mb-6">Lini Gedung Bermasalah (Volume WO)</h3>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={areaData} layout="vertical" margin={{ left: 10, right: 10, top: 10, bottom: 0 }}>
                      <XAxis type="number" stroke="currentColor" className="text-[10px]" />
                      <YAxis dataKey="name" type="category" stroke="currentColor" className="text-[10px] text-v-mute" />
                      <Tooltip contentStyle={{ background: "var(--card-bg)", borderColor: "var(--card-border)", color: "var(--v-ink)" }} />
                      <Bar dataKey="count" fill="#25282b" dark-fill="#f1f5f9" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Chart 5: Stacked PM vs WO */}
              <div className="bg-v-canvas border border-card-border p-6 rounded-card col-span-1 lg:col-span-2">
                <h3 className="text-sm font-bold uppercase tracking-wider text-v-ink mb-6">Penyelesaian Laporan Korektif vs Perawatan Preventif (PM)</h3>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={completionComparisonData} margin={{ left: -10, right: 10, top: 10, bottom: 0 }}>
                      <XAxis dataKey="name" stroke="currentColor" className="text-[10px] text-v-mute" />
                      <YAxis stroke="currentColor" className="text-[10px] text-v-mute" />
                      <Tooltip contentStyle={{ background: "var(--card-bg)", borderColor: "var(--card-border)", color: "var(--v-ink)" }} />
                      <Legend verticalAlign="top" height={36} className="text-xs" />
                      <Bar dataKey="Tiket Perbaikan" fill="#e60000" stackId="a" />
                      <Bar dataKey="Perawatan Preventif" fill="#3B82F6" stackId="a" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          ) : (
            <div className="h-72 flex items-center justify-center text-v-body">Memuat Grafik Analytics...</div>
          )}
        </div>
      )}

      {/* 3. Preventive Maintenance Planner */}
      {activeSection === "pm" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* PM Templates List */}
          <div className="lg:col-span-2 bg-v-canvas border border-card-border rounded-card overflow-hidden">
            <div className="px-6 py-5 border-b border-card-border flex justify-between items-center">
              <h3 className="text-sm font-bold uppercase tracking-wider text-v-ink">Template Rencana Preventive Maintenance</h3>
              <button
                onClick={() => setIsAddPmOpen(true)}
                className="flex items-center gap-1.5 bg-v-red text-v-ondark hover:bg-v-red/90 px-4 py-2 rounded-pill-lg text-xs font-bold uppercase cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Tambah Template
              </button>
            </div>

            <div className="divide-y divide-card-border">
              {pmTemplates.map(tmpl => (
                <div key={tmpl.id} className="p-6">
                  <div className="flex justify-between items-start flex-wrap gap-2 mb-2">
                    <span className="text-[10px] font-mono font-bold text-v-red tracking-wider uppercase bg-v-red/5 px-2 py-0.5 rounded border border-v-red/20">
                      {tmpl.frequency}
                    </span>
                    <span className="text-xs text-v-body">PIC: <span className="font-semibold text-v-ink">{technicians.find(t => t.id === tmpl.defaultTechnicianId)?.name}</span></span>
                  </div>
                  <h4 className="text-base font-bold text-v-ink">{tmpl.name}</h4>
                  <p className="text-xs text-v-body mt-1">Peralatan: <span className="font-semibold text-v-ink">{tmpl.equipmentName}</span></p>
                  <p className="text-sm text-v-body mt-2">{tmpl.description}</p>
                  
                  {/* Checklist Steps mini tags */}
                  <div className="flex flex-wrap gap-1.5 mt-4">
                    {tmpl.checklistItems.map((item, idx) => (
                      <span key={item.id} className="text-[9px] bg-v-soft text-v-body px-2 py-1 rounded border border-v-mute/20">
                        {idx + 1}. {item.label}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* PM Scheduled Checklist List */}
          <div className="bg-v-canvas border border-card-border rounded-card overflow-hidden">
            <div className="px-6 py-5 border-b border-card-border">
              <h3 className="text-sm font-bold uppercase tracking-wider text-v-ink">Jadwal Eksekusi PM</h3>
            </div>
            
            <div className="divide-y divide-card-border">
              {pmSchedules.map(sch => (
                <div key={sch.id} className="p-5 hover:bg-v-soft/30 transition-colors">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-[9px] text-v-mute font-mono">{sch.scheduledDate}</span>
                    <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded ${
                      sch.status === "COMPLETED" ? "bg-emerald-500/10 text-emerald-500" :
                      sch.status === "IN_PROGRESS" ? "bg-amber-500/10 text-amber-500 animate-pulse" : "bg-v-soft text-v-mute"
                    }`}>
                      {sch.status === "PENDING" ? "Jadwal" : sch.status === "IN_PROGRESS" ? "Dikerjakan" : "Selesai"}
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-v-ink leading-snug">{sch.templateName}</h4>
                  <p className="text-[11px] text-v-body mt-0.5">PIC: <span className="font-semibold text-v-ink">{technicians.find(t => t.id === sch.assignedTo)?.name}</span></p>
                  
                  {/* Checklist count progress */}
                  <div className="mt-4 flex items-center justify-between gap-4">
                    <div className="flex-1 bg-v-soft dark:bg-card-raised h-1.5 rounded-full overflow-hidden">
                      <div 
                        className="bg-v-red h-full" 
                        style={{ width: `${(sch.checklistData.filter(c => c.checked).length / sch.checklistData.length) * 100}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-mono font-bold text-v-body">
                      {sch.checklistData.filter(c => c.checked).length}/{sch.checklistData.length}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 4. Team Workload View */}
      {activeSection === "workload" && (
        <div className="bg-v-canvas border border-card-border rounded-card overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-v-soft dark:bg-card-raised border-b border-card-border">
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-v-ink">Nama Teknisi</th>
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-v-ink">Spesialisasi Dept</th>
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-v-ink">Status Ketersediaan</th>
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-v-ink text-center">Beban WO Aktif</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-card-border text-sm">
              {technicians.map(tech => {
                const activeTechWOs = workOrders.filter(w => w.assignedTo.includes(tech.id) && w.status !== "CLOSED").length;
                return (
                  <tr key={tech.id} className="hover:bg-v-soft/20 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-v-red/10 text-v-red flex items-center justify-center text-xs font-bold">
                          {tech.name[0]}
                        </div>
                        <div>
                          <p className="font-bold text-v-ink leading-tight">{tech.name}</p>
                          <p className="text-xs text-v-mute mt-0.5">{tech.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-v-body font-semibold">{tech.department}</td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-pill-md text-xs font-bold uppercase ${
                        tech.isAvailable 
                          ? "bg-emerald-500/10 text-emerald-500" 
                          : "bg-red-500/10 text-red-500"
                      }`}>
                        {tech.isAvailable ? "Tersedia" : "Sibuk"}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className={`font-mono text-sm font-extrabold px-3 py-1 rounded-card ${
                        activeTechWOs > 2 ? "bg-red-500/10 text-red-500 font-extrabold" : "bg-v-soft text-v-ink"
                      }`}>
                        {activeTechWOs} Pekerjaan
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* 5. Team Technicians Page */}
      {activeSection === "technicians" && (
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold uppercase tracking-wider text-v-ink">Tim Teknisi</h2>
              <p className="text-sm text-v-body">Kelola ketersediaan, spesialisasi, dan penugasan tim teknisi lapangan.</p>
            </div>
            <button
              onClick={() => {
                setNewUserRole("TECHNICIAN");
                setIsAddUserOpen(true);
              }}
              className="bg-v-red text-v-ondark hover:bg-v-red/90 px-4 py-2.5 rounded-pill-lg text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer shadow-sm border-none"
            >
              <UserPlus className="w-4 h-4" />
              Tambah Teknisi
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {technicians.map((tech) => {
              const activeTechWOs = workOrders.filter(
                (w) => w.assignedTo.includes(tech.id) && w.status !== "CLOSED"
              );
              return (
                <SpotlightCard key={tech.id} className="p-6 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-full bg-v-red/10 text-v-red flex items-center justify-center text-lg font-bold">
                          {tech.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <h3 className="font-bold text-v-ink leading-tight">{tech.name}</h3>
                          <p className="text-xs text-v-mute">{tech.email}</p>
                        </div>
                      </div>
                      <span className={`px-2.5 py-0.5 rounded-pill-md text-[10px] font-bold uppercase ${
                        tech.isAvailable 
                          ? "bg-emerald-500/10 text-emerald-500" 
                          : "bg-red-500/10 text-red-500"
                      }`}>
                        {tech.isAvailable ? "Tersedia" : "Sibuk"}
                      </span>
                    </div>

                    <div className="mt-6 space-y-3 border-t border-card-border pt-4">
                      <div className="flex justify-between text-xs">
                        <span className="text-v-mute">Spesialisasi:</span>
                        <span className="font-bold text-v-ink">{tech.department || "General"}</span>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="text-v-mute">Pekerjaan Aktif:</span>
                        <span className="font-bold text-v-ink">{activeTechWOs.length} Tiket</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 pt-4 border-t border-card-border">
                    {activeTechWOs.length > 0 ? (
                      <div className="space-y-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-v-body">Tiket Aktif Saat Ini:</span>
                        <div className="space-y-1.5 max-h-24 overflow-y-auto pr-1">
                          {activeTechWOs.map((wo) => (
                            <div
                              key={wo.id}
                              onClick={() => handleSelectWO(wo)}
                              className="text-[11px] bg-v-soft/60 dark:bg-card-raised hover:bg-v-soft p-2 rounded border border-card-border cursor-pointer flex justify-between items-center transition-colors"
                            >
                              <span className="font-mono text-v-red font-bold">{wo.woNumber}</span>
                              <span className="truncate max-w-[150px] text-v-ink">{wo.title}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-center text-v-mute py-2">Tidak ada pekerjaan aktif.</p>
                    )}
                  </div>
                </SpotlightCard>
              );
            })}
          </div>
        </div>
      )}

      {/* 6. Settings & User Management Page */}
      {activeSection === "settings" && (
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold uppercase tracking-wider text-v-ink">Pengaturan & Manajemen Pengguna</h2>
              <p className="text-sm text-v-body">Kelola hak akses pengguna, tambahkan anggota baru, atau atur sistem.</p>
            </div>
            <button
              onClick={() => {
                setNewUserRole("USER");
                setIsAddUserOpen(true);
              }}
              className="bg-v-red text-v-ondark hover:bg-v-red/90 px-4 py-2.5 rounded-pill-lg text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer shadow-sm border-none"
            >
              <UserPlus className="w-4 h-4" />
              Tambah Pengguna Baru
            </button>
          </div>

          <div className="bg-v-canvas border border-card-border rounded-card overflow-hidden">
            <div className="p-5 border-b border-card-border flex items-center justify-between bg-v-soft/20">
              <span className="text-xs font-bold uppercase tracking-wider text-v-ink">Daftar Semua Pengguna ({users.length})</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-v-soft dark:bg-card-raised border-b border-card-border">
                    <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-v-ink">Nama Lengkap</th>
                    <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-v-ink">Email</th>
                    <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-v-ink">Role</th>
                    <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-v-ink">Departemen</th>
                    <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-v-ink">Status</th>
                    <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-v-ink">Tanggal Terdaftar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-card-border text-sm">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-v-soft/20 transition-colors">
                      <td className="px-6 py-4 font-bold text-v-ink">{u.name}</td>
                      <td className="px-6 py-4 text-v-body font-mono">{u.email}</td>
                      <td className="px-6 py-4">
                        <span className={`px-3 py-1 rounded-pill-md text-xs font-bold uppercase ${
                          u.role === "ADMIN" 
                            ? "bg-red-500/10 text-red-500" 
                            : u.role === "TECHNICIAN" 
                            ? "bg-amber-500/10 text-amber-500" 
                            : "bg-blue-500/10 text-blue-500"
                        }`}>
                          {u.role === "ADMIN" ? "Admin" : u.role === "TECHNICIAN" ? "Teknisi" : "Operator"}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-v-body">{u.department || "—"}</td>
                      <td className="px-6 py-4">
                        <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-500 text-xs font-bold">
                          Aktif
                        </span>
                      </td>
                      <td className="px-6 py-4 text-v-mute text-xs">
                        {u.createdAt ? new Date(u.createdAt).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "short",
                          year: "numeric"
                        }) : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Assignment / Edit WO Modal */}
      <AnimatePresence>
        {isAssignOpen && selectedWO && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setIsAssignOpen(false);
                setSelectedWO(null);
              }}
              className="absolute inset-0 bg-black"
            />
            
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 22, stiffness: 180 }}
              className="relative w-full max-w-xl h-full bg-background border-l border-card-border p-6 md:p-8 flex flex-col justify-between overflow-y-auto"
            >
              <div>
                <div className="flex justify-between items-center mb-6">
                  <span className="text-sm font-mono font-bold text-v-red">{selectedWO.woNumber}</span>
                  <button
                    onClick={() => {
                      setIsAssignOpen(false);
                      setSelectedWO(null);
                    }}
                    className="p-1 rounded-full hover:bg-v-soft/80 text-v-mute hover:text-v-ink cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="mb-6">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-v-body bg-v-soft px-2 py-0.5 rounded border border-v-mute/25">
                    Laporan Pemohon
                  </span>
                  <h3 className="text-lg font-bold text-v-ink mt-2 leading-snug">{selectedWO.title}</h3>
                  <p className="text-xs text-v-body mt-1">Dilaporkan oleh: <span className="font-semibold text-v-ink">{selectedWO.requestedBy}</span></p>
                  <p className="text-sm text-v-body mt-3 bg-v-soft/40 dark:bg-card-raised p-4 rounded-card">
                    {selectedWO.description}
                  </p>
                </div>

                {/* Photo Attachments (if any) */}
                {selectedWO.attachments && selectedWO.attachments.length > 0 && (
                  <div className="mb-6">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-v-body mb-2">
                      Lampiran Foto ({selectedWO.attachments.length})
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {selectedWO.attachments.map((url: string, idx: number) => (
                        <a
                          key={idx}
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="relative group block"
                          title="Klik untuk lihat ukuran penuh"
                        >
                          <img
                            src={url}
                            alt={`Lampiran ${idx + 1}`}
                            className="w-20 h-20 object-cover rounded-card border border-card-border hover:border-v-red transition-colors"
                          />
                          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/25 rounded-card transition-all" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-6">
                  {/* Status Adjust (manual override) */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-v-body mb-2">
                      Sesuaikan Status Tiket
                    </label>
                    <select
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value as WOStatus)}
                      className="w-full bg-input-bg border border-input-border rounded-card px-4 py-2.5 text-sm text-v-ink focus:outline-none focus:ring-1 focus:ring-v-red"
                    >
                      <option value="SUBMITTED">Laporan Masuk (Submitted)</option>
                      <option value="ASSIGNED">Ditugaskan (Assigned)</option>
                      <option value="IN_PROGRESS">Sedang Dikerjakan (In Progress)</option>
                      <option value="ON_HOLD">Ditangguhkan (On Hold)</option>
                      <option value="PENDING_CHECK">Perlu Verifikasi (Pending Check)</option>
                    </select>
                  </div>

                  {/* Priority & Classification */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-v-body mb-2">
                        Atur Klasifikasi
                      </label>
                      <select
                        value={editClassification}
                        onChange={(e) => setEditClassification(e.target.value as WOClassification)}
                        className="w-full bg-input-bg border border-input-border rounded-card px-4 py-2.5 text-sm text-v-ink focus:outline-none focus:ring-1 focus:ring-v-red"
                      >
                        <option value="ELECTRIC">Listrik (Electric)</option>
                        <option value="MECHANIC">Mekanik (Mechanic)</option>
                        <option value="OTHER">Lain-lain</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-v-body mb-2">
                        Prioritas Kerusakan
                      </label>
                      <select
                        value={editPriority}
                        onChange={(e) => setEditPriority(e.target.value as WOPriority)}
                        className="w-full bg-input-bg border border-input-border rounded-card px-4 py-2.5 text-sm text-v-ink focus:outline-none focus:ring-1 focus:ring-v-red"
                      >
                        <option value="LOW">Rendah (Low)</option>
                        <option value="MEDIUM">Sedang (Medium)</option>
                        <option value="HIGH">Tinggi (High)</option>
                        <option value="CRITICAL">Gawat (Critical)</option>
                      </select>
                    </div>
                  </div>

                  {/* Technicians assignment */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-v-body mb-2">
                      Tugaskan Teknisi (Dapat memilih lebih dari satu)
                    </label>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-40 overflow-y-auto pr-1">
                      {technicians.map(tech => {
                        const isChecked = editTechs.includes(tech.id);
                        return (
                          <label 
                            key={tech.id} 
                            className={`flex items-center gap-3 p-3 rounded-card border cursor-pointer select-none transition-colors ${
                              isChecked 
                                ? "bg-v-red/5 border-v-red" 
                                : "bg-background border-card-border hover:bg-v-soft/40"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => handleToggleTech(tech.id)}
                              className="w-4 h-4 text-v-red focus:ring-v-red accent-v-red cursor-pointer"
                            />
                            <div>
                              <p className="text-xs font-bold text-v-ink leading-tight">{tech.name}</p>
                              <p className="text-[10px] text-v-body">{tech.department}</p>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  {/* Admin notes */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-v-body mb-2">
                      Catatan Arahan Kerja Teknisi
                    </label>
                    <textarea
                      rows={3}
                      placeholder="Contoh: Bawa alat ukur multimeter, cek tegangan input MCB utama di panel assembly..."
                      value={editNotes}
                      onChange={(e) => setEditNotes(e.target.value)}
                      className="w-full bg-input-bg border border-input-border rounded-card px-4 py-2 text-sm text-v-ink focus:outline-none focus:ring-1 focus:ring-v-red resize-none"
                    />
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="border-t border-card-border pt-4 mt-8 flex gap-4">
                <button
                  onClick={() => {
                    setIsAssignOpen(false);
                    setSelectedWO(null);
                  }}
                  className="flex-1 bg-v-soft text-v-ink hover:bg-v-mute/25 py-3 rounded-pill-lg text-xs font-bold uppercase tracking-wider cursor-pointer"
                >
                  Batal
                </button>
                <button
                  onClick={handleSaveAssignment}
                  className="flex-1 bg-v-red text-v-ondark hover:bg-v-red/90 py-3 rounded-pill-lg text-xs font-bold uppercase tracking-wider cursor-pointer"
                >
                  Simpan Perubahan
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add PM Template Dialog */}
      <AnimatePresence>
        {isAddPmOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black opacity-50" onClick={() => setIsAddPmOpen(false)} />
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-background border border-card-border p-6 md:p-8 rounded-card max-w-lg w-full relative z-10 shadow-none max-h-[90vh] overflow-y-auto"
            >
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-bold uppercase tracking-wider text-v-ink">Buat Template PM Baru</h3>
                <button
                  onClick={() => setIsAddPmOpen(false)}
                  className="p-1 rounded-full hover:bg-v-soft/80 text-v-mute cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleAddPmTemplate} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-v-body mb-1">
                    Nama Pekerjaan PM *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Kalibrasi Motor Conveyor Bulanan"
                    value={pmName}
                    onChange={(e) => setPmName(e.target.value)}
                    className="w-full bg-input-bg border border-input-border rounded-card px-4 py-2 text-sm text-v-ink focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-v-body mb-1">
                    Nama Aset / Peralatan *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Motor Mixer Pengering A2"
                    value={pmEquip}
                    onChange={(e) => setPmEquip(e.target.value)}
                    className="w-full bg-input-bg border border-input-border rounded-card px-4 py-2 text-sm text-v-ink focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-v-body mb-1">
                      Frekuensi
                    </label>
                    <select
                      value={pmFreq}
                      onChange={(e) => setPmFreq(e.target.value as any)}
                      className="w-full bg-input-bg border border-input-border rounded-card px-4 py-2 text-sm text-v-ink focus:outline-none"
                    >
                      <option value="DAILY">Harian (Daily)</option>
                      <option value="WEEKLY">Mingguan (Weekly)</option>
                      <option value="MONTHLY">Bulanan (Monthly)</option>
                      <option value="QUARTERLY">Triwulan (Quarterly)</option>
                      <option value="YEARLY">Tahunan (Yearly)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-v-body mb-1">
                      Klasifikasi Aset
                    </label>
                    <select
                      value={pmClass}
                      onChange={(e) => setPmClass(e.target.value as any)}
                      className="w-full bg-input-bg border border-input-border rounded-card px-4 py-2 text-sm text-v-ink focus:outline-none"
                    >
                      <option value="ELECTRIC">Listrik (Electric)</option>
                      <option value="MECHANIC">Mekanik (Mechanic)</option>
                      <option value="OTHER">Lain-lain</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-v-body mb-1">
                    Teknisi Penanggungjawab Utama (PIC) *
                  </label>
                  <select
                    value={pmTech}
                    onChange={(e) => setPmTech(e.target.value)}
                    required
                    className="w-full bg-input-bg border border-input-border rounded-card px-4 py-2 text-sm text-v-ink focus:outline-none"
                  >
                    <option value="">-- Pilih Teknisi --</option>
                    {technicians.map(t => (
                      <option key={t.id} value={t.id}>{t.name} ({t.department})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-v-body mb-1">
                    Deskripsi Tugas Acuan PM
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Tulis uraian pekerjaan umum..."
                    value={pmDesc}
                    onChange={(e) => setPmDesc(e.target.value)}
                    className="w-full bg-input-bg border border-input-border rounded-card px-4 py-2 text-xs text-v-ink focus:outline-none resize-none"
                  />
                </div>

                {/* Steps Config */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-v-body mb-2">
                    Langkah Kerja Checklist PM ({pmSteps.length} Langkah)
                  </label>
                  <div className="space-y-1.5 max-h-32 overflow-y-auto mb-2 pr-1">
                    {pmSteps.map((step, idx) => (
                      <div key={idx} className="flex items-center justify-between bg-v-soft dark:bg-card-raised px-3 py-1.5 rounded border border-card-border">
                        <span className="text-xs text-v-ink">{idx + 1}. {step}</span>
                        <button
                          type="button"
                          onClick={() => removeStepItem(idx)}
                          className="text-red-500 hover:text-red-700 p-0.5 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                  
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Masukkan nama langkah kerja baru..."
                      value={newStep}
                      onChange={(e) => setNewStep(e.target.value)}
                      className="flex-1 bg-input-bg border border-input-border rounded px-3 py-1.5 text-xs text-v-ink focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={addStepItem}
                      className="bg-v-ink text-v-ondark hover:bg-v-red px-3 rounded text-xs font-bold cursor-pointer"
                    >
                      Tambah
                    </button>
                  </div>
                </div>

                <div className="flex gap-4 border-t border-card-border pt-4 mt-6">
                  <button
                    type="button"
                    onClick={() => setIsAddPmOpen(false)}
                    className="flex-1 bg-v-soft text-v-ink py-2 rounded-pill-lg text-xs font-bold uppercase cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="flex-1 bg-v-red text-v-ondark hover:bg-v-red/90 py-2 rounded-pill-lg text-xs font-bold uppercase cursor-pointer"
                  >
                    Buat Template
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add User Modal */}
      <AnimatePresence>
        {isAddUserOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black opacity-50" onClick={() => setIsAddUserOpen(false)} />
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-background border border-card-border p-6 md:p-8 rounded-card max-w-md w-full relative z-10 shadow-none max-h-[90vh] overflow-y-auto"
            >
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-bold uppercase tracking-wider text-v-ink">Tambah Pengguna Baru</h3>
                <button
                  onClick={() => setIsAddUserOpen(false)}
                  className="p-1 rounded-full hover:bg-v-soft/80 text-v-mute cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {userFormError && (
                <div className="mb-4 p-3 bg-red-500/15 text-red-500 border border-red-500/20 text-xs rounded-card font-semibold">
                  {userFormError}
                </div>
              )}

              {userFormSuccess && (
                <div className="mb-4 p-3 bg-emerald-500/15 text-emerald-500 border border-emerald-500/20 text-xs rounded-card font-semibold">
                  {userFormSuccess}
                </div>
              )}

              <form onSubmit={handleAddUser} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-v-body mb-1">
                    Nama Lengkap *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Ahmad Fauzi"
                    value={newUserName}
                    onChange={(e) => setNewUserName(e.target.value)}
                    className="w-full bg-input-bg border border-input-border rounded-card px-4 py-2 text-sm text-v-ink focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-v-body mb-1">
                    Alamat Email *
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="Contoh: ahmad@company.com"
                    value={newUserEmail}
                    onChange={(e) => setNewUserEmail(e.target.value)}
                    className="w-full bg-input-bg border border-input-border rounded-card px-4 py-2 text-sm text-v-ink focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-v-body mb-1">
                    Kata Sandi *
                  </label>
                  <input
                    type="password"
                    required
                    placeholder="Minimal 6 karakter"
                    value={newUserPassword}
                    onChange={(e) => setNewUserPassword(e.target.value)}
                    className="w-full bg-input-bg border border-input-border rounded-card px-4 py-2 text-sm text-v-ink focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-v-body mb-1">
                      Role Pengguna
                    </label>
                    <select
                      value={newUserRole}
                      onChange={(e) => setNewUserRole(e.target.value as any)}
                      className="w-full bg-input-bg border border-input-border rounded-card px-4 py-2 text-sm text-v-ink focus:outline-none"
                    >
                      <option value="USER">Operator / Pemohon</option>
                      <option value="TECHNICIAN">Teknisi</option>
                      <option value="ADMIN">Administrator</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-v-body mb-1">
                      Departemen
                    </label>
                    <input
                      type="text"
                      placeholder="Contoh: Produksi Line A"
                      value={newUserDept}
                      onChange={(e) => setNewUserDept(e.target.value)}
                      className="w-full bg-input-bg border border-input-border rounded-card px-4 py-2 text-sm text-v-ink focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex gap-4 border-t border-card-border pt-4 mt-6">
                  <button
                    type="button"
                    onClick={() => setIsAddUserOpen(false)}
                    className="flex-1 bg-v-soft text-v-ink py-2 rounded-pill-lg text-xs font-bold uppercase cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="flex-1 bg-v-red text-v-ondark hover:bg-v-red/90 py-2 rounded-pill-lg text-xs font-bold uppercase cursor-pointer"
                  >
                    Simpan Pengguna
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
