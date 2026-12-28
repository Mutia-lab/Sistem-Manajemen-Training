"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { STATUS_COLORS } from "@/lib/constants/theme";
import { useLanguage } from "@/lib/i18n/context";

export const STATUS_LABELS: Record<string, string> = {
  // Final Result options per user request
  tandem: "Tandem",
  tandem_recommended: "Tandem (Direkomendasikan)",
  tandem_not_recommended: "Tandem (Belum Direkomendasikan)",
  passed: "Lulus Training",
  failed: "Tidak Lulus",
  repeat_batch: "Mengulang Batch",
  resigned: "Mengundurkan Diri",
  pending: "Menunggu Evaluasi",

  // Training statuses
  registered: "Terdaftar",
  in_training: "Dalam Pelatihan",
  evaluation: "Evaluasi",
  completed: "Selesai",
  withdrawn: "Mengundurkan Diri",

  // Batch statuses
  upcoming: "Akan Datang",
  ongoing: "Sedang Berjalan",
  cancelled: "Dibatalkan",

  // Employment
  active: "Aktif",
  inactive: "Tidak Aktif",

  // Assignment status & types
  ended: "Berakhir",
  transfer: "Mutasi Tim",
  reassignment: "Penugasan Ulang",
  backup_bayangan: "Backup Bayangan",
  free_agent: "Free Agent",

  // Attendance
  present: "Hadir",
  late: "Terlambat",
  absent: "Alpha",
  sick: "Sakit",
  leave: "Cuti",
  permission: "Izin",
  off_day: "Libur Rutin",
  holiday: "Libur Nasional",
};

interface StatusBadgeProps {
  status: string;
  label?: string;
  className?: string;
}

export function StatusBadge({ status, label, className }: StatusBadgeProps) {
  const { tr } = useLanguage();
  const normalized = status.toLowerCase();
  const colorClass =
    STATUS_COLORS[normalized as keyof typeof STATUS_COLORS] ||
    "bg-gray-100 text-[#77727A] border-gray-200";

  const rawLabel =
    label ||
    STATUS_LABELS[normalized] ||
    status
      .replace(/_/g, " ")
      .replace(/\b\w/g, (char) => char.toUpperCase());

  const displayLabel = tr(rawLabel);

  return (
    <span
      className={cn(
        "inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border capitalize",
        colorClass,
        className
      )}
    >
      {displayLabel}
    </span>
  );
}
