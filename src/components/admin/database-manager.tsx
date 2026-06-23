"use client";

import { useState } from "react";

export function DatabaseManager() {
  const [loading, setLoading] = useState<string | null>(null);
  const [result, setResult] = useState<{ message?: string; error?: string } | null>(null);

  async function handleSeed() {
    if (!confirm("Seed data akan menghapus semua data dan membuat data contoh. Lanjutkan?")) return;
    
    setLoading("seed");
    setResult(null);
    
    try {
      const res = await fetch("/api/seed", { method: "POST" });
      const data = await res.json();
      
      if (res.ok) {
        setResult({ message: data.message || "Seed berhasil!" });
      } else {
        setResult({ error: data.error || "Gagal seed data" });
      }
    } catch (error) {
      setResult({ error: "Terjadi kesalahan" });
    } finally {
      setLoading(null);
    }
  }

  async function handleClear() {
    if (!confirm("PERINGATAN: Semua data akan dihapus permanen! Lanjutkan?")) return;
    if (!confirm("Anda yakin? Ketik OK untuk konfirmasi.")) return;
    
    setLoading("clear");
    setResult(null);
    
    try {
      const res = await fetch("/api/seed?action=clear", { method: "POST" });
      const data = await res.json();
      
      if (res.ok) {
        setResult({ message: data.message || "Data berhasil dihapus!" });
      } else {
        setResult({ error: data.error || "Gagal hapus data" });
      }
    } catch (error) {
      setResult({ error: "Terjadi kesalahan" });
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="bg-card-bg border border-card-border rounded-xl p-6">
      <h3 className="text-lg font-semibold text-foreground mb-4">🗄️ Manajemen Database</h3>
      
      <div className="space-y-4">
        <div className="bg-muted-bg p-4 rounded-lg border border-card-border">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-foreground">🌱 Seed Data</p>
              <p className="text-sm text-v-body mt-1">
                Membuat data contoh untuk testing (kategori, suku cadang, transaksi, dll)
              </p>
            </div>
            <button
              onClick={handleSeed}
              disabled={loading !== null}
              className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
            >
              {loading === "seed" ? "Memproses..." : "Seed Data"}
            </button>
          </div>
        </div>

        <div className="bg-muted-bg p-4 rounded-lg border border-red-500/30">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-red-500">⚠️ Clear Data</p>
              <p className="text-sm text-v-body mt-1">
                Menghapus semua data suku cadang dan transaksi. Data user tetap terjaga.
              </p>
            </div>
            <button
              onClick={handleClear}
              disabled={loading !== null}
              className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
            >
              {loading === "clear" ? "Memproses..." : "Clear Data"}
            </button>
          </div>
        </div>

        {result && (
          <div className={`p-4 rounded-lg ${result.error ? "bg-red-500/10 border border-red-500/30" : "bg-green-500/10 border border-green-500/30"}`}>
            {result.error ? (
              <p className="text-red-500">❌ {result.error}</p>
            ) : (
              <p className="text-green-500">✓ {result.message}</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
