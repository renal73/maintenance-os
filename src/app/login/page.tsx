"use client";

import React, { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { GridBackground } from "@/components/animations/grid-background";
import { KeyRound, Mail, AlertCircle, ShieldAlert } from "lucide-react";
import { SpeechmarkLogo } from "@/components/speechmark-logo";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await signIn("credentials", {
        email,
        password,
        redirect: false,
        callbackUrl: "/",
      });

      if (res?.error) {
        setError("Email atau password salah.");
        setLoading(false);
      } else {
        router.push("/");
        router.refresh();
      }
    } catch (err) {
      console.error(err);
      setError("Terjadi kesalahan jaringan.");
      setLoading(false);
    }
  };

  const autofill = (type: "admin" | "tech" | "user") => {
    if (type === "admin") {
      setEmail("admin@maintenanceos.com");
      setPassword("password123");
    } else if (type === "tech") {
      setEmail("tech1@maintenanceos.com");
      setPassword("password123");
    } else {
      setEmail("operator1@maintenanceos.com");
      setPassword("password123");
    }
  };

  return (
    <main className="min-h-screen flex flex-col justify-center items-center relative bg-background px-4">
      {/* Decorative Grid background */}
      <GridBackground />

      {/* Login Container */}
      <div className="w-full max-w-md bg-card-bg/85 border border-card-border backdrop-blur-xl rounded-lg shadow-2xl p-8 z-10 relative">
        {/* Brand Header */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-12 h-12 flex items-center justify-center bg-v-red rounded-full shadow-lg shadow-v-red/25 mb-4 animate-pulse">
            <SpeechmarkLogo />
          </div>
          <h1 className="text-2xl font-black tracking-tighter uppercase text-v-ink">
            MAINTENANCE<span className="text-v-red">OS</span>
          </h1>
          <p className="text-v-body text-xs mt-1 font-medium">
            Sistem Manajemen Perbaikan & Preventif
          </p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="flex items-center gap-2 bg-red-950/40 border border-red-500/30 text-red-400 p-3 rounded text-xs mb-6">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleLogin} className="space-y-5">
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-v-body block">
              Email Pengguna
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-v-mute absolute left-3 top-3.5" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@maintenanceos.com"
                className="w-full bg-input-bg border border-input-border focus:border-v-red focus:outline-none rounded py-2.5 pl-10 pr-4 text-sm font-sans transition-colors placeholder:text-v-mute/50 text-v-ink"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-v-body block">
              Kata Sandi
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-v-mute absolute left-3 top-3.5" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-input-bg border border-input-border focus:border-v-red focus:outline-none rounded py-2.5 pl-10 pr-4 text-sm font-sans transition-colors placeholder:text-v-mute/50 text-v-ink"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-v-red hover:bg-red-700 text-v-ondark font-bold py-3 px-4 rounded text-xs uppercase tracking-wider transition-colors shadow-lg shadow-v-red/20 disabled:opacity-50 cursor-pointer"
          >
            {loading ? "Menghubungkan..." : "Masuk ke Sistem"}
          </button>
        </form>

        {/* Autofill helper for dev testing */}
        <div className="mt-8 pt-6 border-t border-card-border/60">
          <div className="flex items-center gap-1.5 mb-3 text-v-body">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span className="text-[10px] uppercase font-bold tracking-wider">
              Akses Cepat Uji Coba (Demo Accounts)
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() => autofill("admin")}
              className="bg-card-raised hover:bg-card-border/20 text-v-ink border border-card-border/40 py-1.5 px-2 rounded text-[10px] font-medium transition-colors cursor-pointer"
            >
              Admin
            </button>
            <button
              onClick={() => autofill("tech")}
              className="bg-card-raised hover:bg-card-border/20 text-v-ink border border-card-border/40 py-1.5 px-2 rounded text-[10px] font-medium transition-colors cursor-pointer"
            >
              Teknisi
            </button>
            <button
              onClick={() => autofill("user")}
              className="bg-card-raised hover:bg-card-border/20 text-v-ink border border-card-border/40 py-1.5 px-2 rounded text-[10px] font-medium transition-colors cursor-pointer"
            >
              Pemohon
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
