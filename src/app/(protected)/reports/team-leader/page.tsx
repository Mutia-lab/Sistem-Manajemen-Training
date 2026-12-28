"use client";

import React, { useEffect, useState, useCallback, useMemo } from "react";
import { createClient } from "@/lib/supabase/client";
import { cleanEmployeeId, compareEmployeeIdDesc, resolveTrainingOutcome, getEmployeeStatusOrderRank } from "@/lib/utils";
import { useLanguage } from "@/lib/i18n/context";
import {
  TEAM_LEADER_ASPECTS,
  SCALE_OPTIONS,
  averageToScale,
  computeScaleSummary,
  formatEvalDateTime,
  formatScaleLabel,
  getScaleBadgeClass,
  getScaleText,
  loadEvaluationsByType,
  normalizeScoreToScale,
  restoreEvaluationRecord,
  saveEvaluationRecord,
  deleteEvaluationRecord,
  scaleToNumeric,
  toDateTimeLocalValue,
  type QualitativeScale,
  type StoredEvaluationRecord,
} from "@/lib/evaluations";
import {
  UserCog,
  Search,
  Filter,
  Download,
  Edit3,
  ChevronDown,
  ChevronUp,
  Users,
  Award,
  CheckCircle2,
  Loader2,
  X,
  Save,
  Clock,
  Trash2,
  AlertTriangle,
  ListChecks,
  RotateCcw,
} from "lucide-react";
import * as XLSX from "xlsx";

interface TeamLeaderAgentRow {
  agent_id: string;
  employee_id: string;
  full_name: string;
  raw_notes: string | null;
  batch_code: string;
  team_name: string;
  team_leader_name: string | null;
  eval: StoredEvaluationRecord | null;
  overall_scale: QualitativeScale | null;
  overall_avg: number | null;
  is_graduated: boolean;
  status_order_rank: number;
}

const TL_KEYS = TEAM_LEADER_ASPECTS.map((a) => a.key);

