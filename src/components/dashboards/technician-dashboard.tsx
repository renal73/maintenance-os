"use client";

import React, { useState } from "react";
import { useSession } from "next-auth/react";
import { useMaintenance, WorkOrder, PmSchedule, WOStatus } from "@/lib/store";
import { SpotlightCard } from "@/components/animations/spotlight-card";
import { CheckSquare, Play, Pause, CheckCircle, Clock, AlertCircle, Eye, ClipboardList, Wrench, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface TechnicianDashboardProps {
  activeSection: string;
  onNavigate: (section: string) => void;
}

export function TechnicianDashboard({ activeSection, onNavigate }: TechnicianDashboardProps) {
  const { data: session } = useSession();
  const userName = session?.user?.name || "Teknisi Lapangan";

  const { workOrders, pmSchedules, updateWorkOrderStatus, updatePmSchedule } = useMaintenance();
  
  // States
  const [selectedWO, setSelectedWO] = useState<WorkOrder | null>(null);
  const [selectedPM, setSelectedPM] = useState<PmSchedule | null>(null);
  
  // Modal Inputs
  const [actionNote, setActionNote] = useState("");
  const [showHoldModal, setShowHoldModal] = useState(false);
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  
  // PM Checklist States
  const [pmChecklist, setPmChecklist] = useState<PmSchedule["checklistData"]>([]);
  const [pmNotes, setPmNotes] = useState("");

  // Target Tech (Agus Pratama / tech-2)
  const currentTechId = "tech-2";
  const currentTechName = "Agus Pratama";

  // Filter WOs assigned to this technician
  const assignedWOs = workOrders.filter(wo => wo.assignedTo.includes(currentTechId) && wo.status !== "CLOSED");
  const assignedPMs = pmSchedules.filter(pm => pm.assignedTo === currentTechId);

  // Status badges mapping
  const getStatusBadge = (status: WorkOrder["status"]) => {
    const badges: Record<WorkOrder["status"], { label: string; style: string }> = {
      SUBMITTED: { label: "Terkirim", style: "bg-v-soft text-v-ink" },
      ASSIGNED: { label: "Ditugaskan", style: "bg-blue-500/10 text-blue-500 border-blue-500/30" },
      IN_PROGRESS: { label: "Dikerjakan", style: "bg-amber-500/10 text-amber-500 border-amber-500/30" },
      ON_HOLD: { label: "Ditangguhkan", style: "bg-purple-500/10 text-purple-500 border-purple-500/30" },
      PENDING_CHECK: { label: "Menunggu Cek", style: "bg-cyan-500/10 text-cyan-500 border-cyan-500/30" },
      COMPLETED: { label: "Selesai", style: "bg-emerald-500/10 text-emerald-500 border-emerald-500/30" },
      CLOSED: { label: "Ditutup", style: "bg-v-soft text-v-body" },
    };
    const current = badges[status] || { label: status, style: "" };
    return (
      <span className={`px-2.5 py-0.5 rounded-pill-md text-xs font-bold uppercase border ${current.style}`}>
        {current.label}
      </span>
    );
  };

  const handleStartWork = (woId: string) => {
    updateWorkOrderStatus(woId, "IN_PROGRESS", "Mulai pengerjaan perbaikan di lapangan.");
    // Refresh modal view if open
    if (selectedWO && selectedWO.id === woId) {
      setSelectedWO(prev => prev ? { ...prev, status: "IN_PROGRESS" } : null);
    }
  };

  const handleResumeWork = (woId: string) => {
    updateWorkOrderStatus(woId, "IN_PROGRESS", "Melanjutkan pekerjaan setelah penundaan.");
    if (selectedWO && selectedWO.id === woId) {
      setSelectedWO(prev => prev ? { ...prev, status: "IN_PROGRESS" } : null);
    }
  };

  const handleHoldWorkSubmit = () => {
    if (!actionNote.trim()) {
      alert("Harap masukkan alasan penangguhan!");
      return;
    }
    if (selectedWO) {
      updateWorkOrderStatus(selectedWO.id, "ON_HOLD", `Penangguhan pengerjaan. Alasan: ${actionNote}`);
      setSelectedWO(null);
      setShowHoldModal(false);
      setActionNote("");
    }
  };

  const handleCompleteWorkSubmit = () => {
    if (!actionNote.trim()) {
      alert("Harap isi ringkasan catatan perbaikan!");
      return;
    }
    if (selectedWO) {
      updateWorkOrderStatus(selectedWO.id, "PENDING_CHECK", `Perbaikan selesai. Catatan Teknis: ${actionNote}`);
      setSelectedWO(null);
      setShowCompleteModal(false);
      setActionNote("");
    }
  };

  // PM Checklist handler
  const handleOpenPM = (pm: PmSchedule) => {
    setSelectedPM(pm);
    setPmChecklist([...pm.checklistData]);
    setPmNotes(pm.technicianNotes || "");
  };

  const handleToggleCheck = (index: number) => {
    const updated = [...pmChecklist];
    updated[index].checked = !updated[index].checked;
    setPmChecklist(updated);
  };

  const handleCheckNoteChange = (index: number, val: string) => {
    const updated = [...pmChecklist];
    updated[index].note = val;
    setPmChecklist(updated);
  };

  const handleSavePM = (status: PmSchedule["status"]) => {
    if (!selectedPM) return;
    updatePmSchedule(selectedPM.id, status, pmChecklist, pmNotes);
    setSelectedPM(null);
  };

  return (
    <div className="w-full px-4 md:px-6 py-6">

      {/* Section: Dashboard Overview */}
      {activeSection === "dashboard" && (
        <div className="space-y-6">
          {/* Welcome Header Caption */}
          <div className="border-l-2 border-v-red pl-4 py-1.5 mb-6">
            <h2 className="text-xl font-bold tracking-tight text-v-ink">Selamat Datang, {userName}</h2>
            <p className="text-xs text-v-body mt-1 max-w-2xl leading-relaxed">
              Fokus pada tugas aktif Anda, selesaikan jadwal perawatan berkala, dan laporkan progres kerja langsung dari lapangan.
            </p>
          </div>
          {/* Stat cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-card-bg border border-card-border p-5 rounded-card">
              <span className="text-v-body text-xs font-bold uppercase tracking-wider block mb-3">Tugas WO Aktif</span>
              <span className="text-4xl font-extrabold text-foreground">{assignedWOs.length}</span>
            </div>
            <div className="bg-card-bg border border-card-border p-5 rounded-card">
              <span className="text-v-body text-xs font-bold uppercase tracking-wider block mb-3">Jadwal PM</span>
              <span className="text-4xl font-extrabold text-blue-500">{assignedPMs.length}</span>
            </div>
            <div className="bg-card-bg border border-card-border p-5 rounded-card">
              <span className="text-v-body text-xs font-bold uppercase tracking-wider block mb-3">Dikerjakan</span>
              <span className="text-4xl font-extrabold text-amber-500">{assignedWOs.filter(w => w.status === "IN_PROGRESS").length}</span>
            </div>
            <div className="bg-card-bg border border-card-border p-5 rounded-card">
              <span className="text-v-body text-xs font-bold uppercase tracking-wider block mb-3">Menunggu Cek</span>
              <span className="text-4xl font-extrabold text-cyan-500">{assignedWOs.filter(w => w.status === "PENDING_CHECK").length}</span>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button onClick={() => onNavigate("tasks")} className="text-left p-4 bg-card-bg border border-card-border rounded-card hover:border-v-red/40 transition-all cursor-pointer">
              <p className="text-sm font-bold text-v-red mb-1">Tugas Perbaikan</p>
              <p className="text-xs text-v-body">{assignedWOs.length} work order aktif ditugaskan</p>
            </button>
            <button onClick={() => onNavigate("pm")} className="text-left p-4 bg-card-bg border border-card-border rounded-card hover:border-blue-500/40 transition-all cursor-pointer">
              <p className="text-sm font-bold text-blue-500 mb-1">Preventive Maintenance</p>
              <p className="text-xs text-v-body">{assignedPMs.length} jadwal PM terjadwal</p>
            </button>
          </div>
        </div>
      )}

      {/* Tugas Perbaikan WO */}
      {(activeSection === "kanban" || activeSection === "tasks") && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {assignedWOs.length === 0 ? (
            <div className="col-span-2 py-20 text-center text-v-body bg-v-canvas border border-card-border rounded-card">
              <CheckCircle className="w-12 h-12 text-emerald-500/50 mx-auto mb-4" />
              <p className="text-base font-semibold">Bagus! Semua tugas perbaikan Anda selesai.</p>
              <p className="text-xs text-v-mute mt-1">Belum ada tugas corrective maintenance baru.</p>
            </div>
          ) : (
            assignedWOs.map(wo => (
              <SpotlightCard key={wo.id} className="flex flex-col justify-between h-full min-h-[200px]">
                <div>
                  <div className="flex justify-between items-start mb-3">
                    <span className="text-xs font-mono font-bold text-v-red">{wo.woNumber}</span>
                    <div className="flex gap-2">
                      {getStatusBadge(wo.status)}
                    </div>
                  </div>
                  <h3 className="text-lg font-bold text-v-ink mb-1">{wo.title}</h3>
                  <p className="text-xs text-v-body mb-3">
                    Area: <span className="font-semibold text-v-ink">{wo.location}</span> &bull; Prioritas: <span className="font-semibold text-v-red">{wo.priority}</span>
                  </p>
                  <p className="text-sm text-v-body line-clamp-3 mb-6">{wo.description}</p>
                </div>

                {/* Status Action Buttons */}
                <div className="flex items-center gap-2 border-t border-card-border pt-4 mt-auto">
                  <button
                    onClick={() => setSelectedWO(wo)}
                    className="flex-1 bg-v-soft text-v-ink hover:bg-v-mute/25 py-2.5 rounded-pill-lg text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Eye className="w-4 h-4" />
                    Detail
                  </button>

                  {wo.status === "ASSIGNED" && (
                    <button
                      onClick={() => handleStartWork(wo.id)}
                      className="flex-1 bg-v-red text-v-ondark hover:bg-v-red/90 py-2.5 rounded-pill-lg text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <Play className="w-4 h-4" />
                      Mulai Kerja
                    </button>
                  )}

                  {wo.status === "IN_PROGRESS" && (
                    <>
                      <button
                        onClick={() => {
                          setSelectedWO(wo);
                          setShowHoldModal(true);
                        }}
                        className="bg-purple-600 hover:bg-purple-700 text-v-ondark px-4 py-2.5 rounded-pill-lg text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
                        title="Tangguhkan (Menunggu Part)"
                      >
                        <Pause className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          setSelectedWO(wo);
                          setShowCompleteModal(true);
                        }}
                        className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-v-ondark py-2.5 rounded-pill-lg text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <CheckCircle className="w-4 h-4" />
                        Selesai
                      </button>
                    </>
                  )}

                  {wo.status === "ON_HOLD" && (
                    <button
                      onClick={() => handleResumeWork(wo.id)}
                      className="flex-1 bg-v-red text-v-ondark hover:bg-v-red/90 py-2.5 rounded-pill-lg text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <Play className="w-4 h-4" />
                      Lanjutkan Kerja
                    </button>
                  )}
                </div>
              </SpotlightCard>
            ))
          )}
        </div>
      )}

      {/* Preventive Maintenance */}
      {activeSection === "pm" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {assignedPMs.length === 0 ? (
            <div className="col-span-2 py-20 text-center text-v-body bg-v-canvas border border-card-border rounded-card">
              <CheckSquare className="w-12 h-12 text-emerald-500/50 mx-auto mb-4" />
              <p className="text-base font-semibold">Bagus! Tidak ada jadwal Preventive Maintenance tertunda.</p>
              <p className="text-xs text-v-mute mt-1">Semua tugas perawatan aset berkala telah selesai.</p>
            </div>
          ) : (
            assignedPMs.map(pm => (
              <SpotlightCard key={pm.id} className="flex flex-col justify-between h-full min-h-[200px]">
                <div>
                  <div className="flex justify-between items-start mb-3">
                    <span className="text-[10px] font-bold uppercase tracking-wider bg-v-soft text-v-ink px-2 py-0.5 rounded border border-v-mute/25">
                      PM {pm.scheduledDate}
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      pm.status === "COMPLETED" ? "bg-emerald-500/10 text-emerald-500" :
                      pm.status === "IN_PROGRESS" ? "bg-amber-500/10 text-amber-500 animate-pulse" : "bg-v-soft text-v-mute"
                    }`}>
                      {pm.status === "PENDING" ? "Jadwal" : pm.status === "IN_PROGRESS" ? "Dikerjakan" : "Selesai"}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-v-ink mb-1">{pm.templateName}</h3>
                  <p className="text-xs text-v-body mb-2">
                    Peralatan: <span className="font-semibold text-v-ink">{pm.equipmentName}</span>
                  </p>
                  <p className="text-xs font-mono text-v-body">
                    Checklist: {pm.checklistData.filter(c => c.checked).length} / {pm.checklistData.length} Dicentang
                  </p>
                </div>

                <div className="border-t border-card-border pt-4 mt-6">
                  <button
                    onClick={() => handleOpenPM(pm)}
                    className="w-full bg-v-red text-v-ondark hover:bg-v-red/90 py-2.5 rounded-pill-lg text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <ClipboardList className="w-4 h-4" />
                    Buka Checklist PM
                  </button>
                </div>
              </SpotlightCard>
            ))
          )}
        </div>
      )}

      {/* WO Details Slide-over Drawer */}
      <AnimatePresence>
        {selectedWO && !showHoldModal && !showCompleteModal && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedWO(null)}
              className="absolute inset-0 bg-black"
            />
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
                  </div>
                  <h2 className="text-xl md:text-2xl font-bold text-v-ink leading-tight">{selectedWO.title}</h2>
                  <p className="text-xs text-v-body mt-1.5">
                    Dilaporkan oleh: <span className="font-semibold text-v-ink">{selectedWO.requestedBy}</span>
                  </p>
                </div>

                <div className="space-y-6">
                  <div className="bg-v-soft/50 dark:bg-card-raised p-4 rounded-card">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-v-body mb-1">
                      Keterangan Laporan Kerusakan
                    </span>
                    <p className="text-sm text-v-ink">{selectedWO.description}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-v-body mb-0.5">
                        Area Kerja
                      </span>
                      <span className="text-sm font-semibold text-v-ink">{selectedWO.location}</span>
                    </div>
                    <div>
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-v-body mb-0.5">
                        Prioritas
                      </span>
                      <span className="text-sm font-semibold text-v-red">{selectedWO.priority}</span>
                    </div>
                  </div>

                  {selectedWO.adminNotes && (
                    <div className="border border-v-red/20 bg-v-red/5 p-4 rounded-card">
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-v-red mb-1">
                        Catatan Kerja dari Admin
                      </span>
                      <p className="text-sm text-v-ink">{selectedWO.adminNotes}</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-8 border-t border-card-border pt-4 flex gap-2">
                <button
                  onClick={() => setSelectedWO(null)}
                  className="flex-1 bg-v-soft text-v-ink hover:bg-v-mute/25 py-3 rounded-pill-lg text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
                >
                  Kembali
                </button>
                {selectedWO.status === "ASSIGNED" && (
                  <button
                    onClick={() => handleStartWork(selectedWO.id)}
                    className="flex-1 bg-v-red text-v-ondark hover:bg-v-red/90 py-3 rounded-pill-lg text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
                  >
                    Mulai Kerja
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Hold Work Modal */}
      <AnimatePresence>
        {showHoldModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black opacity-50" onClick={() => setShowHoldModal(false)} />
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-background border border-card-border p-6 rounded-card max-w-md w-full relative z-10 shadow-none"
            >
              <h3 className="text-lg font-bold uppercase tracking-wider text-v-ink mb-2">Tangguhkan Pekerjaan</h3>
              <p className="text-xs text-v-body mb-4">
                Tangguhkan pekerjaan perbaikan karena membutuhkan material tambahan atau menunggu suku cadang.
              </p>
              
              <label className="block text-[10px] font-bold uppercase tracking-wider text-v-body mb-2">
                Suku Cadang yang Dibutuhkan / Alasan *
              </label>
              <textarea
                required
                rows={3}
                placeholder="Contoh: Menunggu kiriman sensor photoelectric model P6 cadangan dari supplier."
                value={actionNote}
                onChange={(e) => setActionNote(e.target.value)}
                className="w-full bg-input-bg border border-input-border rounded-card px-4 py-2 text-sm text-v-ink focus:outline-none focus:ring-1 focus:ring-v-red resize-none"
              />

              <div className="flex gap-4 mt-6">
                <button
                  onClick={() => setShowHoldModal(false)}
                  className="flex-1 bg-v-soft text-v-ink py-2 rounded-pill-lg text-xs font-bold uppercase tracking-wider cursor-pointer"
                >
                  Batal
                </button>
                <button
                  onClick={handleHoldWorkSubmit}
                  className="flex-1 bg-purple-600 text-v-ondark hover:bg-purple-700 py-2 rounded-pill-lg text-xs font-bold uppercase tracking-wider cursor-pointer"
                >
                  Hold Pekerjaan
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Complete Work Modal */}
      <AnimatePresence>
        {showCompleteModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black opacity-50" onClick={() => setShowCompleteModal(false)} />
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-background border border-card-border p-6 rounded-card max-w-md w-full relative z-10 shadow-none"
            >
              <h3 className="text-lg font-bold uppercase tracking-wider text-v-ink mb-2">Selesaikan Pekerjaan</h3>
              <p className="text-xs text-v-body mb-4">
                Laporkan penyelesaian perbaikan. Laporan Anda akan diperiksa oleh Pemohon/Admin sebelum ditutup.
              </p>
              
              <label className="block text-[10px] font-bold uppercase tracking-wider text-v-body mb-2">
                Catatan Tindakan Perbaikan *
              </label>
              <textarea
                required
                rows={3}
                placeholder="Contoh: Kabel sensor yang terkelupas telah diganti baru. Penyangga sensor disetel ulang."
                value={actionNote}
                onChange={(e) => setActionNote(e.target.value)}
                className="w-full bg-input-bg border border-input-border rounded-card px-4 py-2 text-sm text-v-ink focus:outline-none focus:ring-1 focus:ring-v-red resize-none"
              />

              <div className="mt-4">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-v-body mb-2">
                  Lampiran Foto Hasil Kerja (Simulasi)
                </label>
                <div className="border border-dashed border-input-border rounded-card p-3 text-center text-xs text-v-body bg-v-soft/50">
                  Foto_Perbaikan.jpg (Simulasi terunggah)
                </div>
              </div>

              <div className="flex gap-4 mt-6">
                <button
                  onClick={() => setShowCompleteModal(false)}
                  className="flex-1 bg-v-soft text-v-ink py-2 rounded-pill-lg text-xs font-bold uppercase tracking-wider cursor-pointer"
                >
                  Batal
                </button>
                <button
                  onClick={handleCompleteWorkSubmit}
                  className="flex-1 bg-emerald-600 text-v-ondark hover:bg-emerald-700 py-2 rounded-pill-lg text-xs font-bold uppercase tracking-wider cursor-pointer"
                >
                  Laporkan Selesai
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* PM Checklist Screen Modal */}
      <AnimatePresence>
        {selectedPM && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black opacity-60" onClick={() => setSelectedPM(null)} />
            <motion.div
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 50, opacity: 0 }}
              className="bg-background border border-card-border p-6 md:p-8 rounded-card max-w-xl w-full relative z-10 shadow-none flex flex-col max-h-[90vh] overflow-hidden"
            >
              {/* Header */}
              <div className="flex justify-between items-start border-b border-card-border pb-4 mb-4">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider bg-v-red/10 text-v-red px-2 py-0.5 rounded border border-v-red/20">
                    Jadwal PM: {selectedPM.scheduledDate}
                  </span>
                  <h3 className="text-lg font-bold text-v-ink mt-2">{selectedPM.templateName}</h3>
                  <p className="text-xs text-v-body">
                    Aset: <span className="font-semibold text-v-ink">{selectedPM.equipmentName}</span>
                  </p>
                </div>
                <button
                  onClick={() => setSelectedPM(null)}
                  className="p-1 rounded-full hover:bg-v-soft/80 text-v-mute hover:text-v-ink cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Checklist Items */}
              <div className="flex-1 overflow-y-auto space-y-4 pr-2 py-2">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-v-body">
                  Daftar Checklist Tindakan Perawatan
                </span>
                
                {pmChecklist.map((item, idx) => (
                  <div key={item.id} className="bg-v-soft/40 dark:bg-card-raised p-4 rounded-card border border-card-border">
                    <label className="flex items-start gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={item.checked}
                        onChange={() => handleToggleCheck(idx)}
                        className="w-4.5 h-4.5 rounded border-input-border text-v-red focus:ring-v-red mt-0.5 cursor-pointer accent-v-red"
                      />
                      <div className="flex-1">
                        <span className={`text-sm font-semibold text-v-ink ${item.checked ? "line-through text-v-body" : ""}`}>
                          {item.label}
                        </span>
                        
                        {/* Note field per checklist item */}
                        <input
                          type="text"
                          placeholder="Tambahkan catatan temuan atau nilai ukur..."
                          value={item.note || ""}
                          onChange={(e) => handleCheckNoteChange(idx, e.target.value)}
                          className="w-full mt-2 bg-background border border-input-border rounded px-3 py-1.5 text-xs text-v-ink focus:outline-none focus:ring-1 focus:ring-v-red"
                        />
                      </div>
                    </label>
                  </div>
                ))}

                {/* General Notes */}
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-v-body mb-2">
                    Catatan Umum Kondisi Aset
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Tulis kondisi akhir aset secara umum atau rekomendasi perbaikan lainnya..."
                    value={pmNotes}
                    onChange={(e) => setPmNotes(e.target.value)}
                    className="w-full bg-input-bg border border-input-border rounded-card px-4 py-2 text-xs text-v-ink focus:outline-none focus:ring-1 focus:ring-v-red resize-none"
                  />
                </div>
              </div>

              {/* Footer Actions */}
              <div className="border-t border-card-border pt-4 mt-6 flex gap-4">
                <button
                  onClick={() => handleSavePM("IN_PROGRESS")}
                  className="flex-1 bg-v-soft text-v-ink hover:bg-v-mute/25 py-2.5 rounded-pill-lg text-xs font-bold uppercase tracking-wider cursor-pointer"
                >
                  Simpan Draf
                </button>
                <button
                  onClick={() => handleSavePM("COMPLETED")}
                  className="flex-1 bg-v-red text-v-ondark hover:bg-v-red/90 py-2.5 rounded-pill-lg text-xs font-bold uppercase tracking-wider cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <CheckCircle className="w-4 h-4" />
                  Selesaikan PM
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
