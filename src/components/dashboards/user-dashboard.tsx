"use client";

import React, { useState } from "react";
import { useSession } from "next-auth/react";
import { useMaintenance, WorkOrder, WOClassification, WOPriority } from "@/lib/store";
import { SpotlightCard } from "@/components/animations/spotlight-card";
import { Plus, CheckCircle2, Clock, AlertTriangle, X, Star, FileText, ChevronRight, Image, Upload, Loader2 } from "lucide-react";

import { motion, AnimatePresence } from "framer-motion";

interface UserDashboardProps {
  activeSection: string;
  onNavigate: (section: string) => void;
}

export function UserDashboard({ activeSection, onNavigate }: UserDashboardProps) {
  const { data: session } = useSession();
  const userName = session?.user?.name || "Operator Pemohon";

  const { workOrders, addWorkOrder, logs, updateWorkOrderStatus, verifyAndCloseWorkOrder } = useMaintenance();
  
  // States
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedWO, setSelectedWO] = useState<WorkOrder | null>(null);
  
  // Form States
  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("Gedung A - Produksi 1");
  const [classification, setClassification] = useState<WOClassification>("ELECTRIC");
  const [priority, setPriority] = useState<WOPriority>("MEDIUM");
  const [description, setDescription] = useState("");

  // Attachment States
  const [attachmentFiles, setAttachmentFiles] = useState<File[]>([]);
  const [attachmentPreviews, setAttachmentPreviews] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);


  // Handle file selection (from input or drag & drop)
  const processFiles = (files: FileList | File[]) => {
    const fileArray = Array.from(files);
    const validFiles = fileArray.filter(f => {
      if (!f.type.startsWith("image/")) {
        setUploadError(`File "${f.name}" bukan gambar.`);
        return false;
      }
      if (f.size > 5 * 1024 * 1024) {
        setUploadError(`File "${f.name}" melebihi batas 5MB.`);
        return false;
      }
      return true;
    });

    const combined = [...attachmentFiles, ...validFiles].slice(0, 3); // max 3 files
    setAttachmentFiles(combined);
    setUploadError(null);

    // Generate previews
    const previewPromises = combined.map(f => {
      return new Promise<string>(resolve => {
        const reader = new FileReader();
        reader.onload = e => resolve(e.target?.result as string);
        reader.readAsDataURL(f);
      });
    });
    Promise.all(previewPromises).then(setAttachmentPreviews);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) processFiles(e.target.files);
    e.target.value = ""; // reset input so same file can be re-added
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => setIsDragOver(false);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files) processFiles(e.dataTransfer.files);
  };

  const removeAttachment = (index: number) => {
    setAttachmentFiles(prev => prev.filter((_, i) => i !== index));
    setAttachmentPreviews(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      alert("Harap isi Judul dan Deskripsi kerusakan!");
      return;
    }

    setIsUploading(true);
    setUploadError(null);
    let attachmentUrls: string[] = [];

    // Upload files first (if any)
    if (attachmentFiles.length > 0) {
      try {
        const formData = new FormData();
        attachmentFiles.forEach(f => formData.append("file", f));
        const res = await fetch("/api/v1/upload", { method: "POST", body: formData });
        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.error || "Gagal mengunggah foto.");
        }
        const data = await res.json();
        attachmentUrls = data.urls || [];
      } catch (err: any) {
        setUploadError(err.message || "Gagal mengunggah foto.");
        setIsUploading(false);
        return;
      }
    }

    try {
      await addWorkOrder({
        title,
        location,
        classification,
        priority,
        description,
        requestedBy: "Rian Hidayat (Operator)",
        attachmentUrls,
      });

      // Reset Form
      setTitle("");
      setDescription("");
      setClassification("ELECTRIC");
      setPriority("MEDIUM");
      setLocation("Gedung A - Produksi 1");
      setAttachmentFiles([]);
      setAttachmentPreviews([]);
      setUploadError(null);
      setIsFormOpen(false);
    } catch {
      setUploadError("Gagal mengirim laporan. Coba lagi.");
    } finally {
      setIsUploading(false);
    }
  };


  // Get status color
  const getStatusBadge = (status: WorkOrder["status"]) => {
    const badges: Record<WorkOrder["status"], { label: string; style: string }> = {
      SUBMITTED: { label: "Terkirim", style: "bg-v-soft text-v-ink border-v-mute/30" },
      ASSIGNED: { label: "Ditugaskan", style: "bg-blue-500/10 text-blue-500 border-blue-500/30" },
      IN_PROGRESS: { label: "Dikerjakan", style: "bg-amber-500/10 text-amber-500 border-amber-500/30 animate-pulse" },
      ON_HOLD: { label: "Tertunda (Part)", style: "bg-purple-500/10 text-purple-500 border-purple-500/30" },
      PENDING_CHECK: { label: "Perlu Verifikasi", style: "bg-cyan-500/10 text-cyan-500 border-cyan-500/30" },
      COMPLETED: { label: "Selesai", style: "bg-emerald-500/10 text-emerald-500 border-emerald-500/30" },
      CLOSED: { label: "Ditutup", style: "bg-emerald-600 text-v-ondark border-transparent" },
    };
    const current = badges[status] || { label: status, style: "" };
    return (
      <span className={`px-2.5 py-1 rounded-pill-md text-xs font-bold uppercase tracking-wider border ${current.style}`}>
        {current.label}
      </span>
    );
  };

  // Get priority badge
  const getPriorityBadge = (prio: WOPriority) => {
    const badges: Record<WOPriority, { label: string; style: string }> = {
      LOW: { label: "Rendah", style: "text-emerald-500 bg-emerald-500/10" },
      MEDIUM: { label: "Sedang", style: "text-amber-500 bg-amber-500/10" },
      HIGH: { label: "Tinggi", style: "text-orange-500 bg-orange-500/10" },
      CRITICAL: { label: "Gawat", style: "text-red-500 bg-red-500/10" },
    };
    return (
      <span className={`px-2 py-0.5 rounded text-xs font-semibold uppercase ${badges[prio].style}`}>
        {badges[prio].label}
      </span>
    );
  };

  // Get user specific WOs (mock)
  const userWOs = workOrders.filter(wo => wo.requestedBy.includes("Rian Hidayat") || wo.status !== "CLOSED");

  // Summary counts
  const totalSubmitted = userWOs.length;
  const activeWOsCount = userWOs.filter(wo => ["SUBMITTED", "ASSIGNED", "IN_PROGRESS", "ON_HOLD", "PENDING_CHECK"].includes(wo.status)).length;
  const completedCount = userWOs.filter(wo => wo.status === "CLOSED").length;

  return (
    <div className="w-full px-4 md:px-6 py-6">

      {/* Section: Dashboard Overview */}
      {activeSection === "dashboard" && (
        <div className="space-y-6">
          {/* Welcome Header Caption */}
          <div className="border-l-2 border-v-red pl-4 py-1.5 mb-6">
            <h2 className="text-xl font-bold tracking-tight text-v-ink">Selamat Datang, {userName}</h2>
            <p className="text-xs text-v-body mt-1 max-w-2xl leading-relaxed">
              Laporkan gangguan mesin atau kendala fasilitas dengan cepat, pantau progres tiket Anda, dan verifikasi hasil pekerjaan setelah selesai.
            </p>
          </div>
          {/* KPI Cards */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div className="bg-card-bg border border-card-border p-5 rounded-card">
              <div className="flex justify-between items-center mb-3">
                <span className="text-v-body text-xs font-bold uppercase tracking-wider">Total Laporan</span>
                <FileText className="w-4 h-4 text-v-red" />
              </div>
              <p className="text-4xl font-extrabold text-foreground">{totalSubmitted}</p>
            </div>
            <div className="bg-card-bg border border-card-border p-5 rounded-card">
              <div className="flex justify-between items-center mb-3">
                <span className="text-v-body text-xs font-bold uppercase tracking-wider">Diproses</span>
                <Clock className="w-4 h-4 text-amber-500" />
              </div>
              <p className="text-4xl font-extrabold text-amber-500">{activeWOsCount}</p>
            </div>
            <div className="bg-card-bg border border-card-border p-5 rounded-card">
              <div className="flex justify-between items-center mb-3">
                <span className="text-v-body text-xs font-bold uppercase tracking-wider">Selesai</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              </div>
              <p className="text-4xl font-extrabold text-emerald-500">{completedCount}</p>
            </div>
          </div>

          {/* Quick Action */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              onClick={() => setIsFormOpen(true)}
              className="flex items-center gap-3 p-4 bg-v-red text-white rounded-card hover:bg-v-red/90 transition-all cursor-pointer"
            >
              <Plus className="w-5 h-5" />
              <div className="text-left">
                <p className="text-sm font-bold">Buat Laporan Baru</p>
                <p className="text-xs opacity-80">Laporkan kerusakan mesin atau fasilitas</p>
              </div>
            </button>
            <button onClick={() => onNavigate("reports")} className="flex items-center gap-3 p-4 bg-card-bg border border-card-border rounded-card hover:border-v-red/40 transition-all cursor-pointer">
              <FileText className="w-5 h-5 text-v-red" />
              <div className="text-left">
                <p className="text-sm font-bold text-foreground">Riwayat Laporan</p>
                <p className="text-xs text-v-body">Pantau status laporan Anda</p>
              </div>
            </button>
          </div>
        </div>
      )}

      {/* Section: Reports (Kanban/List View) */}
      {(activeSection === "kanban" || activeSection === "reports") && (
        <div className="space-y-4">
          {/* Action bar */}
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-foreground">Riwayat Laporan Kerusakan</h2>
            <button
              onClick={() => setIsFormOpen(true)}
              className="flex items-center gap-1.5 bg-v-red text-white px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider hover:bg-v-red/90 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Laporan Baru
            </button>
          </div>

        {/* Content Section */}
        <div className="bg-card-bg border border-card-border rounded-card overflow-hidden">

        {userWOs.length === 0 ? (
          <div className="py-20 text-center text-v-body">
            <AlertTriangle className="w-12 h-12 text-v-red/50 mx-auto mb-4" />
            <p className="text-base font-semibold">Belum ada laporan kerusakan yang diajukan.</p>
            <p className="text-xs text-v-mute mt-1">Silakan klik &apos;Buat Laporan Baru&apos; untuk memulai.</p>
          </div>
        ) : (
          <div className="divide-y divide-card-border">
            {userWOs.map((wo) => (
              <div
                key={wo.id}
                onClick={() => setSelectedWO(wo)}
                className="p-6 hover:bg-v-soft/50 dark:hover:bg-card-raised transition-colors duration-200 cursor-pointer flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-2 flex-wrap">
                    <span className="text-xs font-mono font-bold text-v-red tracking-wider">{wo.woNumber}</span>
                    {getStatusBadge(wo.status)}
                    {getPriorityBadge(wo.priority)}
                  </div>
                  <h3 className="text-lg font-bold text-v-ink leading-snug">{wo.title}</h3>
                  <p className="text-xs text-v-body mt-1">
                    Lokasi: <span className="font-semibold text-v-ink">{wo.location}</span> &bull; Klasifikasi: <span className="font-semibold text-v-ink">{wo.classification}</span>
                  </p>
                  <p className="text-sm text-v-body mt-2 line-clamp-1">{wo.description}</p>
                </div>
                <div className="flex items-center gap-4 self-end md:self-center">
                  <span className="text-xs text-v-mute font-mono">
                    {new Date(wo.createdAt).toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                  <ChevronRight className="w-5 h-5 text-v-mute" />
                </div>
              </div>
            ))}
          </div>
        )}
        </div>
        </div>
      )}

      {/* Slide-over Form Panel */}
      <AnimatePresence>
        {isFormOpen && (
          <div className="fixed inset-0 z-50 flex justify-end">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsFormOpen(false)}
              className="absolute inset-0 bg-black"
            />
            {/* Drawer */}
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 20, stiffness: 200 }}
              className="relative w-full max-w-lg h-full bg-background border-l border-card-border p-6 md:p-8 flex flex-col justify-between overflow-y-auto"
            >
              <div>
                <div className="flex items-center justify-between mb-8">
                  <h2 className="text-xl font-bold uppercase tracking-wider text-v-ink">Lapor Kerusakan</h2>
                  <button
                    onClick={() => setIsFormOpen(false)}
                    className="p-1.5 rounded-full hover:bg-v-soft/80 text-v-mute hover:text-v-ink cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Title */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-v-body mb-2">
                      Judul Kerusakan / Mesin *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Contoh: Mesin Conveyor Utama Macet"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="w-full bg-input-bg border border-input-border rounded-card px-4 py-2.5 text-sm text-v-ink focus:outline-none focus:ring-1 focus:ring-v-red"
                    />
                  </div>

                  {/* Location */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-v-body mb-2">
                      Lokasi / Area Kerja
                    </label>
                    <select
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      className="w-full bg-input-bg border border-input-border rounded-card px-4 py-2.5 text-sm text-v-ink focus:outline-none focus:ring-1 focus:ring-v-red"
                    >
                      <option value="Gedung A - Produksi 1">Gedung A - Produksi 1</option>
                      <option value="Gedung B - Area Utilitas">Gedung B - Area Utilitas</option>
                      <option value="Gedung C - Ruang Server Utama">Gedung C - Ruang Server Utama</option>
                      <option value="Gedung D - Loading Dock Barat">Gedung D - Loading Dock Barat</option>
                      <option value="Gedung E - Lab QA Lantai 2">Gedung E - Lab QA Lantai 2</option>
                    </select>
                  </div>

                  {/* Grid Classification & Priority */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-v-body mb-2">
                        Klasifikasi
                      </label>
                      <select
                        value={classification}
                        onChange={(e) => setClassification(e.target.value as WOClassification)}
                        className="w-full bg-input-bg border border-input-border rounded-card px-4 py-2.5 text-sm text-v-ink focus:outline-none focus:ring-1 focus:ring-v-red"
                      >
                        <option value="ELECTRIC">Listrik (Electric)</option>
                        <option value="MECHANIC">Mekanik (Mechanic)</option>
                        <option value="OTHER">Lain-lain</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-v-body mb-2">
                        Prioritas
                      </label>
                      <select
                        value={priority}
                        onChange={(e) => setPriority(e.target.value as WOPriority)}
                        className="w-full bg-input-bg border border-input-border rounded-card px-4 py-2.5 text-sm text-v-ink focus:outline-none focus:ring-1 focus:ring-v-red"
                      >
                        <option value="LOW">Rendah</option>
                        <option value="MEDIUM">Sedang</option>
                        <option value="HIGH">Tinggi</option>
                        <option value="CRITICAL">Gawat (Critical)</option>
                      </select>
                    </div>
                  </div>

                  {/* Description */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-v-body mb-2">
                      Deskripsi Detail Kerusakan *
                    </label>
                    <textarea
                      required
                      rows={4}
                      placeholder="Jelaskan apa yang salah, kronologi kejadian, dan dampak ke produksi..."
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className="w-full bg-input-bg border border-input-border rounded-card px-4 py-2.5 text-sm text-v-ink focus:outline-none focus:ring-1 focus:ring-v-red resize-none"
                    />
                  </div>

                  {/* Photo Attachment Upload */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-v-body mb-2">
                      Lampiran Foto
                      <span className="ml-2 text-[10px] font-normal text-v-mute normal-case">(Opsional · Maks 3 file · Maks 5MB/file · JPG/PNG/WEBP)</span>
                    </label>

                    {/* Drop Zone */}
                    <label
                      htmlFor="photo-upload-input"
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      onDrop={handleDrop}
                      className={`flex flex-col items-center justify-center gap-2 border-2 border-dashed rounded-card p-5 cursor-pointer transition-all duration-200 ${
                        isDragOver
                          ? "border-v-red bg-v-red/5 scale-[1.01]"
                          : attachmentFiles.length >= 3
                          ? "border-v-mute/30 bg-muted-bg cursor-not-allowed opacity-60"
                          : "border-input-border hover:border-v-red/60 hover:bg-v-red/5"
                      }`}
                    >
                      <Upload className={`w-6 h-6 ${isDragOver ? "text-v-red" : "text-v-body"}`} />
                      <span className="text-xs font-semibold text-v-body text-center">
                        {attachmentFiles.length >= 3
                          ? "Batas 3 foto tercapai"
                          : isDragOver
                          ? "Lepas untuk mengunggah..."
                          : "Seret & lepas foto di sini, atau klik untuk pilih file"}
                      </span>
                      <input
                        id="photo-upload-input"
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        disabled={attachmentFiles.length >= 3}
                        onChange={handleFileInputChange}
                      />
                    </label>

                    {/* Error message */}
                    {uploadError && (
                      <p className="text-xs text-red-500 font-semibold mt-2 flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        {uploadError}
                      </p>
                    )}

                    {/* Previews */}
                    {attachmentPreviews.length > 0 && (
                      <div className="flex gap-3 mt-3 flex-wrap">
                        {attachmentPreviews.map((src, idx) => (
                          <div key={idx} className="relative group">
                            <img
                              src={src}
                              alt={`Preview ${idx + 1}`}
                              className="w-20 h-20 object-cover rounded-card border border-card-border"
                            />
                            <button
                              type="button"
                              onClick={() => removeAttachment(idx)}
                              className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                            <span className="absolute bottom-0 left-0 right-0 text-[9px] text-center bg-black/50 text-white rounded-b-card py-0.5 truncate px-1">
                              {attachmentFiles[idx]?.name}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                </form>
              </div>

              {/* Submit / Cancel Buttons */}
              <div className="flex gap-4 border-t border-card-border pt-6 mt-8">
                <button
                  type="button"
                  onClick={() => {
                    setIsFormOpen(false);
                    setAttachmentFiles([]);
                    setAttachmentPreviews([]);
                    setUploadError(null);
                  }}
                  disabled={isUploading}
                  className="flex-1 bg-v-soft text-v-ink hover:bg-v-mute/20 py-3 rounded-pill-lg text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={isUploading}
                  className="flex-1 bg-v-red text-v-ondark hover:bg-v-red/90 py-3 rounded-pill-lg text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-70 flex items-center justify-center gap-2"
                >
                  {isUploading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Mengirim...
                    </>
                  ) : (
                    "Kirim Laporan"
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Ticket Details Panel */}
      <AnimatePresence>
        {selectedWO && (
          <div className="fixed inset-0 z-50 flex justify-end">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedWO(null)}
              className="absolute inset-0 bg-black"
            />
            {/* Drawer */}
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 22, stiffness: 180 }}
              className="relative w-full max-w-xl h-full bg-background border-l border-card-border p-6 md:p-8 flex flex-col justify-between overflow-y-auto"
            >
              <div>
                <div className="flex items-center justify-between mb-6">
                  <span className="text-sm font-mono font-bold text-v-red">{selectedWO.woNumber}</span>
                  <button
                    onClick={() => setSelectedWO(null)}
                    className="p-1.5 rounded-full hover:bg-v-soft/80 text-v-mute hover:text-v-ink cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="mb-6">
                  <div className="flex items-center gap-3 mb-2 flex-wrap">
                    {getStatusBadge(selectedWO.status)}
                    {getPriorityBadge(selectedWO.priority)}
                  </div>
                  <h2 className="text-xl md:text-2xl font-bold text-v-ink leading-tight">{selectedWO.title}</h2>
                  <p className="text-xs text-v-body mt-1.5">
                    Dilaporkan oleh: <span className="font-semibold text-v-ink">{selectedWO.requestedBy}</span> &bull; {new Date(selectedWO.createdAt).toLocaleString("id-ID")}
                  </p>
                </div>

                <div className="space-y-6">
                  <div className="bg-v-soft/50 dark:bg-card-raised p-4 rounded-card">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-v-body mb-1">
                      Deskripsi Kerusakan
                    </span>
                    <p className="text-sm text-v-ink whitespace-pre-wrap">{selectedWO.description}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-v-body mb-0.5">
                        Area / Lokasi
                      </span>
                      <span className="text-sm font-semibold text-v-ink">{selectedWO.location}</span>
                    </div>
                    <div>
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-v-body mb-0.5">
                        Klasifikasi
                      </span>
                      <span className="text-sm font-semibold text-v-ink">{selectedWO.classification}</span>
                    </div>
                  </div>

                  {/* Photo Attachments */}
                  {selectedWO.attachments && selectedWO.attachments.length > 0 && (
                    <div>
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-v-body mb-2">
                        Lampiran Foto ({selectedWO.attachments.length})
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {selectedWO.attachments.map((url, idx) => (
                          <a
                            key={idx}
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="relative group block"
                            title="Klik untuk lihat ukuran penuh"
                          >
                            <img
                              src={url}
                              alt={`Lampiran ${idx + 1}`}
                              className="w-24 h-24 object-cover rounded-card border border-card-border hover:border-v-red transition-colors"
                            />
                            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 rounded-card transition-all flex items-center justify-center">
                              <Image className="w-5 h-5 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                            </div>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {selectedWO.adminNotes && (
                    <div className="border border-v-red/20 bg-v-red/5 p-4 rounded-card">
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-v-red mb-1">
                        Catatan & Instruksi Admin
                      </span>
                      <p className="text-sm text-v-ink">{selectedWO.adminNotes}</p>
                    </div>
                  )}

                  {/* Flow Progress Step Bar */}
                  <div>
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-v-body mb-3">
                      Alur Status Pekerjaan
                    </span>
                    <div className="flex items-center justify-between relative">
                      <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-v-mute/20 -translate-y-1/2 z-0" />
                      
                      {/* Check points */}
                      {["SUBMITTED", "ASSIGNED", "IN_PROGRESS", "PENDING_CHECK", "CLOSED"].map((s, idx) => {
                        const statusSteps = ["SUBMITTED", "ASSIGNED", "IN_PROGRESS", "PENDING_CHECK", "CLOSED"];
                        const currentIdx = statusSteps.indexOf(selectedWO.status === "ON_HOLD" ? "IN_PROGRESS" : selectedWO.status === "COMPLETED" ? "PENDING_CHECK" : selectedWO.status);
                        const isActive = idx <= currentIdx;
                        const isCurrent = idx === currentIdx;

                        return (
                          <div key={s} className="relative z-10 flex flex-col items-center">
                            <div
                              className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold border ${
                                isCurrent
                                  ? "bg-v-red text-v-ondark border-v-red scale-110"
                                  : isActive
                                  ? "bg-v-ink text-v-ondark border-v-ink dark:bg-v-ondark dark:text-v-ink dark:border-v-ondark"
                                  : "bg-background text-v-mute border-v-mute/40"
                              }`}
                            >
                              {idx + 1}
                            </div>
                            <span className="text-[9px] font-semibold uppercase mt-1 tracking-tighter text-v-mute hidden md:block">
                              {s === "SUBMITTED" ? "Kirim" : 
                               s === "ASSIGNED" ? "Tugaskan" :
                               s === "IN_PROGRESS" ? "Kerja" :
                               s === "PENDING_CHECK" ? "Cek" : "Tutup"}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Activity Log Timeline */}
                  <div>
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-v-body mb-3">
                      Linimasa Aktivitas
                    </span>
                    <div className="space-y-3 font-sans">
                      {logs
                        .filter((log) => log.woId === selectedWO.id)
                        .map((log) => (
                          <div key={log.id} className="text-xs flex gap-3 border-l-2 border-v-mute/25 pl-4 pb-2 relative">
                            <div className="absolute w-2 h-2 rounded-full bg-v-red -left-[5px] top-1" />
                            <div className="flex-1">
                              <div className="flex items-center justify-between text-v-mute">
                                <span className="font-bold text-v-ink">{log.userName}</span>
                                <span>{new Date(log.createdAt).toLocaleTimeString("id-ID")}</span>
                              </div>
                              <p className="font-semibold text-v-red mt-0.5">{log.action}</p>
                              {log.note && <p className="text-v-body mt-1">{log.note}</p>}
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>

                  {/* Closure & Rating (If PENDING_CHECK) */}
                  {selectedWO.status === "PENDING_CHECK" && (
                    <div className="border border-cyan-500/30 bg-cyan-500/5 p-5 rounded-card mt-6">
                      <h4 className="text-sm font-bold uppercase tracking-wider text-v-ink flex items-center gap-2 mb-2">
                        <CheckCircle2 className="w-5 h-5 text-cyan-500" />
                        Verifikasi Penyelesaian Pekerjaan
                      </h4>
                      <p className="text-xs text-v-body mb-4">
                        Pekerjaan telah selesai diperbaiki oleh Teknisi. Tolong berikan rating kepuasan Anda untuk menutup tiket secara permanen.
                      </p>
                      
                      <div className="flex items-center justify-center gap-2 mb-4">
                        {[1, 2, 3, 4, 5].map((ratingVal) => (
                          <button
                            key={ratingVal}
                            onClick={() => {
                              verifyAndCloseWorkOrder(selectedWO.id, ratingVal);
                              setSelectedWO(null);
                            }}
                            className="p-2 hover:scale-125 transition-transform text-v-mute hover:text-amber-500 cursor-pointer"
                            title={`Beri Bintang ${ratingVal}`}
                          >
                            <Star className="w-8 h-8 fill-transparent stroke-current hover:fill-amber-500" />
                          </button>
                        ))}
                      </div>
                      <div className="text-center">
                        <span className="text-[10px] uppercase font-bold text-v-mute tracking-wider">
                          Klik Bintang Untuk Konfirmasi Penutupan Laporan
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-8 border-t border-card-border pt-4">
                <button
                  onClick={() => setSelectedWO(null)}
                  className="w-full bg-v-soft text-v-ink hover:bg-v-mute/25 py-3 rounded-pill-lg text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
                >
                  Kembali
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
