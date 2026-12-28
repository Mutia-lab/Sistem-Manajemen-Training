"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Lock, Mail, AlertCircle, ArrowRight, Loader2, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useLanguage } from "@/lib/i18n/context";
import { LanguageSwitcher } from "@/components/shared/LanguageSwitcher";

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();
  const { tr } = useLanguage();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage(null);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        if (error.message.includes("Invalid login credentials")) {
          setErrorMessage(tr("Email atau password yang Anda masukkan salah."));
        } else {
          setErrorMessage(error.message);
        }
        setLoading(false);
        return;
      }

      if (data?.user) {
        router.push("/dashboard");
        router.refresh();
      }
    } catch {
      setErrorMessage(tr("Terjadi kesalahan jaringan. Silakan coba lagi."));
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF1F3] flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md space-y-3">
        <div className="flex justify-end">
          <LanguageSwitcher variant="pills" />
        </div>
        {/* Card */}
        <div className="bg-white rounded-xl shadow-xs border border-[#EEE7E9] p-8 space-y-6">
          {/* Header */}
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-xl bg-[#EEC0C8] text-[#9B6672] flex items-center justify-center mx-auto shadow-xs font-bold text-lg">
              AT
            </div>
            <h1 className="text-xl font-bold text-[#25232A] tracking-tight">
              {tr("Pelatihan & Tenaga Kerja Agent")}
            </h1>
            <p className="text-xs text-[#77727A]">
              {tr("Portal Administrasi Internal")}
            </p>
          </div>

          {/* Error Banner */}
          {errorMessage && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-[#C65D69] text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
                {tr("Email Admin")}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#77727A] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={tr("admin@perusahaan.com")}
                  className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] focus:ring-2 focus:ring-[#EEC0C8]/20 text-[#25232A] placeholder:text-gray-400"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-[#25232A]">
                  {tr("Kata Sandi")}
                </label>
                <Link
                  href="/forgot-password"
                  className="text-[11px] text-[#9B6672] hover:underline"
                >
                  {tr("Lupa kata sandi?")}
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#77727A] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] focus:ring-2 focus:ring-[#EEC0C8]/20 text-[#25232A] placeholder:text-gray-400"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-lg bg-[#EEC0C8] hover:bg-[#E39CA9] text-[#9B6672] hover:text-[#702A39] font-semibold text-xs transition-colors flex items-center justify-center gap-2 disabled:opacity-50 shadow-xs"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{tr("Memproses...")}</span>
                </>
              ) : (
                <>
                  <span>{tr("Masuk ke Dasbor")}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Security Note */}
          <div className="pt-2 border-t border-[#EEE7E9] text-center">
            <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#77727A]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#238568]" />
              <span>{tr("Akses dibatasi hanya untuk Administrator terdaftar.")}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
