"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  GraduationCap,
  Award,
  Users,
  Building2,
  UserCheck,
  UserPlus,
  Shuffle,
  CalendarCheck,
  Package,
  ClipboardCheck,
  UserCog,
  Bell,
  Settings,
  History,
  LogOut,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/lib/i18n/context";

interface NavItem {
  title: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

interface NavSection {
  title?: string;
  items: NavItem[];
}

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { tr } = useLanguage();
  const [collapsed, setCollapsed] = useState(false);
  const supabase = createClient();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  const navSections: NavSection[] = [
    {
      items: [
        {
          title: "Dasbor",
          href: "/dashboard",
          icon: LayoutDashboard,
        },
      ],
    },
    {
      title: "Pelatihan",
      items: [
        {
          title: "Master Data Agent",
          href: "/training/agents",
          icon: Users,
        },
        {
          title: "Batch Pelatihan",
          href: "/training/batches",
          icon: GraduationCap,
        },
      ],
    },
    {
      title: "Tenaga Kerja",
      items: [
        {
          title: "Tim & Manpower",
          href: "/workforce/teams",
          icon: Building2,
        },
        {
          title: "Free Agent",
          href: "/workforce/free-agents",
          icon: UserPlus,
        },
        {
          title: "Penugasan Tandem",
          href: "/workforce/assignments",
          icon: UserCheck,
        },
        {
          title: "Perencanaan Alokasi",
          href: "/workforce/allocation",
          icon: Shuffle,
        },
        {
          title: "Presensi Harian",
          href: "/workforce/attendance",
          icon: CalendarCheck,
        },
        {
          title: "Informasi Aset",
          href: "/workforce/assets",
          icon: Package,
        },
      ],
    },
    {
      title: "Laporan & Analisis",
      items: [
        {
          title: "Penilaian Trainer",
          href: "/reports/trainer",
          icon: ClipboardCheck,
        },
        {
          title: "Penilaian Team Leader",
          href: "/reports/team-leader",
          icon: UserCog,
        },
        {
          title: "Penilaian Absensi",
          href: "/reports/attendance",
          icon: CalendarCheck,
        },
      ],
    },
    {
      title: "Kelulusan",
      items: [
        {
          title: "Data Kelulusan Agent",
          href: "/graduation",
          icon: Award,
        },
      ],
    },
    {
      title: "Sistem",
      items: [
        {
          title: "Notifikasi",
          href: "/notifications",
          icon: Bell,
        },
        {
          title: "Profil Admin",
          href: "/settings/profile",
          icon: Settings,
        },
        {
          title: "Log Aktivitas",
          href: "/settings/activity-logs",
          icon: History,
        },
      ],
    },
  ];

  return (
    <aside
      className={cn(
        "relative flex flex-col bg-white border-r border-[#EEE7E9] transition-all duration-300 h-screen sticky top-0 z-30 select-none",
        collapsed ? "w-20" : "w-64"
      )}
    >
      {/* Brand Header */}
      <div className="h-16 flex items-center justify-between px-4 border-b border-[#EEE7E9]">
        {!collapsed && (
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="w-8 h-8 rounded-lg bg-[#EEC0C8] flex items-center justify-center text-[#9B6672] font-bold text-sm shadow-xs">
              AT
            </div>
            <div className="flex flex-col">
              <span className="font-semibold text-xs tracking-tight text-[#25232A]">
                {tr("TRAINING WORKFORCE")}
              </span>
              <span className="text-[10px] text-[#77727A] uppercase tracking-wider">
                {tr("Sistem Manajemen")}
              </span>
            </div>
          </div>
        )}
        {collapsed && (
          <div className="w-8 h-8 mx-auto rounded-lg bg-[#EEC0C8] flex items-center justify-center text-[#9B6672] font-bold text-sm">
            AT
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="hidden md:flex items-center justify-center w-6 h-6 rounded-md hover:bg-[#FAF1F3] text-[#77727A] hover:text-[#9B6672] transition-colors"
          title={collapsed ? tr("Perluas menu") : tr("Perkecil menu")}
        >
          {collapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <ChevronLeft className="w-4 h-4" />
          )}
        </button>
      </div>

      {/* Navigation Sections */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {navSections.map((section, idx) => (
          <div key={idx} className="space-y-1">
            {section.title && !collapsed && (
              <p className="px-3 text-[11px] font-semibold text-[#77727A] uppercase tracking-wider mb-1.5">
                {tr(section.title)}
              </p>
            )}
            {section.items.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/dashboard"
                  ? pathname === "/dashboard"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2 rounded-md text-xs font-medium transition-all group",
                    isActive
                      ? "bg-[#FAF1F3] text-[#9B6672] border border-[#EEC0C8]/50 shadow-xs font-semibold"
                      : "text-[#25232A] hover:bg-[#FAF1F3]/60 hover:text-[#9B6672]"
                  )}
                  title={collapsed ? tr(item.title) : undefined}
                >
                  <Icon
                    className={cn(
                      "w-4 h-4 shrink-0 transition-colors",
                      isActive
                        ? "text-[#9B6672]"
                        : "text-[#77727A] group-hover:text-[#9B6672]"
                    )}
                  />
                  {!collapsed && <span className="truncate">{tr(item.title)}</span>}
                </Link>
              );
            })}
          </div>
        ))}
      </div>

      {/* Bottom Sign Out */}
      <div className="p-3 border-t border-[#EEE7E9]">
        <button
          onClick={handleLogout}
          className={cn(
            "w-full flex items-center gap-3 px-3 py-2 rounded-md text-xs font-medium text-[#C65D69] hover:bg-rose-50 hover:text-rose-700 transition-colors",
            collapsed && "justify-center"
          )}
          title={tr("Keluar")}
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {!collapsed && <span>{tr("Keluar")}</span>}
        </button>
      </div>
    </aside>
  );
}
