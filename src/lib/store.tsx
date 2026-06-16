"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { useSession } from "next-auth/react";

// Types
export type UserRole = "USER" | "TECHNICIAN" | "ADMIN";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  department?: string | null;
  avatarUrl?: string | null;
  isAvailable?: boolean;
  createdAt?: string;
}

export type WOClassification = "ELECTRIC" | "MECHANIC" | "OTHER";
export type WOPriority = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type WOStatus = 
  | "SUBMITTED"      // Terkirim
  | "ASSIGNED"       // Ditugaskan
  | "IN_PROGRESS"    // Sedang Dikerjakan
  | "ON_HOLD"        // Ditangguhkan (Menunggu Suku Cadang)
  | "PENDING_CHECK"  // Perlu Verifikasi
  | "COMPLETED"      // Selesai
  | "CLOSED";        // Ditutup

export interface WorkOrder {
  id: string;
  woNumber: string;
  title: string;
  description: string;
  location: string;
  classification: WOClassification;
  priority: WOPriority;
  status: WOStatus;
  requestedBy: string; // User Name
  requestedById?: string;
  assignedTo: string[]; // Technician IDs
  adminNotes?: string | null;
  estimatedDuration?: number | null; // minutes
  actualDuration?: number | null; // minutes
  startedAt?: string | null;
  completedAt?: string | null;
  closedAt?: string | null;
  rating?: number | null;
  attachments?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface WOUpdate {
  id: string;
  woId: string;
  userName: string;
  action: string; // e.g. "Status Berubah", "Teknisi Ditugaskan", "Catatan Ditambahkan"
  oldStatus?: WOStatus | null;
  newStatus?: WOStatus | null;
  note?: string | null;
  attachments?: string[] | null;
  createdAt: string;
}

export interface PmTemplate {
  id: string;
  name: string;
  equipmentName: string;
  description: string | null;
  classification: WOClassification;
  frequency: "DAILY" | "WEEKLY" | "MONTHLY" | "QUARTERLY" | "YEARLY";
  estimatedDuration: number | null; // minutes
  defaultTechnicianId: string | null;
  checklistItems: { id: string; label: string; required: boolean }[];
  isActive: boolean;
}

export interface PmSchedule {
  id: string;
  templateId: string;
  templateName: string;
  equipmentName: string;
  classification: WOClassification;
  scheduledDate: string;
  assignedTo: string; // Technician ID
  status: "PENDING" | "IN_PROGRESS" | "COMPLETED" | "SKIPPED";
  checklistData: { id: string; label: string; checked: boolean; note?: string | null }[];
  technicianNotes?: string | null;
  completedAt?: string | null;
}

interface MaintenanceContextType {
  role: UserRole;
  setRole: (role: UserRole) => void;
  workOrders: WorkOrder[];
  technicians: User[];
  pmTemplates: PmTemplate[];
  pmSchedules: PmSchedule[];
  logs: WOUpdate[];
  loading: boolean;
  refreshData: () => Promise<void>;
  addWorkOrder: (wo: Omit<WorkOrder, "id" | "woNumber" | "status" | "assignedTo" | "createdAt" | "updatedAt"> & { attachmentUrls?: string[] }) => Promise<void>;

