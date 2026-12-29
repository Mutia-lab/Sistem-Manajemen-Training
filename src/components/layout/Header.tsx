"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, User } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useLanguage } from "@/lib/i18n/context";
import { LanguageSwitcher } from "@/components/shared/LanguageSwitcher";
import { syncRemainingOneDayTrainingNotifications } from "@/lib/training-reminders";
import { syncIndonesianHolidays } from "@/lib/indonesian-holidays";

export function Header() {
  const pathname = usePathname();
  const { tr } = useLanguage();
  const [unreadCount, setUnreadCount] = useState(0);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);
  const supabase = createClient();

  useEffect(() => {
    async function loadUser() {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const displayEmail =
          user.email === "admin@mptb.com"
            ? "admintraining@mptb.com"
            : user.email || "Admin";
        setAdminEmail(displayEmail);
      }
    }

    async function loadNotifications() {
      await syncIndonesianHolidays();
      await syncRemainingOneDayTrainingNotifications(supabase);
      const { count } = await supabase
        .from("notifications")
        .select("*", { count: "exact", head: true })
        .eq("is_read", false);
      setUnreadCount(count || 0);
    }

    loadUser();
    loadNotifications();

    // Realtime notifications subscription
    const channel = supabase
      .channel("header-notifications")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "notifications" },
        () => {
          loadNotifications();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase]);

  // Derive human-readable page title translated into active locale
  const getPageTitle = (path: string) => {
    if (path === "/dashboard") return tr("Ringkasan Dasbor");
    if (path.startsWith("/training/batches")) return tr("Batch Pelatihan");
    if (path.startsWith("/training/agents")) return tr("Master Data Agent");
    if (path.startsWith("/graduation")) return tr("Data Kelulusan Agent");
    if (path.startsWith("/workforce/teams")) return tr("Tim & Manpower");
    if (path.startsWith("/workforce/free-agents")) return tr("Free Agent");
    if (path.startsWith("/workforce/assignments")) return tr("Penugasan Tandem");
    if (path.startsWith("/workforce/allocation")) return tr("Perencanaan Alokasi");
    if (path.startsWith("/workforce/attendance")) return tr("Presensi Harian");
    if (path.startsWith("/workforce/assets")) return tr("Informasi Aset");
    if (path.startsWith("/reports/trainer")) return tr("Penilaian Trainer");
    if (path.startsWith("/reports/team-leader")) return tr("Penilaian Team Leader");
    if (path.startsWith("/reports/attendance")) return tr("Penilaian Absensi");
    if (path.startsWith("/reports/training")) return tr("Laporan Pelatihan");
    if (path.startsWith("/reports/manpower")) return tr("Laporan Kebutuhan Manpower");
    if (path.startsWith("/notifications")) return tr("Notifikasi Sistem");
    if (path.startsWith("/settings/profile")) return tr("Profil Admin");
    if (path.startsWith("/settings/activity-logs")) return tr("Log Aktivitas");
    return tr("Sistem Manajemen Pelatihan & Tenaga Kerja");
  };

  const getBreadcrumbLabel = (segment: string) => {
    const map: Record<string, string> = {
      dashboard: "Dasbor",
      training: "Pelatihan",
      batches: "Batch",
      agents: "Agent",
      graduation: "Kelulusan",
      workforce: "Tenaga Kerja",
      teams: "Tim",
      "free-agents": "Free Agent",
      assignments: "Penugasan",
      allocation: "Alokasi",
      attendance: "Presensi",
      assets: "Informasi Aset",
      reports: "Laporan",
      trainer: "Penilaian Trainer",
      "team-leader": "Penilaian Team Leader",
      manpower: "Manpower",
      notifications: "Notifikasi",
      settings: "Pengaturan",
      profile: "Profil",
      "activity-logs": "Log Aktivitas",
      new: "Baru",
    };
    const key = map[segment.toLowerCase()];
    return key ? tr(key) : segment;
  };

  return (
    <header className="h-16 bg-white border-b border-[#EEE7E9] px-6 flex items-center justify-between sticky top-0 z-20">
      <div>
        <h1 className="text-base font-semibold text-[#25232A]">
          {getPageTitle(pathname)}
        </h1>
        <div className="flex items-center gap-1.5 text-[11px] text-[#77727A]">
          <span>{tr("Aplikasi")}</span>
          <span>/</span>
          <span className="capitalize">
            {getBreadcrumbLabel(pathname.split("/")[1] || "dashboard")}
          </span>
          {pathname.split("/")[2] && (
            <>
              <span>/</span>
              <span className="capitalize">
                {getBreadcrumbLabel(pathname.split("/")[2])}
              </span>
            </>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* Manual Language Switcher */}
        <LanguageSwitcher variant="dropdown" />

        {/* Realtime Live Pill */}
        <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[#238568] text-[11px] font-medium">
          <span className="w-1.5 h-1.5 rounded-full bg-[#238568] animate-pulse" />
          <span>{tr("Sinkron Realtime")}</span>
        </div>

        {/* Notifications Icon */}
        <Link
          href="/notifications"
          className="relative p-2 rounded-md hover:bg-[#FAF1F3] text-[#77727A] hover:text-[#9B6672] transition-colors"
          title={tr("Notifikasi")}
        >
          <Bell className="w-4 h-4" />
          {unreadCount > 0 && (
            <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#C65D69] text-white text-[10px] font-bold flex items-center justify-center">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </Link>

        {/* Admin Profile Pill */}
        <Link
          href="/settings/profile"
          className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-full border border-[#EEE7E9] hover:border-[#EEC0C8] hover:bg-[#FAF1F3]/50 transition-all text-xs"
        >
          <div className="w-6 h-6 rounded-full bg-[#EEC0C8] text-[#9B6672] flex items-center justify-center font-semibold text-xs">
            <User className="w-3.5 h-3.5" />
          </div>
          <span className="font-medium text-[#25232A] max-w-[120px] truncate">
            {adminEmail || tr("Admin User")}
          </span>
        </Link>
      </div>
    </header>
  );
}
