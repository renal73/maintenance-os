"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";

interface Machine {
  id: string;
  name: string;
  code: string;
  description?: string;
  area?: string;
  status: "ACTIVE" | "MAINTENANCE" | "INACTIVE";
  hasLowStockParts: boolean;
  electricalPartsCount: number;
  mechanicalPartsCount: number;
  machineParts?: any[];
}

interface Part {
  id: string;
  name: string;
  stock: number;
  minStockAlert: number;
}

export default function MachinesPage() {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === "ADMIN";

  const [machines, setMachines] = useState<Machine[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [selectedMachine, setSelectedMachine] = useState<Machine | null>(null);
  const [activeTab, setActiveTab] = useState<"electrical" | "mechanical">("electrical");
  const [parts, setParts] = useState<Part[]>([]);

  // Filters
  const [search, setSearch] = useState("");
  const [areaFilter, setAreaFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    area: "",
    status: "ACTIVE" as const,
  });

  useEffect(() => {
    fetchMachines();
    fetchParts();
  }, [search, areaFilter, statusFilter]);

  async function fetchMachines() {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (areaFilter) params.set("area", areaFilter);
      if (statusFilter) params.set("status", statusFilter);

      const res = await fetch(`/api/machines?${params}`);
      const data = await res.json();
      setMachines(data || []);
    } catch (error) {
      console.error("Error fetching machines:", error);
    } finally {
      setLoading(false);
    }
  }

  async function fetchParts() {
    try {
      const res = await fetch("/api/parts");
      const data = await res.json();
      setParts(data.data || []);
    } catch (error) {
      console.error("Error fetching parts:", error);
    }
  }

  async function handleCreateMachine(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await fetch("/api/machines", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (res.ok) {
        setShowForm(false);
        setFormData({ name: "", description: "", area: "", status: "ACTIVE" });
        fetchMachines();
      }
    } catch (error) {
      console.error("Error creating machine:", error);
    }
  }

  async function handleDeleteMachine(id: string) {
    if (!confirm("Yakin ingin menghapus mesin ini?")) return;
    try {
      await fetch(`/api/machines/${id}`, { method: "DELETE" });
      setSelectedMachine(null);
      fetchMachines();
    } catch (error) {
      console.error("Error deleting machine:", error);
    }
  }

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      ACTIVE: "bg-green-100 text-green-800",
      MAINTENANCE: "bg-yellow-100 text-yellow-800",
      INACTIVE: "bg-gray-100 text-gray-800",
    };
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${styles[status] || ""}`}>
        {status === "ACTIVE" ? "Aktif" : status === "MAINTENANCE" ? "Maintenance" : "Tidak Aktif"}
      </span>
    );
  };

  return (
    <div className="p-6 h-full overflow-y-auto">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">🔧 Daftar Mesin</h1>
          <p className="text-sm text-v-body mt-1">Manajemen mesin produksi dan spare parts</p>
        </div>
        {isAdmin && (
          <button
            onClick={() => setShowForm(!showForm)}
            className="bg-v-red text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors"
          >
            {showForm ? "✕ Tutup" : "+ Tambah Mesin"}
          </button>
        )}
      </div>

      {/* Form */}
      {showForm && isAdmin && (
        <div className="bg-card-bg border border-card-border rounded-xl p-6 mb-6">
          <h2 className="text-lg font-semibold mb-4 text-foreground">Tambah Mesin Baru</h2>
          <form onSubmit={handleCreateMachine} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1 text-v-body">Nama Mesin *</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full bg-background border border-card-border rounded-lg px-3 py-2 text-foreground focus:outline-none focus:border-v-red"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 text-v-body">Area/Lokasi</label>
              <input
                type="text"
                value={formData.area}
                onChange={(e) => setFormData({ ...formData, area: e.target.value })}
                className="w-full bg-background border border-card-border rounded-lg px-3 py-2 text-foreground focus:outline-none focus:border-v-red"
                placeholder="Produksi Lantai 1"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 text-v-body">Status</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                className="w-full bg-background border border-card-border rounded-lg px-3 py-2 text-foreground focus:outline-none focus:border-v-red"
              >
                <option value="ACTIVE">Aktif</option>
                <option value="MAINTENANCE">Maintenance</option>
                <option value="INACTIVE">Tidak Aktif</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium mb-1 text-v-body">Deskripsi</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full bg-background border border-card-border rounded-lg px-3 py-2 text-foreground focus:outline-none focus:border-v-red"
                rows={2}
              />
            </div>
            <div className="md:col-span-2">
              <button type="submit" className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 transition-colors">
                Simpan
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Filters */}
      <div className="bg-card-bg border border-card-border rounded-xl p-4 mb-6">
        <div className="flex flex-wrap gap-4">
          <div className="flex-1 min-w-[200px]">
            <input
              type="text"
              placeholder="Cari nama atau kode mesin..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-background border border-card-border rounded-lg px-4 py-2 text-foreground focus:outline-none focus:border-v-red"
            />
          </div>
          <input
            type="text"
            placeholder="Area/Lokasi"
            value={areaFilter}
            onChange={(e) => setAreaFilter(e.target.value)}
            className="bg-background border border-card-border rounded-lg px-4 py-2 text-foreground focus:outline-none focus:border-v-red"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-background border border-card-border rounded-lg px-4 py-2 text-foreground focus:outline-none focus:border-v-red"
          >
            <option value="">Semua Status</option>
            <option value="ACTIVE">Aktif</option>
            <option value="MAINTENANCE">Maintenance</option>
            <option value="INACTIVE">Tidak Aktif</option>
          </select>
        </div>
      </div>

      {/* Machine Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading ? (
          <div className="col-span-full text-center py-8 text-v-body">Memuat...</div>
        ) : machines.length === 0 ? (
          <div className="col-span-full text-center py-8 text-v-body">Tidak ada data mesin</div>
        ) : (
          machines.map((machine) => (
            <div
              key={machine.id}
              onClick={() => setSelectedMachine(machine)}
              className={`bg-card-bg border border-card-border p-4 rounded-xl cursor-pointer hover:shadow-lg transition-all ${
                selectedMachine?.id === machine.id ? "ring-2 ring-v-red" : ""
              }`}
            >
              <div className="flex justify-between items-start mb-2">
                <div>
                  <h3 className="font-semibold text-lg text-foreground">{machine.name}</h3>
                  <p className="text-sm text-v-body">{machine.code}</p>
                </div>
                {machine.hasLowStockParts && (
                  <span className="text-red-500 text-xl" title="Ada part kritis">⚠️</span>
                )}
              </div>
              <div className="flex flex-wrap gap-2 mb-3">
                {getStatusBadge(machine.status)}
                {machine.area && (
                  <span className="px-2 py-1 bg-muted-bg text-v-body rounded text-xs">
                    {machine.area}
                  </span>
                )}
              </div>
              <div className="flex gap-4 text-sm">
                <span className="text-orange-500">⚡ {machine.electricalPartsCount} Elektrik</span>
                <span className="text-blue-500">⚙️ {machine.mechanicalPartsCount} Mekanik</span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Machine Detail Modal */}
      {selectedMachine && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-card-bg border border-card-border rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
            <div className="px-6 py-4 border-b border-card-border flex justify-between items-center">
              <div>
                <h2 className="text-xl font-bold text-foreground">{selectedMachine.name}</h2>
                <p className="text-sm text-v-body">{selectedMachine.code} • {selectedMachine.area || "-"}</p>
              </div>
              <div className="flex gap-2">
                {isAdmin && (
                  <button
                    onClick={() => handleDeleteMachine(selectedMachine.id)}
                    className="text-red-500 hover:text-red-600 px-3 py-1 transition-colors"
                  >
                    Hapus
                  </button>
                )}
                <button onClick={() => setSelectedMachine(null)} className="text-v-body hover:text-foreground transition-colors">
                  ✕
                </button>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-card-border">
              <button
                onClick={() => setActiveTab("electrical")}
                className={`px-6 py-3 font-medium transition-colors ${
                  activeTab === "electrical"
                    ? "border-b-2 border-orange-500 text-orange-500"
                    : "text-v-body hover:text-foreground"
                }`}
              >
                ⚡ Part Elektrik ({selectedMachine.electricalPartsCount})
              </button>
              <button
                onClick={() => setActiveTab("mechanical")}
                className={`px-6 py-3 font-medium transition-colors ${
                  activeTab === "mechanical"
                    ? "border-b-2 border-blue-500 text-blue-500"
                    : "text-v-body hover:text-foreground"
                }`}
              >
                ⚙️ Part Mekanik ({selectedMachine.mechanicalPartsCount})
              </button>
            </div>

            {/* Parts List */}
            <div className="p-6 overflow-y-auto max-h-[60vh]">
              {selectedMachine.machineParts?.filter(mp => mp.partType === activeTab.toUpperCase()).length === 0 ? (
                <p className="text-center text-v-body py-8">Belum ada part yang di-assign</p>
              ) : (
                <table className="w-full">
                  <thead className="bg-muted-bg">
                    <tr>
                      <th className="px-4 py-2 text-left text-sm font-semibold text-v-body">Part ID</th>
                      <th className="px-4 py-2 text-left text-sm font-semibold text-v-body">Nama</th>
                      <th className="px-4 py-2 text-left text-sm font-semibold text-v-body">Stok</th>
                      <th className="px-4 py-2 text-left text-sm font-semibold text-v-body">Min. Rekomendasi</th>
                      <th className="px-4 py-2 text-left text-sm font-semibold text-v-body">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-card-border">
                    {selectedMachine.machineParts
                      ?.filter(mp => mp.partType === activeTab.toUpperCase())
                      .map(mp => {
                        return (
                          <tr key={mp.id} className="hover:bg-muted-bg/50 transition-colors">
                            <td className="px-4 py-2 text-sm font-mono text-foreground">{mp.partId}</td>
                            <td className="px-4 py-2 text-sm text-foreground">{mp.part.name}</td>
                            <td className="px-4 py-2 text-sm font-medium text-foreground">{mp.part.stock}</td>
                            <td className="px-4 py-2 text-sm text-v-body">{mp.recommendedMinQty}</td>
                            <td className="px-4 py-2">
                              {mp.part.stock > mp.recommendedMinQty ? (
                                <span className="text-green-500">✅ Cukup</span>
                              ) : mp.part.stock > 0 ? (
                                <span className="text-yellow-500">⚠️ Menipis</span>
                              ) : (
                                <span className="text-red-500">🔴 Kritis</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