  users: User[];
  addUser: (userData: any) => Promise<void>;
  assignWorkOrder: (woId: string, technicianIds: string[], priority: WOPriority, classification: WOClassification, adminNotes?: string) => Promise<void>;
  updateWorkOrderStatus: (woId: string, status: WOStatus, note?: string) => Promise<void>;
  verifyAndCloseWorkOrder: (woId: string, rating: number) => Promise<void>;
  createPmTemplate: (template: Omit<PmTemplate, "id" | "isActive">) => Promise<void>;
  updatePmSchedule: (scheduleId: string, status: PmSchedule["status"], checklistData: PmSchedule["checklistData"], technicianNotes?: string) => Promise<void>;
  resetAllData: () => Promise<void>;
}

const MaintenanceContext = createContext<MaintenanceContextType | undefined>(undefined);

export function MaintenanceProvider({ children }: { children: React.ReactNode }) {
  const { data: session, status: sessionStatus } = useSession();
  const [role, setRoleState] = useState<UserRole>("ADMIN");
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([]);
  const [technicians, setTechnicians] = useState<User[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [pmTemplates, setPmTemplates] = useState<PmTemplate[]>([]);
  const [pmSchedules, setPmSchedules] = useState<PmSchedule[]>([]);
  const [logs, setLogs] = useState<WOUpdate[]>([]);
  const [loading, setLoading] = useState(true);

  // Sync role with active session role
  useEffect(() => {
    if (session?.user?.role) {
      setRoleState(session.user.role as UserRole);
    }
  }, [session]);

  const setRole = (newRole: UserRole) => {
    // Session-based role cannot be modified dynamically without logging out, 
    // but we support client-side override for local dev testing
    setRoleState(newRole);
  };

  // 0. Fetch everything from actual backend APIs
  const refreshData = useCallback(async () => {
    if (sessionStatus !== "authenticated") return;

    try {
      setLoading(true);

      // Fetch Work Orders
      const woRes = await fetch("/api/v1/work-orders?limit=100");
      let wosList: WorkOrder[] = [];
      if (woRes.ok) {
        const json = await woRes.json();
        wosList = json.data.map((w: any) => ({
          id: w.id,
          woNumber: w.woNumber,
          title: w.title,
          description: w.description,
          location: w.location,
          classification: w.classification,
          priority: w.priority,
          status: w.status,
          requestedBy: w.requestedBy?.name || "Pemohon",
          requestedById: w.requestedById,
          assignedTo: w.assignedTo || [],
          adminNotes: w.adminNotes,
          estimatedDuration: w.estimatedDuration,
          actualDuration: w.actualDuration,
          startedAt: w.startedAt,
          completedAt: w.completedAt,
          closedAt: w.closedAt,
          rating: w.rating,
          attachments: w.attachments || [],
          createdAt: w.createdAt,
          updatedAt: w.updatedAt,
        }));
        setWorkOrders(wosList);
      }

      // Fetch Technicians
      const techRes = await fetch("/api/v1/analytics/technician-load");
      if (techRes.ok) {
        const techs = await techRes.json();
        const formattedTechs = techs.map((t: any) => ({
          id: t.id,
          name: t.name,
          email: t.email,
          role: "TECHNICIAN" as UserRole,
          department: t.department,
          avatarUrl: t.avatarUrl,
          isAvailable: t.availabilityStatus === "AVAILABLE",
        }));
        setTechnicians(formattedTechs);
      }

      // Fetch PM Templates
      const pmTRes = await fetch("/api/v1/pm/templates");
      if (pmTRes.ok) {
        const templates = await pmTRes.json();
        const formattedTemplates = templates.map((t: any) => ({
          id: t.id,
          name: t.name,
          equipmentName: t.equipmentName,
          description: t.description,
          classification: t.classification,
          frequency: t.frequency,
          estimatedDuration: t.estimatedDuration,
          defaultTechnicianId: t.defaultTechnicianId,
          checklistItems: (t.checklistItems as any) || [],
          isActive: t.isActive,
        }));
        setPmTemplates(formattedTemplates);
      }

      // Fetch PM Schedules
      const pmSRes = await fetch("/api/v1/pm/schedules");
      if (pmSRes.ok) {
        const schedules = await pmSRes.json();
        const formattedSchedules = schedules.map((s: any) => ({
          id: s.id,
          templateId: s.templateId,
          templateName: s.template?.name || "Template",
          equipmentName: s.template?.equipmentName || "Peralatan",
          classification: s.template?.classification || "ELECTRIC",
          scheduledDate: s.scheduledDate.split("T")[0],
          assignedTo: s.assignedToId || "",
          status: s.status,
          checklistData: (s.checklistData as any) || [],
          technicianNotes: s.technicianNotes,
          completedAt: s.completedAt,
        }));
        setPmSchedules(formattedSchedules);
      }

      // Fetch All Users (Admin only)
      if (session?.user?.role === "ADMIN") {
        const usersRes = await fetch("/api/v1/users");
        if (usersRes.ok) {
          const uList = await usersRes.json();
          setUsers(uList);
        }
      }

      // Compile Logs from recent work orders' timelines
      if (wosList.length > 0) {
        const compiledLogs: WOUpdate[] = [];
        const topWOs = wosList.slice(0, 5); // Fetch timeline for latest 5 WOs to avoid flooding requests
        for (const wo of topWOs) {
          const logRes = await fetch(`/api/v1/work-orders/${wo.id}/timeline`);
          if (logRes.ok) {
            const timeline = await logRes.json();
            timeline.forEach((t: any) => {
              compiledLogs.push({
                id: t.id,
                woId: t.woId,
                userName: t.user?.name || "Pengguna",
                action: t.action === "STATUS_CHANGED" ? `Ubah Status: ${t.newStatus}` : t.action === "ASSIGNED" ? "Penugasan Teknisi" : "Catatan Ditambahkan",
                oldStatus: t.oldStatus as WOStatus,
                newStatus: t.newStatus as WOStatus,
                note: t.note,
                createdAt: t.createdAt,
              });
            });
          }
        }
        compiledLogs.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        setLogs(compiledLogs);
      }
    } catch (err) {
      console.error("Error refreshing database state:", err);
    } finally {
      setLoading(false);
    }
  }, [sessionStatus, session]);

  // Load database values on mount
  useEffect(() => {
    if (sessionStatus === "authenticated") {
      refreshData();
    }
  }, [sessionStatus, refreshData]);

  // 1. Submit Work Order (User)
  const addWorkOrder = async (woData: Omit<WorkOrder, "id" | "woNumber" | "status" | "assignedTo" | "createdAt" | "updatedAt"> & { attachmentUrls?: string[] }) => {
    try {
      const res = await fetch("/api/v1/work-orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: woData.title,
          description: woData.description,
          location: woData.location,
          classification: woData.classification,
          priority: woData.priority,
          attachments: woData.attachmentUrls || [],
        }),
      });

      if (!res.ok) {
        throw new Error("Gagal membuat work order baru");
      }

      await refreshData();
    } catch (error) {
      console.error("Failed to add work order:", error);
      throw error;
    }
  };

  // 2. Assign & Edit WO (Admin)
  const assignWorkOrder = async (
    woId: string, 
    technicianIds: string[], 
    priority: WOPriority, 
    classification: WOClassification, 
    adminNotes?: string
  ) => {
    try {
      // 1. Assign technicians
      await fetch(`/api/v1/work-orders/${woId}/assign`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assignedTo: technicianIds }),
      });

      // 2. Update priority details and admin notes
      await fetch(`/api/v1/work-orders/${woId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          priority,
          classification,
          adminNotes,
        }),
      });

      await refreshData();
    } catch (error) {
      console.error("Failed to assign work order:", error);
    }
  };

  // 3. Update WO Status (Technician / Admin)
  const updateWorkOrderStatus = async (woId: string, status: WOStatus, note?: string) => {
    try {
      const res = await fetch(`/api/v1/work-orders/${woId}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          note,
        }),
      });

      if (!res.ok) {
        throw new Error("Gagal mengupdate status work order");
      }

      await refreshData();
    } catch (error) {
      console.error("Failed to update status:", error);
    }
  };

  // 4. Verify & Close WO (Admin or User)
  const verifyAndCloseWorkOrder = async (woId: string, rating: number) => {
    try {
      const res = await fetch(`/api/v1/work-orders/${woId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "CLOSED",
          rating,
        }),
      });

      if (!res.ok) {
        throw new Error("Gagal menutup work order");
      }

      await refreshData();
    } catch (error) {
      console.error("Failed to close work order:", error);
    }
  };

  // 5. Create PM Template (Admin)
  const createPmTemplate = async (templateData: Omit<PmTemplate, "id" | "isActive">) => {
    try {
      const res = await fetch("/api/v1/pm/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(templateData),
      });

      if (!res.ok) {
        throw new Error("Gagal membuat PM template");
      }

      await refreshData();
    } catch (error) {
      console.error("Failed to create PM template:", error);
    }
  };

  // 6. Update PM Schedule (Technician / Admin)
  const updatePmSchedule = async (
    scheduleId: string, 
    status: PmSchedule["status"], 
    checklistData: PmSchedule["checklistData"], 
    technicianNotes?: string
  ) => {
    try {
      const res = await fetch(`/api/v1/pm/schedules/${scheduleId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          checklistData,
          technicianNotes,
        }),
      });

      if (!res.ok) {
        throw new Error("Gagal mengupdate PM schedule");
      }

      await refreshData();
    } catch (error) {
      console.error("Failed to update PM schedule:", error);
    }
  };

  // Add user (Admin only)
  const addUser = async (userData: any) => {
    try {
      const res = await fetch("/api/v1/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(userData),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Gagal membuat pengguna baru");
      }

      await refreshData();
    } catch (error) {
      console.error("Failed to add user:", error);
      throw error;
    }
  };

  // Reset data - Re-seeds database from local endpoint
  const resetAllData = async () => {
    try {
      setLoading(true);
      // We can reset data by triggering a POST to `/api/v1/jobs/generate-pm` 
      // or we can simulate local clear by refreshing
      await refreshData();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <MaintenanceContext.Provider
      value={{
        role,
        setRole,
        workOrders,
        technicians,
        users,
        pmTemplates,
        pmSchedules,
        logs,
        loading,
        refreshData,
        addWorkOrder,
        assignWorkOrder,
        updateWorkOrderStatus,
        verifyAndCloseWorkOrder,
        createPmTemplate,
        updatePmSchedule,
        resetAllData,
        addUser,
      }}
    >
      {children}
    </MaintenanceContext.Provider>
  );
}

export function useMaintenance() {
  const context = useContext(MaintenanceContext);
  if (context === undefined) {
    throw new Error("useMaintenance must be used within a MaintenanceProvider");
  }
  return context;
}
