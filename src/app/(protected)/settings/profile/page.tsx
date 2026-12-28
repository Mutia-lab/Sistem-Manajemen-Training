"use client";

import React, { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { User, Lock, CheckCircle2, Loader2, Globe } from "lucide-react";
import { useLanguage } from "@/lib/i18n/context";
import { LanguageSwitcher } from "@/components/shared/LanguageSwitcher";

export default function AdminProfilePage() {
  const supabase = createClient();
  const { tr } = useLanguage();
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Password change state
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passSaving, setPassSaving] = useState(false);
  const [passSuccess, setPassSuccess] = useState(false);
  const [passError, setPassError] = useState<string | null>(null);

  useEffect(() => {
    async function loadProfile() {
      setProfileLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const displayEmail =
          user.email === "admin@mptb.com"
            ? "admintraining@mptb.com"
            : user.email || "";
        setEmail(displayEmail);
        const { data: profile } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", user.id)
          .single();

        if (profile) {
          setFullName(profile.full_name || "");
          setPhone(profile.phone || "");
        } else {
          setFullName(user.email ? user.email.split("@")[0] : "Admin");
        }
      }
      setProfileLoading(false);
    }
    loadProfile();
  }, [supabase]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSaving(true);
    setProfileSuccess(false);
    setProfileError(null);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Pengguna tidak terautentikasi.");

      const { error } = await supabase
        .from("profiles")
        .upsert({
          id: user.id,
          full_name: fullName.trim(),
          phone: phone.trim() || null,
          role: "admin",
          updated_at: new Date().toISOString(),
        });

      if (error) throw error;
      setProfileSuccess(true);
    } catch (err: any) {
      setProfileError(err?.message || "Gagal memperbarui profil.");
    } finally {
      setProfileSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassError(null);
    setPassSuccess(false);

    if (newPassword.length < 6) {
      setPassError("Kata sandi baru minimal harus 6 karakter.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPassError("Konfirmasi kata sandi tidak cocok.");
      return;
    }

    setPassSaving(true);
    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) throw error;
      setPassSuccess(true);
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      setPassError(err?.message || "Gagal mengubah kata sandi.");
    } finally {
      setPassSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h2 className="text-xl font-bold text-[#25232A]">{tr("Profil & Keamanan Administrator")}</h2>
        <p className="text-xs text-[#77727A]">
          {tr("Kelola informasi identitas administrator dan pembaruan kata sandi.")}
        </p>
      </div>

      {/* Language Preference Card */}
      <div className="bg-white rounded-xl border border-[#EEE7E9] shadow-xs p-6 space-y-3">
        <div>
          <h3 className="text-sm font-bold text-[#25232A] flex items-center gap-2">
            <Globe className="w-4 h-4 text-[#9B6672]" />
            <span>{tr("Preferensi Bahasa Aplikasi")}</span>
          </h3>
          <p className="text-xs text-[#77727A] mt-0.5">
            {tr("Pilih bahasa tampilan aplikasi secara manual.")}
          </p>
        </div>
        <LanguageSwitcher variant="cards" />
      </div>

      {/* Profile Details Form */}
      <div className="bg-white rounded-xl border border-[#EEE7E9] shadow-xs p-6 space-y-4">
        <h3 className="text-sm font-bold text-[#25232A] flex items-center gap-2">
          <User className="w-4 h-4 text-[#9B6672]" />
          <span>{tr("Informasi Akun Administrator")}</span>
        </h3>

        {profileSuccess && (
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-[#238568] text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{tr("Profil berhasil diperbarui.")}</span>
          </div>
        )}

        {profileError && (
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-[#C65D69] text-xs">
            {profileError}
          </div>
        )}

        <form onSubmit={handleUpdateProfile} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
              {tr("Email Administrator")}
            </label>
            <input
              type="email"
              disabled
              value={email}
              className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] bg-gray-50 text-[#77727A] cursor-not-allowed"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
              {tr("Nama Lengkap")}
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
              {tr("Nomor Telepon")}
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0812xxxx"
              className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
            />
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={profileSaving}
              className="px-4 py-2 rounded-lg bg-[#EEC0C8] hover:bg-[#E39CA9] text-xs font-semibold text-[#9B6672] transition-colors flex items-center gap-1.5 disabled:opacity-50"
            >
              {profileSaving ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>{tr("Menyimpan...")}</span>
                </>
              ) : (
                <span>{tr("Simpan Profil")}</span>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Security & Password Form */}
      <div className="bg-white rounded-xl border border-[#EEE7E9] shadow-xs p-6 space-y-4">
        <h3 className="text-sm font-bold text-[#25232A] flex items-center gap-2">
          <Lock className="w-4 h-4 text-[#9B6672]" />
          <span>{tr("Ganti Kata Sandi")}</span>
        </h3>

        {passSuccess && (
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-[#238568] text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{tr("Kata sandi berhasil diubah!")}</span>
          </div>
        )}

        {passError && (
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-[#C65D69] text-xs">
            {passError}
          </div>
        )}

        <form onSubmit={handleChangePassword} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
              {tr("Kata Sandi Baru")}
            </label>
            <input
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder={tr("Minimal 6 karakter")}
              className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
              {tr("Ulangi Kata Sandi Baru")}
            </label>
            <input
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
            />
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={passSaving || !newPassword}
              className="px-4 py-2 rounded-lg bg-[#EEC0C8] hover:bg-[#E39CA9] text-xs font-semibold text-[#9B6672] transition-colors flex items-center gap-1.5 disabled:opacity-50"
            >
              {passSaving ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>{tr("Mengubah...")}</span>
                </>
              ) : (
                <span>{tr("Perbarui Kata Sandi")}</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
