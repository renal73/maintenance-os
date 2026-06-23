// ===== INVENTORY TYPE DEFINITIONS =====

export type PartType = "ELECTRICAL" | "MECHANICAL";
export type MachineStatus = "ACTIVE" | "MAINTENANCE" | "INACTIVE";

export interface Category {
  id: string;
  name: string;
  icon?: string | null;
  createdAt: Date;
  _count?: { parts: number };
}

export interface Part {
  id: string;
  name: string;
  description?: string | null;
  categoryId?: string | null;
  category?: Category | null;
  stock: number;
  minStockAlert: number;
  price: number;
  rackLocation?: string | null;
  vendor?: string | null;
  createdAt: Date;
  updatedAt: Date;
  isLowStock?: boolean;
  machineCount?: number;
}

export interface Machine {
  id: string;
  name: string;
  code: string;
  description?: string | null;
  area?: string | null;
  status: MachineStatus;
  createdAt: Date;
  updatedAt: Date;
  electricalParts?: MachinePart[];
  mechanicalParts?: MachinePart[];
  _count?: { machineParts: number };
  hasLowStockParts?: boolean;
}

export interface MachinePart {
  id: string;
  machineId: string;
  partId: string;
  part: Part;
  partType: PartType;
  recommendedMinQty: number;
  notes?: string | null;
  assignedAt: Date;
}

export interface InboundTransaction {
  id: string;
  partId: string;
  part?: Part;
  quantity: number;
  price: number;
  vendor?: string | null;
  createdBy: string;
  createdAt: Date;
}

export interface OutboundTransaction {
  id: string;
  partId: string;
  part?: Part;
  quantity: number;
  purposeId?: string | null;
  purpose?: UsagePurpose | null;
  machineId?: string | null;
  machine?: Machine | null;
  createdBy: string;
  createdAt: Date;
}

export interface UsagePurpose {
  id: string;
  purpose: string;
  isActive: boolean;
  createdAt: Date;
}

// Dashboard types
export interface DashboardStats {
  totalParts: number;
  totalValue: number;
  outboundThisMonth: number;
  lowStockCount: number;
  totalMachines: number;
  activeMachines: number;
}

export interface ChartData {
  date: string;
  inbound: number;
  outbound: number;
}

export interface TopOutboundPart {
  partId: string;
  partName: string;
  totalQuantity: number;
}

export interface LowStockItem {
  id: string;
  name: string;
  stock: number;
  minStockAlert: number;
  rackLocation?: string | null;
}

export interface MachineAlert {
  id: string;
  name: string;
  code: string;
  criticalParts: { name: string; stock: number; minStock: number }[];
}

// Form types
export interface PartFormData {
  name: string;
  description?: string;
  categoryId?: string;
  stock: number;
  minStockAlert: number;
  price: number;
  rackLocation?: string;
  vendor?: string;
}

export interface MachineFormData {
  name: string;
  code?: string;
  description?: string;
  area?: string;
  status: MachineStatus;
}

export interface InboundFormData {
  partId: string;
  quantity: number;
  price: number;
  vendor?: string;
}

export interface OutboundFormData {
  partId: string;
  quantity: number;
  purposeId?: string;
  machineId?: string;
}

// Filter types
export interface PartFilters {
  search?: string;
  categoryId?: string;
  rackLocation?: string;
  lowStockOnly?: boolean;
  inMachinesOnly?: boolean;
}

export interface MachineFilters {
  search?: string;
  area?: string;
  status?: MachineStatus;
}
