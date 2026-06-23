"use client";

import { useState, useEffect } from "react";

interface User {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "USER";
  department?: string;
  isActive: boolean;
  createdAt: string;
}

export function UsersManager() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    role: "USER" as "ADMIN" | "USER",
    department: "",
  });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchUsers();
  }, []);

  async function fetchUsers() {
    try {
      const res = await fetch("/api/users");
      const data = await res.json();
      setUsers(data || []);
    } catch (error) {
      console.error("Error fetching users:", error);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    
    try {
      if (editingId) {
        await fetch(`/api/users/${editingId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
        });
      } else {
        await fetch("/api/users", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
        });
      }
      setShowForm(false);
      setEditingId(null);
      resetForm();
      fetchUsers();
    } catch (error) {
      console.error("Error saving user:", error);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Yakin menghapus user ini?")) return;
    try {
      await fetch(`/api/users/${id}`, { method: "DELETE" });
      fetchUsers();
    } catch (error) {
      console.error("Error deleting user:", error);
    }
  }

  async function toggleActive(id: string, current: boolean) {
    try {
      await fetch(`/api/users/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !current }),
      });
      fetchUsers();
    } catch (error) {
      console.error("Error toggling user:", error);
    }
  }

  async function resetPassword(id: string) {
    if (!confirm("Reset password user ini ke default?")) return;
    try {
      const res = await fetch(`/api/users/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resetPassword: true }),
      });
      const data = await res.json();
      if (res.ok) {
        alert(`Password baru: ${data.tempPassword || "changeme123"}`);
      }
    } catch (error) {
      console.error("Error resetting password:", error);
    }
  }

  function startEdit(user: User) {
    setFormData({
      name: user.name,
      email: user.email,
      password: "",
      role: user.role,
      department: user.department || "",
    });
    setEditingId(user.id);
    setShowForm(true);
  }

  function resetForm() {
    setFormData({
      name: "",
      email: "",
      password: "",
      role: "USER",
      department: "",
    });
  }

  function formatDate(dateStr: string) {
    return new Date(dateStr).toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  return (
    <div className="bg-card-bg border border-card-border rounded-xl p-6">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-foreground">👥 Manajemen User</h3>
        <button
          onClick={() => { setShowForm(!showForm); setEditingId(null); resetForm(); }}
          className="bg-v-red text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors text-sm"
        >
          {showForm && !editingId ? "✕ Tutup" : "+ Tambah User"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-muted-bg p-4 rounded-lg mb-4 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1 text-v-body">Nama Lengkap *</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full bg-background border border-card-border rounded-lg px-3 py-2 text-foreground focus:outline-none focus:border-v-red"
                placeholder="Nama user"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 text-v-body">Email *</label>
              <input
                type="email"
                required
                disabled={!!editingId}
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full bg-background border border-card-border rounded-lg px-3 py-2 text-foreground focus:outline-none focus:border-v-red disabled:opacity-50"
                placeholder="email@anvita.com"
              />
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1 text-v-body">
                {editingId ? "Password Baru (kosongkan jika tidak diubah)" : "Password *"}
              </label>
              <input
                type="password"
                required={!editingId}
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="w-full bg-background border border-card-border rounded-lg px-3 py-2 text-foreground focus:outline-none focus:border-v-red"
                placeholder={editingId ? "Kosongkan jika tidak diubah" : "Minimal 6 karakter"}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 text-v-body">Role *</label>
              <select
                value={formData.role}
                onChange={(e) => setFormData({ ...formData, role: e.target.value as "ADMIN" | "USER" })}
                className="w-full bg-background border border-card-border rounded-lg px-3 py-2 text-foreground focus:outline-none focus:border-v-red"
              >
                <option value="USER">User (Teksniksi)</option>
                <option value="ADMIN">Admin (Supervisor/Admin Gudang)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1 text-v-body">Departemen</label>
            <input
              type="text"
              value={formData.department}
              onChange={(e) => setFormData({ ...formData, department: e.target.value })}
              className="w-full bg-background border border-card-border rounded-lg px-3 py-2 text-foreground focus:outline-none focus:border-v-red"
              placeholder="Contoh: Engineering, Produksi"
            />
          </div>

          <button type="submit" disabled={saving} className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50">
            {saving ? "Menyimpan..." : (editingId ? "Update User" : "Tambah User")}
          </button>
        </form>
      )}

      {loading ? (
        <p className="text-center text-v-body py-4">Memuat...</p>
      ) : users.length === 0 ? (
        <p className="text-center text-v-body py-4">Belum ada user</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-card-border">
                <th className="text-left py-3 px-2 text-sm font-medium text-v-body">Nama</th>
                <th className="text-left py-3 px-2 text-sm font-medium text-v-body">Email</th>
                <th className="text-left py-3 px-2 text-sm font-medium text-v-body">Role</th>
                <th className="text-left py-3 px-2 text-sm font-medium text-v-body">Status</th>
                <th className="text-left py-3 px-2 text-sm font-medium text-v-body">Dibuat</th>
                <th className="text-right py-3 px-2 text-sm font-medium text-v-body">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} className="border-b border-card-border/50 hover:bg-muted-bg/50">
                  <td className="py-3 px-2">
                    <div>
                      <p className="font-medium text-foreground">{user.name}</p>
                      {user.department && <p className="text-xs text-v-body">{user.department}</p>}
                    </div>
                  </td>
                  <td className="py-3 px-2 text-sm text-v-body">{user.email}</td>
                  <td className="py-3 px-2">
                    <span className={`text-xs px-2 py-1 rounded ${user.role === "ADMIN" ? "bg-purple-500/20 text-purple-400" : "bg-blue-500/20 text-blue-400"}`}>
                      {user.role === "ADMIN" ? "Admin" : "User"}
                    </span>
                  </td>
                  <td className="py-3 px-2">
                    <button
                      onClick={() => toggleActive(user.id, user.isActive)}
                      className={`text-xs px-2 py-1 rounded ${user.isActive ? "bg-green-500/20 text-green-400" : "bg-gray-500/20 text-gray-400"}`}
                    >
                      {user.isActive ? "Aktif" : "Nonaktif"}
                    </button>
                  </td>
                  <td className="py-3 px-2 text-sm text-v-body">{formatDate(user.createdAt)}</td>
                  <td className="py-3 px-2 text-right">
                    <div className="flex justify-end gap-2">
                      <button onClick={() => resetPassword(user.id)} className="text-yellow-500 hover:text-yellow-600 text-xs px-2 py-1" title="Reset Password">
                        🔑
                      </button>
                      <button onClick={() => startEdit(user)} className="text-blue-500 hover:text-blue-600 text-xs px-2 py-1">
                        Edit
                      </button>
                      <button onClick={() => handleDelete(user.id)} className="text-red-500 hover:text-red-600 text-xs px-2 py-1">
                        Hapus
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
