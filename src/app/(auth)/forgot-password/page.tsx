"use client";

import React, { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Mail, ArrowLeft, Loader2, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { useLanguage } from "@/lib/i18n/context";
import { LanguageSwitcher } from "@/components/shared/LanguageSwitcher";

export default function ForgotPasswordPage() {
  const supabase = createClient();
  const { tr } = useLanguage();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });

    setLoading(false);
    if (error) {
      setError(error.message);
    } else {
      setSuccess(true);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF1F3] flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md space-y-3">
        <div className="flex justify-end">
          <LanguageSwitcher variant="pills" />
        </div>
        <div className="bg-white rounded-xl shadow-xs border border-[#EEE7E9] p-8 space-y-6">
          <div className="text-center space-y-2">
            <h1 className="text-xl font-bold text-[#25232A]">{tr("Atur Ulang Kata Sandi")}</h1>
            <p className="text-xs text-[#77727A]">
              {tr("Masukkan email admin Anda untuk menerima tautan pemulihan kata sandi.")}
            </p>
          </div>

          {success ? (
            <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-[#238568] text-xs text-center space-y-3">
              <CheckCircle2 className="w-8 h-8 mx-auto" />
              <p className="font-semibold">{tr("Email Pemulihan Terkirim")}</p>
              <p className="text-[#77727A]">
                {tr("Silakan periksa kotak masuk email Anda dan ikuti tautan yang diberikan.")}
              </p>
              <Link
                href="/login"
                className="inline-block mt-2 text-xs font-semibold text-[#9B6672] hover:underline"
              >
                {tr("Kembali ke halaman masuk")}
              </Link>
            </div>
          ) : (
            <form onSubmit={handleReset} className="space-y-4">
              {error && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-[#C65D69] text-xs">
                  {error}
                </div>
              )}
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
                    className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] focus:ring-2 focus:ring-[#EEC0C8]/20 text-[#25232A]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 rounded-lg bg-[#EEC0C8] hover:bg-[#E39CA9] text-[#9B6672] font-semibold text-xs transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{tr("Mengirim...")}</span>
                  </>
                ) : (
                  <span>{tr("Kirim Tautan Pemulihan")}</span>
                )}
              </button>

              <div className="text-center pt-2">
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 text-xs text-[#77727A] hover:text-[#25232A]"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{tr("Kembali ke halaman masuk")}</span>
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
