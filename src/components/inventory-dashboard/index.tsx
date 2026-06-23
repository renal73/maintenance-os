"use client";

import { useState, useEffect } from "react";
import { 
  Package, 
  TrendingUp, 
  TrendingDown, 
  AlertTriangle, 
  Cog, 
  ArrowUpRight,
  ArrowDownRight,
  Activity
} from "lucide-react";

interface DashboardStats {
  totalParts: number;
  totalValue: number;
  outboundThisMonth: number;
  lowStockCount: number;
  totalMachines: number;
  activeMachines: number;
}

interface ChartData {
  date: string;
  inbound: number;
  outbound: number;
}

interface TopOutboundPart {
  partId: string;
  partName: string;
  totalQuantity: number;
}

interface LowStockItem {
  id: string;
  name: string;
  stock: number;
  minStockAlert: number;
}

interface MachineAlert {
  id: string;
  name: string;
  code: string;
  criticalParts: { name: string; stock: number; minStock: number }[];
}

export function InventoryDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [chartData, setChartData] = useState<ChartData[]>([]);
  const [topOutbound, setTopOutbound] = useState<TopOutboundPart[]>([]);
  const [lowStockItems, setLowStockItems] = useState<LowStockItem[]>([]);
  const [machineAlerts, setMachineAlerts] = useState<MachineAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState("30");

  useEffect(() => {
    fetchDashboardData();
  }, [range]);

  async function fetchDashboardData() {
    setLoading(true);
    try {
      const res = await fetch(`/api/dashboard?range=${range}`);
      const data = await res.json();
      setStats(data.stats);
      setChartData(data.chartData || []);
      setTopOutbound(data.topOutboundParts || []);
      setLowStockItems(data.lowStockItems || []);
      setMachineAlerts(data.machineAlerts || []);
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
    } finally {
      setLoading(false);
    }
  }

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  const formatNumber = (value: number) => {
    return new Intl.NumberFormat("id-ID").format(value);
  };

  const maxChartValue = Math.max(
    ...chartData.map(d => Math.max(d.inbound || 0, d.outbound || 0)),
    1
  );

  if (loading) {
    return (
      <div className="p-6 h-full overflow-y-auto flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-v-red border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-v-body">Memuat dashboard inventory...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 h-full overflow-y-auto">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">📦 Dashboard Inventory</h1>
        <p className="text-sm text-v-body mt-1">Monitoring inventaris suku cadang dan mesin</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 mb-6">
        {/* Total Parts */}
        <div className="bg-card-bg border border-card-border rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-v-body uppercase tracking-wide font-semibold">Total SKU</p>
              <p className="text-2xl font-bold text-foreground mt-1">
                {stats?.totalParts || 0}
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
              <Package className="w-5 h-5 text-blue-500" />
            </div>
          </div>
        </div>

        {/* Total Value */}
        <div className="bg-card-bg border border-card-border rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-v-body uppercase tracking-wide font-semibold">Nilai Aset</p>
              <p className="text-xl font-bold text-foreground mt-1 truncate" title={formatCurrency(stats?.totalValue || 0)}>
                {formatCurrency(stats?.totalValue || 0)}
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-green-500/10 flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-green-500" />
            </div>
          </div>
        </div>

        {/* Outbound This Month */}
        <div className="bg-card-bg border border-card-border rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-v-body uppercase tracking-wide font-semibold">Barang Keluar Bulan Ini</p>
              <p className="text-2xl font-bold text-foreground mt-1">
                {formatNumber(stats?.outboundThisMonth || 0)}
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-red-500/10 flex items-center justify-center">
              <TrendingDown className="w-5 h-5 text-red-500" />
            </div>
          </div>
        </div>

        {/* Low Stock */}
        <div className="bg-card-bg border border-card-border rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-v-body uppercase tracking-wide font-semibold">Stok Minimum</p>
              <p className="text-2xl font-bold text-foreground mt-1">
                {stats?.lowStockCount || 0}
              </p>
            </div>
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
              (stats?.lowStockCount || 0) > 0 ? "bg-orange-500/10" : "bg-green-500/10"
            }`}>
              <AlertTriangle className={`w-5 h-5 ${
                (stats?.lowStockCount || 0) > 0 ? "text-orange-500" : "text-green-500"
              }`} />
            </div>
          </div>
        </div>

        {/* Total Machines */}
        <div className="bg-card-bg border border-card-border rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-v-body uppercase tracking-wide font-semibold">Mesin Terdaftar</p>
              <p className="text-2xl font-bold text-foreground mt-1">
                {stats?.totalMachines || 0}
              </p>
              <p className="text-xs text-green-500 mt-0.5">
                {stats?.activeMachines || 0} aktif
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-purple-500/10 flex items-center justify-center">
              <Cog className="w-5 h-5 text-purple-500" />
            </div>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Trend Chart */}
        <div className="lg:col-span-2 bg-card-bg border border-card-border rounded-xl p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold text-foreground">Tren Barang Masuk vs Keluar</h2>
            <select
              value={range}
              onChange={(e) => setRange(e.target.value)}
              className="bg-background border border-card-border rounded-lg px-3 py-1.5 text-sm text-foreground focus:outline-none focus:border-v-red"
            >
              <option value="7">7 Hari</option>
              <option value="30">30 Hari</option>
              <option value="90">3 Bulan</option>
              <option value="180">6 Bulan</option>
              <option value="365">1 Tahun</option>
            </select>
          </div>
          
          {chartData.length > 0 ? (
            <div className="flex items-end gap-1 h-40">
              {chartData.map((d, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-1">
                  <div className="w-full flex gap-0.5 items-end h-32">
                    {/* Inbound bar */}
                    <div 
                      className="flex-1 bg-green-500/70 rounded-t transition-all hover:bg-green-500"
                      style={{ height: `${((d.inbound || 0) / maxChartValue) * 100}%` }}
                      title={`Masuk: ${d.inbound}`}
                    />
                    {/* Outbound bar */}
                    <div 
                      className="flex-1 bg-red-500/70 rounded-t transition-all hover:bg-red-500"
                      style={{ height: `${((d.outbound || 0) / maxChartValue) * 100}%` }}
                      title={`Keluar: ${d.outbound}`}
                    />
                  </div>
                  <span className="text-[9px] text-v-body truncate w-full text-center">
                    {d.date.slice(5)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="h-40 flex items-center justify-center text-v-body">
              <Activity className="w-8 h-8 mr-2 opacity-50" />
              <span>Belum ada data tren</span>
            </div>
          )}
          
          {/* Legend */}
          <div className="flex justify-center gap-6 mt-4">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-green-500 rounded" />
              <span className="text-sm text-v-body">Masuk</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-red-500 rounded" />
              <span className="text-sm text-v-body">Keluar</span>
            </div>
          </div>
        </div>

        {/* Top Outbound */}
        <div className="bg-card-bg border border-card-border rounded-xl p-6">
          <h2 className="text-lg font-semibold text-foreground mb-4">Top Outbound</h2>
          {topOutbound.length > 0 ? (
            <div className="space-y-3">
              {topOutbound.map((item, index) => (
                <div key={item.partId} className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold ${
                    index === 0 ? "bg-amber-500/10 text-amber-500" :
                    index === 1 ? "bg-slate-400/10 text-slate-400" :
                    index === 2 ? "bg-orange-600/10 text-orange-600" :
                    "bg-v-body/10 text-v-body"
                  }`}>
                    #{index + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{item.partName}</p>
                    <p className="text-xs text-v-body">{item.partId}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-red-500">{item.totalQuantity}x</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="h-32 flex items-center justify-center text-v-body">
              <span className="text-sm">Belum ada data</span>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Low Stock Items */}
        <div className="bg-card-bg border border-card-border rounded-xl p-6">
          <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-orange-500" />
            Peringatan Stok Minimum
          </h2>
          {lowStockItems.length > 0 ? (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {lowStockItems.map((item) => (
                <div key={item.id} className="flex items-center justify-between p-3 bg-muted-bg rounded-lg">
                  <div>
                    <p className="text-sm font-medium text-foreground">{item.name}</p>
                    <p className="text-xs text-v-body">{item.id}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-red-500">{item.stock}</p>
                    <p className="text-xs text-v-body">min: {item.minStockAlert}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="h-32 flex items-center justify-center text-green-500">
              <div className="text-center">
                <TrendingUp className="w-8 h-8 mx-auto mb-2" />
                <p className="text-sm">Semua stok dalam kondisi aman</p>
              </div>
            </div>
          )}
        </div>

        {/* Machine Alerts */}
        <div className="bg-card-bg border border-card-border rounded-xl p-6">
          <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
            <Cog className="w-5 h-5 text-purple-500" />
            Status Mesin - Part Kritis
          </h2>
          {machineAlerts.length > 0 ? (
            <div className="space-y-3 max-h-64 overflow-y-auto">
              {machineAlerts.map((machine) => (
                <div key={machine.id} className="p-3 bg-red-500/5 border border-red-500/20 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Cog className="w-4 h-4 text-v-red" />
                      <span className="text-sm font-medium text-foreground">{machine.name}</span>
                    </div>
                    <span className="text-xs font-mono text-v-body">{machine.code}</span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {machine.criticalParts.map((cp, idx) => (
                      <span key={idx} className="inline-flex items-center gap-1 px-2 py-0.5 bg-red-500/10 text-red-500 rounded text-xs">
                        <AlertTriangle className="w-3 h-3" />
                        {cp.name}: {cp.stock}/{cp.minStock}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="h-32 flex items-center justify-center text-green-500">
              <div className="text-center">
                <Cog className="w-8 h-8 mx-auto mb-2" />
                <p className="text-sm">Semua mesin dalam kondisi baik</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
