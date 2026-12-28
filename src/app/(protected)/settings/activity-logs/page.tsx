"use client";

import React, { useEffect, useState, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { formatDateTime } from "@/lib/utils";
import { History, Search, ShieldCheck, Filter, User } from "lucide-react";
import { useLanguage } from "@/lib/i18n/context";

interface ActivityLogRow {
  id: string;
  actor_admin_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  old_values: any;
  new_values: any;
  created_at: string;
  admin_name?: string;
}

export default function ActivityLogsPage() {
  const { tr } = useLanguage();
  const supabase = createClient();
  const [logs, setLogs] = useState<ActivityLogRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("activity_logs")
        .select(`
          *,
          profiles (
            full_name
          )
        `)
        .order("created_at", { ascending: false })
        .limit(100);

      if (error) throw error;

      if (data) {
        const mapped: ActivityLogRow[] = data.map((l: any) => ({
          ...l,
          admin_name: l.profiles?.full_name || "System Admin",
        }));
        setLogs(mapped);
      }
    } catch (err) {
      console.error("Activity logs error:", err);
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const filteredLogs = logs.filter(
    (l) =>
      l.action.toLowerCase().includes(search.toLowerCase()) ||
      l.entity_type.toLowerCase().includes(search.toLowerCase()) ||
      (l.admin_name && l.admin_name.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-[#25232A]">{tr("Jejak Audit & Log Aktivitas")}</h2>
        <p className="text-xs text-[#77727A]">
          {tr("Catatan riwayat perubahan data, aksi mutasi, penugasan tim, dan evaluasi hasil pelatihan.")}
        </p>
      </div>

      {/* Toolbar */}
      <div className="bg-white p-3 rounded-xl border border-[#EEE7E9] shadow-xs">
        <div className="relative">
          <Search className="w-4 h-4 text-[#77727A] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tr("Cari aksi (cth: TRANSFER_AGENT, CONFIRM_ALLOCATION) atau entitas...")}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-[#EEE7E9] shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF1F3] border-b border-[#EEE7E9] text-[#77727A] uppercase text-[10px] font-semibold tracking-wider">
              <tr>
                <th className="py-3 px-4">{tr("Waktu")}</th>
                <th className="py-3 px-4">{tr("Pelaku (Admin)")}</th>
                <th className="py-3 px-4">{tr("Aksi")}</th>
                <th className="py-3 px-4">{tr("Entitas Terkait")}</th>
                <th className="py-3 px-4">{tr("Detail Perubahan")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEE7E9] text-[#25232A]">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-[#77727A]">
                    {tr("Memuat log aktivitas...")}
                  </td>
                </tr>
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-[#77727A]">
                    {tr("Belum ada catatan aktivitas tercatat.")}
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#FAF1F3]/40 transition-colors">
                    <td className="py-3 px-4 text-[#77727A] font-mono text-[11px] whitespace-nowrap">
                      {formatDateTime(log.created_at)}
                    </td>
                    <td className="py-3 px-4 font-semibold text-[#25232A]">
                      <div className="flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-[#9B6672]" />
                        <span>{log.admin_name}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono font-semibold text-xs text-[#9B6672]">
                      {log.action}
                    </td>
                    <td className="py-3 px-4 text-[#77727A] capitalize">
                      {log.entity_type.replace(/_/g, " ")}
                    </td>
                    <td className="py-3 px-4 text-[#77727A] max-w-xs font-mono text-[10px] truncate">
                      {log.new_values ? JSON.stringify(log.new_values) : "-"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
