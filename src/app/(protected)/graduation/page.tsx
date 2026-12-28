"use client";

import React, { useEffect, useState, useCallback, useMemo } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { StatusBadge } from "@/components/shared/StatusBadge";
import {
  cleanEmployeeId,
  compareEmployeeIdDesc,
  formatDate,
  resolveTrainingOutcome,
} from "@/lib/utils";
import { isSpecialTeamRecord, getSpecialTeamLabel } from "@/lib/team-headcount";
import { useLanguage } from "@/lib/i18n/context";
import {
  Award,
  Search,
  Filter,
  Download,
  Users,
  CheckCircle2,
  Building2,
  Calendar,
} from "lucide-react";
import * as XLSX from "xlsx";

interface GraduationRow {
  history_id: string;
  agent_id: string;
  employee_id: string;
  full_name: string;
  batch_code: string;
  batch_name: string;
  start_date: string;
  end_date: string;
  evaluation_date: string | null;
  final_result: string;
  team_name: string | null;
  team_code: string | null;
  team_leader_name: string | null;
  has_operational_team: boolean;
}

export default function GraduationPage() {
  const supabase = createClient();
  const { tr } = useLanguage();

  const [rows, setRows] = useState<GraduationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [batchFilter, setBatchFilter] = useState("all");

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [histRes, assignRes] = await Promise.all([
        supabase
          .from("agent_training_history")
          .select(`
            id,
            agent_id,
            start_date,
            end_date,
            evaluation_date,
            training_status,
            final_result,
            outcome_notes,
            agents (
              id,
              employee_id,
              full_name,
              employment_status
            ),
            training_batches (
              batch_code,
              batch_name
            )
          `)
          .order("end_date", { ascending: false }),
        supabase
          .from("agent_team_assignments")
          .select(`
            agent_id,
            assignment_status,
            start_date,
            teams (
              team_code,
              team_name,
              team_leader_name
            )
          `)
          .order("start_date", { ascending: false }),
      ]);

      if (histRes.error) throw histRes.error;
      if (assignRes.error) throw assignRes.error;

      // Pick best assignment per agent: active operational > any active > latest ended operational
      const bestAssignMap = new Map<string, any>();
      (assignRes.data || []).forEach((a: any) => {
        const existing = bestAssignMap.get(a.agent_id);
        const isOp = a.teams && !isSpecialTeamRecord(a.teams);
        const isActive = a.assignment_status === "active";

        if (!existing) {
          bestAssignMap.set(a.agent_id, a);
          return;
        }
        const exIsOp = existing.teams && !isSpecialTeamRecord(existing.teams);
        const exIsActive = existing.assignment_status === "active";

        if ((isActive && isOp) && !(exIsActive && exIsOp)) {
          bestAssignMap.set(a.agent_id, a);
        } else if (isActive && !exIsActive) {
          bestAssignMap.set(a.agent_id, a);
        } else if (!exIsActive && isOp && !exIsOp) {
          bestAssignMap.set(a.agent_id, a);
        }
      });

      const mapped: GraduationRow[] = (histRes.data || [])
        .map((h: any) => {
          const outcome = resolveTrainingOutcome(
            h.training_status,
            h.final_result,
            h.outcome_notes
          );
          const asgn = bestAssignMap.get(h.agent_id);
          const team = asgn?.teams;
          const specialLabel = team ? getSpecialTeamLabel(team) : null;
          const hasOp = Boolean(team && !isSpecialTeamRecord(team));

          return {
            history_id: h.id,
            agent_id: h.agents?.id || h.agent_id,
            employee_id: cleanEmployeeId(h.agents?.employee_id),
            full_name: h.agents?.full_name || "Unknown",
            batch_code: h.training_batches?.batch_code || "-",
            batch_name: h.training_batches?.batch_name || "",
            start_date: h.start_date,
            end_date: h.end_date,
            evaluation_date: h.evaluation_date || null,
            final_result: outcome.final_result,
            team_name: specialLabel || team?.team_name || null,
            team_code: specialLabel ? null : cleanEmployeeId(team?.team_code),
            team_leader_name: team?.team_leader_name || null,
            has_operational_team: hasOp,
          };
        })
        .filter((r) => r.final_result === "passed");

      mapped.sort((a, b) => {
        const dateA = a.end_date || "";
        const dateB = b.end_date || "";
        if (dateA !== dateB) {
          if (!dateA) return 1;
          if (!dateB) return -1;
          return dateB.localeCompare(dateA);
        }
        return compareEmployeeIdDesc(
          a.employee_id,
          a.full_name,
          b.employee_id,
          b.full_name
        );
      });
      setRows(mapped);
    } catch (err) {
      console.error("Error fetching graduation data:", err);
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const batchOptions = useMemo(() => {
    const map = new Map<string, string>();
    rows.forEach((r) => {
      if (r.batch_code !== "-") map.set(r.batch_code, r.batch_name);
    });
    return Array.from(map.entries()).map(([code, name]) => ({ code, name }));
  }, [rows]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (batchFilter !== "all" && r.batch_code !== batchFilter) return false;

      if (!q) return true;
      return (
        r.full_name.toLowerCase().includes(q) ||
        (r.employee_id !== "-" && r.employee_id.toLowerCase().includes(q)) ||
        r.batch_code.toLowerCase().includes(q) ||
        (r.team_name && r.team_name.toLowerCase().includes(q)) ||
        (r.team_leader_name && r.team_leader_name.toLowerCase().includes(q))
      );
    });
  }, [rows, search, batchFilter]);

  const graduatedOnly = rows;
  const passedCount = graduatedOnly.filter((r) => r.final_result === "passed").length;
  const placedCount = graduatedOnly.filter((r) => r.has_operational_team).length;
  const unplacedCount = graduatedOnly.length - placedCount;

  const handleExportExcel = () => {
    const data = filteredRows.map((r) => ({
      "Employee ID": r.employee_id,
      "Nama Agent": r.full_name,
      Batch: r.batch_code,
      "Tanggal Mulai": r.start_date,
      "End Date Training": r.end_date,
      "Hasil Kelulusan": r.final_result,
      "Tim Penempatan": r.team_name || "Belum ditempatkan",
      "Team Leader": r.team_leader_name || "-",
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Data Kelulusan");
    XLSX.writeFile(wb, `Data_Kelulusan_Agent_${new Date().toISOString().split("T")[0]}.xlsx`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#25232A]">{tr("Data Kelulusan Agent")}</h2>
          <p className="text-xs text-[#77727A]">
            {tr("Informasi tanggal selesai pelatihan (end date), tanggal kelulusan, serta penempatan tim dan Team Leader penanggung jawab.")}
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportExcel}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#EEE7E9] bg-white hover:bg-[#FAF1F3] text-xs font-semibold text-[#25232A] transition-colors shadow-xs cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 text-[#9B6672]" />
          <span>{tr("Ekspor Excel (.xlsx)")}</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-4 bg-white rounded-xl border border-[#EEE7E9] shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] text-[#77727A] font-semibold block mb-1">
              {tr("Total Agent Lulus")}
            </span>
            <div className="text-2xl font-bold font-tnum text-[#9B6672]">
              {graduatedOnly.length}
            </div>
          </div>
          <div className="p-2.5 rounded-lg bg-pink-50 text-[#9B6672]">
            <Award className="w-5 h-5" />
          </div>
        </div>
        <div className="p-4 bg-white rounded-xl border border-[#EEE7E9] shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] text-[#77727A] font-semibold block mb-1">
              {tr("Lulus Training")}
            </span>
            <div className="text-2xl font-bold font-tnum text-[#238568]">
              {passedCount}
            </div>
          </div>
          <div className="p-2.5 rounded-lg bg-emerald-50 text-[#238568]">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
        <div className="p-4 bg-white rounded-xl border border-[#EEE7E9] shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] text-[#77727A] font-semibold block mb-1">
              {tr("Sudah Ditempatkan di Tim")}
            </span>
            <div className="text-2xl font-bold font-tnum text-[#557DA8]">
              {placedCount}
            </div>
          </div>
          <div className="p-2.5 rounded-lg bg-blue-50 text-[#557DA8]">
            <Building2 className="w-5 h-5" />
          </div>
        </div>
        <div className="p-4 bg-white rounded-xl border border-[#EEE7E9] shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] text-[#77727A] font-semibold block mb-1">
              {tr("Belum Ditempatkan di Tim")}
            </span>
            <div className="text-2xl font-bold font-tnum text-[#C58A35]">
              {unplacedCount}
            </div>
          </div>
          <div className="p-2.5 rounded-lg bg-amber-50 text-[#C58A35]">
            <Users className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white p-3 rounded-xl border border-[#EEE7E9] shadow-xs flex flex-col lg:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#77727A] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tr("Cari nama agent, Employee ID, batch, tim, atau Team Leader...")}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
          />
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Filter className="w-4 h-4 text-[#77727A]" />
          <select
            value={batchFilter}
            onChange={(e) => setBatchFilter(e.target.value)}
            className="text-xs px-2.5 py-1.5 rounded-lg border border-[#EEE7E9] bg-white text-[#25232A] focus:outline-none focus:border-[#EEC0C8]"
          >
            <option value="all">{tr("Semua Batch Pelatihan")}</option>
            {batchOptions.map((b) => (
              <option key={b.code} value={b.code}>
                {b.code} {b.name ? `- ${b.name}` : ""}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-[#EEE7E9] shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF1F3] border-b border-[#EEE7E9] text-[#77727A] uppercase text-[10px] font-semibold tracking-wider">
              <tr>
                <th className="py-3 px-4">{tr("Employee ID & Nama")}</th>
                <th className="py-3 px-4">{tr("Batch Asal")}</th>
                <th className="py-3 px-4">{tr("Tanggal Selesai (End Date)")}</th>
                <th className="py-3 px-4">{tr("Hasil Akhir")}</th>
                <th className="py-3 px-4">{tr("Tim Penempatan")}</th>
                <th className="py-3 px-4">{tr("Team Leader")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEE7E9] text-[#25232A]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[#77727A]">
                    {tr("Memuat data kelulusan agent...")}
                  </td>
                </tr>
              ) : filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[#77727A]">
                    {tr("Belum ada data kelulusan agent yang sesuai.")}
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => (
                  <tr key={row.history_id} className="hover:bg-[#FAF1F3]/40 transition-colors">
                    <td className="py-3 px-4">
                      <Link
                        href={`/training/agents/${row.agent_id}`}
                        className="font-semibold text-[#25232A] hover:text-[#9B6672]"
                      >
                        {row.full_name}
                      </Link>
                      <div className="text-[10px] text-[#77727A] font-mono">
                        {row.employee_id}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-[#9B6672]">{row.batch_code}</div>
                      {row.batch_name && (
                        <div className="text-[10px] text-[#77727A]">{row.batch_name}</div>
                      )}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-1.5 font-medium text-[#25232A]">
                        <Calendar className="w-3.5 h-3.5 text-[#9B6672]" />
                        <span>{formatDate(row.end_date)}</span>
                      </div>
                      <div className="text-[10px] text-[#77727A]">
                        {formatDate(row.start_date)} {tr("s/d")} {formatDate(row.end_date)}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={row.final_result} />
                    </td>
                    <td className="py-3 px-4">
                      {row.team_name ? (
                        <div>
                          <span className="font-semibold text-[#25232A]">{row.team_name}</span>
                          {row.team_code && row.team_code !== "-" && (
                            <div className="text-[10px] text-[#77727A] font-mono">
                              {row.team_code}
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="text-[11px] text-[#77727A] italic">
                          {tr("Belum ditempatkan")}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-medium text-[#9B6672]">
                      {row.team_leader_name || "-"}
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
