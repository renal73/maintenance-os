"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";

interface Part {
  id: string;
  name: string;
  stock: number;
  rackLocation?: string;
  price: number;
}

interface Purpose {
  id: string;
  purpose: string;
}

interface Machine {
  id: string;
  name: string;
  code: string;
}

export default function TransactionsPage() {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === "ADMIN";

  const [activeTab, setActiveTab] = useState<"outbound" | "inbound">("outbound");
  const [parts, setParts] = useState<Part[]>([]);
  const [purposes, setPurposes] = useState<Purpose[]>([]);
  const [machines, setMachines] = useState<Machine[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Form state
  const [selectedPart, setSelectedPart] = useState<Part | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [purposeId, setPurposeId] = useState("");
  const [machineId, setMachineId] = useState("");
  const [price, setPrice] = useState(0);
  const [vendor, setVendor] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchParts();
    fetchPurposes();
    fetchMachines();
    fetchTransactions();
  }, [activeTab]);

  async function fetchParts() {
    try {
      const res = await fetch("/api/parts");
      const data = await res.json();
      setParts(data.data || []);
    } catch (error) {
      console.error("Error fetching parts:", error);
    }
  }

  async function fetchPurposes() {
    try {
      const res = await fetch("/api/purposes");
      const data = await res.json();
      setPurposes(data || []);
    } catch (error) {
      console.error("Error fetching purposes:", error);
    }
  }

  async function fetchMachines() {
    try {
      const res = await fetch("/api/machines");
      const data = await res.json();
      setMachines(data || []);
    } catch (error) {
      console.error("Error fetching machines:", error);
    }
  }

  async function fetchTransactions() {
    setLoading(true);
    try {
      const res = await fetch(`/api/transactions?type=${activeTab}`);
      const data = await res.json();
      setTransactions(data.data || []);
    } catch (error) {
      console.error("Error fetching transactions:", error);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedPart) return;

    setSubmitting(true);
    try {
      const payload = {
        type: activeTab,
        partId: selectedPart.id,
        quantity: parseInt(quantity.toString()),
        ...(activeTab === "outbound" && { purposeId, machineId }),
        ...(activeTab === "inbound" && { price: parseFloat(price.toString()), vendor }),
      };

      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setSelectedPart(null);
        setQuantity(1);
        setPurposeId("");
        setMachineId("");
        setPrice(0);
        setVendor("");
        fetchTransactions();
        fetchParts();
        alert("Transaksi berhasil dicatat!");
      } else {
        const error = await res.json();
        alert(error.error || "Gagal mencatat transaksi");
      }
    } catch (error) {
      console.error("Error submitting transaction:", error);
      alert("Terjadi kesalahan");
    } finally {
      setSubmitting(false);
    }
  }

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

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
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">📋 Transaksi Barang</h1>
        <p className="text-sm text-v-body mt-1">Pencatatan barang masuk dan keluar inventaris</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-4 mb-6">
        <button
          onClick={() => setActiveTab("outbound")}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            activeTab === "outbound"
              ? "bg-v-red text-white"
              : "bg-card-bg text-v-body hover:bg-muted-bg"
          }`}
        >
          Barang Keluar
        </button>
        {isAdmin && (
          <button
            onClick={() => setActiveTab("inbound")}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              activeTab === "inbound"
                ? "bg-green-600 text-white"
                : "bg-card-bg text-v-body hover:bg-muted-bg"
            }`}
          >
            Barang Masuk
          </button>
        )}
      </div>

      {/* Transaction Form */}
      <div className="bg-card-bg border border-card-border rounded-xl p-6 mb-6">
        <h2 className="text-lg font-semibold mb-4 text-foreground">
          {activeTab === "outbound" ? "Catat Barang Keluar" : "Catat Barang Masuk"}
        </h2>
        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Part Selection */}
          <div className="md:col-span-2">
            <label className="block text-sm font-medium mb-1 text-v-body">Pilih Suku Cadang *</label>
            <select
              required
              value={selectedPart?.id || ""}
              onChange={(e) => {
                const part = parts.find((p) => p.id === e.target.value);
                setSelectedPart(part || null);
                if (part) setPrice(part.price);
              }}
              className="w-full bg-background border border-card-border rounded-lg px-3 py-2 text-foreground focus:outline-none focus:border-v-red"
            >
              <option value="">-- Pilih Suku Cadang --</option>
              {parts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.id} - {p.name} (Stok: {p.stock})
                </option>
              ))}
            </select>
            {selectedPart && (
              <div className="mt-2 text-sm text-v-body bg-muted-bg p-3 rounded-lg border border-card-border">
                <p>Lokasi: {selectedPart.rackLocation || "-"}</p>
                <p>Harga: {formatCurrency(selectedPart.price)}</p>
                {activeTab === "outbound" && (
                  <p className="text-orange-500 mt-1">Stok tersedia: {selectedPart.stock}</p>
                )}
              </div>
            )}
          </div>

          {/* Quantity */}
          <div>
            <label className="block text-sm font-medium mb-1 text-v-body">Jumlah *</label>
            <input
              type="number"
              required
              min="1"
              max={activeTab === "outbound" ? selectedPart?.stock : undefined}
              value={quantity}
              onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
              className="w-full bg-background border border-card-border rounded-lg px-3 py-2 text-foreground focus:outline-none focus:border-v-red"
            />
          </div>

          {activeTab === "outbound" ? (
            <>
              {/* Purpose */}
              <div>
                <label className="block text-sm font-medium mb-1 text-v-body">Tujuan Penggunaan</label>
                <select
                  value={purposeId}
                  onChange={(e) => setPurposeId(e.target.value)}
                  className="w-full bg-background border border-card-border rounded-lg px-3 py-2 text-foreground focus:outline-none focus:border-v-red"
                >
                  <option value="">-- Pilih Tujuan --</option>
                  {purposes.map((p) => (
                    <option key={p.id} value={p.id}>{p.purpose}</option>
                  ))}
                </select>
              </div>

              {/* Machine */}
              <div>
                <label className="block text-sm font-medium mb-1 text-v-body">Mesin (Opsional)</label>
                <select
                  value={machineId}
                  onChange={(e) => setMachineId(e.target.value)}
                  className="w-full bg-background border border-card-border rounded-lg px-3 py-2 text-foreground focus:outline-none focus:border-v-red"
                >
                  <option value="">-- Pilih Mesin --</option>
                  {machines.map((m) => (
                    <option key={m.id} value={m.id}>{m.code} - {m.name}</option>
                  ))}
                </select>
              </div>
            </>
          ) : (
            <>
              {/* Price */}
              <div>
                <label className="block text-sm font-medium mb-1 text-v-body">Harga Beli *</label>
                <input
                  type="number"
                  required
                  min="0"
                  value={price}
                  onChange={(e) => setPrice(parseFloat(e.target.value) || 0)}
                  className="w-full bg-background border border-card-border rounded-lg px-3 py-2 text-foreground focus:outline-none focus:border-v-red"
                />
              </div>

              {/* Vendor */}
              <div>
                <label className="block text-sm font-medium mb-1 text-v-body">Vendor/Supplier</label>
                <input
                  type="text"
                  value={vendor}
                  onChange={(e) => setVendor(e.target.value)}
                  className="w-full bg-background border border-card-border rounded-lg px-3 py-2 text-foreground focus:outline-none focus:border-v-red"
                  placeholder="Nama vendor"
                />
              </div>
            </>
          )}

          <div className="md:col-span-3">
            <button
              type="submit"
              disabled={submitting || !selectedPart}
              className="bg-v-red text-white px-6 py-2 rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {submitting ? "Menyimpan..." : "Simpan Transaksi"}
            </button>
          </div>
        </form>
      </div>

      {/* Transaction History */}
      <div className="bg-card-bg border border-card-border rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-card-border">
          <h2 className="text-lg font-semibold text-foreground">
            Riwayat {activeTab === "outbound" ? "Barang Keluar" : "Barang Masuk"}
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-muted-bg">
              <tr>
                <th className="px-4 py-3 text-left text-sm font-semibold text-v-body">Tanggal</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-v-body">Part ID</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-v-body">Nama Part</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-v-body">Jumlah</th>
                {activeTab === "outbound" && (
                  <>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-v-body">Tujuan</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-v-body">Mesin</th>
                  </>
                )}
                {activeTab === "inbound" && (
                  <>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-v-body">Harga</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-v-body">Vendor</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-card-border">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-v-body">
                    Memuat...
                  </td>
                </tr>
              ) : transactions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-v-body">
                    Belum ada transaksi
                  </td>
                </tr>
              ) : (
                transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-muted-bg/50 transition-colors">
                    <td className="px-4 py-3 text-sm text-foreground">{formatDate(tx.createdAt)}</td>
                    <td className="px-4 py-3 text-sm font-mono text-foreground">{tx.partId}</td>
                    <td className="px-4 py-3 text-sm text-foreground">{tx.part?.name || "-"}</td>
                    <td className="px-4 py-3">
                      <span className={`font-medium ${
                        activeTab === "outbound" ? "text-red-500" : "text-green-500"
                      }`}>
                        {activeTab === "outbound" ? "-" : "+"}{tx.quantity}
                      </span>
                    </td>
                    {activeTab === "outbound" && (
                      <>
                        <td className="px-4 py-3 text-sm text-v-body">{tx.purpose?.purpose || "-"}</td>
                        <td className="px-4 py-3 text-sm text-v-body">{tx.machine?.name || "-"}</td>
                      </>
                    )}
                    {activeTab === "inbound" && (
                      <>
                        <td className="px-4 py-3 text-sm text-foreground">{formatCurrency(tx.price)}</td>
                        <td className="px-4 py-3 text-sm text-v-body">{tx.vendor || "-"}</td>
                      </>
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