export default function TeamLeaderAssessmentPage() {
  const supabase = createClient();
  const { tr, locale } = useLanguage();

  const [rows, setRows] = useState<TeamLeaderAgentRow[]>([]);
  const [hiddenRows, setHiddenRows] = useState<{ id: string; raw_notes: string | null }[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [batchFilter, setBatchFilter] = useState("all");
  const [teamFilter, setTeamFilter] = useState("all");
  const [expandedAgentId, setExpandedAgentId] = useState<string | null>(null);

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRow, setEditingRow] = useState<TeamLeaderAgentRow | null>(null);
  const [evaluatorName, setEvaluatorName] = useState("");
  const [evaluatedAt, setEvaluatedAt] = useState("");
  const [scoreForm, setScoreForm] = useState<Record<string, QualitativeScale | "">>({});
  const [evalNotes, setEvalNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Delete Modal State (single or bulk)
  const [deleteTargets, setDeleteTargets] = useState<TeamLeaderAgentRow[]>([]);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Multi-select mode
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedAgentIds, setSelectedAgentIds] = useState<string[]>([]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [agentsRes, assignRes, histRes] = await Promise.all([
        supabase
          .from("agents")
          .select("id, employee_id, full_name, employment_status, notes")
          .eq("employment_status", "active"),
        supabase
          .from("agent_team_assignments")
          .select(`
            agent_id,
            teams (
              team_code,
              team_name,
              team_leader_name
            )
          `)
          .eq("assignment_status", "active"),
        supabase
          .from("agent_training_history")
          .select(`
            agent_id,
            training_status,
            final_result,
            outcome_notes,
            training_batches (
              batch_code
            )
          `)
          .order("created_at", { ascending: false }),
      ]);

      if (agentsRes.error) throw agentsRes.error;
      const agentsData = agentsRes.data || [];
      const evalMap = await loadEvaluationsByType(supabase, "team_leader", agentsData);

      const graduatedAgentIds = new Set<string>();
      const latestBatchMap = new Map<string, string>();
      const latestOutcomeMap = new Map<string, { training_status: string; final_result: string }>();
      (histRes.data || []).forEach((h: any) => {
        if (!latestBatchMap.has(h.agent_id) && h.training_batches?.batch_code) {
          latestBatchMap.set(h.agent_id, h.training_batches.batch_code);
        }
        const outcome = resolveTrainingOutcome(
          h.training_status,
          h.final_result,
          h.outcome_notes
        );
        if (!latestOutcomeMap.has(h.agent_id)) {
          latestOutcomeMap.set(h.agent_id, outcome);
        }
        if (outcome.final_result === "passed" && h.agent_id) {
          graduatedAgentIds.add(h.agent_id);
        }
      });

      const activeTeamMap = new Map<string, any>();
      (assignRes.data || []).forEach((a: any) => {
        if (!activeTeamMap.has(a.agent_id)) {
          activeTeamMap.set(a.agent_id, a.teams || null);
        }
      });

      const hiddenList: { id: string; raw_notes: string | null }[] = [];
      const mapped: TeamLeaderAgentRow[] = [];

      agentsData.forEach((ag: any) => {
        if (graduatedAgentIds.has(ag.id)) return;
        const evalRec = evalMap.get(ag.id) || null;
        if (evalRec?.hidden) {
          hiddenList.push({ id: ag.id, raw_notes: ag.notes || null });
          return;
        }
        const team = activeTeamMap.get(ag.id);
        const summary = computeScaleSummary(evalRec?.scores, TL_KEYS);

        mapped.push({
          agent_id: ag.id,
          employee_id: cleanEmployeeId(ag.employee_id),
          full_name: ag.full_name || "Unknown",
          raw_notes: ag.notes || null,
          batch_code: latestBatchMap.get(ag.id) || "Tanpa Batch",
          team_name: team ? team.team_name : "-",
          team_leader_name: team?.team_leader_name || null,
          eval: evalRec,
          overall_scale: summary.scale,
          overall_avg: summary.numericAvg,
          is_graduated: graduatedAgentIds.has(ag.id),
          status_order_rank: getEmployeeStatusOrderRank({
            employment_status: ag.employment_status,
            training_status: latestOutcomeMap.get(ag.id)?.training_status,
            final_result: latestOutcomeMap.get(ag.id)?.final_result,
          }),
        });
      });

      mapped.sort((a, b) => {
        const rankDiff = a.status_order_rank - b.status_order_rank;
        if (rankDiff !== 0) return rankDiff;
        if (a.is_graduated !== b.is_graduated) return a.is_graduated ? 1 : -1;
        return compareEmployeeIdDesc(a.employee_id, a.full_name, b.employee_id, b.full_name);
      });
      setHiddenRows(hiddenList);
      setRows(mapped);
    } catch (err) {
      console.error("Error loading TL assessments:", err);
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const batchOptions = useMemo(() => {
    const set = new Set<string>();
    rows.forEach((r) => {
      if (r.batch_code && r.batch_code !== "Tanpa Batch") set.add(r.batch_code);
    });
    return Array.from(set).sort((a, b) =>
      b.localeCompare(a, undefined, { numeric: true, sensitivity: "base" })
    );
  }, [rows]);

  const teamOptions = useMemo(() => {
    const set = new Set<string>();
    rows.forEach((r) => {
      if (r.team_name !== "-") set.add(r.team_name);
    });
    return Array.from(set).sort();
  }, [rows]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (batchFilter !== "all" && r.batch_code !== batchFilter) return false;
      if (teamFilter !== "all" && r.team_name !== teamFilter) return false;
      if (!q) return true;
      return (
        r.full_name.toLowerCase().includes(q) ||
        (r.employee_id !== "-" && r.employee_id.toLowerCase().includes(q)) ||
        r.batch_code.toLowerCase().includes(q) ||
        r.team_name.toLowerCase().includes(q) ||
        (r.team_leader_name && r.team_leader_name.toLowerCase().includes(q)) ||
        (r.eval?.evaluatorName && r.eval.evaluatorName.toLowerCase().includes(q))
      );
    });
  }, [rows, search, batchFilter, teamFilter]);

  const groupedRows = useMemo(() => {
    const map = new Map<string, { batch_code: string; rows: TeamLeaderAgentRow[] }>();
    filteredRows.forEach((row) => {
      const key = row.batch_code || "Tanpa Batch";
      if (!map.has(key)) {
        map.set(key, { batch_code: key, rows: [] });
      }
      map.get(key)!.rows.push(row);
    });
    return Array.from(map.values()).sort((a, b) => {
      if (a.batch_code === "Tanpa Batch") return 1;
      if (b.batch_code === "Tanpa Batch") return -1;
      return b.batch_code.localeCompare(a.batch_code, undefined, {
        numeric: true,
        sensitivity: "base",
      });
    });
  }, [filteredRows]);

  const openEditModal = (row: TeamLeaderAgentRow) => {
    setEditingRow(row);
    setEvaluatorName(row.eval?.evaluatorName || row.team_leader_name || "");
    setEvaluatedAt(toDateTimeLocalValue(row.eval?.evaluatedAt));
    const form: Record<string, QualitativeScale | ""> = {};
    for (const k of TL_KEYS) {
      form[k] = normalizeScoreToScale(row.eval?.scores?.[k]) || "";
    }
    setScoreForm(form);
    setEvalNotes(row.eval?.notes || "");
    setSaveError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRow) return;
    setSaving(true);
    setSaveError(null);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      const parsedScores: Record<string, number> = {};
      for (const k of TL_KEYS) {
        const val = scoreForm[k];
        if (val) {
          parsedScores[k] = scaleToNumeric(val);
        }
      }

      const record: StoredEvaluationRecord = {
        evaluatorName: evaluatorName.trim() || null,
        evaluatedAt: evaluatedAt || null,
        scores: parsedScores,
        manualScore: null,
        notes: evalNotes.trim() || null,
      };

      const { error } = await saveEvaluationRecord(supabase, {
        agentId: editingRow.agent_id,
        currentRawNotes: editingRow.raw_notes,
        evalType: "team_leader",
        record,
        userId: user?.id || null,
      });

      if (error) throw error;

      try {
        await supabase.from("activity_logs").insert({
          actor_admin_id: user?.id || null,
          action: "UPDATE_TL_EVALUATION",
          entity_type: "agent_evaluations",
          entity_id: editingRow.agent_id,
          new_values: record,
        });
      } catch {
        // ignore log errors
      }

      setModalOpen(false);
      await fetchData();
    } catch (err: any) {
      setSaveError(err?.message || tr("Gagal menyimpan penilaian."));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (deleteTargets.length === 0) return;
    setDeleting(true);
    setDeleteError(null);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      for (const target of deleteTargets) {
        const { error } = await deleteEvaluationRecord(supabase, {
          agentId: target.agent_id,
          currentRawNotes: target.raw_notes,
          evalType: "team_leader",
          userId: user?.id || null,
        });
        if (error) throw error;
      }

      try {
        await supabase.from("activity_logs").insert(
          deleteTargets.map((t) => ({
            actor_admin_id: user?.id || null,
            action: "DELETE_TL_EVALUATION",
            entity_type: "agent_evaluations",
            entity_id: t.agent_id,
          }))
        );
      } catch {
        // ignore log errors
      }

      setDeleteTargets([]);
      setSelectionMode(false);
      setSelectedAgentIds([]);
      await fetchData();
    } catch (err: any) {
      setDeleteError(err?.message || tr("Gagal menghapus penilaian."));
    } finally {
      setDeleting(false);
    }
  };

  const handleRestoreAll = async () => {
    for (const h of hiddenRows) {
      await restoreEvaluationRecord(supabase, {
        agentId: h.id,
        currentRawNotes: h.raw_notes,
        evalType: "team_leader",
      });
    }
    await fetchData();
  };

  const selectedIdSet = useMemo(() => new Set(selectedAgentIds), [selectedAgentIds]);
  const deletableFilteredIds = useMemo(
    () => filteredRows.map((r) => r.agent_id),
    [filteredRows]
  );
  const allDeletableSelected =
    deletableFilteredIds.length > 0 &&
    deletableFilteredIds.every((id) => selectedIdSet.has(id));
  const selectedRows = useMemo(
    () => rows.filter((r) => selectedIdSet.has(r.agent_id)),
    [rows, selectedIdSet]
  );

  const handleExportExcel = () => {
    const data = filteredRows.map((r) => {
      const obj: Record<string, any> = {
        "Employee ID": r.employee_id,
        "Nama Agent": r.full_name,
        Tim: r.team_name,
        "Team Leader (Penilai)": r.eval?.evaluatorName || r.team_leader_name || "-",
        "Waktu Penilaian": formatEvalDateTime(r.eval?.evaluatedAt),
      };
      TEAM_LEADER_ASPECTS.forEach((a) => {
        obj[a.label] = formatScaleLabel(normalizeScoreToScale(r.eval?.scores?.[a.key]));
      });
      obj["Rata-rata Team Leader"] = formatScaleLabel(r.overall_scale);
      obj["Catatan"] = r.eval?.notes || "-";
      return obj;
    });

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Penilaian Team Leader");
    XLSX.writeFile(wb, `Penilaian_Team_Leader_${new Date().toISOString().split("T")[0]}.xlsx`);
  };

  const assessedCount = rows.filter((r) => r.overall_scale !== null).length;
  const globalScale = useMemo(() => {
    const valid = rows.map((r) => r.overall_avg).filter((v): v is number => v !== null);
    if (valid.length === 0) return null;
    return averageToScale(valid.reduce((a, b) => a + b, 0) / valid.length);
  }, [rows]);

  const liveModalScale = computeScaleSummary(
    Object.fromEntries(
      Object.entries(scoreForm)
        .filter(([, v]) => v !== "")
        .map(([k, v]) => [k, scaleToNumeric(v as QualitativeScale)])
    ),
    TL_KEYS
  ).scale;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#25232A]">{tr("Penilaian Team Leader")}</h2>
          <p className="text-xs text-[#77727A]">
            {tr("Penilaian Team Leader mencakup Attitude, Tugas & Tanggung Jawab, Product Knowledge, Menangani Kendala, SOP & Compliance, dan Sikap Inisiatif yang dapat diedit manual.")}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {hiddenRows.length > 0 && (
            <button
              type="button"
              onClick={handleRestoreAll}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#EEC0C8] bg-[#FAF1F3] hover:bg-[#EEC0C8]/40 text-xs font-semibold text-[#9B6672] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{tr("Pulihkan Agent")} ({hiddenRows.length})</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleExportExcel}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#EEE7E9] bg-white hover:bg-[#FAF1F3] text-xs font-semibold text-[#25232A] transition-colors shadow-xs cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#9B6672]" />
            <span>{tr("Ekspor Excel (.xlsx)")}</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-4 bg-white rounded-xl border border-[#EEE7E9] shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] text-[#77727A] font-semibold block mb-1">
              {tr("Total Agent")}
            </span>
            <div className="text-2xl font-bold font-tnum text-[#25232A]">{rows.length}</div>
          </div>
          <div className="p-2.5 rounded-lg bg-pink-50 text-[#9B6672]">
            <Users className="w-5 h-5" />
          </div>
        </div>
        <div className="p-4 bg-white rounded-xl border border-[#EEE7E9] shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] text-[#77727A] font-semibold block mb-1">
              {tr("Sudah Dinilai TL")}
            </span>
            <div className="text-2xl font-bold font-tnum text-[#238568]">{assessedCount}</div>
          </div>
          <div className="p-2.5 rounded-lg bg-emerald-50 text-[#238568]">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
        <div className="p-4 bg-white rounded-xl border border-[#EEE7E9] shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] text-[#77727A] font-semibold block mb-1">
              {tr("Rata-rata Penilaian TL")}
            </span>
            <div className="text-2xl font-bold text-[#9B6672]">
              {getScaleText(globalScale, locale)}
            </div>
          </div>
          <div className="p-2.5 rounded-lg bg-[#FAF1F3] text-[#9B6672]">
            <Award className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white p-3 rounded-xl border border-[#EEE7E9] shadow-xs flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#77727A] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tr("Cari nama agent, Employee ID, tim, atau Team Leader...")}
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
            <option value="all">{tr("Semua Batch")}</option>
            {batchOptions.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
          <select
            value={teamFilter}
            onChange={(e) => setTeamFilter(e.target.value)}
            className="text-xs px-2.5 py-1.5 rounded-lg border border-[#EEE7E9] bg-white text-[#25232A] focus:outline-none focus:border-[#EEC0C8]"
          >
            <option value="all">{tr("Semua Tim Operasional")}</option>
            {teamOptions.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => {
              if (selectionMode) {
                setSelectionMode(false);
                setSelectedAgentIds([]);
              } else {
                setSelectionMode(true);
              }
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
              selectionMode
                ? "border-[#EEC0C8] bg-[#FAF1F3] text-[#9B6672]"
                : "border-[#EEE7E9] bg-white hover:bg-[#FAF1F3] text-[#77727A] hover:text-[#9B6672]"
            }`}
          >
            {selectionMode ? <X className="w-3.5 h-3.5" /> : <ListChecks className="w-3.5 h-3.5" />}
            <span>{selectionMode ? tr("Batal Pilih") : tr("Pilih Beberapa")}</span>
          </button>
        </div>
      </div>

      {(selectionMode || selectedAgentIds.length > 0) && (
        <div className="bg-[#FAF1F3] px-4 py-2.5 rounded-xl border border-[#EEC0C8] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 text-xs">
            <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-full bg-[#9B6672] text-white font-bold font-tnum">
              {selectedAgentIds.length}
            </span>
            <span className="font-semibold text-[#25232A]">
              {selectedAgentIds.length > 0
                ? tr("agent dipilih")
                : tr("Mode pilih aktif — centang agent yang ingin dihapus penilaiannya")}
            </span>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {!allDeletableSelected && deletableFilteredIds.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  setSelectedAgentIds((prev) =>
                    Array.from(new Set([...prev, ...deletableFilteredIds]))
                  )
                }
                className="px-3 py-1.5 rounded-lg bg-white border border-[#EEE7E9] hover:border-[#EEC0C8] text-xs font-semibold text-[#9B6672] cursor-pointer"
              >
                {tr(`Pilih Semua (${deletableFilteredIds.length})`)}
              </button>
            )}
            {selectedAgentIds.length > 0 && (
              <button
                type="button"
                onClick={() => setSelectedAgentIds([])}
                className="px-3 py-1.5 rounded-lg bg-white border border-[#EEE7E9] hover:bg-gray-50 text-xs font-medium text-[#77727A] cursor-pointer"
              >
                {tr("Kosongkan Pilihan")}
              </button>
            )}
            <button
              type="button"
              disabled={selectedAgentIds.length === 0}
              onClick={() => {
                setDeleteError(null);
                setDeleteTargets(selectedRows);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#C65D69] hover:bg-[#b04f5b] disabled:opacity-50 disabled:cursor-not-allowed text-xs font-semibold text-white transition-colors shadow-xs cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{tr(`Hapus Terpilih (${selectedAgentIds.length})`)}</span>
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-xl border border-[#EEE7E9] shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF1F3] border-b border-[#EEE7E9] text-[#77727A] uppercase text-[10px] font-semibold tracking-wider">
              <tr>
                {selectionMode && (
                  <th className="py-3 pl-4 pr-2 w-10">
                    <input
                      type="checkbox"
                      checked={allDeletableSelected}
                      disabled={deletableFilteredIds.length === 0}
                      onChange={() =>
                        setSelectedAgentIds(allDeletableSelected ? [] : deletableFilteredIds)
                      }
                      className="w-4 h-4 rounded border-[#EEE7E9] accent-[#9B6672] cursor-pointer align-middle disabled:opacity-50"
                    />
                  </th>
                )}
                <th className="py-3 px-4">{tr("Employee ID & Nama")}</th>
                <th className="py-3 px-4">{tr("Tim & Team Leader")}</th>
                <th className="py-3 px-4 text-center">{tr("Aspek Dinilai")}</th>
                <th className="py-3 px-4 text-center">{tr("Rata-rata TL")}</th>
                <th className="py-3 px-4">{tr("Penilai & Waktu Penilaian")}</th>
                <th className="py-3 px-4 text-right">{tr("Aksi")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEE7E9] text-[#25232A]">
              {loading ? (
                <tr>
                  <td colSpan={selectionMode ? 7 : 6} className="py-8 text-center text-[#77727A]">
                    {tr("Memuat data penilaian Team Leader...")}
                  </td>
                </tr>
              ) : filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={selectionMode ? 7 : 6} className="py-8 text-center text-[#77727A]">
                    {tr("Tidak ada data agent yang sesuai.")}
                  </td>
                </tr>
              ) : (
                groupedRows.map((group) => (
                  <React.Fragment key={group.batch_code}>
                    <tr className="bg-[#FAF1F3] border-y border-[#EEE7E9]">
                      <td colSpan={selectionMode ? 7 : 6} className="py-2 px-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="px-2 py-0.5 rounded-md bg-[#EEC0C8]/60 text-[#9B6672] font-bold text-[11px]">
                            {group.batch_code === "Tanpa Batch"
                              ? tr("Tanpa Batch")
                              : group.batch_code}
                          </span>
                          <span className="text-[11px] font-semibold text-[#77727A]">
                            {group.rows.length} {tr("Agent")}
                          </span>
                        </div>
                      </td>
                    </tr>
                    {group.rows.map((row) => {
                  const filledCount = TL_KEYS.filter(
                    (k) => row.eval?.scores?.[k] !== undefined
                  ).length;
                  const isExpanded = expandedAgentId === row.agent_id;
                  const isSelected = selectedIdSet.has(row.agent_id);
                  return (
                    <React.Fragment key={row.agent_id}>
                      <tr className="hover:bg-[#FAF1F3]/40 transition-colors">
                        {selectionMode && (
                          <td className="py-3 pl-4 pr-2 w-10">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() =>
                                setSelectedAgentIds((prev) =>
                                  prev.includes(row.agent_id)
                                    ? prev.filter((id) => id !== row.agent_id)
                                    : [...prev, row.agent_id]
                                )
                              }
                              className="w-4 h-4 rounded border-[#EEE7E9] accent-[#9B6672] cursor-pointer align-middle"
                            />
                          </td>
                        )}
                        <td className="py-3 px-4">
                          <div className="font-semibold text-[#25232A]">{row.full_name}</div>
                          <div className="text-[10px] text-[#77727A] font-mono">{row.employee_id}</div>
                          {row.is_graduated && (
                            <span className="inline-flex items-center mt-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-[#238568] border border-emerald-200">
                              {tr("Sudah Lulus Training • Tidak Perlu Dinilai")}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-[#25232A]">{row.team_name}</div>
                          {row.team_leader_name && (
                            <div className="text-[10px] text-[#9B6672]">{row.team_leader_name}</div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-center font-tnum text-[#77727A]">
                          {filledCount} / {TL_KEYS.length} {tr("aspek")}
                        </td>
                        <td className="py-3 px-4 text-center">
                          {row.overall_scale ? (
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${getScaleBadgeClass(
                                row.overall_scale
                              )}`}
                            >
                              {getScaleText(row.overall_scale, locale)}
                            </span>
                          ) : (
                            <span className="text-[#77727A]">-</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-[11px] text-[#77727A]">
                          <div className="font-medium text-[#25232A]">
                            {row.eval?.evaluatorName || row.team_leader_name || "-"}
                          </div>
                          <div className="flex items-center gap-1 text-[10px]">
                            <Clock className="w-3 h-3" />
                            <span>{formatEvalDateTime(row.eval?.evaluatedAt)}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {row.is_graduated ? (
                              <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-emerald-50 text-[#238568] border border-emerald-200 font-semibold text-[11px]">
                                {tr("Tidak Perlu Dinilai")}
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => openEditModal(row)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#EEC0C8] hover:bg-[#E39CA9] text-[#9B6672] font-semibold text-[11px] transition-colors cursor-pointer"
                              >
                                <Edit3 className="w-3 h-3" />
                                <span>{tr("Edit Nilai")}</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setDeleteError(null);
                                setDeleteTargets([row]);
                              }}
                              title={tr("Hapus Penilaian")}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[#C65D69] hover:bg-rose-50 border border-rose-200/70 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>{tr("Hapus")}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedAgentId(isExpanded ? null : row.agent_id)
                              }
                              className="p-1 rounded-md border border-[#EEE7E9] text-[#77727A] hover:bg-[#FAF1F3] cursor-pointer"
                              title={tr("Lihat rincian aspek")}
                            >
                              {isExpanded ? (
                                <ChevronUp className="w-3.5 h-3.5" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr className="bg-[#FAF1F3]/40">
                          <td colSpan={selectionMode ? 7 : 6} className="p-4">
                            <div className="p-3 bg-white rounded-lg border border-[#EEE7E9] space-y-2">
                              <div className="font-bold text-[#9B6672] flex justify-between">
                                <span>{tr("Rincian Penilaian Team Leader")}</span>
                                <span>{getScaleText(row.overall_scale, locale)}</span>
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 text-[11px]">
                                {TEAM_LEADER_ASPECTS.map((a) => {
                                  const sc = normalizeScoreToScale(row.eval?.scores?.[a.key]);
                                  return (
                                    <div
                                      key={a.key}
                                      className="flex justify-between items-center p-2 rounded bg-[#FAF1F3]/40 border border-[#EEE7E9]"
                                    >
                                      <span className="text-[#77727A]">{tr(a.label)}</span>
                                      <span className="font-bold">
                                        {getScaleText(sc, locale)}
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                              {row.eval?.notes && (
                                <div className="pt-2 border-t border-[#EEE7E9] text-[11px] text-[#77727A]">
                                  <strong className="text-[#25232A]">{tr("Catatan")}:</strong>{" "}
                                  {row.eval.notes}
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
                  </React.Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Input / Edit Penilaian Team Leader */}
      {modalOpen && editingRow && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg border border-[#EEE7E9] w-full max-w-xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#EEE7E9] pb-3">
              <div>
                <h3 className="text-base font-bold text-[#25232A] flex items-center gap-2">
                  <UserCog className="w-4 h-4 text-[#9B6672]" />
                  <span>{tr("Edit Penilaian Team Leader")}</span>
                </h3>
                <p className="text-xs text-[#77727A]">
                  {editingRow.full_name} ({editingRow.employee_id})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-[#77727A] hover:text-[#25232A] p-1 rounded-md cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {saveError && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-[#C65D69] text-xs">
                {saveError}
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#25232A] mb-1">
                    {tr("Nama Team Leader (Penilai)")}
                  </label>
                  <input
                    type="text"
                    value={evaluatorName}
                    onChange={(e) => setEvaluatorName(e.target.value)}
                    placeholder={tr("Nama Team Leader...")}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#25232A] mb-1">
                    {tr("Waktu Penilaian")}
                  </label>
                  <input
                    type="datetime-local"
                    value={evaluatedAt}
                    onChange={(e) => setEvaluatedAt(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-[#9B6672] uppercase tracking-wider">
                    {tr("Aspek Penilaian Team Leader (Kurang / Cukup / Baik)")}
                  </h4>
                  <span className="text-xs font-bold text-[#9B6672]">
                    {tr("Predikat:")} {getScaleText(liveModalScale, locale)}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2.5 bg-[#FAF1F3]/40 p-3.5 rounded-xl border border-[#EEE7E9]">
                  {TEAM_LEADER_ASPECTS.map((a) => (
                    <div key={a.key} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <label className="text-xs font-medium text-[#25232A]">
                        {tr(a.label)}
                      </label>
                      <div className="inline-flex items-center gap-1 shrink-0">
                        {SCALE_OPTIONS.map((opt) => {
                          const active = scoreForm[a.key] === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() =>
                                setScoreForm((prev) => ({
                                  ...prev,
                                  [a.key]: active ? "" : opt.value,
                                }))
                              }
                              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
                                active
                                  ? getScaleBadgeClass(opt.value)
                                  : "bg-white border-[#EEE7E9] text-[#77727A] hover:bg-gray-50"
                              }`}
                            >
                              {getScaleText(opt.value, locale)}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#25232A] mb-1">
                  {tr("Catatan (Opsional)")}
                </label>
                <textarea
                  rows={2}
                  value={evalNotes}
                  onChange={(e) => setEvalNotes(e.target.value)}
                  placeholder={tr("Catatan evaluasi Team Leader...")}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                />
              </div>

              <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#EEE7E9]">
                <div>
                  {editingRow.eval && (
                    <button
                      type="button"
                      onClick={() => {
                        setModalOpen(false);
                        setDeleteError(null);
                        setDeleteTargets([editingRow]);
                      }}
                      className="px-3 py-2 rounded-lg border border-rose-200 bg-rose-50/70 hover:bg-rose-100 text-xs font-semibold text-[#C65D69] flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{tr("Hapus Penilaian")}</span>
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="px-3.5 py-2 rounded-lg border border-[#EEE7E9] text-xs font-medium text-[#77727A] hover:bg-[#FAF1F3] cursor-pointer"
                  >
                    {tr("Batal")}
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-4 py-2 rounded-lg bg-[#EEC0C8] hover:bg-[#E39CA9] text-xs font-semibold text-[#9B6672] transition-colors flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  >
                    {saving ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>{tr("Menyimpan...")}</span>
                      </>
                    ) : (
                      <>
                        <Save className="w-3.5 h-3.5" />
                        <span>{tr("Simpan Penilaian")}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Modal Konfirmasi Hapus Penilaian Team Leader */}
      {deleteTargets.length > 0 && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg border border-[#EEE7E9] w-full max-w-md p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 text-[#C65D69] flex items-center justify-center shrink-0 border border-rose-200">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <h3 className="text-base font-bold text-[#25232A]">
                  {tr("Hapus Penilaian Team Leader")}
                </h3>
                <p className="text-xs text-[#77727A] mt-0.5">
                  {tr("Apakah Anda yakin ingin menghapus data penilaian untuk agent ini?")}
                </p>
              </div>
            </div>

            <div className="bg-[#FAF1F3] p-3 rounded-lg border border-[#EEE7E9] text-xs space-y-1 max-h-32 overflow-y-auto">
              {deleteTargets.map((t) => (
                <div key={t.agent_id} className="flex justify-between">
                  <span className="font-semibold text-[#25232A]">{t.full_name}</span>
                  <span className="font-mono text-[#77727A]">{t.employee_id}</span>
                </div>
              ))}
            </div>

            <p className="text-[11px] text-[#77727A]">
              {tr("Data penilaian dan baris agent akan dihapus dari menu ini. Data di Master Data Agent tetap aman.")}
            </p>

            {deleteError && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-[#C65D69] text-xs">
                {deleteError}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-3 border-t border-[#EEE7E9]">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTargets([])}
                className="px-3.5 py-2 rounded-lg border border-[#EEE7E9] text-xs font-medium text-[#77727A] hover:bg-[#FAF1F3] cursor-pointer"
              >
                {tr("Batal")}
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDelete}
                className="px-4 py-2 rounded-lg bg-[#C65D69] hover:bg-[#b04f5b] text-xs font-semibold text-white transition-colors flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                {deleting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>{tr("Menghapus...")}</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{tr("Hapus Penilaian")} ({deleteTargets.length})</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
