"use client";

import { useState, useRef } from "react";

export function CsvImport() {
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<{ success?: number; errors?: string[] } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setResult(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/import-csv", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      
      if (res.ok) {
        setResult({ success: data.imported || 0, errors: data.errors || [] });
        if (fileInputRef.current) fileInputRef.current.value = "";
      } else {
        setResult({ errors: [data.error || "Gagal import data"] });
      }
    } catch (error) {
      setResult({ errors: ["Terjadi kesalahan saat upload"] });
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="bg-card-bg border border-card-border rounded-xl p-6">
      <h3 className="text-lg font-semibold text-foreground mb-4">📤 Import Data CSV</h3>
      
      <div className="border-2 border-dashed border-card-border rounded-lg p-8 text-center hover:border-v-red/50 transition-colors">
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv"
          onChange={handleUpload}
          disabled={uploading}
          className="hidden"
          id="csv-upload"
        />
        <label htmlFor="csv-upload" className="cursor-pointer">
          <div className="text-4xl mb-3">📄</div>
          <p className="text-foreground font-medium mb-1">
            {uploading ? "Mengupload..." : "Klik untuk upload file CSV"}
          </p>
          <p className="text-sm text-v-body">Format: Part ID, Nama, Kategori, Stok, Min Stock, Harga, Lokasi Rak, Vendor</p>
        </label>
      </div>

      {result && (
        <div className={`mt-4 p-4 rounded-lg ${result.errors?.length ? "bg-red-500/10 border border-red-500/30" : "bg-green-500/10 border border-green-500/30"}`}>
          {result.success !== undefined && (
            <p className="text-green-500 font-medium">✓ Berhasil import {result.success} item</p>
          )}
          {result.errors && result.errors.length > 0 && (
            <div className="mt-2">
              <p className="text-red-500 font-medium">Error:</p>
              <ul className="text-sm text-red-400 mt-1 list-disc list-inside">
                {result.errors.slice(0, 5).map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
                {result.errors.length > 5 && <li>...dan {result.errors.length - 5} error lainnya</li>}
              </ul>
            </div>
          )}
        </div>
      )}

      <div className="mt-4 p-4 bg-muted-bg rounded-lg">
        <p className="text-sm font-medium text-foreground mb-2">📋 Format CSV yang diharapkan:</p>
        <code className="text-xs text-v-body block bg-card-bg p-2 rounded overflow-x-auto">
          id,name,description,categoryId,stock,minStockAlert,price,rackLocation,vendor<br />
          SP-001,Bearing 6205,Baru,numeric,10,5,25000,Rak A1,PT Suplier ABC
        </code>
      </div>
    </div>
  );
}
