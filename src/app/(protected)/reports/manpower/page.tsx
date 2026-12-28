"use client";

import React, { useEffect, useState, useCallback, useMemo } from "react";
import { createClient } from "@/lib/supabase/client";
import { cleanEmployeeId, resolveTrainingOutcome } from "@/lib/utils";
import {
  decodeHeadcountFromDescription,
  isSpecialTeamRecord,
} from "@/lib/team-headcount";
import {
  Download,
  Users,
  Target,
  TrendingDown,
  Building2,
  Search,
  User,
  Table,
  Loader2,
} from "lucide-react";
import * as XLSX from "xlsx";
import { useLanguage } from "@/lib/i18n/context";

interface ManpowerRow {
  team_id: string;
  team_code: string;
  team_name: string;
  app_name: string | null;
  team_leader_name: string | null;
  target_hc: number; // Jumlah yang ditetapkan
  actual_hc: number; // Jumlah actual tim saat ini
  minus_hc: number;  // Kebutuhan agent tandem
  over_capacity_hc: number;
  fulfillment_rate: number | null;
}

export default function ManpowerReportPage() {
  const { tr } = useLanguage();
  const supabase = createClient();
  const [reportRows, setReportRows] = useState<ManpowerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [availableCandidatesCount, setAvailableCandidatesCount] = useState(0);
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<"grouped" | "flat">("flat");

  const fetchManpowerData = useCallback(async () => {
    setLoading(true);
    try {
      const todayStr = new Date().toISOString().split("T")[0];

      // Fetch teams with description metadata + RPC fallback (matches Tim & Manpower)
      const [{ data: summaryData }, { data: teamDetails, error: teamsErr }] =
        await Promise.all([
          supabase.rpc("get_manpower_summary", { as_of_date: todayStr }),
          supabase
            .from("teams")
            .select(
              "id, team_code, team_name, team_leader_name, description, is_active"
            )
            .order("team_name", { ascending: true }),
        ]);

      if (teamsErr) throw teamsErr;

      const summaryMap = new Map<string, any>(
        (summaryData || []).map((s: any) => [s.team_id, s])
      );

      const mapped: ManpowerRow[] = (teamDetails || [])
        .filter((t: any) => !(t.is_active === false && isSpecialTeamRecord(t)))
        .filter((t: any) => t.is_active !== false)
        .map((t: any) => {
          const sum = summaryMap.get(t.id);
          const decoded = decodeHeadcountFromDescription(t.description);

          const target =
            decoded.targetHC !== null
              ? decoded.targetHC
              : sum
              ? Number(sum.target_hc ?? 0)
              : 0;
          const actual =
            decoded.actualHC !== null
              ? decoded.actualHC
              : sum
              ? Number(sum.actual_hc ?? 0)
              : 0;

          const minus = Math.max(target - actual, 0);
          const over = Math.max(actual - target, 0);
          const rate = target > 0 ? Math.round((actual / target) * 100) : null;

          return {
            team_id: t.id,
            team_code: cleanEmployeeId(t.team_code),
            team_name: t.team_name,
            app_name: decoded.appName || null,
            team_leader_name: t.team_leader_name || null,
            target_hc: target,
            actual_hc: actual,
            minus_hc: minus,
            over_capacity_hc: over,
            fulfillment_rate: rate,
          };
        });

      // Sort by minus_hc descending (shortages on top), then alphabetically
      mapped.sort((a, b) => {
        if (b.minus_hc !== a.minus_hc) return b.minus_hc - a.minus_hc;
        return (a.app_name || a.team_name).localeCompare(
          b.app_name || b.team_name
        );
      });
      setReportRows(mapped);

      // Count graduated/tandem candidates awaiting allocation
      const [{ data: histories }, { data: activeAssignments }] =
        await Promise.all([
          supabase
            .from("agent_training_history")
            .select(
              "agent_id, training_status, final_result, outcome_notes, agents(employment_status)"
            ),
          supabase
            .from("agent_team_assignments")
            .select("agent_id")
            .eq("assignment_status", "active"),
        ]);

      const assignedSet = new Set(
        (activeAssignments || []).map((a: any) => a.agent_id)
      );
      const readyAgentIds = new Set<string>();

      (histories || []).forEach((h: any) => {
        if (h.agents?.employment_status !== "active") return;
        if (assignedSet.has(h.agent_id)) return;
        const outcome = resolveTrainingOutcome(
          h.training_status,
          h.final_result,
          h.outcome_notes
        );
        if (
          outcome.final_result === "passed" ||
          outcome.final_result === "tandem_recommended" ||
          outcome.final_result === "tandem"
        ) {
          readyAgentIds.add(h.agent_id);
        }
      });

      setAvailableCandidatesCount(readyAgentIds.size);
    } catch (err) {
      console.error("Manpower report error:", err);
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    fetchManpowerData();
  }, [fetchManpowerData]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reportRows
      .filter((r) => {
        if (!q) return true;
        return (
          (r.team_code !== "-" && r.team_code.toLowerCase().includes(q)) ||
          r.team_name.toLowerCase().includes(q) ||
          (r.app_name && r.app_name.toLowerCase().includes(q)) ||
          (r.team_leader_name &&
            r.team_leader_name.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        if (b.minus_hc !== a.minus_hc) return b.minus_hc - a.minus_hc;
        return (a.app_name || a.team_name).localeCompare(
          b.app_name || b.team_name
        );
      });
  }, [reportRows, search]);

  const groupedByLeader = useMemo(() => {
    const map = new Map<string, ManpowerRow[]>();
    filteredRows.forEach((r) => {
      const leader =
        r.team_leader_name && r.team_leader_name.trim()
          ? r.team_leader_name.trim()
          : "Belum Ditentukan (Tanpa Team Leader)";
      if (!map.has(leader)) map.set(leader, []);
      map.get(leader)!.push(r);
    });

    const groups: {
      leader_name: string;
      total_teams: number;
      total_target_hc: number;
      total_actual_hc: number;
      total_minus_hc: number;
      teams: ManpowerRow[];
    }[] = [];

    map.forEach((leaderTeams, leader) => {
      const sortedTeams = [...leaderTeams].sort((a, b) => {
        if (b.minus_hc !== a.minus_hc) return b.minus_hc - a.minus_hc;
        return (a.app_name || a.team_name).localeCompare(
          b.app_name || b.team_name
        );
      });
      groups.push({
        leader_name: leader,
        total_teams: sortedTeams.length,
        total_target_hc: sortedTeams.reduce((s, r) => s + r.target_hc, 0),
        total_actual_hc: sortedTeams.reduce((s, r) => s + r.actual_hc, 0),
        total_minus_hc: sortedTeams.reduce((s, r) => s + r.minus_hc, 0),
        teams: sortedTeams,
      });
    });

    groups.sort((a, b) => {
      if (b.total_minus_hc !== a.total_minus_hc) {
        return b.total_minus_hc - a.total_minus_hc;
      }
      if (a.leader_name.startsWith("Belum Ditentukan")) return 1;
      if (b.leader_name.startsWith("Belum Ditentukan")) return -1;
      return a.leader_name.localeCompare(b.leader_name);
    });

    return groups;
  }, [filteredRows]);

  const distinctLeadersCount = useMemo(() => {
    const set = new Set<string>();
    filteredRows.forEach((r) => {
      if (r.team_leader_name && r.team_leader_name.trim()) {
        set.add(r.team_leader_name.trim());
      }
    });
    return set.size;
  }, [filteredRows]);

  const totalTarget = filteredRows.reduce((sum, r) => sum + r.target_hc, 0);
  const totalActual = filteredRows.reduce((sum, r) => sum + r.actual_hc, 0);
  const totalShortage = filteredRows.reduce((sum, r) => sum + r.minus_hc, 0);
  const globalFulfillment =
    totalTarget > 0 ? Math.round((totalActual / totalTarget) * 100) : 0;

  const handleExport = () => {
    const exportData = filteredRows.map((r) => ({
      "Team Leader": r.team_leader_name || "-",
      "Aplikasi / Tim yang Dihandle": r.app_name || r.team_name,
      "Kode Tim": r.team_code,
      "Jumlah Ditetapkan (Target HC)": r.target_hc,
      "Jumlah Realisasi Saat Ini (Actual HC)": r.actual_hc,
      "Kebutuhan Agent Tandem (Minus HC)": r.minus_hc,
      "Kelebihan Kapasitas (Over HC)": r.over_capacity_hc,
      "Tingkat Pemenuhan (%)":
        r.fulfillment_rate !== null ? `${r.fulfillment_rate}%` : "N/A",
      "Status":
        r.minus_hc > 0
          ? `Perlu Tandem (${r.minus_hc})`
          : r.over_capacity_hc > 0
          ? `Over (+${r.over_capacity_hc})`
          : "Optimal",
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Laporan_Manpower");
    XLSX.writeFile(
      wb,
      `Laporan_Manpower_${new Date().toISOString().split("T")[0]}.xlsx`
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#25232A]">
            {tr("Laporan Kebutuhan Manpower")}
          </h2>
          <p className="text-xs text-[#77727A]">
            {tr("Analisis kebutuhan agent tandem disinkronkan dari")}{" "}<strong>{tr("Tim & Manpower")}</strong>{tr(", diurutkan dari tim yang paling membutuhkan karyawan hingga yang sudah optimal.")}
          </p>
        </div>
        <button
          onClick={handleExport}
          disabled={filteredRows.length === 0}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#EEC0C8] hover:bg-[#E39CA9] text-xs font-semibold text-[#9B6672] transition-colors shadow-xs w-fit cursor-pointer disabled:opacity-50"
        >
          <Download className="w-4 h-4" />
          <span>{tr("Ekspor Excel (.xlsx)")}</span>
        </button>
      </div>

      {/* Global Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-4 bg-white rounded-xl border border-[#EEE7E9] shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] text-[#77727A] font-semibold block mb-1">
              {tr("Total Team Leader")}
            </span>
            <div className="text-2xl font-bold font-tnum text-[#25232A]">
              {distinctLeadersCount}
            </div>
            <span className="text-[10px] text-[#77727A] block mt-0.5">
              {filteredRows.length} {tr("tim / aplikasi aktif")}
            </span>
          </div>
          <div className="p-2.5 rounded-lg bg-purple-50 text-[#8B5CF6]">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 bg-white rounded-xl border border-[#EEE7E9] shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] text-[#77727A] font-semibold block mb-1">
              {tr("Total Ditetapkan (Target)")}
            </span>
            <div className="text-2xl font-bold font-tnum text-[#25232A]">
              {totalTarget}
            </div>
            <span className="text-[10px] text-[#77727A] block mt-0.5">
              {tr("Pemenuhan:")}{" "}{globalFulfillment}%
            </span>
          </div>
          <div className="p-2.5 rounded-lg bg-blue-50 text-[#557DA8]">
            <Target className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 bg-white rounded-xl border border-[#EEE7E9] shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] text-[#77727A] font-semibold block mb-1">
              {tr("Total Realisasi Saat Ini")}
            </span>
            <div className="text-2xl font-bold font-tnum text-[#9B6672]">
              {totalActual}
            </div>
            <span className="text-[10px] text-[#77727A] block mt-0.5">
              {tr("Kandidat siap tandem:")}{" "}{availableCandidatesCount}
            </span>
          </div>
          <div className="p-2.5 rounded-lg bg-pink-50 text-[#9B6672]">
            <Building2 className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 bg-white rounded-xl border border-[#EEE7E9] shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] text-[#C65D69] font-semibold block mb-1">
              {tr("Kebutuhan Agent Tandem")}
            </span>
            <div className="text-2xl font-bold font-tnum text-[#C65D69]">
              {totalShortage} {tr("Agent")}
            </div>
            <span className="text-[10px] text-[#77727A] block mt-0.5">
              {tr("Total kekurangan personil")}
            </span>
          </div>
          <div className="p-2.5 rounded-lg bg-rose-50 text-[#C65D69]">
            <TrendingDown className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Search & View Switcher Toolbar */}
      <div className="bg-white p-3 rounded-xl border border-[#EEE7E9] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#77727A] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tr("Cari nama Team Leader, aplikasi/tim, atau kode tim...")}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
          />
        </div>
        <div className="flex items-center gap-1 border border-[#EEE7E9] p-0.5 rounded-lg bg-gray-50 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setViewMode("flat")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
              viewMode === "flat"
                ? "bg-white text-[#9B6672] shadow-2xs"
                : "text-[#77727A] hover:text-[#25232A]"
            }`}
          >
            <Table className="w-3.5 h-3.5" />
            <span>{tr("Urut Kekurangan (Semua Tim)")}</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("grouped")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
              viewMode === "grouped"
                ? "bg-white text-[#9B6672] shadow-2xs"
                : "text-[#77727A] hover:text-[#25232A]"
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>{tr("Grup per Team Leader")}</span>
          </button>
        </div>
      </div>

      {/* Table / Grouped Content */}
      {viewMode === "flat" ? (
        <div className="bg-white rounded-xl border border-[#EEE7E9] shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF1F3] border-b border-[#EEE7E9] text-[#77727A] uppercase text-[10px] font-semibold tracking-wider">
                <tr>
                  <th className="py-3 px-4">{tr("Aplikasi / Tim yang Dihandle")}</th>
                  <th className="py-3 px-4">{tr("Team Leader")}</th>
                  <th className="py-3 px-4 text-center">{tr("Jumlah Ditetapkan (Target)")}</th>
                  <th className="py-3 px-4 text-center">{tr("Jumlah Realisasi Saat Ini")}</th>
                  <th className="py-3 px-4 text-center">{tr("Kebutuhan Tandem (Kekurangan HC)")}</th>
                  <th className="py-3 px-4 text-center">{tr("Kelebihan (Over HC)")}</th>
                  <th className="py-3 px-4 text-center">{tr("Pemenuhan")}</th>
                  <th className="py-3 px-4 text-center">{tr("Status")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEE7E9] text-[#25232A]">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-[#77727A]">
                      {tr("Menghitung status kebutuhan manpower...")}
                    </td>
                  </tr>
                ) : filteredRows.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-[#77727A]">
                      {tr("Belum ada data tim aktif.")}
                    </td>
                  </tr>
                ) : (
                  filteredRows.map((row) => (
                    <tr
                      key={row.team_id}
                      className={`transition-colors ${
                        row.minus_hc > 0
                          ? "bg-rose-50/20 hover:bg-rose-50/40"
                          : "hover:bg-[#FAF1F3]/40"
                      }`}
                    >
                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#25232A]">
                          {row.app_name || row.team_name}
                        </div>
                        {row.team_code !== "-" && (
                          <div className="text-[10px] text-[#77727A] font-mono">
                            {tr("Kode:")}{" "}{row.team_code}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-[#77727A] font-medium">
                        {row.team_leader_name || "-"}
                      </td>
                      <td className="py-3 px-4 text-center font-bold font-tnum text-[#25232A]">
                        {row.target_hc}
                      </td>
                      <td className="py-3 px-4 text-center font-bold font-tnum text-[#9B6672]">
                        {row.actual_hc}
                      </td>
                      <td className="py-3 px-4 text-center font-bold font-tnum text-[#C65D69]">
                        {row.minus_hc > 0 ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-[#C65D69] border border-rose-200">
                            {tr("Butuh")}{" "}{row.minus_hc} {tr("Agent")}
                          </span>
                        ) : (
                          <span className="text-emerald-700">0</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center font-bold font-tnum text-amber-600">
                        {row.over_capacity_hc}
                      </td>
                      <td className="py-3 px-4 text-center font-bold font-tnum text-emerald-700">
                        {row.fulfillment_rate !== null
                          ? `${row.fulfillment_rate}%`
                          : "N/A"}
                      </td>
                      <td className="py-3 px-4 text-center">
                        {row.minus_hc > 0 ? (
                          <span className="px-2 py-0.5 rounded-full bg-rose-50 text-[#C65D69] text-xs font-semibold border border-rose-200">
                            {tr("Perlu Tandem")}
                          </span>
                        ) : row.over_capacity_hc > 0 ? (
                          <span className="px-2 py-0.5 rounded-full bg-amber-50 text-[#C58A35] text-xs font-semibold border border-amber-200">
                            {tr("Over (+")}{row.over_capacity_hc})
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-[#238568] text-xs font-semibold border border-emerald-200">
                            {tr("Optimal")}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {loading ? (
            <div className="bg-white p-8 rounded-xl border border-[#EEE7E9] text-center text-xs text-[#77727A]">
              <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-[#9B6672]" />
              <span>{tr("Memuat laporan kebutuhan manpower per Team Leader...")}</span>
            </div>
          ) : groupedByLeader.length === 0 ? (
            <div className="bg-white p-8 rounded-xl border border-[#EEE7E9] text-center text-xs text-[#77727A]">
              {tr("Belum ada data tim aktif.")}
            </div>
          ) : (
            groupedByLeader.map((group) => (
              <div
                key={group.leader_name}
                className="bg-white rounded-xl border border-[#EEE7E9] shadow-xs overflow-hidden"
              >
                <div className="p-4 bg-[#FAF1F3]/80 border-b border-[#EEE7E9] flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-white border border-[#EEC0C8]/60 text-[#9B6672] flex items-center justify-center font-bold shrink-0 shadow-2xs">
                      <User className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm font-bold text-[#25232A]">
                          {group.leader_name}
                        </h3>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white text-[#9B6672] border border-[#EEC0C8]">
                          {group.total_teams} {tr("Tim / Aplikasi")}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-xs bg-white px-3 py-1.5 rounded-lg border border-[#EEE7E9] self-end md:self-center">
                    <span className="text-[#77727A]">
                      {tr("Target:")}{" "}<strong className="text-[#25232A]">{group.total_target_hc}</strong>
                    </span>
                    <span className="text-gray-300">|</span>
                    <span className="text-[#77727A]">
                      {tr("Realisasi:")}{" "}<strong className="text-[#9B6672]">{group.total_actual_hc}</strong>
                    </span>
                    <span className="text-gray-300">|</span>
                    {group.total_minus_hc > 0 ? (
                      <span className="font-bold text-[#C65D69]">
                        {tr("Kurang")}{" "}{group.total_minus_hc} {tr("HC")}
                      </span>
                    ) : (
                      <span className="font-semibold text-[#238568]">{tr("Optimal")}</span>
                    )}
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#FAF1F3]/40 border-b border-[#EEE7E9] text-[#77727A] uppercase text-[10px] font-semibold tracking-wider">
                      <tr>
                        <th className="py-2.5 px-4">{tr("Aplikasi / Tim yang Dihandle")}</th>
                        <th className="py-2.5 px-4 text-center">{tr("Target HC")}</th>
                        <th className="py-2.5 px-4 text-center">{tr("Actual HC")}</th>
                        <th className="py-2.5 px-4 text-center">{tr("Kebutuhan Tandem")}</th>
                        <th className="py-2.5 px-4 text-center">{tr("Pemenuhan")}</th>
                        <th className="py-2.5 px-4 text-center">{tr("Status")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EEE7E9] text-[#25232A]">
                      {group.teams.map((row) => (
                        <tr
                          key={row.team_id}
                          className={
                            row.minus_hc > 0
                              ? "bg-rose-50/20 hover:bg-rose-50/40"
                              : "hover:bg-[#FAF1F3]/30"
                          }
                        >
                          <td className="py-3 px-4">
                            <div className="font-semibold text-[#25232A]">
                              {row.app_name || row.team_name}
                            </div>
                            {row.team_code !== "-" && (
                              <div className="text-[10px] text-[#77727A] font-mono">
                                {tr("Kode:")}{" "}{row.team_code}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4 text-center font-bold font-tnum text-[#25232A]">
                            {row.target_hc}
                          </td>
                          <td className="py-3 px-4 text-center font-bold font-tnum text-[#9B6672]">
                            {row.actual_hc}
                          </td>
                          <td className="py-3 px-4 text-center">
                            {row.minus_hc > 0 ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-[#C65D69] border border-rose-200">
                                {tr("Butuh")}{" "}{row.minus_hc} {tr("Agent")}
                              </span>
                            ) : (
                              <span className="text-emerald-700 font-bold">0</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-center font-bold font-tnum">
                            {row.fulfillment_rate !== null
                              ? `${row.fulfillment_rate}%`
                              : "N/A"}
                          </td>
                          <td className="py-3 px-4 text-center">
                            {row.minus_hc > 0 ? (
                              <span className="px-2 py-0.5 rounded-full bg-rose-50 text-[#C65D69] text-xs font-semibold border border-rose-200">
                                {tr("Perlu Tandem")}
                              </span>
                            ) : row.over_capacity_hc > 0 ? (
                              <span className="px-2 py-0.5 rounded-full bg-amber-50 text-[#C58A35] text-xs font-semibold border border-amber-200">
                                {tr("Over (+")}{row.over_capacity_hc})
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-[#238568] text-xs font-semibold border border-emerald-200">
                                {tr("Optimal")}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
