"use client";

import React, { useEffect, useState, useCallback, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { StatusBadge } from "@/components/shared/StatusBadge";
import {
  formatDate,
  cleanEmployeeId,
  compareEmployeeIdDesc,
  resolveTrainingOutcome,
  calculateTrainingEndDate,
  countEffectiveTrainingDays,
  getEmployeeStatusOrderRank,
} from "@/lib/utils";
import { stripAssessmentTag, preserveAssessmentTag } from "@/lib/training-assessment";
import { syncIndonesianHolidays } from "@/lib/indonesian-holidays";
import {
  ArrowLeft,
  Calendar,
  Users,
  Award,
  Upload,
  UserPlus,
  CheckCircle2,
  XCircle,
  Clock,
  RotateCcw,
  Loader2,
  FileSpreadsheet,
  Edit,
  Trash2,
  AlertTriangle,
  Search,
  X,
} from "lucide-react";
import { useLanguage } from "@/lib/i18n/context";

interface BatchDetail {
  id: string;
  batch_code: string;
  batch_name: string;
  start_date: string;
  duration_days: number;
  end_date: string;
  trainer_name: string | null;
  target_agents: number;
  notes: string | null;
  status: string;
}

interface AgentRosterItem {
  history_id: string;
  agent_id: string;
  employee_id: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  start_date: string;
  end_date: string;
  training_status: string;
  final_result: string;
  final_score: number | null;
  evaluation_date: string | null;
  outcome_notes: string | null;
}

export default function BatchDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { tr } = useLanguage();
  const router = useRouter();
  const resolvedParams = use(params);
  const batchId = resolvedParams.id;
  const supabase = createClient();

  const [batch, setBatch] = useState<BatchDetail | null>(null);
  const [roster, setRoster] = useState<AgentRosterItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Evaluation modal state
  const [evalModalOpen, setEvalModalOpen] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState<AgentRosterItem | null>(null);
  const [evalResult, setEvalResult] = useState<string>("tandem_recommended");
  const [evalScore, setEvalScore] = useState<string>("");
  const [evalNotes, setEvalNotes] = useState<string>("");
  const [evalLoading, setEvalLoading] = useState(false);
  const [evalSickLeaveDays, setEvalSickLeaveDays] = useState<number>(0);
  const [evalStartDate, setEvalStartDate] = useState<string>("");
  const [evalAdjustedEndDate, setEvalAdjustedEndDate] = useState<string>("");

  // Edit Period modal state (manual edit of Periode Pelatihan per agent / all roster)
  const [periodModalOpen, setPeriodModalOpen] = useState(false);
  const [periodAgent, setPeriodAgent] = useState<AgentRosterItem | null>(null);
  const [periodStartDate, setPeriodStartDate] = useState("");
  const [periodEndDate, setPeriodEndDate] = useState("");
  const [periodApplyAll, setPeriodApplyAll] = useState(false);
  const [periodSaving, setPeriodSaving] = useState(false);
  const [periodError, setPeriodError] = useState<string | null>(null);

  // Add agent modal state
  const [addAgentModalOpen, setAddAgentModalOpen] = useState(false);
  const [allAgents, setAllAgents] = useState<{ id: string; employee_id: string | null; full_name: string }[]>([]);
  const [selectedAgentIds, setSelectedAgentIds] = useState<string[]>([]);
  const [agentSearchQuery, setAgentSearchQuery] = useState("");
  const [addLoading, setAddLoading] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  // Edit batch modal state
  const [editBatchModalOpen, setEditBatchModalOpen] = useState(false);
  const [editBatchCode, setEditBatchCode] = useState("");
  const [editBatchName, setEditBatchName] = useState("");
  const [editStartDate, setEditStartDate] = useState("");
  const [editDuration, setEditDuration] = useState<number>(14);
  const [editTrainer, setEditTrainer] = useState("");
  const [editTargetAgents, setEditTargetAgents] = useState<number>(20);
  const [editStatus, setEditStatus] = useState("upcoming");
  const [editNotes, setEditNotes] = useState("");
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Delete batch modal state
  const [deleteBatchModalOpen, setDeleteBatchModalOpen] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Remove agent from batch modal state
  const [removeAgentModalOpen, setRemoveAgentModalOpen] = useState(false);
  const [agentToRemove, setAgentToRemove] = useState<AgentRosterItem | null>(null);
  const [removeLoading, setRemoveLoading] = useState(false);

  const loadBatchData = useCallback(async () => {
    setLoading(true);
    try {
      await syncIndonesianHolidays();
      const { data: batchData, error: batchErr } = await supabase
        .from("training_batches")
        .select("*")
        .eq("id", batchId)
        .single();

      if (batchErr) throw batchErr;
      setBatch(batchData);

      const { data: historyData, error: histErr } = await supabase
        .from("agent_training_history")
        .select(`
          id,
          agent_id,
          start_date,
          end_date,
          training_status,
          final_result,
          final_score,
          evaluation_date,
          outcome_notes,
          agents (
            id,
            employee_id,
            full_name,
            phone,
            email
          )
        `)
        .eq("batch_id", batchId)
        .order("created_at", { ascending: true });

      if (histErr) throw histErr;

      const agentIds = Array.from(
        new Set((historyData || []).map((h: any) => h.agent_id).filter(Boolean))
      );
      const sickPermDatesMap = new Map<string, string[]>();
      if (agentIds.length > 0) {
        const { data: attData } = await supabase
          .from("attendance")
          .select("agent_id, attendance_date")
          .in("agent_id", agentIds)
          .in("status", ["sick", "permission"]);
        (attData || []).forEach((a: any) => {
          if (!a.agent_id || !a.attendance_date) return;
          const list = sickPermDatesMap.get(a.agent_id) || [];
          list.push(String(a.attendance_date).split("T")[0]);
          sickPermDatesMap.set(a.agent_id, list);
        });
      }

      const mapped: AgentRosterItem[] = (historyData || []).map((h: any) => {
        const outcome = resolveTrainingOutcome(h.training_status, h.final_result, h.outcome_notes);
        const startStr = h.start_date ? String(h.start_date).split("T")[0] : batchData.start_date;
        const agentSickPerm = (sickPermDatesMap.get(h.agent_id) || []).filter(
          (d) => !startStr || d >= startStr
        );
        const isTerminal =
          outcome.final_result === "passed" ||
          outcome.final_result === "failed" ||
          outcome.final_result === "resigned" ||
          outcome.training_status === "withdrawn";
        const computedEnd =
          !isTerminal && startStr
            ? calculateTrainingEndDate(startStr, batchData.duration_days || 14, {
                excludedDates: agentSickPerm,
              })
            : h.end_date;
        return {
          history_id: h.id,
          agent_id: h.agents?.id || h.agent_id,
          employee_id: h.agents?.employee_id || "N/A",
          full_name: h.agents?.full_name || "Unknown",
          phone: h.agents?.phone || null,
          email: h.agents?.email || null,
          start_date: h.start_date,
          end_date: computedEnd && computedEnd !== "-" ? computedEnd : h.end_date,
          training_status: outcome.training_status,
          final_result: outcome.final_result,
          final_score: h.final_score,
          evaluation_date: h.evaluation_date,
          outcome_notes: h.outcome_notes,
        };
      });

      mapped.sort((a, b) => {
        const rankDiff =
          getEmployeeStatusOrderRank({
            training_status: a.training_status,
            final_result: a.final_result,
          }) -
          getEmployeeStatusOrderRank({
            training_status: b.training_status,
            final_result: b.final_result,
          });
        if (rankDiff !== 0) return rankDiff;
        if (a.final_result === "passed" && b.final_result === "passed") {
          const dateA = a.end_date || "";
          const dateB = b.end_date || "";
          if (dateA !== dateB) {
            if (!dateA) return 1;
            if (!dateB) return -1;
            return dateB.localeCompare(dateA);
          }
        }
        return compareEmployeeIdDesc(
          a.employee_id,
          a.full_name,
          b.employee_id,
          b.full_name
        );
      });

      setRoster(mapped);
    } catch (err) {
      console.error("Error loading batch detail:", err);
    } finally {
      setLoading(false);
    }
  }, [batchId, supabase]);

  useEffect(() => {
    loadBatchData();

    const channel = supabase
      .channel(`batch-detail-${batchId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "agent_training_history", filter: `batch_id=eq.${batchId}` },
        () => loadBatchData()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "training_batches", filter: `id=eq.${batchId}` },
        () => loadBatchData()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [loadBatchData, supabase, batchId]);

  // Load available agents for quick add
  const loadAvailableAgents = async () => {
    const { data } = await supabase
      .from("agents")
      .select("id, employee_id, full_name")
      .eq("employment_status", "active")
      .order("employee_id", { ascending: true });
    setAllAgents(data || []);
  };

  const openAddAgentModal = () => {
    setAddAgentModalOpen(true);
    setAddError(null);
    setSelectedAgentIds([]);
    setAgentSearchQuery("");
    loadAvailableAgents();
  };

  const toggleSelectAgent = (agentId: string) => {
    setSelectedAgentIds((prev) =>
      prev.includes(agentId)
        ? prev.filter((id) => id !== agentId)
        : [...prev, agentId]
    );
  };

  const handleAddAgentToBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedAgentIds.length === 0 || !batch) return;
    setAddLoading(true);
    setAddError(null);

    try {
      const { data: { user } } = await supabase.auth.getUser();

      const targetEndDate = calculateTrainingEndDate(batch.start_date, batch.duration_days || 14);

      const rows = selectedAgentIds.map((agentId) => ({
        agent_id: agentId,
        batch_id: batch.id,
        start_date: batch.start_date,
        end_date: targetEndDate,
        training_status: "in_training",
        final_result: "pending",
        created_by: user?.id || null,
      }));

      const { error } = await supabase.from("agent_training_history").insert(rows);

      if (error) {
        if (error.message.includes("unique")) {
          setAddError("Beberapa agent terpilih sudah terdaftar di batch pelatihan ini.");
        } else {
          setAddError(error.message);
        }
        setAddLoading(false);
        return;
      }

      await supabase.from("activity_logs").insert({
        actor_admin_id: user?.id || null,
        action: "BATCH_ENROLL_AGENTS",
        entity_type: "agent_training_history",
        entity_id: batch.id,
        new_values: {
          batch_id: batch.id,
          count: selectedAgentIds.length,
          agent_ids: selectedAgentIds,
        },
      });

      setAddAgentModalOpen(false);
      setSelectedAgentIds([]);
      setAgentSearchQuery("");
      loadBatchData();
    } catch (err: any) {
      setAddError(err?.message || "Gagal menambahkan agent.");
    } finally {
      setAddLoading(false);
    }
  };

  const openEditBatch = () => {
    if (!batch) return;
    setEditBatchCode(batch.batch_code);
    setEditBatchName(batch.batch_name);
    setEditStartDate(batch.start_date);
    setEditDuration(batch.duration_days || 14);
    setEditTrainer(batch.trainer_name || "");
    setEditTargetAgents(batch.target_agents || 20);
    setEditStatus(batch.status);
    setEditNotes(batch.notes || "");
    setEditError(null);
    setEditBatchModalOpen(true);
  };

  const handleUpdateBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!batch) return;

    if (editDuration < 1 || editDuration > 14) {
      setEditError("Durasi batch harus antara 1 sampai 14 hari masuk.");
      return;
    }

    setEditLoading(true);
    setEditError(null);

    try {
      const { data: { user } } = await supabase.auth.getUser();

      const { error } = await supabase
        .from("training_batches")
        .update({
          batch_code: editBatchCode.trim().toUpperCase(),
          batch_name: editBatchName.trim(),
          start_date: editStartDate,
          duration_days: Number(editDuration),
          trainer_name: editTrainer.trim() || null,
          target_agents: Number(editTargetAgents) || 0,
          status: editStatus,
          notes: editNotes.trim() || null,
          updated_by: user?.id || null,
        })
        .eq("id", batch.id);

      if (error) {
        if (error.message.includes("unique")) {
          setEditError(`Kode batch '${editBatchCode}' sudah digunakan.`);
        } else {
          setEditError(error.message);
        }
        setEditLoading(false);
        return;
      }

      await supabase.from("activity_logs").insert({
        actor_admin_id: user?.id || null,
        action: "UPDATE",
        entity_type: "training_batches",
        entity_id: batch.id,
        new_values: {
          batch_code: editBatchCode,
          batch_name: editBatchName,
          status: editStatus,
        },
      });

      setEditBatchModalOpen(false);
      loadBatchData();
    } catch (err: any) {
      setEditError(err?.message || "Gagal memperbarui batch pelatihan.");
    } finally {
      setEditLoading(false);
    }
  };

  const handleDeleteBatch = async () => {
    if (!batch) return;
    setDeleteLoading(true);
    setDeleteError(null);

    try {
      const { data: { user } } = await supabase.auth.getUser();

      // 1. Fetch all training history IDs associated with this batch
      const { data: histories, error: fetchHistErr } = await supabase
        .from("agent_training_history")
        .select("id")
        .eq("batch_id", batch.id);

      if (fetchHistErr) throw fetchHistErr;

      const historyIds = (histories || []).map((h) => h.id);

      if (historyIds.length > 0) {
        // 2. Unlink team assignments referencing these training histories
        const { error: unlinkAssignErr } = await supabase
          .from("agent_team_assignments")
          .update({ source_training_history_id: null })
          .in("source_training_history_id", historyIds);

        if (unlinkAssignErr) {
          console.warn("Notice unlinking team assignments:", unlinkAssignErr);
        }

        // 3. Unlink repeat_of_history_id referencing these histories
        const { error: unlinkRepeatErr } = await supabase
          .from("agent_training_history")
          .update({ repeat_of_history_id: null })
          .in("repeat_of_history_id", historyIds);

        if (unlinkRepeatErr) {
          console.warn("Notice unlinking repeat history:", unlinkRepeatErr);
        }

        // 4. Delete associated training histories
        const { error: histDelErr } = await supabase
          .from("agent_training_history")
          .delete()
          .eq("batch_id", batch.id);

        if (histDelErr) throw histDelErr;
      }

      // 5. Delete training batch
      const { error: batchDelErr } = await supabase
        .from("training_batches")
        .delete()
        .eq("id", batch.id);

      if (batchDelErr) throw batchDelErr;

      await supabase.from("activity_logs").insert({
        actor_admin_id: user?.id || null,
        action: "DELETE",
        entity_type: "training_batches",
        entity_id: batch.id,
        old_values: {
          batch_code: batch.batch_code,
          batch_name: batch.batch_name,
        },
        new_values: null,
      });

      setDeleteBatchModalOpen(false);
      router.push("/training/batches");
    } catch (err: any) {
      console.error("Delete batch error:", err);
      setDeleteError(err?.message || "Gagal menghapus batch pelatihan.");
    } finally {
      setDeleteLoading(false);
    }
  };

  const openRemoveAgent = (agent: AgentRosterItem) => {
    setAgentToRemove(agent);
    setRemoveAgentModalOpen(true);
  };

  const handleRemoveAgentFromBatch = async () => {
    if (!agentToRemove) return;
    setRemoveLoading(true);

    try {
      // 1. Unlink team assignments that reference this history
      await supabase
        .from("agent_team_assignments")
        .update({ source_training_history_id: null })
        .eq("source_training_history_id", agentToRemove.history_id);

      // 2. Unlink any repeat_of_history_id referencing this history
      await supabase
        .from("agent_training_history")
        .update({ repeat_of_history_id: null })
        .eq("repeat_of_history_id", agentToRemove.history_id);

      // 3. Delete from agent_training_history
      const { error } = await supabase
        .from("agent_training_history")
        .delete()
        .eq("id", agentToRemove.history_id);

      if (error) throw error;

      setRemoveAgentModalOpen(false);
      setAgentToRemove(null);
      loadBatchData();
    } catch (err: any) {
      console.error("Remove agent error:", err);
      alert("Gagal mengeluarkan agent dari batch: " + (err?.message || "Unknown error"));
    } finally {
      setRemoveLoading(false);
    }
  };

  const openPeriodModal = (agent: AgentRosterItem) => {
    setPeriodAgent(agent);
    setPeriodStartDate(agent.start_date ? agent.start_date.split("T")[0] : "");
    setPeriodEndDate(agent.end_date ? agent.end_date.split("T")[0] : "");
    setPeriodApplyAll(false);
    setPeriodError(null);
    setPeriodModalOpen(true);
  };

  const handleSavePeriod = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!periodAgent || !periodStartDate || !periodEndDate) return;

    if (periodEndDate < periodStartDate) {
      setPeriodError("Tanggal selesai tidak boleh lebih awal dari tanggal mulai.");
      return;
    }

    setPeriodSaving(true);
    setPeriodError(null);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      const targetHistoryIds = periodApplyAll
        ? roster.map((r) => r.history_id)
        : [periodAgent.history_id];

      const payload: Record<string, any> = {
        start_date: periodStartDate,
        end_date: periodEndDate,
        updated_by: user?.id || null,
      };

      let { error } = await supabase
        .from("agent_training_history")
        .update(payload)
        .in("id", targetHistoryIds);

      if (error && error.message.includes("updated_by")) {
        const retry = await supabase
          .from("agent_training_history")
          .update({ start_date: periodStartDate, end_date: periodEndDate })
          .in("id", targetHistoryIds);
        error = retry.error;
      }

      if (error) throw error;

      try {
        await supabase.from("activity_logs").insert({
          actor_admin_id: user?.id || null,
          action: "UPDATE_TRAINING_PERIOD",
          entity_type: "agent_training_history",
          entity_id: periodAgent.history_id,
          new_values: {
            start_date: periodStartDate,
            end_date: periodEndDate,
            apply_all: periodApplyAll,
            affected_count: targetHistoryIds.length,
          },
        });
      } catch {
        // ignore log error
      }

      setPeriodModalOpen(false);
      await loadBatchData();
    } catch (err: any) {
      console.error("Update training period error:", err);
      setPeriodError(err?.message || "Gagal memperbarui periode pelatihan.");
    } finally {
      setPeriodSaving(false);
    }
  };

  const openEvaluation = (agent: AgentRosterItem) => {
    setSelectedAgent(agent);
    const normalizedResult =
      agent.final_result === "pending" ||
      agent.final_result === "tandem_recommended" ||
      agent.final_result === "tandem_not_recommended"
        ? "tandem"
        : agent.final_result;
    setEvalResult(normalizedResult);
    setEvalScore(agent.final_score !== null ? String(agent.final_score) : "");
    const matchIzin = (agent.outcome_notes || "").match(/\[Izin\/Sakit:\s*(\d+)\s*hari/i);
    const existingSickDays = matchIzin ? parseInt(matchIzin[1]) : 0;
    setEvalSickLeaveDays(existingSickDays);
    setEvalStartDate(agent.start_date ? agent.start_date.split("T")[0] : "");
    setEvalAdjustedEndDate(
      agent.end_date
        ? agent.end_date.split("T")[0]
        : calculateTrainingEndDate(agent.start_date, 14, { additionalExcludedDays: existingSickDays })
    );
    const cleanNotes = stripAssessmentTag(agent.outcome_notes || "")
      .replace(/^\[Izin\/Sakit:[^\]]+\]\s*/i, "")
      .replace(/^\[Tandem:[^\]]+\]\s*/i, "")
      .replace(/^\[Tandem\]\s*/i, "");
    setEvalNotes(cleanNotes);
    setEvalModalOpen(true);
  };

  const handleSickLeaveDaysChange = (days: number) => {
    const valid = Math.max(0, days);
    setEvalSickLeaveDays(valid);
    const baseStart = evalStartDate || selectedAgent?.start_date;
    if (baseStart) {
      const calculated = calculateTrainingEndDate(baseStart, batch?.duration_days || 14, {
        additionalExcludedDays: valid,
      });
      setEvalAdjustedEndDate(calculated);
    }
  };

  const handleSaveEvaluation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAgent) return;
    setEvalLoading(true);

    try {
      const todayStr = new Date().toISOString().split("T")[0];
      const { data: { user } } = await supabase.auth.getUser();

      // If evaluation is tandem (tandem_recommended, tandem_not_recommended, tandem),
      // training_status will also be 'tandem' and final_result remains tandem!
      let newTrainingStatus: string = "in_training";
      if (
        evalResult === "tandem" ||
        evalResult === "tandem_recommended" ||
        evalResult === "tandem_not_recommended"
      ) {
        newTrainingStatus = "tandem";
      } else if (evalResult === "passed" || evalResult === "failed" || evalResult === "repeat_batch") {
        newTrainingStatus = "completed";
      } else if (evalResult === "resigned") {
        newTrainingStatus = "withdrawn";
      } else if (evalResult === "pending") {
        newTrainingStatus = "in_training";
      }

      let saveResult = evalResult;
      let saveNotes = evalNotes.trim() || null;

      // Prefix tag in notes if tandem so it is always synchronized across database instances
      if (evalResult === "tandem_recommended") {
        saveNotes = saveNotes ? `[Tandem: Direkomendasikan] ${saveNotes}` : "[Tandem: Direkomendasikan]";
      } else if (evalResult === "tandem_not_recommended") {
        saveNotes = saveNotes ? `[Tandem: Belum Direkomendasikan] ${saveNotes}` : "[Tandem: Belum Direkomendasikan]";
      } else if (evalResult === "tandem") {
        saveNotes = saveNotes ? `[Tandem] ${saveNotes}` : "[Tandem]";
      }

      if (evalSickLeaveDays > 0) {
        saveNotes = `[Izin/Sakit: ${evalSickLeaveDays} hari] ${saveNotes || ""}`.trim();
      }

      saveNotes = preserveAssessmentTag(saveNotes, selectedAgent.outcome_notes);

      const targetStartDate = evalStartDate || selectedAgent.start_date;
      const targetEndDate = evalAdjustedEndDate || selectedAgent.end_date;

      if (targetEndDate < targetStartDate) {
        alert("Tanggal selesai pelatihan tidak boleh lebih awal dari tanggal mulai.");
        setEvalLoading(false);
        return;
      }

      // 1. Primary update attempt
      let { error } = await supabase
        .from("agent_training_history")
        .update({
          final_result: saveResult as any,
          final_score: evalScore ? parseFloat(evalScore) : null,
          evaluation_date: todayStr,
          outcome_notes: saveNotes,
          training_status: newTrainingStatus as any,
          start_date: targetStartDate,
          end_date: targetEndDate,
          updated_by: user?.id || null,
        })
        .eq("id", selectedAgent.history_id);

      // 2. Fallback if database check constraint on training_status rejects 'tandem'
      if (error && (error.message.includes("check constraint") || (error as any).code === "23514")) {
        const fallbackStatus = newTrainingStatus === "tandem" ? "in_training" : newTrainingStatus;

        let fallbackRes = await supabase
          .from("agent_training_history")
          .update({
            final_result: saveResult as any,
            final_score: evalScore ? parseFloat(evalScore) : null,
            evaluation_date: todayStr,
            outcome_notes: saveNotes,
            training_status: fallbackStatus as any,
            start_date: targetStartDate,
            end_date: targetEndDate,
            updated_by: user?.id || null,
          })
          .eq("id", selectedAgent.history_id);

        error = fallbackRes.error;

        // 3. Fallback if final_result also rejected by legacy check constraint
        if (error && (error.message.includes("check constraint") || (error as any).code === "23514")) {
          // Keep final_result as 'pending' so agent is NOT falsely marked as 'passed' (lulus)
          const fallbackRes2 = await supabase
            .from("agent_training_history")
            .update({
              final_result: "pending" as any,
              final_score: evalScore ? parseFloat(evalScore) : null,
              evaluation_date: todayStr,
              outcome_notes: saveNotes,
              training_status: fallbackStatus as any,
              start_date: targetStartDate,
              end_date: targetEndDate,
              updated_by: user?.id || null,
            })
            .eq("id", selectedAgent.history_id);

          error = fallbackRes2.error;
        }
      }

      if (error) throw error;

      // Also log activity
      await supabase.from("activity_logs").insert({
        actor_admin_id: user?.id || null,
        action: "RECORD_TRAINING_OUTCOME",
        entity_type: "agent_training_history",
        entity_id: selectedAgent.history_id,
        new_values: {
          final_result: evalResult,
          saved_final_result: saveResult,
          training_status: newTrainingStatus,
          final_score: evalScore,
          notes: evalNotes,
        },
      });

      setEvalModalOpen(false);
      loadBatchData();
    } catch (err: any) {
      console.error("Evaluation update error:", err);
      alert("Gagal menyimpan evaluasi: " + (err?.message || "Unknown error"));
    } finally {
      setEvalLoading(false);
    }
  };

  const passedCount = roster.filter((r) => r.final_result === "passed").length;
  const graduationEligibleCount = roster.filter(
    (r) => r.final_result === "passed" || r.final_result === "tandem_recommended"
  ).length;
  const tandemCount = roster.filter(
    (r) =>
      r.training_status === "tandem" ||
      r.final_result === "tandem" ||
      r.final_result === "tandem_recommended" ||
      r.final_result === "tandem_not_recommended"
  ).length;
  const failedCount = roster.filter((r) => r.final_result === "failed").length;
  const evaluatedCount = roster.filter(
    (r) =>
      r.final_result === "passed" ||
      r.final_result === "tandem_recommended" ||
      r.final_result === "failed" ||
      r.final_result === "tandem_not_recommended" ||
      r.final_result === "repeat_batch" ||
      r.final_result === "resigned"
  ).length;
  const pendingCount = roster.length - evaluatedCount;
  const passRate = evaluatedCount > 0 ? Math.round((graduationEligibleCount / evaluatedCount) * 100) : 0;

  const batchEffectiveEndDate = batch
    ? calculateTrainingEndDate(batch.start_date, batch.duration_days || 14)
    : "-";

  const filteredAvailableAgents = allAgents.filter((ag) => {
    const q = agentSearchQuery.toLowerCase().trim();
    if (!q) return true;
    const nameMatch = ag.full_name.toLowerCase().includes(q);
    const empIdMatch = ag.employee_id ? ag.employee_id.toLowerCase().includes(q) : false;
    return nameMatch || empIdMatch;
  });

  const eligibleAgents = filteredAvailableAgents.filter(
    (ag) => !roster.some((r) => r.agent_id === ag.id)
  );

  const allEligibleSelected =
    eligibleAgents.length > 0 &&
    eligibleAgents.every((ag) => selectedAgentIds.includes(ag.id));

  const handleSelectAllEligible = () => {
    if (allEligibleSelected) {
      const eligibleIds = new Set(eligibleAgents.map((ag) => ag.id));
      setSelectedAgentIds((prev) => prev.filter((id) => !eligibleIds.has(id)));
    } else {
      const eligibleIds = eligibleAgents.map((ag) => ag.id);
      setSelectedAgentIds((prev) => Array.from(new Set([...prev, ...eligibleIds])));
    }
  };

  if (loading && !batch) {
    return (
      <div className="p-8 text-center text-xs text-[#77727A]">
        {tr("Memuat detail batch pelatihan...")}
      </div>
    );
  }

  if (!batch) {
    return (
      <div className="p-8 text-center text-xs text-[#C65D69]">
        {tr("Batch pelatihan tidak ditemukan.")}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div>
        <Link
          href="/training/batches"
          className="inline-flex items-center gap-1.5 text-xs text-[#77727A] hover:text-[#25232A] transition-colors mb-3"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{tr("Kembali ke daftar batch")}</span>
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-xl font-bold text-[#25232A]">
                {batch.batch_code}
              </h2>
              <StatusBadge status={batch.status} />
            </div>
            <p className="text-xs text-[#77727A] mt-0.5">
              {batch.batch_name} {tr("• Trainer:")}{" "}{batch.trainer_name || tr("Belum ditentukan")}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={openEditBatch}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#EEE7E9] bg-white hover:bg-[#FAF1F3] text-xs font-semibold text-[#25232A] transition-colors shadow-xs"
            >
              <Edit className="w-3.5 h-3.5 text-[#9B6672]" />
              <span>{tr("Edit Batch")}</span>
            </button>
            <button
              onClick={() => {
                setDeleteError(null);
                setDeleteBatchModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50/50 hover:bg-rose-100 text-xs font-semibold text-[#C65D69] transition-colors shadow-xs"
            >
              <Trash2 className="w-3.5 h-3.5 text-[#C65D69]" />
              <span>{tr("Hapus Batch")}</span>
            </button>
            <button
              onClick={openAddAgentModal}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#EEE7E9] bg-white hover:bg-[#FAF1F3] text-xs font-semibold text-[#25232A] transition-colors shadow-xs"
            >
              <UserPlus className="w-3.5 h-3.5 text-[#9B6672]" />
              <span>{tr("Tambah Agent")}</span>
            </button>
            <Link
              href="/training/agents"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EEC0C8] hover:bg-[#E39CA9] text-xs font-semibold text-[#9B6672] transition-colors shadow-xs"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>{tr("Impor Excel")}</span>
            </Link>
          </div>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="p-4 bg-white rounded-xl border border-[#EEE7E9] shadow-xs">
          <span className="text-[11px] text-[#77727A] block mb-1">{tr("Periode Batch")}</span>
          <div className="text-xs font-bold text-[#25232A] flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-[#9B6672]" />
            <span>{formatDate(batch.start_date)}</span>
          </div>
          <span className="text-[10px] text-[#77727A] block mt-1">
            s/d {formatDate(batchEffectiveEndDate)} ({batch.duration_days} {tr("hari masuk)")}
          </span>
          <span className="text-[9px] text-[#9B6672] block mt-0.5 font-medium">
            {tr("Hari Minggu libur & tidak dihitung")}
          </span>
        </div>

        <div className="p-4 bg-white rounded-xl border border-[#EEE7E9] shadow-xs">
          <span className="text-[11px] text-[#77727A] block mb-1">{tr("Total Peserta")}</span>
          <div className="text-2xl font-bold font-tnum text-[#25232A]">
            {roster.length}
          </div>
          <span className="text-[10px] text-[#77727A] block mt-0.5">
            {tr("Jumlah Peserta:")}{" "}{batch.target_agents} {tr("agent")}
          </span>
        </div>

        <div className="p-4 bg-white rounded-xl border border-[#EEE7E9] shadow-xs">
          <span className="text-[11px] text-[#77727A] block mb-1">{tr("Tahap Tandem")}</span>
          <div className="text-2xl font-bold font-tnum text-sky-700">
            {tandemCount}
          </div>
          <span className="text-[10px] text-[#77727A] block mt-0.5">
            {tr("Sedang tandem")}
          </span>
        </div>

        <div className="p-4 bg-white rounded-xl border border-[#EEE7E9] shadow-xs">
          <span className="text-[11px] text-[#77727A] block mb-1">{tr("Lulus Training")}</span>
          <div className="text-2xl font-bold font-tnum text-[#238568]">
            {passedCount}
          </div>
          <span className="text-[10px] text-[#77727A] block mt-0.5">
            {tr("Dinyatakan lulus")}
          </span>
        </div>

        <div className="p-4 bg-white rounded-xl border border-[#EEE7E9] shadow-xs">
          <span className="text-[11px] text-[#77727A] block mb-1">{tr("Tingkat Kelulusan")}</span>
          <div className="text-2xl font-bold font-tnum text-[#9B6672]">
            {passRate}%
          </div>
          <span className="text-[10px] text-[#77727A] block mt-0.5">
            {graduationEligibleCount} {tr("dari")}{" "}{evaluatedCount} {tr("selesai evaluasi")}
          </span>
        </div>

        <div className="p-4 bg-white rounded-xl border border-[#EEE7E9] shadow-xs">
          <span className="text-[11px] text-[#77727A] block mb-1">{tr("Menunggu Evaluasi")}</span>
          <div className="text-2xl font-bold font-tnum text-[#C58A35]">
            {pendingCount}
          </div>
          <span className="text-[10px] text-[#77727A] block mt-0.5">
            {tr("Belum dinilai")}
          </span>
        </div>
      </div>

      {/* Peserta Agent List */}
      <div className="bg-white rounded-xl border border-[#EEE7E9] shadow-xs overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#EEE7E9] px-4 py-3">
          <h3 className="text-xs font-semibold text-[#9B6672]">
            {tr("Daftar Peserta Agent (")}{roster.length})
          </h3>
        </div>

        {/* Table Content */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF1F3] border-b border-[#EEE7E9] text-[#77727A] uppercase text-[10px] font-semibold tracking-wider">
              <tr>
                <th className="py-3 px-4">{tr("Employee ID & Nama")}</th>
                <th className="py-3 px-4">{tr("Kontak")}</th>
                <th className="py-3 px-4">{tr("Periode Pelatihan")}</th>
                <th className="py-3 px-4">{tr("Status Pelatihan")}</th>
                <th className="py-3 px-4">{tr("Hasil Akhir")}</th>
                <th className="py-3 px-4">{tr("Nilai Post Test")}</th>
                <th className="py-3 px-4 text-right">{tr("Aksi")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEE7E9] text-[#25232A]">
              {roster.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-[#77727A]">
                    {tr("Belum ada agent yang terdaftar di batch ini. Silakan klik \"Tambah Agent\" atau \"Impor Excel\".")}
                  </td>
                </tr>
              ) : (
                roster.map((agent) => (
                  <tr key={agent.history_id} className="hover:bg-[#FAF1F3]/40 transition-colors">
                    <td className="py-3 px-4">
                      <Link
                        href={`/training/agents/${agent.agent_id}`}
                        className="font-semibold text-[#25232A] hover:text-[#9B6672]"
                      >
                        {agent.full_name}
                      </Link>
                      <div className="text-[10px] text-[#77727A]">
                        {cleanEmployeeId(agent.employee_id)}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-[#77727A]">
                      <div>{agent.phone || "-"}</div>
                      <div className="text-[10px]">{agent.email || ""}</div>
                    </td>
                    <td className="py-3 px-4 text-[#25232A]">
                      {(() => {
                        const sickMatch = agent.outcome_notes?.match(/\[Izin\/Sakit:\s*(\d+)\s*hari\]/i);
                        const sickDays = sickMatch ? parseInt(sickMatch[1], 10) : 0;
                        const effectiveDays = countEffectiveTrainingDays(
                          agent.start_date,
                          agent.end_date,
                          sickDays
                        );
                        return (
                          <>
                            <div className="flex items-center gap-1.5">
                              <span className="font-medium whitespace-nowrap">
                                {formatDate(agent.start_date)} - {formatDate(agent.end_date)}
                              </span>
                              <button
                                type="button"
                                onClick={() => openPeriodModal(agent)}
                                title={tr("Edit manual periode pelatihan")}
                                className="p-1 rounded-md text-[#77727A] hover:text-[#9B6672] hover:bg-[#FAF1F3] transition-colors cursor-pointer"
                              >
                                <Edit className="w-3 h-3" />
                              </button>
                            </div>
                            <div className="text-[10px] text-[#77727A] flex items-center gap-1 mt-0.5">
                              <span>{effectiveDays} {tr("hari masuk")}</span>
                              {sickDays > 0 && (
                                <span className="text-[9px] px-1 py-0.2 rounded bg-amber-50 text-amber-700 font-medium border border-amber-200">
                                  +{sickDays} {tr("hr sakit/izin")}
                                </span>
                              )}
                            </div>
                          </>
                        );
                      })()}
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={agent.training_status} />
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={agent.final_result} />
                    </td>
                    <td className="py-3 px-4 font-semibold font-tnum">
                      {agent.final_score !== null ? `${agent.final_score}` : "-"}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => openEvaluation(agent)}
                          className="px-2.5 py-1 rounded-md bg-[#FAF1F3] hover:bg-[#EEC0C8]/40 text-[#9B6672] font-semibold text-[11px] transition-colors border border-[#EEC0C8]/50 cursor-pointer"
                        >
                          {tr("Input Nilai")}
                        </button>
                        <button
                          onClick={() => openRemoveAgent(agent)}
                          title={tr("Keluarkan agent dari batch ini")}
                          className="p-1 rounded-md text-[#77727A] hover:text-[#C65D69] hover:bg-rose-50 transition-colors border border-transparent hover:border-rose-200"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Periode Pelatihan Modal */}
      {periodModalOpen && periodAgent && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg border border-[#EEE7E9] w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#EEE7E9] pb-3">
              <div>
                <h3 className="text-base font-bold text-[#25232A]">
                  {tr("Edit Periode Pelatihan")}
                </h3>
                <p className="text-xs text-[#77727A]">
                  {periodAgent.full_name} ({cleanEmployeeId(periodAgent.employee_id)})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPeriodModalOpen(false)}
                className="text-[#77727A] hover:text-[#25232A] p-1 rounded-md cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {periodError && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-[#C65D69] text-xs">
                {periodError}
              </div>
            )}

            <form onSubmit={handleSavePeriod} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
                    {tr("Tanggal Mulai")}{" "}<span className="text-[#C65D69]">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={periodStartDate}
                    onChange={(e) => setPeriodStartDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
                    {tr("Tanggal Selesai")}{" "}<span className="text-[#C65D69]">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={periodEndDate}
                    onChange={(e) => setPeriodEndDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                  />
                </div>
              </div>

              <div className="p-2.5 bg-[#FAF1F3] rounded-lg border border-[#EEE7E9] flex items-center justify-between gap-2 text-[11px]">
                <div className="text-[#9B6672]">
                  {tr("Total Hari Masuk Efektif:")}{" "}
                  <strong className="text-[#25232A]">
                    {countEffectiveTrainingDays(periodStartDate, periodEndDate)} {tr("hari")}
                  </strong>{" "}
                  <span className="text-[10px] text-[#77727A]">{tr("(Minggu tidak dihitung)")}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (periodStartDate) {
                      const calc = calculateTrainingEndDate(
                        periodStartDate,
                        batch?.duration_days || 14
                      );
                      if (calc !== "-") setPeriodEndDate(calc);
                    }
                  }}
                  className="px-2 py-1 rounded bg-white border border-[#EEC0C8] text-[10px] font-semibold text-[#9B6672] hover:bg-[#EEC0C8]/20 cursor-pointer shrink-0"
                >
                  {tr("Hitung")}{" "}{batch?.duration_days || 14} {tr("Hari")}
                </button>
              </div>

              {roster.length > 1 && (
                <label className="flex items-center gap-2 text-xs text-[#25232A] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={periodApplyAll}
                    onChange={(e) => setPeriodApplyAll(e.target.checked)}
                    className="w-4 h-4 rounded border-[#EEC0C8] accent-[#9B6672] cursor-pointer"
                  />
                  <span>
                    {tr("Terapkan periode ini ke seluruh peserta batch (")}{roster.length} {tr("agent)")}
                  </span>
                </label>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-[#EEE7E9]">
                <button
                  type="button"
                  onClick={() => setPeriodModalOpen(false)}
                  className="px-3.5 py-2 rounded-lg border border-[#EEE7E9] text-xs font-medium text-[#77727A] hover:bg-[#FAF1F3] cursor-pointer"
                >
                  {tr("Batal")}
                </button>
                <button
                  type="submit"
                  disabled={periodSaving}
                  className="px-4 py-2 rounded-lg bg-[#EEC0C8] hover:bg-[#E39CA9] text-xs font-semibold text-[#9B6672] transition-colors flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  {periodSaving ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>{tr("Menyimpan...")}</span>
                    </>
                  ) : (
                    <span>{tr("Simpan Periode")}</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Evaluation Modal */}
      {evalModalOpen && selectedAgent && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg border border-[#EEE7E9] w-full max-w-md p-6 space-y-4">
            <div>
              <h3 className="text-base font-bold text-[#25232A]">
                {tr("Input Nilai & Hasil Pelatihan")}
              </h3>
              <p className="text-xs text-[#77727A]">
                {selectedAgent.full_name} ({cleanEmployeeId(selectedAgent.employee_id)})
              </p>
            </div>

            <form onSubmit={handleSaveEvaluation} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
                  {tr("Hasil Akhir")}{" "}<span className="text-[#C65D69]">*</span>
                </label>
                <select
                  value={evalResult}
                  onChange={(e) => setEvalResult(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                >
                  <option value="tandem">{tr("Tandem")}</option>
                  <option value="passed">{tr("Lulus Training")}</option>
                  <option value="failed">{tr("Tidak Lulus")}</option>
                  <option value="repeat_batch">{tr("Mengulang Batch")}</option>
                  <option value="resigned">{tr("Mengundurkan Diri")}</option>
                  <option value="pending">{tr("Menunggu Penilaian")}</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
                  {tr("Nilai Post Test (0 - 100)")}
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.1"
                  value={evalScore}
                  onChange={(e) => setEvalScore(e.target.value)}
                  placeholder={tr("Contoh: 85.5")}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
                  {tr("Izin Sakit / Izin 1 Hari Penuh (Hari Tidak Masuk)")}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="0"
                    max="30"
                    value={evalSickLeaveDays}
                    onChange={(e) => handleSickLeaveDaysChange(parseInt(e.target.value) || 0)}
                    className="w-24 px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                  />
                  <span className="text-xs text-[#77727A]">{tr("hari")}</span>
                </div>
                <p className="text-[10px] text-[#77727A] mt-1">
                  {tr("Hari Minggu otomatis tidak dihitung. Izin sakit atau izin satu hari penuh akan otomatis memperpanjang tanggal selesai pelatihan agent.")}
                </p>
                <div className="mt-2 grid grid-cols-2 gap-2.5 p-2.5 bg-[#FAF1F3] rounded-lg border border-[#EEE7E9]">
                  <div>
                    <label className="block text-[10px] font-semibold text-[#9B6672] mb-1">
                      {tr("Tanggal Mulai Pelatihan")}
                    </label>
                    <input
                      type="date"
                      value={evalStartDate}
                      onChange={(e) => setEvalStartDate(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs rounded-md border border-[#EEE7E9] bg-white focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-[#9B6672] mb-1">
                      {tr("Tanggal Selesai Pelatihan")}
                    </label>
                    <input
                      type="date"
                      value={evalAdjustedEndDate}
                      onChange={(e) => setEvalAdjustedEndDate(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs rounded-md border border-[#EEE7E9] bg-white focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#EEE7E9]">
                <button
                  type="button"
                  onClick={() => setEvalModalOpen(false)}
                  className="px-3 py-1.5 rounded-lg border border-[#EEE7E9] text-xs font-medium text-[#77727A] hover:bg-[#FAF1F3]"
                >
                  {tr("Batal")}
                </button>
                <button
                  type="submit"
                  disabled={evalLoading}
                  className="px-4 py-1.5 rounded-lg bg-[#EEC0C8] hover:bg-[#E39CA9] text-xs font-semibold text-[#9B6672] transition-colors flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  {evalLoading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>{tr("Menyimpan...")}</span>
                    </>
                  ) : (
                    <span>{tr("Simpan Nilai")}</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Agent Modal (Multi-Select) */}
      {addAgentModalOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg border border-[#EEE7E9] w-full max-w-lg p-6 space-y-4 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-[#EEE7E9] pb-3">
              <div>
                <h3 className="text-base font-bold text-[#25232A]">
                  {tr("Daftarkan Agent ke Batch")}
                </h3>
                <p className="text-xs text-[#77727A]">
                  {tr("Pilih satu atau beberapa agent aktif untuk didaftarkan ke")}{" "}<span className="font-semibold text-[#25232A]">{batch.batch_code}</span>.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddAgentModalOpen(false)}
                className="text-[#77727A] hover:text-[#25232A] p-1 rounded-md"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {addError && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-[#C65D69] text-xs">
                {addError}
              </div>
            )}

            <form onSubmit={handleAddAgentToBatch} className="space-y-3 flex-1 flex flex-col min-h-0">
              {/* Search input */}
              <div className="relative">
                <Search className="w-4 h-4 text-[#77727A] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={agentSearchQuery}
                  onChange={(e) => setAgentSearchQuery(e.target.value)}
                  placeholder={tr("Cari nama agent atau Employee ID...")}
                  className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                />
              </div>

              {/* Selection Bar: Select all & counter */}
              <div className="flex items-center justify-between px-1 py-1 text-xs">
                <button
                  type="button"
                  onClick={handleSelectAllEligible}
                  disabled={eligibleAgents.length === 0}
                  className="flex items-center gap-2 text-xs font-semibold text-[#9B6672] hover:text-[#7d4855] disabled:opacity-50 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    readOnly
                    checked={allEligibleSelected}
                    className="rounded border-[#EEE7E9] text-[#9B6672] focus:ring-[#EEC0C8] cursor-pointer"
                  />
                  <span>
                    {allEligibleSelected ? tr("Batalkan Pilihan Semua") : tr("Pilih Semua Yang Tersedia")}
                  </span>
                </button>

                <div className="text-xs text-[#77727A]">
                  <span className="font-bold text-[#9B6672]">{selectedAgentIds.length}</span> {tr("agent dipilih")}
                </div>
              </div>

              {/* Agent list with checkboxes */}
              <div className="flex-1 overflow-y-auto max-h-64 border border-[#EEE7E9] rounded-lg divide-y divide-[#EEE7E9] bg-white">
                {filteredAvailableAgents.length === 0 ? (
                  <div className="p-6 text-center text-xs text-[#77727A]">
                    {agentSearchQuery ? tr("Tidak ada agent yang cocok dengan pencarian.") : tr("Belum ada master agent aktif.")}
                  </div>
                ) : (
                  filteredAvailableAgents.map((ag) => {
                    const isAlreadyInBatch = roster.some((r) => r.agent_id === ag.id);
                    const isSelected = selectedAgentIds.includes(ag.id);
                    const empId = cleanEmployeeId(ag.employee_id);

                    return (
                      <div
                        key={ag.id}
                        onClick={() => {
                          if (!isAlreadyInBatch) {
                            toggleSelectAgent(ag.id);
                          }
                        }}
                        className={`flex items-center justify-between p-2.5 text-xs transition-colors ${
                          isAlreadyInBatch
                            ? "bg-gray-50/70 text-[#77727A] cursor-not-allowed opacity-60"
                            : isSelected
                            ? "bg-[#FAF1F3] cursor-pointer"
                            : "hover:bg-gray-50/60 cursor-pointer"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <input
                            type="checkbox"
                            disabled={isAlreadyInBatch}
                            checked={isAlreadyInBatch || isSelected}
                            onChange={() => {}} // Handled by container onClick
                            className="rounded border-[#EEE7E9] text-[#9B6672] focus:ring-[#EEC0C8] cursor-pointer"
                          />
                          <div className="min-w-0">
                            <div className="font-semibold text-[#25232A] truncate">
                              {ag.full_name}
                            </div>
                            <div className="text-[10px] text-[#77727A] font-mono">
                              {tr("ID:")}{" "}{empId}
                            </div>
                          </div>
                        </div>

                        <div>
                          {isAlreadyInBatch ? (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-gray-200 text-[#77727A] font-medium whitespace-nowrap">
                              {tr("Sudah di batch ini")}
                            </span>
                          ) : isSelected ? (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#EEC0C8] text-[#9B6672] font-semibold whitespace-nowrap">
                              {tr("Terpilih")}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Info Note */}
              <div className="p-2.5 bg-[#FAF1F3] rounded-lg border border-[#EEE7E9] text-[11px] text-[#9B6672]">
                {tr("Jadwal pelatihan dihitung berdasarkan")}{" "}<strong>{tr("14 hari masuk efektif")}</strong> {tr("(Hari Minggu libur). Tanggal mulai:")}{" "}{formatDate(batch.start_date)}{tr(", perkiraan selesai:")}{" "}{formatDate(batchEffectiveEndDate)}{tr(". Apabila terdapat izin sakit/izin 1 hari penuh, tanggal selesai per agent dapat disesuaikan otomatis saat evaluasi.")}
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end gap-2 pt-3 border-t border-[#EEE7E9]">
                <button
                  type="button"
                  onClick={() => setAddAgentModalOpen(false)}
                  className="px-3.5 py-2 rounded-lg border border-[#EEE7E9] text-xs font-medium text-[#77727A] hover:bg-[#FAF1F3]"
                >
                  {tr("Batal")}
                </button>
                <button
                  type="submit"
                  disabled={addLoading || selectedAgentIds.length === 0}
                  className="px-4 py-2 rounded-lg bg-[#EEC0C8] hover:bg-[#E39CA9] text-xs font-semibold text-[#9B6672] transition-colors flex items-center gap-1.5 disabled:opacity-50"
                >
                  {addLoading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>{tr("Menambahkan (")}{selectedAgentIds.length})...</span>
                    </>
                  ) : (
                    <span>{tr("Tambahkan")}{" "}{selectedAgentIds.length > 0 ? `(${selectedAgentIds.length}) ` : ""}{tr("ke Batch")}</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Edit Batch Modal */}
      {editBatchModalOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg border border-[#EEE7E9] w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-[#25232A]">{tr("Ubah Batch Pelatihan")}</h3>
                <p className="text-xs text-[#77727A]">
                  {tr("Perbarui informasi jadwal, target, atau status batch ini.")}
                </p>
              </div>
              <button
                onClick={() => setEditBatchModalOpen(false)}
                className="text-[#77727A] hover:text-[#25232A] text-lg font-bold"
              >
                &times;
              </button>
            </div>

            {editError && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-[#C65D69] text-xs">
                {editError}
              </div>
            )}

            <form onSubmit={handleUpdateBatch} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
                    {tr("Kode Batch")}{" "}<span className="text-[#C65D69]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={editBatchCode}
                    onChange={(e) => setEditBatchCode(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] font-mono uppercase text-[#25232A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
                    {tr("Status Batch")}{" "}<span className="text-[#C65D69]">*</span>
                  </label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                  >
                    <option value="upcoming">{tr("Akan Datang")}</option>
                    <option value="in_progress">{tr("Sedang Berjalan")}</option>
                    <option value="completed">{tr("Selesai")}</option>
                    <option value="cancelled">{tr("Dibatalkan")}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
                  {tr("Nama Program Batch")}{" "}<span className="text-[#C65D69]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={editBatchName}
                  onChange={(e) => setEditBatchName(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
                    {tr("Tanggal Mulai")}{" "}<span className="text-[#C65D69]">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={editStartDate}
                    onChange={(e) => setEditStartDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
                    {tr("Durasi (Hari Masuk)")}{" "}<span className="text-[#C65D69]">*</span>
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={14}
                    required
                    value={editDuration}
                    onChange={(e) => setEditDuration(parseInt(e.target.value) || 1)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                  />
                  <p className="text-[10px] text-[#77727A] mt-0.5">
                    {tr("14 hari masuk (Hari Minggu libur & tidak dihitung)")}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
                    {tr("Nama Trainer")}
                  </label>
                  <input
                    type="text"
                    value={editTrainer}
                    onChange={(e) => setEditTrainer(e.target.value)}
                    placeholder={tr("Contoh: Coach Rendra")}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
                    {tr("Jumlah Peserta")}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={editTargetAgents}
                    onChange={(e) => setEditTargetAgents(parseInt(e.target.value) || 0)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
                  {tr("Catatan Tambahan")}
                </label>
                <textarea
                  rows={2}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  placeholder={tr("Catatan ruang kelas, target kompetensi...")}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#EEE7E9]">
                <button
                  type="button"
                  onClick={() => setEditBatchModalOpen(false)}
                  className="px-3 py-1.5 rounded-lg border border-[#EEE7E9] text-xs font-medium text-[#77727A] hover:bg-[#FAF1F3]"
                >
                  {tr("Batal")}
                </button>
                <button
                  type="submit"
                  disabled={editLoading}
                  className="px-4 py-1.5 rounded-lg bg-[#EEC0C8] hover:bg-[#E39CA9] text-xs font-semibold text-[#9B6672] transition-colors flex items-center gap-1.5 disabled:opacity-50 shadow-xs"
                >
                  {editLoading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>{tr("Menyimpan...")}</span>
                    </>
                  ) : (
                    <span>{tr("Simpan Perubahan")}</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Batch Modal */}
      {deleteBatchModalOpen && batch && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg border border-[#EEE7E9] w-full max-w-md p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 text-[#C65D69] flex items-center justify-center shrink-0 border border-rose-200">
                <Trash2 className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <h3 className="text-base font-bold text-[#25232A]">{tr("Hapus Batch Pelatihan")}</h3>
                <p className="text-xs text-[#77727A] mt-0.5">
                  {tr("Apakah Anda yakin ingin menghapus batch pelatihan ini?")}
                </p>
              </div>
            </div>

            <div className="bg-[#FAF1F3] p-3.5 rounded-xl border border-[#EEE7E9] text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-[#77727A]">{tr("Kode Batch:")}</span>
                <span className="font-mono font-bold text-[#25232A]">{batch.batch_code}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#77727A]">{tr("Nama Batch:")}</span>
                <span className="font-semibold text-[#25232A]">{batch.batch_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#77727A]">{tr("Total Peserta Terdaftar:")}</span>
                <span className="font-semibold text-[#9B6672]">{roster.length} {tr("Agent")}</span>
              </div>
            </div>

            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-[11px] text-[#C65D69] space-y-1">
              <div className="font-semibold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{tr("Peringatan Penghapusan Data")}</span>
              </div>
              <p>
                {tr("Menghapus batch ini akan menghapus seluruh data pendaftaran & riwayat training peserta di dalam batch ini secara permanen dari sistem.")}
              </p>
            </div>

            {deleteError && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-[#C65D69] text-xs">
                {deleteError}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-3 border-t border-[#EEE7E9]">
              <button
                type="button"
                disabled={deleteLoading}
                onClick={() => setDeleteBatchModalOpen(false)}
                className="px-3.5 py-1.5 rounded-lg border border-[#EEE7E9] text-xs font-medium text-[#77727A] hover:bg-[#FAF1F3]"
              >
                {tr("Batal")}
              </button>
              <button
                type="button"
                disabled={deleteLoading}
                onClick={handleDeleteBatch}
                className="px-4 py-1.5 rounded-lg bg-[#C65D69] hover:bg-[#b04f5b] text-xs font-semibold text-white transition-colors flex items-center gap-1.5 disabled:opacity-50 shadow-xs"
              >
                {deleteLoading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>{tr("Menghapus...")}</span>
                  </>
                ) : (
                  <span>{tr("Hapus Permanen")}</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Remove Agent From Batch Modal */}
      {removeAgentModalOpen && agentToRemove && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg border border-[#EEE7E9] w-full max-w-md p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 border border-amber-200">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <h3 className="text-base font-bold text-[#25232A]">{tr("Keluarkan Agent dari Batch")}</h3>
                <p className="text-xs text-[#77727A] mt-0.5">
                  {tr("Apakah Anda yakin ingin mengeluarkan agent ini dari")}{" "}{batch.batch_code}?
                </p>
              </div>
            </div>

            <div className="bg-[#FAF1F3] p-3.5 rounded-xl border border-[#EEE7E9] text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-[#77727A]">{tr("Nama Agent:")}</span>
                <span className="font-semibold text-[#25232A]">{agentToRemove.full_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#77727A]">{tr("Employee ID:")}</span>
                <span className="font-mono text-[#25232A]">{cleanEmployeeId(agentToRemove.employee_id)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#77727A]">{tr("Status Saat Ini:")}</span>
                <span className="font-semibold text-[#9B6672]">{agentToRemove.training_status}</span>
              </div>
            </div>

            <p className="text-[11px] text-[#77727A]">
              {tr("Tindakan ini akan menghapus riwayat kepesertaan training agent pada batch ini. Data profil master agent di sistem tetap aman.")}
            </p>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#EEE7E9]">
              <button
                type="button"
                disabled={removeLoading}
                onClick={() => setRemoveAgentModalOpen(false)}
                className="px-3.5 py-1.5 rounded-lg border border-[#EEE7E9] text-xs font-medium text-[#77727A] hover:bg-[#FAF1F3]"
              >
                {tr("Batal")}
              </button>
              <button
                type="button"
                disabled={removeLoading}
                onClick={handleRemoveAgentFromBatch}
                className="px-4 py-1.5 rounded-lg bg-[#C65D69] hover:bg-[#b04f5b] text-xs font-semibold text-white transition-colors flex items-center gap-1.5 disabled:opacity-50 shadow-xs"
              >
                {removeLoading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>{tr("Mengeluarkan...")}</span>
                  </>
                ) : (
                  <span>{tr("Keluarkan Agent")}</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
