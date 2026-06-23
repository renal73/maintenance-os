"use client";

import { useState, useEffect } from "react";

interface Purpose {
  id: string;
  purpose: string;
  isActive: boolean;
}

export function PurposesManager() {
  const [purposes, setPurposes] = useState<Purpose[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({ purpose: "" });
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    fetchPurposes();
  }, []);

  async function fetchPurposes() {
    try {
      const res = await fetch("/api/purposes");
      const data = await res.json();
      setPurposes(data || []);
    } catch (error) {
      console.error("Error fetching purposes:", error);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      if (editingId) {
        await fetch(`/api/purposes/${editingId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
        });
      } else {
        await fetch("/api/purposes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
        });
      }
      setShowForm(false);
      setEditingId(null);
      setFormData({ purpose: "" });
      fetchPurposes();
    } catch (error) {
      console.error("Error saving purpose:", error);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Yakin menghapus tujuan penggunaan ini?")) return;
    try {
      await fetch(`/api/purposes/${id}`, { method: "DELETE" });
      fetchPurposes();
    } catch (error) {
      console.error("Error deleting purpose:", error);
    }
  }

  async function toggleActive(id: string, current: boolean) {
    try {
      await fetch(`/api/purposes/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !current }),
      });
      fetchPurposes();
    } catch (error) {
      console.error("Error toggling purpose:", error);
    }
  }

  function startEdit(p: Purpose) {
    setFormData({ purpose: p.purpose });
    setEditingId(p.id);
    setShowForm(true);
  }

  return (
    <div className="bg-card-bg border border-card-border rounded-xl p-6">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-foreground">🎯 Tujuan Penggunaan</h3>
        <button
          onClick={() => { setShowForm(!showForm); setEditingId(null); setFormData({ purpose: "" }); }}
          className="bg-v-red text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors text-sm"
        >
          {showForm ? "✕ Tutup" : "+ Tambah"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-muted-bg p-4 rounded-lg mb-4">
          <label className="block text-sm font-medium mb-1 text-v-body">Tujuan Penggunaan *</label>
          <div className="flex gap-2">
            <input
              type="text"
              required
              value={formData.purpose}
              onChange={(e) => setFormData({ purpose: e.target.value })}
              className="flex-1 bg-background border border-card-border rounded-lg px-3 py-2 text-foreground focus:outline-none focus:border-v-red"
              placeholder="Contoh: Perbaikan Mesin, Penggantian Part, dll"
            />
            <button type="submit" className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 transition-colors">
              {editingId ? "Update" : "Simpan"}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="text-center text-v-body py-4">Memuat...</p>
      ) : purposes.length === 0 ? (
        <p className="text-center text-v-body py-4">Belum ada tujuan penggunaan</p>
      ) : (
        <div className="space-y-2">
          {purposes.map((p) => (
            <div key={p.id} className="flex items-center justify-between p-3 bg-muted-bg rounded-lg border border-card-border">
              <div className="flex items-center gap-3">
                <span className={`w-3 h-3 rounded-full ${p.isActive ? "bg-green-500" : "bg-gray-400"}`} />
                <span className={`font-medium ${p.isActive ? "text-foreground" : "text-v-body"}`}>{p.purpose}</span>
              </div>
              <div className="flex gap-2">
                <button onClick={() => toggleActive(p.id, p.isActive)} className={`text-sm px-2 py-1 rounded ${p.isActive ? "text-yellow-500 hover:text-yellow-600" : "text-green-500 hover:text-green-600"}`}>
                  {p.isActive ? "Nonaktifkan" : "Aktifkan"}
                </button>
                <button onClick={() => startEdit(p)} className="text-blue-500 hover:text-blue-600 text-sm px-2 py-1">
                  Edit
                </button>
                <button onClick={() => handleDelete(p.id)} className="text-red-500 hover:text-red-600 text-sm px-2 py-1">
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
