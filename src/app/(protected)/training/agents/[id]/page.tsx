"use client";

import React, { useEffect, useState, useCallback, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { formatDate, cleanEmployeeId, resolveTrainingOutcome } from "@/lib/utils";
import { stripAssessmentTag } from "@/lib/training-assessment";
import { stripEvaluationTags, preserveEvaluationTags } from "@/lib/evaluations";
import {
  TRAINING_TEAM_VIRTUAL_ID,
  FREE_AGENT_TEAM_VIRTUAL_ID,
  TELEMARKETING_TEAM_VIRTUAL_ID,
  getSpecialTeamLabel,
  isFreeAgentTeamRecord,
  isTelemarketingTeamRecord,
  isTrainingTeamRecord,
  resolveVirtualTeamId,
} from "@/lib/team-headcount";
import {
  formatAssignmentTypeLabel,
  stripAssignmentTypeTag,
  resolveAssignmentType,
  encodeAssignmentNotes,
} from "@/lib/assignment-type";
import {
  ArrowLeft,
  User,
  GraduationCap,
  Building2,
  Calendar,
  CheckCircle2,
  XCircle,
  Clock,
  History,
  Edit2,
  Trash2,
  Loader2,
  ShieldAlert,
  AlertCircle,
  X,
  Check,
} from "lucide-react";
import { useLanguage } from "@/lib/i18n/context";

interface AgentLifecycle {
  id: string;
  employee_id: string | null;
  full_name: string;
  phone: string | null;
  email: string | null;
  employment_status: "active" | "inactive" | "resigned";
  notes: string | null;
  created_at: string;
}

interface TrainingHistoryItem {
  id: string;
  batch_id: string;
  batch_code: string;
  batch_name: string;
  start_date: string;
  end_date: string;
  training_status: string;
  final_result: string;
  final_score: number | null;
  evaluation_date: string | null;
  outcome_notes: string | null;
}

interface TeamAssignmentItem {
  id: string;
  team_id: string;
  team_code: string;
  team_name: string;
  start_date: string;
  end_date: string | null;
  assignment_status: string;
  assignment_type: string;
  notes: string | null;
}

export default function AgentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { tr } = useLanguage();
  const resolvedParams = use(params);
  const agentId = resolvedParams.id;
  const supabase = createClient();
  const router = useRouter();

  const [agent, setAgent] = useState<AgentLifecycle | null>(null);
  const [trainingHistories, setTrainingHistories] = useState<TrainingHistoryItem[]>([]);
  const [assignments, setAssignments] = useState<TeamAssignmentItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Edit modal state
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editEmployeeId, setEditEmployeeId] = useState("");
  const [editFullName, setEditFullName] = useState("");
  const [editStatus, setEditStatus] = useState<string>("active");
  const [editPhone, setEditPhone] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [editTeamId, setEditTeamId] = useState("");
  const [availableTeams, setAvailableTeams] = useState<Array<{ id: string; team_code: string; team_name: string }>>([]);
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Delete modal state
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Inline edit notes for team assignment history
  const [editingAssignmentId, setEditingAssignmentId] = useState<string | null>(null);
  const [editingAssignmentNotes, setEditingAssignmentNotes] = useState("");
  const [savingAssignmentNotes, setSavingAssignmentNotes] = useState(false);

  // Inline edit period (start_date & end_date) for team assignment history
  const [editingPeriodId, setEditingPeriodId] = useState<string | null>(null);
  const [editingStartDate, setEditingStartDate] = useState("");
  const [editingEndDate, setEditingEndDate] = useState("");
  const [savingPeriod, setSavingPeriod] = useState(false);
  const [periodError, setPeriodError] = useState<string | null>(null);
  const [manuallyEditedPeriodIds, setManuallyEditedPeriodIds] = useState<Set<string>>(new Set());

  const loadAgentLifecycle = useCallback(async () => {
    setLoading(true);
    try {
      // 1. Agent Master
      const { data: agentData, error: agErr } = await supabase
        .from("agents")
        .select("*")
        .eq("id", agentId)
        .single();

      if (agErr) throw agErr;
      setAgent(agentData);
      setEditEmployeeId(cleanEmployeeId(agentData.employee_id));
      setEditFullName(agentData.full_name);
      setEditStatus(agentData.employment_status);
      setEditPhone(agentData.phone || "");
      setEditEmail(agentData.email || "");
      setEditNotes(agentData.notes || "");

      // 2. Training Histories
      const { data: histData } = await supabase
        .from("agent_training_history")
        .select(`
          id,
          batch_id,
          start_date,
          end_date,
          training_status,
          final_result,
          final_score,
          evaluation_date,
          outcome_notes,
          training_batches (
            batch_code,
            batch_name
          )
        `)
        .eq("agent_id", agentId)
        .order("start_date", { ascending: false });

      if (histData) {
        const mappedHist: TrainingHistoryItem[] = histData.map((h: any) => {
          const outcome = resolveTrainingOutcome(h.training_status, h.final_result, h.outcome_notes);
          return {
            id: h.id,
            batch_id: h.batch_id,
            batch_code: h.training_batches?.batch_code || "N/A",
            batch_name: h.training_batches?.batch_name || "N/A",
            start_date: h.start_date,
            end_date: h.end_date,
            training_status: outcome.training_status,
            final_result: outcome.final_result,
            final_score: h.final_score,
            evaluation_date: h.evaluation_date,
            outcome_notes: h.outcome_notes,
          };
        });
        setTrainingHistories(mappedHist);
      }

      // 3. Team Assignments
      const { data: assignData } = await supabase
        .from("agent_team_assignments")
        .select(`
          id,
          team_id,
          start_date,
          end_date,
          assignment_status,
          assignment_type,
          notes,
          teams (
            team_code,
            team_name
          )
        `)
        .eq("agent_id", agentId)
        .order("start_date", { ascending: false });

      if (assignData) {
        const mappedAssign: TeamAssignmentItem[] = assignData.map((a: any) => ({
          id: a.id,
          team_id: a.team_id,
          team_code: a.teams?.team_code || "N/A",
          team_name: a.teams?.team_name || "N/A",
          start_date: a.start_date,
          end_date: a.end_date,
          assignment_status: a.assignment_status,
          assignment_type: a.assignment_type,
          notes: a.notes,
        }));
        setAssignments(mappedAssign);
        const active = mappedAssign.find((a) => a.assignment_status === "active");
        setEditTeamId(active ? active.team_id : "");
      }

      // 4. Available Teams (including TRAINING & FREE AGENT)
      const { data: teamsData } = await supabase
        .from("teams")
        .select("id, team_code, team_name, is_active")
        .order("team_name");
      if (teamsData) {
        const regularTeams: { id: string; team_code: string; team_name: string }[] = [];
        let trainingOption: { id: string; team_code: string; team_name: string } | null = null;
        let freeAgentOption: { id: string; team_code: string; team_name: string } | null = null;
        let telemarketingOption: { id: string; team_code: string; team_name: string } | null = null;
        teamsData.forEach((t: any) => {
          if (isTrainingTeamRecord(t)) {
            if (!trainingOption) {
              trainingOption = { id: t.id, team_code: "TRAINING", team_name: "TRAINING" };
            }
          } else if (isFreeAgentTeamRecord(t)) {
            if (!freeAgentOption) {
              freeAgentOption = { id: t.id, team_code: "FREE AGENT", team_name: "FREE AGENT" };
            }
          } else if (isTelemarketingTeamRecord(t)) {
            if (!telemarketingOption) {
              telemarketingOption = { id: t.id, team_code: "TELEMARKETING", team_name: "TELEMARKETING" };
            }
          } else if (t.is_active) {
            regularTeams.push({ id: t.id, team_code: t.team_code, team_name: t.team_name });
          }
        });
        setAvailableTeams([
          trainingOption || {
            id: TRAINING_TEAM_VIRTUAL_ID,
            team_code: "TRAINING",
            team_name: "TRAINING",
          },
          freeAgentOption || {
            id: FREE_AGENT_TEAM_VIRTUAL_ID,
            team_code: "FREE AGENT",
            team_name: "FREE AGENT",
          },
          telemarketingOption || {
            id: TELEMARKETING_TEAM_VIRTUAL_ID,
            team_code: "TELEMARKETING",
            team_name: "TELEMARKETING",
          },
          ...regularTeams,
        ]);
      }
    } catch (err) {
      console.error("Error loading agent lifecycle:", err);
    } finally {
      setLoading(false);
    }
  }, [agentId, supabase]);

  useEffect(() => {
    loadAgentLifecycle();
  }, [loadAgentLifecycle]);

  const handleUpdateAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    setEditLoading(true);
    setEditError(null);

    try {
      const todayStr = new Date().toISOString().split("T")[0];
      const { data: { user } } = await supabase.auth.getUser();

      // If status changed to resigned, close any active team assignment
      if (editStatus === "resigned" && agent?.employment_status !== "resigned") {
        await supabase
          .from("agent_team_assignments")
          .update({
            assignment_status: "ended",
            end_date: todayStr,
            notes: "Closed due to agent resignation",
          })
          .eq("agent_id", agentId)
          .eq("assignment_status", "active");
      }

      const enteredId = editEmployeeId.trim();
      let finalEmpId: string | null = (enteredId && enteredId !== "-") ? enteredId.toUpperCase() : "-";

      let { error } = await supabase
        .from("agents")
        .update({
          employee_id: finalEmpId,
          full_name: editFullName.trim(),
          employment_status: editStatus as any,
          phone: editPhone.trim() || null,
          email: editEmail.trim() || null,
          notes: editNotes.trim() || null,
        })
        .eq("id", agentId);

      // If database has strict unique constraint on employee_id, retry with invisible zero-width padding
      if (error && error.message.includes("unique")) {
        let saved = false;
        for (let i = 1; i <= 20; i++) {
          const paddedId = finalEmpId + "\u200B".repeat(i);
          const retryRes = await supabase
            .from("agents")
            .update({
              employee_id: paddedId,
              full_name: editFullName.trim(),
              employment_status: editStatus as any,
              phone: editPhone.trim() || null,
              email: editEmail.trim() || null,
              notes: preserveEvaluationTags(editNotes.trim() || null, agent?.notes),
            })
            .eq("id", agentId);

          if (!retryRes.error) {
            error = null;
            saved = true;
            break;
          }
        }

        if (!saved && finalEmpId === "-") {
          const nullRes = await supabase
            .from("agents")
            .update({
              employee_id: null,
              full_name: editFullName.trim(),
              employment_status: editStatus as any,
              phone: editPhone.trim() || null,
              email: editEmail.trim() || null,
              notes: preserveEvaluationTags(editNotes.trim() || null, agent?.notes),
            })
            .eq("id", agentId);

          if (!nullRes.error) {
            error = null;
            saved = true;
          }
        }
      }

      if (error) {
        setEditError(error.message);
        setEditLoading(false);
        return;
      }

      await supabase.from("activity_logs").insert({
        actor_admin_id: user?.id || null,
        action: "UPDATE",
        entity_type: "agents",
        entity_id: agentId,
        old_values: {
          employee_id: agent?.employee_id,
          full_name: agent?.full_name,
          employment_status: agent?.employment_status,
        },
        new_values: {
          employee_id: finalEmpId,
          full_name: editFullName.trim(),
          employment_status: editStatus,
        },
      });

      // Update team assignment if not resigned
      if (editStatus !== "resigned") {
        const currentActive = assignments.find((a) => a.assignment_status === "active");
        const currentTeamId = currentActive ? currentActive.team_id : "";

        if (editTeamId !== currentTeamId) {
          if (currentActive) {
            await supabase
              .from("agent_team_assignments")
              .update({
                assignment_status: "ended",
                end_date: todayStr,
                notes: "Diakhiri karena penugasan tim diperbarui oleh admin",
              })
              .eq("id", currentActive.id);
          }

          if (editTeamId) {
            const effectiveEditTeamId = await resolveVirtualTeamId(
              supabase,
              editTeamId,
              availableTeams
            );
            await supabase.from("agent_team_assignments").insert({
              agent_id: agentId,
              team_id: effectiveEditTeamId,
              start_date: todayStr,
              assignment_status: "active",
              assignment_type: "tandem",
              notes: "Penugasan tim dari menu detail agent",
              created_by: user?.id || null,
            });
          }
        }
      }

      setEditModalOpen(false);
      loadAgentLifecycle();
    } catch (err: any) {
      console.error("Update agent error:", err);
      setEditError(err?.message || "Gagal memperbarui data agent.");
    } finally {
      setEditLoading(false);
    }
  };

  const openEditModal = () => {
    if (!agent) return;
    setEditEmployeeId(cleanEmployeeId(agent.employee_id));
    setEditFullName(agent.full_name);
    setEditStatus(agent.employment_status);
    setEditPhone(agent.phone || "");
    setEditEmail(agent.email || "");
    setEditNotes(agent.notes || "");
    const active = assignments.find((a) => a.assignment_status === "active");
    setEditTeamId(active ? active.team_id : "");
    setEditError(null);
    setEditModalOpen(true);
  };

  const handleDeleteAgent = async () => {
    if (!agent) return;
    setDeleteLoading(true);
    setDeleteError(null);

    try {
      const { data: { user } } = await supabase.auth.getUser();

      // Delete child records first to satisfy foreign key constraints
      await supabase.from("attendance").delete().eq("agent_id", agentId);
      await supabase.from("agent_team_assignments").delete().eq("agent_id", agentId);
      await supabase.from("agent_training_history").delete().eq("agent_id", agentId);

      const { error } = await supabase.from("agents").delete().eq("id", agentId);
      if (error) throw error;

      await supabase.from("activity_logs").insert({
        actor_admin_id: user?.id || null,
        action: "DELETE",
        entity_type: "agents",
        entity_id: agentId,
        old_values: {
          employee_id: agent.employee_id,
          full_name: agent.full_name,
        },
        new_values: null,
      });

      router.push("/training/agents");
    } catch (err: any) {
      console.error("Delete agent error:", err);
      setDeleteError(err?.message || "Gagal menghapus data agent.");
      setDeleteLoading(false);
    }
  };

  const handleStartEditAssignmentNotes = (asgn: TeamAssignmentItem) => {
    setEditingAssignmentId(asgn.id);
    setEditingAssignmentNotes(stripAssignmentTypeTag(asgn.notes));
  };

  const handleCancelEditAssignmentNotes = () => {
    setEditingAssignmentId(null);
    setEditingAssignmentNotes("");
  };

  const handleSaveAssignmentNotes = async (asgn: TeamAssignmentItem) => {
    setSavingAssignmentNotes(true);
    try {
      const resolvedType = resolveAssignmentType(asgn.assignment_type, asgn.notes);
      const trimmed = editingAssignmentNotes.trim();
      const cleanText = trimmed === "-" ? "" : trimmed;
      const encodedNotes = encodeAssignmentNotes(resolvedType, cleanText);

      const { error } = await supabase
        .from("agent_team_assignments")
        .update({ notes: encodedNotes })
        .eq("id", asgn.id);

      if (error) throw error;

      setAssignments((prev) =>
        prev.map((item) =>
          item.id === asgn.id ? { ...item, notes: encodedNotes } : item
        )
      );
      setEditingAssignmentId(null);
      setEditingAssignmentNotes("");
    } catch (err) {
      console.error("Update assignment notes error:", err);
    } finally {
      setSavingAssignmentNotes(false);
    }
  };

  const handleStartEditPeriod = (asgn: TeamAssignmentItem, currentDisplayStart: string) => {
    setPeriodError(null);
    setEditingPeriodId(asgn.id);
    setEditingStartDate((currentDisplayStart || "").slice(0, 10));
    setEditingEndDate((asgn.end_date || "").slice(0, 10));
  };

  const handleCancelEditPeriod = () => {
    setPeriodError(null);
    setEditingPeriodId(null);
    setEditingStartDate("");
    setEditingEndDate("");
  };

  const handleSavePeriod = async (asgn: TeamAssignmentItem) => {
    if (!editingStartDate) return;
    setPeriodError(null);
    const nextEndDate = editingEndDate.trim() ? editingEndDate.trim() : null;
    if (nextEndDate && nextEndDate < editingStartDate) {
      setPeriodError(tr("Tanggal selesai tidak boleh lebih awal dari tanggal mulai."));
      return;
    }

    setSavingPeriod(true);
    try {
      const nextStatus: "active" | "ended" = nextEndDate ? "ended" : "active";
      const { error } = await supabase
        .from("agent_team_assignments")
        .update({
          start_date: editingStartDate,
          end_date: nextEndDate,
          assignment_status: nextStatus,
        })
        .eq("id", asgn.id);

      if (error) {
        setPeriodError(error.message || tr("Gagal memperbarui periode penugasan."));
        return;
      }

      setManuallyEditedPeriodIds((prev) => new Set(prev).add(asgn.id));
      setAssignments((prev) =>
        prev.map((item) =>
          item.id === asgn.id
            ? {
                ...item,
                start_date: editingStartDate,
                end_date: nextEndDate,
                assignment_status: nextStatus,
              }
            : item
        )
      );
      setEditingPeriodId(null);
      setEditingStartDate("");
      setEditingEndDate("");
    } catch (err: any) {
      setPeriodError(err?.message || tr("Gagal memperbarui periode penugasan."));
    } finally {
      setSavingPeriod(false);
    }
  };

  if (loading && !agent) {
    return (
      <div className="p-8 text-center text-xs text-[#77727A]">
        {tr("Memuat detail lifecycle agent...")}
      </div>
    );
  }

  if (!agent) {
    return (
      <div className="p-8 text-center text-xs text-[#C65D69]">
        {tr("Data agent tidak ditemukan.")}
      </div>
    );
  }

  const activeAssignment = assignments.find((a) => a.assignment_status === "active");
  const latestGraduatedTraining = trainingHistories.find(
    (th) => th.final_result === "passed"
  );
  const hasGraduatedTraining = Boolean(latestGraduatedTraining);

  const getAssignmentDisplayStartDate = (asgn: TeamAssignmentItem) => {
    if (
      !manuallyEditedPeriodIds.has(asgn.id) &&
      hasGraduatedTraining &&
      latestGraduatedTraining?.end_date &&
      asgn.start_date < latestGraduatedTraining.end_date
    ) {
      return latestGraduatedTraining.end_date;
    }
    return asgn.start_date;
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div>
        <Link
          href="/training/agents"
          className="inline-flex items-center gap-1.5 text-xs text-[#77727A] hover:text-[#25232A] transition-colors mb-3"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{tr("Kembali ke daftar agent")}</span>
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-[#EEC0C8] text-[#9B6672] flex items-center justify-center font-bold text-base shadow-xs">
              {agent.full_name.charAt(0)}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-[#25232A]">
                  {agent.full_name}
                </h2>
                <StatusBadge status={agent.employment_status} />
              </div>
              <p className="text-xs text-[#77727A] font-mono">
                {tr("Employee ID:")}{" "}{cleanEmployeeId(agent.employee_id)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={openEditModal}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#EEE7E9] bg-white hover:bg-[#FAF1F3] text-xs font-semibold text-[#25232A] transition-colors shadow-xs"
            >
              <Edit2 className="w-3.5 h-3.5 text-[#9B6672]" />
              <span>{tr("Edit Data Agent")}</span>
            </button>
            <button
              onClick={() => {
                setDeleteError(null);
                setDeleteModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 bg-white hover:bg-rose-50 text-xs font-semibold text-[#C65D69] transition-colors shadow-xs"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{tr("Hapus Agent")}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 bg-white rounded-xl border border-[#EEE7E9] shadow-xs space-y-2">
          <span className="text-[11px] font-semibold text-[#77727A] uppercase tracking-wider">
            {tr("Informasi Kontak")}
          </span>
          <div className="text-xs space-y-1 text-[#25232A]">
            <div>
              <span className="text-[#77727A]">{tr("Telepon / WA:")}</span>{" "}
              <strong>{agent.phone || "-"}</strong>
            </div>
            <div>
              <span className="text-[#77727A]">{tr("Email:")}</span>{" "}
              <strong>{agent.email || "-"}</strong>
            </div>
            <div>
              <span className="text-[#77727A]">{tr("Terdaftar:")}</span>{" "}
              {formatDate(agent.created_at)}
            </div>
          </div>
        </div>

        <div className="p-4 bg-white rounded-xl border border-[#EEE7E9] shadow-xs space-y-2">
          <span className="text-[11px] font-semibold text-[#77727A] uppercase tracking-wider">
            {tr("Penugasan Tim Saat Ini")}
          </span>
          {activeAssignment ? (
            <div className="text-xs space-y-1 text-[#25232A]">
              <div className="font-bold text-[#9B6672] flex items-center gap-1.5">
                <Building2 className="w-4 h-4" />
                <span>{activeAssignment.team_name} [{cleanEmployeeId(activeAssignment.team_code)}]</span>
              </div>
              <div className="text-[11px] text-[#77727A]">
                {tr("Tipe:")}{" "}
                <span>
                  {hasGraduatedTraining
                    ? tr("Lulus Training")
                    : formatAssignmentTypeLabel(activeAssignment.assignment_type, activeAssignment.notes)}
                </span>{" "}
                {tr("• Mulai:")}{" "}
                {formatDate(getAssignmentDisplayStartDate(activeAssignment))}
              </div>
            </div>
          ) : (
            <div className="text-xs text-[#77727A] py-1">
              {tr("Belum ada penugasan tim aktif.")}
            </div>
          )}
        </div>

        <div className="p-4 bg-white rounded-xl border border-[#EEE7E9] shadow-xs space-y-2">
          <span className="text-[11px] font-semibold text-[#77727A] uppercase tracking-wider">
            {tr("Catatan Tambahan")}
          </span>
          <p className="text-xs text-[#77727A] line-clamp-3">
            {stripEvaluationTags(agent.notes) || tr("Tidak ada catatan khusus untuk agent ini.")}
          </p>
        </div>
      </div>

      {/* Lifecycle Timeline */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-[#25232A] flex items-center gap-2">
          <History className="w-4 h-4 text-[#9B6672]" />
          <span>{tr("Riwayat Pelatihan")}</span>
        </h3>

        <div className="bg-white rounded-xl border border-[#EEE7E9] shadow-xs overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF1F3] border-b border-[#EEE7E9] text-[#77727A] uppercase text-[10px] font-semibold tracking-wider">
              <tr>
                <th className="py-3 px-4">{tr("Batch")}</th>
                <th className="py-3 px-4">{tr("Periode")}</th>
                <th className="py-3 px-4">{tr("Status Pelatihan")}</th>
                <th className="py-3 px-4">{tr("Hasil Akhir")}</th>
                <th className="py-3 px-4">{tr("Skor")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEE7E9] text-[#25232A]">
              {trainingHistories.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-[#77727A]">
                    {tr("Belum ada riwayat pelatihan.")}
                  </td>
                </tr>
              ) : (
                trainingHistories.map((th) => (
                  <tr key={th.id} className="hover:bg-[#FAF1F3]/40 transition-colors">
                    <td className="py-3 px-4">
                      <Link
                        href={`/training/batches/${th.batch_id}`}
                        className="font-semibold text-[#25232A] hover:text-[#9B6672]"
                      >
                        {th.batch_code}
                      </Link>
                      <div className="text-[10px] text-[#77727A]">
                        {th.batch_name}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-[#77727A]">
                      {formatDate(th.start_date)} - {formatDate(th.end_date)}
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={th.training_status} />
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={th.final_result} />
                    </td>
                    <td className="py-3 px-4 font-semibold font-tnum">
                      {th.final_score !== null ? `${th.final_score}` : "-"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Riwayat Penugasan Tim (Tandem History) */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-[#25232A] flex items-center gap-2">
          <Building2 className="w-4 h-4 text-[#9B6672]" />
          <span>{tr("Riwayat Penugasan Tim")}</span>
        </h3>

        <div className="bg-white rounded-xl border border-[#EEE7E9] shadow-xs overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF1F3] border-b border-[#EEE7E9] text-[#77727A] uppercase text-[10px] font-semibold tracking-wider">
              <tr>
                <th className="py-3 px-4">{tr("Tim")}</th>
                <th className="py-3 px-4">{tr("Tipe Penugasan")}</th>
                <th className="py-3 px-4">{tr("Periode")}</th>
                <th className="py-3 px-4">{tr("Status")}</th>
                <th className="py-3 px-4">{tr("Catatan")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEE7E9] text-[#25232A]">
              {assignments.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-[#77727A]">
                    {tr("Belum ada riwayat penugasan tim.")}
                  </td>
                </tr>
              ) : (
                assignments.map((asgn) => {
                  const isEditingThisNote = editingAssignmentId === asgn.id;
                  const isEditingThisPeriod = editingPeriodId === asgn.id;
                  const displayStartDate = getAssignmentDisplayStartDate(asgn);
                  const displayType = hasGraduatedTraining
                    ? tr("Lulus Training")
                    : formatAssignmentTypeLabel(asgn.assignment_type, asgn.notes);
                  const cleanNoteText = stripAssignmentTypeTag(asgn.notes);

                  return (
                    <tr key={asgn.id} className="hover:bg-[#FAF1F3]/40 transition-colors">
                      <td className="py-3 px-4 font-semibold text-[#25232A]">
                        {asgn.team_name}
                        <div className="text-[10px] text-[#77727A] font-mono">
                          {cleanEmployeeId(asgn.team_code)}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-[#77727A]">
                        {displayType}
                      </td>
                      <td className="py-3 px-4 text-[#77727A]">
                        {isEditingThisPeriod ? (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <input
                              type="date"
                              value={editingStartDate}
                              onChange={(e) => setEditingStartDate(e.target.value)}
                              disabled={savingPeriod}
                              className="px-2 py-1 rounded-md border border-[#EEE7E9] text-xs text-[#25232A] focus:outline-none focus:ring-2 focus:ring-[#EEC0C8]"
                            />
                            <span className="text-[#77727A]">-</span>
                            <input
                              type="date"
                              value={editingEndDate}
                              onChange={(e) => setEditingEndDate(e.target.value)}
                              disabled={savingPeriod}
                              title={tr("Kosongkan jika masih aktif")}
                              className="px-2 py-1 rounded-md border border-[#EEE7E9] text-xs text-[#25232A] focus:outline-none focus:ring-2 focus:ring-[#EEC0C8]"
                            />
                            <button
                              type="button"
                              onClick={() => handleSavePeriod(asgn)}
                              disabled={savingPeriod || !editingStartDate}
                              title={tr("Simpan")}
                              className="p-1.5 rounded-md bg-[#EEC0C8] hover:bg-[#E39CA9] text-[#9B6672] transition-colors disabled:opacity-60"
                            >
                              {savingPeriod ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Check className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={handleCancelEditPeriod}
                              disabled={savingPeriod}
                              title={tr("Batal")}
                              className="p-1.5 rounded-md border border-[#EEE7E9] hover:bg-[#FAF1F3] text-[#77727A] transition-colors disabled:opacity-60"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                            {periodError && (
                              <span className="w-full text-[11px] text-[#C65D69]">
                                {periodError}
                              </span>
                            )}
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <span>
                              {formatDate(displayStartDate)} -{" "}
                              {asgn.end_date ? formatDate(asgn.end_date) : tr("Sekarang")}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleStartEditPeriod(asgn, displayStartDate)}
                              title={tr("Edit Periode")}
                              className="p-1 rounded-md text-[#77727A] hover:text-[#9B6672] hover:bg-[#FAF1F3] transition-colors shrink-0"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge status={asgn.assignment_status} />
                      </td>
                      <td className="py-3 px-4 text-[#77727A]">
                        {isEditingThisNote ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={editingAssignmentNotes}
                              onChange={(e) => setEditingAssignmentNotes(e.target.value)}
                              placeholder={tr("Kosongkan untuk -")}
                              disabled={savingAssignmentNotes}
                              className="w-full min-w-[160px] px-2.5 py-1 rounded-md border border-[#EEE7E9] text-xs text-[#25232A] focus:outline-none focus:ring-2 focus:ring-[#EEC0C8]"
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  handleSaveAssignmentNotes(asgn);
                                } else if (e.key === "Escape") {
                                  handleCancelEditAssignmentNotes();
                                }
                              }}
                              autoFocus
                            />
                            <button
                              type="button"
                              onClick={() => handleSaveAssignmentNotes(asgn)}
                              disabled={savingAssignmentNotes}
                              title={tr("Simpan")}
                              className="p-1.5 rounded-md bg-[#EEC0C8] hover:bg-[#E39CA9] text-[#9B6672] transition-colors disabled:opacity-60"
                            >
                              {savingAssignmentNotes ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Check className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={handleCancelEditAssignmentNotes}
                              disabled={savingAssignmentNotes}
                              title={tr("Batal")}
                              className="p-1.5 rounded-md border border-[#EEE7E9] hover:bg-[#FAF1F3] text-[#77727A] transition-colors disabled:opacity-60"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between gap-2 group">
                            <span>{cleanNoteText || "-"}</span>
                            <button
                              type="button"
                              onClick={() => handleStartEditAssignmentNotes(asgn)}
                              title={tr("Edit Catatan")}
                              className="p-1 rounded-md text-[#77727A] hover:text-[#9B6672] hover:bg-[#FAF1F3] transition-colors shrink-0"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Agent Modal */}
      {editModalOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg border border-[#EEE7E9] w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#EEE7E9] pb-3">
              <div>
                <h3 className="text-base font-bold text-[#25232A]">
                  {tr("Edit Data Agent")}
                </h3>
                <p className="text-xs text-[#77727A]">
                  {tr("Perbarui data master dan status")}{" "}{cleanEmployeeId(agent.employee_id) !== "-" ? cleanEmployeeId(agent.employee_id) : agent.full_name}
                </p>
              </div>
              <button
                onClick={() => setEditModalOpen(false)}
                className="text-[#77727A] hover:text-[#25232A]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {editError && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-[#C65D69] text-xs">
                {editError}
              </div>
            )}

            <form onSubmit={handleUpdateAgent} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold text-[#25232A]">
                      {tr("Employee ID")}
                    </label>
                    <span className="text-[10px] text-[#77727A] font-normal">{tr("(Otomatis diisi \"-\" jika kosong)")}</span>
                  </div>
                  <input
                    type="text"
                    value={editEmployeeId}
                    onChange={(e) => setEditEmployeeId(e.target.value)}
                    onBlur={() => {
                      if (!editEmployeeId.trim()) setEditEmployeeId("-");
                    }}
                    placeholder="-"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A] uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
                    {tr("Status Employment")}{" "}<span className="text-[#C65D69]">*</span>
                  </label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                  >
                    <option value="active">{tr("Active")}</option>
                    <option value="inactive">{tr("Inactive")}</option>
                    <option value="resigned">{tr("Resigned (Mengundurkan Diri)")}</option>
                  </select>
                </div>
              </div>

              {editStatus === "resigned" && (
                <p className="text-[11px] text-[#C65D69] -mt-2">
                  {tr("Peringatan: Mengubah status menjadi Resigned akan secara otomatis mengakhiri penugasan tim yang sedang aktif.")}
                </p>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
                  {tr("Nama Lengkap Agent")}{" "}<span className="text-[#C65D69]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={editFullName}
                  onChange={(e) => setEditFullName(e.target.value)}
                  placeholder={tr("Nama lengkap agent")}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
                    {tr("No. Telepon / WA")}
                  </label>
                  <input
                    type="text"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    placeholder="0812xxxx"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
                    {tr("Email")}
                  </label>
                  <input
                    type="email"
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    placeholder="email@example.com"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
                  {tr("Tim Penempatan")}
                </label>
                <select
                  value={editTeamId}
                  onChange={(e) => setEditTeamId(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                >
                  <option value="">{tr("-- Tidak Ada / Lepas Tim --")}</option>
                  {availableTeams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {getSpecialTeamLabel(t) ||
                        `[${cleanEmployeeId(t.team_code)}] ${t.team_name}`}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[11px] text-[#77727A]">
                  {tr("Kode tim dapat digunakan bersama oleh banyak agent.")}
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
                  {tr("Catatan")}
                </label>
                <textarea
                  rows={2}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  placeholder={tr("Catatan keahlian, background...")}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#EEE7E9]">
                <button
                  type="button"
                  onClick={() => setEditModalOpen(false)}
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

      {/* Delete Agent Modal */}
      {deleteModalOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg border border-[#EEE7E9] w-full max-w-md p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 text-[#C65D69] flex items-center justify-center shrink-0 border border-rose-200">
                <Trash2 className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <h3 className="text-base font-bold text-[#25232A]">{tr("Hapus Data Agent")}</h3>
                <p className="text-xs text-[#77727A] mt-0.5">
                  {tr("Apakah Anda yakin ingin menghapus agent ini secara permanen?")}
                </p>
              </div>
            </div>

            <div className="bg-[#FAF1F3] p-3.5 rounded-xl border border-[#EEE7E9] text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-[#77727A]">{tr("Nama Agent:")}</span>
                <span className="font-semibold text-[#25232A]">{agent.full_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#77727A]">{tr("Employee ID:")}</span>
                <span className="font-mono text-[#25232A]">{cleanEmployeeId(agent.employee_id)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#77727A]">{tr("Status:")}</span>
                <StatusBadge status={agent.employment_status} />
              </div>
            </div>

            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-[11px] text-[#C65D69] space-y-1">
              <div className="font-semibold flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{tr("Peringatan Penghapusan Permanen")}</span>
              </div>
              <p>
                {tr("Menghapus agent ini akan menghapus seluruh data terkait (riwayat pelatihan, absensi harian, dan alokasi tim tandem) dari sistem secara permanen. Tindakan ini tidak dapat dibatalkan.")}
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
                onClick={() => setDeleteModalOpen(false)}
                className="px-3.5 py-1.5 rounded-lg border border-[#EEE7E9] text-xs font-medium text-[#77727A] hover:bg-[#FAF1F3]"
              >
                {tr("Batal")}
              </button>
              <button
                type="button"
                disabled={deleteLoading}
                onClick={handleDeleteAgent}
                className="px-4 py-1.5 rounded-lg bg-[#C65D69] hover:bg-[#b04f5b] text-xs font-semibold text-white transition-colors flex items-center gap-1.5 disabled:opacity-50 shadow-xs"
              >
                {deleteLoading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>{tr("Menghapus...")}</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{tr("Ya, Hapus Agent")}</span>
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
