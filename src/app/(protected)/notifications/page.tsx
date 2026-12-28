"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { formatDate, formatDateTime } from "@/lib/utils";
import {
  Bell,
  CheckCircle2,
  AlertTriangle,
  Users,
  Building2,
  Calendar,
  Check,
  Loader2,
} from "lucide-react";
import { useLanguage } from "@/lib/i18n/context";
import { syncRemainingOneDayTrainingNotifications } from "@/lib/training-reminders";

interface NotificationItem {
  id: string;
  type: string;
  title: string;
  message: string;
  entity_type: string | null;
  entity_id: string | null;
  is_read: boolean;
  created_at: string;
}

export default function NotificationsPage() {
  const { tr } = useLanguage();
  const supabase = createClient();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    try {
      await syncRemainingOneDayTrainingNotifications(supabase);
      const { data, error } = await supabase
        .from("notifications")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setNotifications(data || []);
    } catch (err) {
      console.error("Notifications fetch error:", err);
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    fetchNotifications();

    const channel = supabase
      .channel("notifications-page")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "notifications" },
        () => fetchNotifications()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchNotifications, supabase]);

  const markAsRead = async (id: string) => {
    await supabase
      .from("notifications")
      .update({ is_read: true, read_at: new Date().toISOString() })
      .eq("id", id);
    fetchNotifications();
  };

  const markAllAsRead = async () => {
    await supabase
      .from("notifications")
      .update({ is_read: true, read_at: new Date().toISOString() })
      .eq("is_read", false);
    fetchNotifications();
  };

  const getNotificationIcon = (type: string) => {
    if (type.includes("allocation")) return Users;
    if (type.includes("shortage")) return Building2;
    if (type.includes("batch") || type.includes("training")) return Calendar;
    return AlertTriangle;
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#25232A]">{tr("Notifikasi Sistem")}</h2>
          <p className="text-xs text-[#77727A]">
            {tr("Peringatan operasional, masa pelatihan berakhir, dan status pemenuhan manpower.")}
          </p>
        </div>
        <button
          onClick={markAllAsRead}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#EEE7E9] bg-white hover:bg-[#FAF1F3] text-xs font-semibold text-[#25232A] transition-colors shadow-xs w-fit"
        >
          <Check className="w-3.5 h-3.5 text-[#9B6672]" />
          <span>{tr("Tandai Semua Sudah Dibaca")}</span>
        </button>
      </div>

      {/* Notifications List */}
      <div className="bg-white rounded-xl border border-[#EEE7E9] shadow-xs divide-y divide-[#EEE7E9] overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-[#77727A]">
            {tr("Memuat notifikasi...")}
          </div>
        ) : notifications.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
            <h4 className="text-sm font-semibold text-[#25232A]">
              {tr("Tidak Ada Notifikasi Tertunda")}
            </h4>
            <p className="text-xs text-[#77727A]">
              {tr("Semua operasional berjalan lancar dan tidak ada tindakan yang diperlukan.")}
            </p>
          </div>
        ) : (
          notifications.map((notif) => {
            const Icon = getNotificationIcon(notif.type);
            return (
              <div
                key={notif.id}
                className={`p-4 flex items-start gap-3.5 transition-colors ${
                  notif.is_read ? "bg-white" : "bg-[#FAF1F3]/50"
                }`}
              >
                <div className="p-2 rounded-lg bg-[#FAF1F3] text-[#9B6672] shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
                <div className="flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-xs font-bold text-[#25232A]">
                      {notif.title}
                    </h4>
                    <span className="text-[10px] text-[#77727A] whitespace-nowrap">
                      {formatDateTime(notif.created_at)}
                    </span>
                  </div>
                  <p className="text-xs text-[#77727A]">{notif.message}</p>
                </div>
                {!notif.is_read && (
                  <button
                    onClick={() => markAsRead(notif.id)}
                    className="p-1 text-[#77727A] hover:text-[#9B6672] shrink-0"
                    title={tr("Tandai sudah dibaca")}
                  >
                    <Check className="w-4 h-4" />
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
