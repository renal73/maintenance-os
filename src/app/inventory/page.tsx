"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";

interface Part {
  id: string;
  name: string;
  description?: string;
  category?: { name: string };
  stock: number;
  minStockAlert: number;
  price: number;
  rackLocation?: string;
  vendor?: string;
  isLowStock: boolean;
  machineCount: number;
}

interface Category {
  id: string;
  name: string;
  _count: { parts: number };
}

export default function InventoryPage() {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === "ADMIN";

  const [parts, setParts] = useState<Part[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  // Filters
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [inMachinesOnly, setInMachinesOnly] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    categoryId: "",
    stock: 0,
    minStockAlert: 5,
    price: 0,
    rackLocation: "",
    vendor: "",
  });

  useEffect(() => {
    fetchCategories();
    fetchParts();
  }, [search, categoryFilter, lowStockOnly, inMachinesOnly]);

  async function fetchCategories() {
    try {
      const res = await fetch("/api/categories");
      const data = await res.json();
      setCategories(data);
    } catch (error) {
      console.error("Error fetching categories:", error);
    }
  }

  async function fetchParts() {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (categoryFilter) params.set("categoryId", categoryFilter);
      if (lowStockOnly) params.set("lowStockOnly", "true");
      if (inMachinesOnly) params.set("inMachinesOnly", "true");

      const res = await fetch(`/api/parts?${params}`);
      const data = await res.json();
      setParts(data.data || []);
    } catch (error) {
      console.error("Error fetching parts:", error);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await fetch("/api/parts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (res.ok) {
        setShowForm(false);
        setFormData({
          name: "",
          description: "",
          categoryId: "",
          stock: 0,
          minStockAlert: 5,
          price: 0,
          rackLocation: "",
          vendor: "",
        });
        fetchParts();
      }
    } catch (error) {
      console.error("Error creating part:", error);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Yakin ingin menghapus suku cadang ini?")) return;
    try {
      await fetch(`/api/parts/${id}`, { method: "DELETE" });
      fetchParts();
    } catch (error) {
      console.error("Error deleting part:", error);
    }
  }

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
    }).format(value);
  };

  return (
    <div className="p-6 h-full overflow-y-auto">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">📦 Data Barang</h1>
          <p className="text-sm text-v-body mt-1">Kelola inventaris suku cadang dan spare parts</p>
        </div>
        {isAdmin && (
          <button
            onClick={() => setShowForm(!showForm)}
            className="bg-v-red text-white px-4 py-2 rounded-lg hover:bg-red-700 flex items-center gap-2 transition-colors"
          >
            {showForm ? "✕ Tutup" : "+ Tambah Barang"}
          </button>
        )}
      </div>

      {/* Form */}
      {showForm && isAdmin && (
        <div className="bg-card-bg border border-card-border rounded-xl p-6 mb-6">
          <h2 className="text-lg font-semibold mb-4 text-foreground">Tambah Suku Cadang Baru</h2>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1 text-v-body">Nama *</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full bg-background border border-card-border rounded-lg px-3 py-2 text-foreground focus:outline-none focus:border-v-red"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 text-v-body">Kategori</label>
              <select
                value={formData.categoryId}
                onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                className="w-full bg-background border border-card-border rounded-lg px-3 py-2 text-foreground focus:outline-none focus:border-v-red"
              >
                <option value="">Pilih Kategori</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 text-v-body">Lokasi Rak</label>
              <input
                type="text"
                value={formData.rackLocation}
                onChange={(e) => setFormData({ ...formData, rackLocation: e.target.value })}
                className="w-full bg-background border border-card-border rounded-lg px-3 py-2 text-foreground focus:outline-none focus:border-v-red"
                placeholder="A1-01"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 text-v-body">Stok Awal *</label>
              <input
                type="number"
                required
                min="0"
                value={formData.stock}
                onChange={(e) => setFormData({ ...formData, stock: parseInt(e.target.value) || 0 })}
                className="w-full bg-background border border-card-border rounded-lg px-3 py-2 text-foreground focus:outline-none focus:border-v-red"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 text-v-body">Min. Stok Alert</label>
              <input
                type="number"
                min="0"
                value={formData.minStockAlert}
                onChange={(e) => setFormData({ ...formData, minStockAlert: parseInt(e.target.value) || 5 })}
                className="w-full bg-background border border-card-border rounded-lg px-3 py-2 text-foreground focus:outline-none focus:border-v-red"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 text-v-body">Harga *</label>
              <input
                type="number"
                required
                min="0"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) || 0 })}
                className="w-full bg-background border border-card-border rounded-lg px-3 py-2 text-foreground focus:outline-none focus:border-v-red"
              />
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
            <div>
              <label className="block text-sm font-medium mb-1 text-v-body">Vendor</label>
              <input
                type="text"
                value={formData.vendor}
                onChange={(e) => setFormData({ ...formData, vendor: e.target.value })}
                className="w-full bg-background border border-card-border rounded-lg px-3 py-2 text-foreground focus:outline-none focus:border-v-red"
              />
            </div>
            <div className="md:col-span-3">
              <button
                type="submit"
                className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 transition-colors"
              >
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
              placeholder="Cari ID atau nama suku cadang..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-background border border-card-border rounded-lg px-4 py-2 text-foreground focus:outline-none focus:border-v-red"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="bg-background border border-card-border rounded-lg px-4 py-2 text-foreground focus:outline-none focus:border-v-red"
          >
            <option value="">Semua Kategori</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <label className="flex items-center gap-2 text-v-body cursor-pointer">
            <input
              type="checkbox"
              checked={lowStockOnly}
              onChange={(e) => setLowStockOnly(e.target.checked)}
              className="rounded border-card-border text-v-red focus:ring-v-red"
            />
            <span className="text-sm">Stok Menipis</span>
          </label>
          <label className="flex items-center gap-2 text-v-body cursor-pointer">
            <input
              type="checkbox"
              checked={inMachinesOnly}
              onChange={(e) => setInMachinesOnly(e.target.checked)}
              className="rounded border-card-border text-v-red focus:ring-v-red"
            />
            <span className="text-sm">Dipakai di Mesin</span>
          </label>
        </div>
      </div>

      {/* Table */}
      <div className="bg-card-bg border border-card-border rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-muted-bg">
              <tr>
                <th className="px-4 py-3 text-left text-sm font-semibold text-v-body">Part ID</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-v-body">Nama</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-v-body">Kategori</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-v-body">Stok</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-v-body">Lokasi</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-v-body">Harga</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-v-body">Mesin</th>
                {isAdmin && <th className="px-4 py-3 text-left text-sm font-semibold text-v-body">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-card-border">
              {loading ? (
                <tr>
                  <td colSpan={isAdmin ? 8 : 7} className="px-4 py-8 text-center text-v-body">
                    Memuat...
                  </td>
                </tr>
              ) : parts.length === 0 ? (
                <tr>
                  <td colSpan={isAdmin ? 8 : 7} className="px-4 py-8 text-center text-v-body">
                    Tidak ada data suku cadang
                  </td>
                </tr>
              ) : (
                parts.map((part) => (
                  <tr key={part.id} className="hover:bg-muted-bg/50 transition-colors">
                    <td className="px-4 py-3 text-sm font-mono text-foreground">{part.id}</td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-foreground">{part.name}</div>
                      {part.description && (
                        <div className="text-xs text-v-body truncate max-w-[200px]">{part.description}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-v-body">{part.category?.name || "-"}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                        part.isLowStock
                          ? "bg-red-500/10 text-red-500"
                          : "bg-green-500/10 text-green-500"
                      }`}>
                        {part.stock}
                        {part.isLowStock && " ⚠️"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-v-body">{part.rackLocation || "-"}</td>
                    <td className="px-4 py-3 text-sm text-foreground">{formatCurrency(part.price)}</td>
                    <td className="px-4 py-3">
                      {part.machineCount > 0 ? (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-500/10 text-blue-500">
                          {part.machineCount} mesin
                        </span>
                      ) : (
                        <span className="text-v-body text-sm">-</span>
                      )}
                    </td>
                    {isAdmin && (
                      <td className="px-4 py-3">
                        <button
                          onClick={() => handleDelete(part.id)}
                          className="text-red-500 hover:text-red-600 text-sm transition-colors"
                        >
                          Hapus
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
