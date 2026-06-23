"use client";

import { useState, useEffect } from "react";

interface Category {
  id: string;
  name: string;
  icon?: string;
  _count?: { parts: number };
}

const ICONS = [
  { name: "⚡", label: "Elektrik" },
  { name: "⚙️", label: "Mekanik" },
  { name: "🔧", label: "Tools" },
  { name: "🔩", label: "Baut" },
  { name: "🧊", label: "Pendingin" },
  { name: "🔌", label: "Konektor" },
  { name: "📦", label: "Box" },
  { name: "🎛️", label: "Kontrol" },
];

export function CategoriesManager() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({ name: "", icon: "⚡" });
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    fetchCategories();
  }, []);

  async function fetchCategories() {
    try {
      const res = await fetch("/api/categories");
      const data = await res.json();
      setCategories(data || []);
    } catch (error) {
      console.error("Error fetching categories:", error);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      if (editingId) {
        await fetch(`/api/categories/${editingId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
        });
      } else {
        await fetch("/api/categories", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
        });
      }
      setShowForm(false);
      setEditingId(null);
      setFormData({ name: "", icon: "⚡" });
      fetchCategories();
    } catch (error) {
      console.error("Error saving category:", error);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Yakin menghapus kategori ini?")) return;
    try {
      await fetch(`/api/categories/${id}`, { method: "DELETE" });
      fetchCategories();
    } catch (error) {
      console.error("Error deleting category:", error);
    }
  }

  function startEdit(cat: Category) {
    setFormData({ name: cat.name, icon: cat.icon || "⚡" });
    setEditingId(cat.id);
    setShowForm(true);
  }

  return (
    <div className="bg-card-bg border border-card-border rounded-xl p-6">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-foreground">📁 Kelola Kategori</h3>
        <button
          onClick={() => { setShowForm(!showForm); setEditingId(null); setFormData({ name: "", icon: "⚡" }); }}
          className="bg-v-red text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors text-sm"
        >
          {showForm ? "✕ Tutup" : "+ Tambah"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-muted-bg p-4 rounded-lg mb-4 space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1 text-v-body">Nama Kategori *</label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full bg-background border border-card-border rounded-lg px-3 py-2 text-foreground focus:outline-none focus:border-v-red"
              placeholder="Contoh: Elektrik, Mekanik, dll"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1 text-v-body">Ikon</label>
            <div className="flex flex-wrap gap-2">
              {ICONS.map((icon) => (
                <button
                  key={icon.name}
                  type="button"
                  onClick={() => setFormData({ ...formData, icon: icon.name })}
                  className={`w-10 h-10 rounded-lg text-xl flex items-center justify-center border-2 transition-colors ${
                    formData.icon === icon.name
                      ? "border-v-red bg-v-red/10"
                      : "border-card-border hover:border-v-red/50"
                  }`}
                  title={icon.label}
                >
                  {icon.name}
                </button>
              ))}
            </div>
          </div>
          <button type="submit" className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 transition-colors">
            {editingId ? "Update" : "Simpan"}
          </button>
        </form>
      )}

      {loading ? (
        <p className="text-center text-v-body py-4">Memuat...</p>
      ) : categories.length === 0 ? (
        <p className="text-center text-v-body py-4">Belum ada kategori</p>
      ) : (
        <div className="space-y-2">
          {categories.map((cat) => (
            <div key={cat.id} className="flex items-center justify-between p-3 bg-muted-bg rounded-lg border border-card-border">
              <div className="flex items-center gap-3">
                <span className="text-xl">{cat.icon || "📁"}</span>
                <span className="font-medium text-foreground">{cat.name}</span>
                {cat._count && (
                  <span className="text-xs text-v-body bg-card-bg px-2 py-1 rounded">
                    {cat._count.parts} part
                  </span>
                )}
              </div>
              <div className="flex gap-2">
                <button onClick={() => startEdit(cat)} className="text-blue-500 hover:text-blue-600 text-sm px-2 py-1">
                  Edit
                </button>
                <button onClick={() => handleDelete(cat.id)} className="text-red-500 hover:text-red-600 text-sm px-2 py-1">
                  Hapus
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
