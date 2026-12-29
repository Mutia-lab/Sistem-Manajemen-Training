"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { StatusBadge } from "@/components/shared/StatusBadge";
import {
  formatDate,
  cleanEmployeeId,
  compareEmployeeIdDesc,
  resolveTrainingOutcome,
} from "@/lib/utils";
import {
  encodeHeadcountInDescription,
  decodeHeadcountFromDescription,
  writeWithReusableTeamCode,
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
  AssignmentDisplayCategory,
  ExtendedAssignmentType,
  encodeCategoryOverrideInNotes,
  extractCategoryOverride,
  formatAssignmentTypeLabel,
  insertAssignmentsWithTypeFallback,
  resolveAssignmentType,
  stripAssignmentTypeTag,
} from "@/lib/assignment-type";
import {
  UserCheck,
  Search,
  Filter,
  ArrowRightLeft,
  XCircle,
  Building2,
  Calendar,
  Loader2,
  Plus,
  Shuffle,
  X,
  AlertCircle,
  ExternalLink,
} from "lucide-react";
import { useLanguage } from "@/lib/i18n/context";

interface TeamOption {
  id: string;
  team_name: string;
  team_code: string;
  team_leader_name: string | null;
  target_hc: number;
  actual_hc: number;
}

interface AvailableCandidate {
  agent_id: string;
  employee_id: string | null;
  full_name: string;
  history_id: string | null;
  batch_code: string | null;
  is_training_graduate: boolean;
}

interface AssignmentRow {
  id: string;
  agent_id: string;
  team_id: string;
  employee_id: string;
  agent_name: string;
  team_name: string;
  team_code: string;
  team_leader_name: string | null;
  start_date: string;
  end_date: string | null;
  assignment_status: "active" | "ended";
  assignment_type: ExtendedAssignmentType;
  display_category: AssignmentDisplayCategory;
  graduation_end_date: string | null;
  raw_notes: string | null;
  notes: string | null;
}

const CATEGORY_ORDER: Record<AssignmentDisplayCategory, number> = {
  tandem: 0,
  free_agent: 1,
  lulus: 2,
};

export default function AssignmentsPage() {
  const { tr } = useLanguage();
  const supabase = createClient();
  const [assignments, setAssignments] = useState<AssignmentRow[]>([]);
  const [teams, setTeams] = useState<TeamOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [teamsLoading, setTeamsLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("active");

  // Quick Create Team Modal State (for seamless team creation inside allocation)
  const [quickTeamModalOpen, setQuickTeamModalOpen] = useState(false);
  const [quickTeamName, setQuickTeamName] = useState("");
  const [quickTeamCode, setQuickTeamCode] = useState("");
  const [quickTeamLeader, setQuickTeamLeader] = useState("");
  const [quickTargetHC, setQuickTargetHC] = useState<number>(10);
  const [quickTeamLoading, setQuickTeamLoading] = useState(false);
  const [quickTeamError, setQuickTeamError] = useState<string | null>(null);

  // Allocation (Tandem) Modal State
  const [allocModalOpen, setAllocModalOpen] = useState(false);
  const [availableCandidates, setAvailableCandidates] = useState<AvailableCandidate[]>([]);
  const [allocLoadingCandidates, setAllocLoadingCandidates] = useState(false);
  const [allocAgentId, setAllocAgentId] = useState("");
  const [allocTeamId, setAllocTeamId] = useState("");
  const [allocStartDate, setAllocStartDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [allocType, setAllocType] = useState<ExtendedAssignmentType>("tandem");
  const [allocNotes, setAllocNotes] = useState("");
  const [allocLoading, setAllocLoading] = useState(false);
  const [allocError, setAllocError] = useState<string | null>(null);

  // Transfer Modal State
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [selectedAssignment, setSelectedAssignment] = useState<AssignmentRow | null>(null);
  const [targetTeamId, setTargetTeamId] = useState("");
  const [transferDate, setTransferDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [transferNotes, setTransferNotes] = useState("");
  const [transferLoading, setTransferLoading] = useState(false);
  const [transferError, setTransferError] = useState<string | null>(null);

  // End Assignment Modal State
  const [endModalOpen, setEndModalOpen] = useState(false);
  const [endDate, setEndDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [endNotes, setEndNotes] = useState("");
  const [endLoading, setEndLoading] = useState(false);
  const [savingCategoryId, setSavingCategoryId] = useState<string | null>(null);

  const fetchTeams = useCallback(async () => {
    setTeamsLoading(true);
    try {
      const { data: teamData, error } = await supabase
        .from("teams")
        .select("id, team_name, team_code, team_leader_name, description, is_active")
        .order("team_name", { ascending: true });

      if (error) throw error;

      const regularTeams: TeamOption[] = [];
      let trainingOption: TeamOption | null = null;
      let freeAgentOption: TeamOption | null = null;
      let telemarketingOption: TeamOption | null = null;

      (teamData || []).forEach((t: any) => {
        const decoded = decodeHeadcountFromDescription(t.description);
        const target = decoded.targetHC !== null ? decoded.targetHC : 0;
        const actual = decoded.actualHC !== null ? decoded.actualHC : 0;

        if (isTrainingTeamRecord(t)) {
          if (!trainingOption) {
            trainingOption = {
              id: t.id,
              team_name: "TRAINING",
              team_code: "TRAINING",
              team_leader_name: t.team_leader_name || null,
              target_hc: target,
              actual_hc: actual,
            };
          }
        } else if (isFreeAgentTeamRecord(t)) {
          if (!freeAgentOption) {
            freeAgentOption = {
              id: t.id,
              team_name: "FREE AGENT",
              team_code: "FREE AGENT",
              team_leader_name: t.team_leader_name || null,
              target_hc: target,
              actual_hc: actual,
            };
          }
        } else if (isTelemarketingTeamRecord(t)) {
          if (!telemarketingOption) {
            telemarketingOption = {
              id: t.id,
              team_name: "TELEMARKETING",
              team_code: "TELEMARKETING",
              team_leader_name: t.team_leader_name || null,
              target_hc: target,
              actual_hc: actual,
            };
          }
        } else if (t.is_active) {
          regularTeams.push({
            id: t.id,
            team_name: t.team_name,
            team_code: cleanEmployeeId(t.team_code) || "",
            team_leader_name: t.team_leader_name || null,
            target_hc: target,
            actual_hc: actual,
          });
        }
      });

      setTeams([
        trainingOption || {
          id: TRAINING_TEAM_VIRTUAL_ID,
          team_name: "TRAINING",
          team_code: "TRAINING",
          team_leader_name: null,
          target_hc: 0,
          actual_hc: 0,
        },
        freeAgentOption || {
          id: FREE_AGENT_TEAM_VIRTUAL_ID,
          team_name: "FREE AGENT",
          team_code: "FREE AGENT",
          team_leader_name: null,
          target_hc: 0,
          actual_hc: 0,
        },
        telemarketingOption || {
          id: TELEMARKETING_TEAM_VIRTUAL_ID,
          team_name: "TELEMARKETING",
          team_code: "TELEMARKETING",
          team_leader_name: null,
          target_hc: 0,
          actual_hc: 0,
        },
        ...regularTeams,
      ]);
    } catch (err) {
      console.error("Error fetching teams:", err);
    } finally {
      setTeamsLoading(false);
    }
  }, [supabase]);

  const handleQuickCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTeamName.trim()) {
      setQuickTeamError("Nama tim wajib diisi.");
      return;
    }
    setQuickTeamLoading(true);
    setQuickTeamError(null);
    try {
      const baseCode = quickTeamCode.trim().toUpperCase() || quickTeamName.trim().substring(0, 4).toUpperCase() || "TEAM";
      const encodedDesc = encodeHeadcountInDescription("", Number(quickTargetHC), 0);

      const insertRes = await writeWithReusableTeamCode<{
        id: string;
        team_name: string;
        team_code: string;
      }>(
        baseCode,
        async (codeToWrite) =>
          await supabase
            .from("teams")
            .insert({
              team_name: quickTeamName.trim(),
              team_code: codeToWrite,
              team_leader_name: quickTeamLeader.trim() || null,
              description: encodedDesc,
              is_active: true,
            })
            .select("id, team_name, team_code")
            .single()
      );

      if (insertRes.error) throw insertRes.error;

      if (insertRes.data) {
        await fetchTeams();
        setAllocTeamId(insertRes.data.id);
      }

      setQuickTeamModalOpen(false);
      setQuickTeamName("");
      setQuickTeamCode("");
      setQuickTeamLeader("");
    } catch (err: any) {
      console.error("Error creating quick team:", err);
      setQuickTeamError(err?.message || "Gagal membuat tim.");
    } finally {
      setQuickTeamLoading(false);
    }
  };

  const fetchAssignments = useCallback(async () => {
    setLoading(true);
    try {
      let query = supabase
        .from("agent_team_assignments")
        .select(`
          id,
          agent_id,
          team_id,
          start_date,
          end_date,
          assignment_status,
          assignment_type,
          notes,
          agents (
            employee_id,
            full_name,
            employment_status
          ),
          teams (
            team_code,
            team_name,
            team_leader_name
          )
        `)
        .order("start_date", { ascending: false });

      if (statusFilter !== "all") {
        query = query.eq("assignment_status", statusFilter);
      }

      const [assignRes, histRes, faRes] = await Promise.all([
        query,
        supabase
          .from("agent_training_history")
          .select("agent_id, end_date, training_status, final_result, outcome_notes, created_at")
          .order("created_at", { ascending: false }),
        supabase
          .from("agent_team_assignments")
          .select("agent_id, notes, teams(team_code, team_name)"),
      ]);

      if (assignRes.error) throw assignRes.error;
      const data = assignRes.data;

      const graduatedAgentIds = new Set<string>();
      const excludedAgentIds = new Set<string>();
      const graduationEndDateMap = new Map<string, string>();
      const seenHistAgentIds = new Set<string>();
      (histRes.data || []).forEach((h: any) => {
        if (!h.agent_id || seenHistAgentIds.has(h.agent_id)) return;
        seenHistAgentIds.add(h.agent_id);
        const outcome = resolveTrainingOutcome(
          h.training_status,
          h.final_result,
          h.outcome_notes
        );
        if (outcome.final_result === "passed") {
          graduatedAgentIds.add(h.agent_id);
          excludedAgentIds.add(h.agent_id);
          if (h.end_date && !graduationEndDateMap.has(h.agent_id)) {
            graduationEndDateMap.set(h.agent_id, h.end_date);
          }
        } else if (
          outcome.final_result === "failed" ||
          outcome.final_result === "repeat_batch" ||
          outcome.final_result === "resigned" ||
          outcome.training_status === "withdrawn"
        ) {
          excludedAgentIds.add(h.agent_id);
        }
      });

      const freeAgentIds = new Set<string>();
      (faRes.data || []).forEach((fa: any) => {
        if (
          fa.agent_id &&
          fa.teams &&
          isFreeAgentTeamRecord(fa.teams) &&
          fa.notes !== "Dikeluarkan dari daftar Free Agent"
        ) {
          freeAgentIds.add(fa.agent_id);
        }
      });

      if (data) {
        const mapped: AssignmentRow[] = data
          .filter((a: any) => {
            const empStatus = a.agents?.employment_status;
            if (empStatus && empStatus !== "active") return false;
            if (excludedAgentIds.has(a.agent_id)) return false;
            const manualOverride = extractCategoryOverride(a.notes);
            if (manualOverride === "lulus") return false;
            return true;
          })
          .map((a: any) => {
          const manualOverride = extractCategoryOverride(a.notes);
          const isGraduated = graduatedAgentIds.has(a.agent_id);
          const isFreeAgent = Boolean(
            (a.teams && isFreeAgentTeamRecord(a.teams)) ||
              freeAgentIds.has(a.agent_id) ||
              (a.notes && a.notes.toLowerCase().includes("free agent"))
          );
          const display_category: AssignmentDisplayCategory = manualOverride
            ? manualOverride
            : isGraduated
              ? "lulus"
              : isFreeAgent
                ? "free_agent"
                : "tandem";

          return {
            id: a.id,
            agent_id: a.agent_id,
            team_id: a.team_id,
            employee_id: a.agents?.employee_id || "N/A",
            agent_name: a.agents?.full_name || "Unknown",
            team_code: cleanEmployeeId(a.teams?.team_code),
            team_name: a.teams?.team_name || "N/A",
            team_leader_name: a.teams?.team_leader_name || null,
            start_date: a.start_date,
            end_date: a.end_date,
            assignment_status: a.assignment_status,
            assignment_type: resolveAssignmentType(a.assignment_type, a.notes),
            display_category,
            graduation_end_date: graduationEndDateMap.get(a.agent_id) || null,
            raw_notes: a.notes || null,
            notes: stripAssignmentTypeTag(a.notes) || null,
          };
        });

        mapped.sort((a, b) => {
          const orderDiff =
            CATEGORY_ORDER[a.display_category] - CATEGORY_ORDER[b.display_category];
          if (orderDiff !== 0) return orderDiff;
          if (a.display_category === "lulus" && b.display_category === "lulus") {
            const dateA = a.graduation_end_date || "";
            const dateB = b.graduation_end_date || "";
            if (dateA !== dateB) {
              if (!dateA) return 1;
              if (!dateB) return -1;
              return dateB.localeCompare(dateA);
            }
          }
          return compareEmployeeIdDesc(
            a.employee_id,
            a.agent_name,
            b.employee_id,
            b.agent_name
          );
        });
        setAssignments(mapped);
      }

      fetchTeams();
    } catch (err) {
      console.error("Error fetching assignments:", err);
    } finally {
      setLoading(false);
    }
  }, [supabase, statusFilter, fetchTeams]);

  useEffect(() => {
    fetchAssignments();
    fetchTeams();
  }, [fetchAssignments, fetchTeams]);

  const loadAvailableCandidates = async () => {
    setAllocLoadingCandidates(true);
    try {
      // 1. Get all active agents
      const { data: activeAgents, error: agentErr } = await supabase
        .from("agents")
        .select("id, employee_id, full_name")
        .eq("employment_status", "active")
        .order("full_name", { ascending: true });

      if (agentErr) throw agentErr;

      // 2. Get active assignments to filter out who already has an active assignment
      const { data: activeAssignments } = await supabase
        .from("agent_team_assignments")
        .select("agent_id")
        .eq("assignment_status", "active");

      const assignedAgentIds = new Set((activeAssignments || []).map((a) => a.agent_id));

      // 3. Get training history for passed/tandem agents to show their batch & history ID
      const { data: trainingHistories } = await supabase
        .from("agent_training_history")
        .select(`
          id,
          agent_id,
          training_status,
          final_result,
          outcome_notes,
          final_score,
          training_batches (
            batch_code
          )
        `)
        .order("created_at", { ascending: false });

      const historyMap = new Map<string, { history_id: string; batch_code: string | null }>();
      const excludedCandidateIds = new Set<string>();
      const seenCandidateHistIds = new Set<string>();
      (trainingHistories || []).forEach((h: any) => {
        if (!h.agent_id || seenCandidateHistIds.has(h.agent_id)) return;
        seenCandidateHistIds.add(h.agent_id);
        const outcome = resolveTrainingOutcome(
          h.training_status,
          h.final_result,
          h.outcome_notes
        );
        if (
          outcome.final_result === "passed" ||
          outcome.final_result === "failed" ||
          outcome.final_result === "repeat_batch" ||
          outcome.final_result === "resigned" ||
          outcome.training_status === "withdrawn"
        ) {
          excludedCandidateIds.add(h.agent_id);
          return;
        }
        if (
          outcome.final_result === "tandem_recommended" ||
          outcome.final_result === "tandem_not_recommended" ||
          outcome.final_result === "tandem" ||
          outcome.training_status === "tandem"
        ) {
          historyMap.set(h.agent_id, {
            history_id: h.id,
            batch_code: h.training_batches?.batch_code || null,
          });
        }
      });

      // Available agents = active tandem agents without active assignment
      const available: AvailableCandidate[] = (activeAgents || [])
        .filter((ag) => !assignedAgentIds.has(ag.id) && !excludedCandidateIds.has(ag.id))
        .map((ag) => {
          const hist = historyMap.get(ag.id);
          return {
            agent_id: ag.id,
            employee_id: ag.employee_id,
            full_name: ag.full_name,
            history_id: hist?.history_id || null,
            batch_code: hist?.batch_code || null,
            is_training_graduate: !!hist,
          };
        });

      // Sort so training graduates appear first
      available.sort((a, b) => {
        if (a.is_training_graduate && !b.is_training_graduate) return -1;
        if (!a.is_training_graduate && b.is_training_graduate) return 1;
        return a.full_name.localeCompare(b.full_name);
      });

      setAvailableCandidates(available);
    } catch (err) {
      console.error("Error loading available candidates:", err);
    } finally {
      setAllocLoadingCandidates(false);
    }
  };

  const openAllocModal = () => {
    setAllocModalOpen(true);
    setAllocError(null);
    setAllocAgentId("");
    setAllocTeamId("");
    setAllocStartDate(new Date().toISOString().split("T")[0]);
    setAllocType("tandem");
    setAllocNotes("");
    fetchTeams();
    loadAvailableCandidates();
  };

  const handleCommitAllocation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!allocAgentId || !allocTeamId || !allocStartDate) {
      setAllocError("Harap lengkapi agent, tim target, dan tanggal mulai.");
      return;
    }

    setAllocLoading(true);
    setAllocError(null);

    try {
      const { data: { user } } = await supabase.auth.getUser();

      // Check if agent already has an active assignment
      const { data: existingList } = await supabase
        .from("agent_team_assignments")
        .select("id, teams(team_name)")
        .eq("agent_id", allocAgentId)
        .eq("assignment_status", "active")
        .limit(1);

      const existingActive = existingList && existingList.length > 0 ? existingList[0] : null;
      if (existingActive) {
        setAllocError(
          `Agent ini masih memiliki penugasan aktif di tim ${(existingActive as any).teams?.team_name || "lain"}.`
        );
        setAllocLoading(false);
        return;
      }

      const selectedCand = availableCandidates.find((c) => c.agent_id === allocAgentId);
      const effectiveAllocTeamId = await resolveVirtualTeamId(
        supabase,
        allocTeamId,
        teams
      );

      // 1. Insert assignment (with defensive FK + Backup Bayangan fallbacks)
      const insertPayload: any = {
        agent_id: allocAgentId,
        team_id: effectiveAllocTeamId,
        source_training_history_id: selectedCand?.history_id || null,
        start_date: allocStartDate,
        assignment_status: "active",
        notes: allocNotes.trim() || null,
        created_by: user?.id || null,
      };

      const { error: insErr } = await insertAssignmentsWithTypeFallback(
        supabase,
        [insertPayload],
        allocType
      );

      if (insErr) throw insErr;

      // 2. Log Activity (non-blocking)
      try {
        await supabase.from("activity_logs").insert({
          actor_admin_id: user?.id || null,
          action: "ASSIGN_AGENT",
          entity_type: "agent_team_assignments",
          entity_id: allocAgentId,
          new_values: {
            team_id: allocTeamId,
            assignment_type: allocType,
            start_date: allocStartDate,
          },
        });
      } catch {
        // ignore audit log errors
      }

      setAllocModalOpen(false);
      await fetchAssignments();
    } catch (err: any) {
      console.error("Allocation error:", err);
      setAllocError(err?.message || "Gagal mengalokasikan agent.");
    } finally {
      setAllocLoading(false);
    }
  };

  const openTransfer = (asgn: AssignmentRow) => {
    setSelectedAssignment(asgn);
    setTargetTeamId("");
    setTransferNotes("");
    setTransferError(null);
    fetchTeams();
    setTransferModalOpen(true);
  };

  const openEndAssignment = (asgn: AssignmentRow) => {
    setSelectedAssignment(asgn);
    setEndNotes("");
    setEndModalOpen(true);
  };

  // Perform Transfer: Closes old assignment and opens new one
  const handleCommitTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAssignment || !targetTeamId) return;
    if (targetTeamId === selectedAssignment.team_id) {
      setTransferError("Tim tujuan tidak boleh sama dengan tim saat ini.");
      return;
    }

    if (transferDate < selectedAssignment.start_date) {
      setTransferError(
        `Tanggal efektif transfer (${formatDate(transferDate)}) tidak boleh lebih awal dari tanggal mulai penugasan sebelumnya (${formatDate(selectedAssignment.start_date)}).`
      );
      return;
    }

    setTransferLoading(true);
    setTransferError(null);

    try {
      const { data: { user } } = await supabase.auth.getUser();

      // 1. Close current assignment
      const { error: closeErr } = await supabase
        .from("agent_team_assignments")
        .update({
          assignment_status: "ended",
          end_date: transferDate,
          notes: `Transferred to new team. ${transferNotes}`.trim(),
        })
        .eq("id", selectedAssignment.id);

      if (closeErr) throw closeErr;

      const effectiveTargetTeamId = await resolveVirtualTeamId(
        supabase,
        targetTeamId,
        teams
      );

      // 2. Open new assignment in target team (with rollback on error)
      const transferPayload: any = {
        agent_id: selectedAssignment.agent_id,
        team_id: effectiveTargetTeamId,
        start_date: transferDate,
        assignment_status: "active",
        assignment_type: "transfer",
        notes: transferNotes.trim() || null,
        created_by: user?.id || null,
      };

      let { error: newErr } = await supabase
        .from("agent_team_assignments")
        .insert(transferPayload);

      if (newErr && newErr.message.includes("created_by")) {
        const retryRes = await supabase
          .from("agent_team_assignments")
          .insert({ ...transferPayload, created_by: null });
        newErr = retryRes.error;
      }

      if (newErr) {
        // Rollback previous assignment back to active so agent is not orphaned
        await supabase
          .from("agent_team_assignments")
          .update({
            assignment_status: "active",
            end_date: null,
            notes: selectedAssignment.notes,
          })
          .eq("id", selectedAssignment.id);
        throw newErr;
      }

      // 3. Log Activity (non-blocking)
      try {
        await supabase.from("activity_logs").insert({
          actor_admin_id: user?.id || null,
          action: "TRANSFER_AGENT",
          entity_type: "agent_team_assignments",
          entity_id: selectedAssignment.agent_id,
          new_values: {
            from_team: selectedAssignment.team_id,
            to_team: targetTeamId,
            date: transferDate,
          },
        });
      } catch {
        // ignore audit log errors
      }

      setTransferModalOpen(false);
      await fetchAssignments();
    } catch (err: any) {
      setTransferError(err?.message || "Gagal memproses mutasi tim.");
    } finally {
      setTransferLoading(false);
    }
  };

  // Perform End Assignment
  const handleCommitEnd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAssignment) return;
    setEndLoading(true);

    try {
      const { error } = await supabase
        .from("agent_team_assignments")
        .update({
          assignment_status: "ended",
          end_date: endDate,
          notes: endNotes.trim() || null,
        })
        .eq("id", selectedAssignment.id);

      if (error) throw error;

      setEndModalOpen(false);
      fetchAssignments();
    } catch (err) {
      console.error("End assignment error:", err);
    } finally {
      setEndLoading(false);
    }
  };

  const filteredAssignments = assignments
    .filter((a) => {
      const cleanId = cleanEmployeeId(a.employee_id);
      const matchSearch =
        (cleanId !== "-" && cleanId.toLowerCase().includes(search.toLowerCase())) ||
        a.agent_name.toLowerCase().includes(search.toLowerCase()) ||
        a.team_name.toLowerCase().includes(search.toLowerCase()) ||
        (a.team_leader_name && a.team_leader_name.toLowerCase().includes(search.toLowerCase()));
      return matchSearch;
    })
    .sort((a, b) => {
      const orderDiff =
        CATEGORY_ORDER[a.display_category] - CATEGORY_ORDER[b.display_category];
      if (orderDiff !== 0) return orderDiff;
      if (a.display_category === "lulus" && b.display_category === "lulus") {
        const dateA = a.graduation_end_date || "";
        const dateB = b.graduation_end_date || "";
        if (dateA !== dateB) {
          if (!dateA) return 1;
          if (!dateB) return -1;
          return dateB.localeCompare(dateA);
        }
      }
      return compareEmployeeIdDesc(
        a.employee_id,
        a.agent_name,
        b.employee_id,
        b.agent_name
      );
    });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#25232A]">
            {tr("Penugasan Tim & Tandem")}
          </h2>
          <p className="text-xs text-[#77727A]">
            {tr("Pantau penugasan tandem agent operasional dan riwayat mutasi antar tim.")}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/workforce/allocation"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#EEE7E9] bg-white hover:bg-[#FAF1F3] text-xs font-semibold text-[#25232A] transition-colors shadow-xs"
          >
            <Shuffle className="w-3.5 h-3.5 text-[#9B6672]" />
            <span>{tr("Rencana Alokasi Massal")}</span>
          </Link>
          <button
            onClick={openAllocModal}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#EEC0C8] hover:bg-[#E39CA9] text-xs font-semibold text-[#9B6672] transition-colors shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>{tr("Alokasi Agent Baru (Tandem)")}</span>
          </button>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col sm:flex-row gap-3 bg-white p-3 rounded-xl border border-[#EEE7E9] shadow-xs">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#77727A] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tr("Cari Employee ID, nama agent, tim, atau Team Leader...")}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-[#77727A]" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs px-2.5 py-1.5 rounded-lg border border-[#EEE7E9] bg-white text-[#25232A] focus:outline-none focus:border-[#EEC0C8]"
          >
            <option value="all">{tr("Semua Penugasan")}</option>
            <option value="active">{tr("Penugasan Aktif")}</option>
            <option value="ended">{tr("Selesai / Berakhir")}</option>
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
                <th className="py-3 px-4">{tr("Tim Operasional")}</th>
                <th className="py-3 px-4">{tr("Team Leader")}</th>
                <th className="py-3 px-4">{tr("Tipe Penugasan")}</th>
                <th className="py-3 px-4">{tr("Status")}</th>
                <th className="py-3 px-4 text-right">{tr("Aksi")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEE7E9] text-[#25232A]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[#77727A]">
                    {tr("Memuat data penugasan tim...")}
                  </td>
                </tr>
              ) : filteredAssignments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[#77727A]">
                    {tr("Tidak ada penugasan yang ditemukan.")}
                  </td>
                </tr>
              ) : (
                filteredAssignments.map((asgn) => (
                  <tr key={asgn.id} className="hover:bg-[#FAF1F3]/40 transition-colors">
                    <td className="py-3 px-4">
                      <Link
                        href={`/training/agents/${asgn.agent_id}`}
                        className="font-semibold text-[#25232A] hover:text-[#9B6672]"
                      >
                        {asgn.agent_name}
                      </Link>
                      <div className="text-[10px] text-[#77727A] font-mono">
                        {cleanEmployeeId(asgn.employee_id)}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-semibold text-[#25232A]">
                        {asgn.team_name}
                      </span>
                      <div className="text-[10px] text-[#77727A] font-mono">
                        {asgn.team_code}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-[#77727A] font-medium">
                      {asgn.team_leader_name || "-"}
                    </td>
                    <td className="py-3 px-4 text-[#77727A]">
                      <select
                        value={asgn.display_category}
                        disabled={savingCategoryId === asgn.id}
                        onChange={async (e) => {
                          const nextCategory = e.target.value as AssignmentDisplayCategory;
                          setSavingCategoryId(asgn.id);
                          try {
                            const updatedNotes = encodeCategoryOverrideInNotes(
                              asgn.raw_notes,
                              nextCategory
                            );
                            const { error } = await supabase
                              .from("agent_team_assignments")
                              .update({ notes: updatedNotes })
                              .eq("id", asgn.id);
                            if (error) throw error;

                            setAssignments((prev) =>
                              prev
                                .map((row) =>
                                  row.id === asgn.id
                                    ? {
                                        ...row,
                                        display_category: nextCategory,
                                        raw_notes: updatedNotes,
                                      }
                                    : row
                                )
                                .sort((a, b) => {
                                  const orderDiff =
                                    CATEGORY_ORDER[a.display_category] -
                                    CATEGORY_ORDER[b.display_category];
                                  if (orderDiff !== 0) return orderDiff;
                                  return compareEmployeeIdDesc(
                                    a.employee_id,
                                    a.agent_name,
                                    b.employee_id,
                                    b.agent_name
                                  );
                                })
                            );
                          } catch (err) {
                            console.error("Failed to update assignment category:", err);
                          } finally {
                            setSavingCategoryId(null);
                          }
                        }}
                        className={`px-2.5 py-1 rounded-full border text-[11px] font-semibold focus:outline-none cursor-pointer disabled:opacity-60 ${
                          asgn.display_category === "lulus"
                            ? "bg-emerald-50 text-[#238568] border-emerald-200"
                            : asgn.display_category === "free_agent"
                              ? "bg-purple-50 text-purple-700 border-purple-200"
                              : "bg-pink-50 text-[#9B6672] border-pink-200"
                        }`}
                      >
                        <option value="lulus">{tr("Lulus")}</option>
                        <option value="free_agent">{tr("Free Agent")}</option>
                        <option value="tandem">{tr("Tandem")}</option>
                      </select>
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={asgn.assignment_status} />
                    </td>
                    <td className="py-3 px-4 text-right">
                      {asgn.assignment_status === "active" ? (
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => openTransfer(asgn)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#FAF1F3] hover:bg-[#EEC0C8]/40 text-[#9B6672] font-semibold text-[11px] border border-[#EEC0C8]/50 transition-colors"
                          >
                            <ArrowRightLeft className="w-3 h-3" />
                            <span>{tr("Transfer Tim")}</span>
                          </button>
                          <button
                            onClick={() => openEndAssignment(asgn)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-rose-50 hover:bg-rose-100 text-[#C65D69] font-semibold text-[11px] border border-rose-200 transition-colors"
                          >
                            <XCircle className="w-3 h-3" />
                            <span>{tr("Akhiri")}</span>
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] text-[#77727A]">-</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Transfer Modal */}
      {transferModalOpen && selectedAssignment && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg border border-[#EEE7E9] w-full max-w-md p-6 space-y-4">
            <div>
              <h3 className="text-base font-bold text-[#25232A]">
                {tr("Transfer Penugasan Tim")}
              </h3>
              <p className="text-xs text-[#77727A]">
                {tr("Mutasikan")}{" "}<strong>{selectedAssignment.agent_name}</strong> {tr("dari")}{" "}{selectedAssignment.team_name} {tr("ke tim baru.")}
              </p>
            </div>

            {transferError && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-[#C65D69] text-xs">
                {transferError}
              </div>
            )}

            <form onSubmit={handleCommitTransfer} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
                  {tr("Pilih Tim Tujuan")}{" "}<span className="text-[#C65D69]">*</span>
                </label>
                {teams.filter((t) => t.id !== selectedAssignment.team_id).length === 0 ? (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-[#C58A35]">
                    {tr("Belum ada tim alternatif lain untuk tujuan mutasi. Silakan buat tim baru terlebih dahulu.")}
                  </div>
                ) : (
                  <select
                    required
                    value={targetTeamId}
                    onChange={(e) => setTargetTeamId(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                  >
                    <option value="">{tr("-- Pilih Tim Baru --")}</option>
                    {teams
                      .filter((t) => t.id !== selectedAssignment.team_id)
                      .map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.team_name}
                          {t.team_leader_name ? ` (${t.team_leader_name})` : ""}
                        </option>
                      ))}
                  </select>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
                  {tr("Tanggal Efektif Transfer")}{" "}<span className="text-[#C65D69]">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={transferDate}
                  onChange={(e) => setTransferDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
                  {tr("Alasan / Catatan Transfer")}
                </label>
                <textarea
                  rows={2}
                  value={transferNotes}
                  onChange={(e) => setTransferNotes(e.target.value)}
                  placeholder={tr("Kebutuhan headcount tim baru, rotasi berkala...")}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#EEE7E9]">
                <button
                  type="button"
                  onClick={() => setTransferModalOpen(false)}
                  className="px-3 py-1.5 rounded-lg border border-[#EEE7E9] text-xs font-medium text-[#77727A] hover:bg-[#FAF1F3]"
                >
                  {tr("Batal")}
                </button>
                <button
                  type="submit"
                  disabled={transferLoading || !targetTeamId}
                  className="px-4 py-1.5 rounded-lg bg-[#EEC0C8] hover:bg-[#E39CA9] text-xs font-semibold text-[#9B6672] transition-colors flex items-center gap-1.5 disabled:opacity-50"
                >
                  {transferLoading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>{tr("Memproses...")}</span>
                    </>
                  ) : (
                    <span>{tr("Konfirmasi Transfer")}</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* End Assignment Modal */}
      {endModalOpen && selectedAssignment && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg border border-[#EEE7E9] w-full max-w-md p-6 space-y-4">
            <div>
              <h3 className="text-base font-bold text-[#25232A]">
                {tr("Akhiri Penugasan Tim")}
              </h3>
              <p className="text-xs text-[#77727A]">
                {tr("Akhiri penugasan aktif")}{" "}<strong>{selectedAssignment.agent_name}</strong> {tr("di")}{" "}{selectedAssignment.team_name}.
              </p>
            </div>

            <form onSubmit={handleCommitEnd} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
                  {tr("Tanggal Berakhir")}{" "}<span className="text-[#C65D69]">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
                  {tr("Alasan Pengakhiran")}
                </label>
                <textarea
                  rows={2}
                  value={endNotes}
                  onChange={(e) => setEndNotes(e.target.value)}
                  placeholder={tr("Rotasi, mutasi non-operasional, penyesuaian tim...")}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#EEE7E9]">
                <button
                  type="button"
                  onClick={() => setEndModalOpen(false)}
                  className="px-3 py-1.5 rounded-lg border border-[#EEE7E9] text-xs font-medium text-[#77727A] hover:bg-[#FAF1F3]"
                >
                  {tr("Batal")}
                </button>
                <button
                  type="submit"
                  disabled={endLoading}
                  className="px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-xs font-semibold text-white transition-colors flex items-center gap-1.5 disabled:opacity-50"
                >
                  {endLoading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>{tr("Menyimpan...")}</span>
                    </>
                  ) : (
                    <span>{tr("Akhiri Penugasan")}</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Allocate New Agent (Tandem) Modal */}
      {allocModalOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg border border-[#EEE7E9] w-full max-w-lg p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#EEE7E9] pb-3">
              <div>
                <h3 className="text-base font-bold text-[#25232A]">
                  {tr("Alokasi Agent Baru (Tandem)")}
                </h3>
                <p className="text-xs text-[#77727A]">
                  {tr("Tugaskan agent baru atau lulusan pelatihan untuk program tandem di tim operasional.")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAllocModalOpen(false)}
                className="text-[#77727A] hover:text-[#25232A] p-1 rounded-md"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {allocError && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-[#C65D69] text-xs">
                {allocError}
              </div>
            )}

            <form onSubmit={handleCommitAllocation} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
                  {tr("Pilih Agent (Kandidat Tandem)")}{" "}<span className="text-[#C65D69]">*</span>
                </label>
                {allocLoadingCandidates ? (
                  <div className="flex items-center gap-2 p-2.5 rounded-lg border border-[#EEE7E9] text-xs text-[#77727A] bg-gray-50">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>{tr("Memuat daftar kandidat agent...")}</span>
                  </div>
                ) : availableCandidates.length === 0 ? (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-[#C58A35]">
                    {tr("Seluruh agent aktif saat ini telah memiliki tim penugasan aktif. Tidak ada agent yang siap dialokasikan.")}
                  </div>
                ) : (
                  <select
                    required
                    value={allocAgentId}
                    onChange={(e) => setAllocAgentId(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                  >
                    <option value="">{tr("-- Pilih Agent (")}{availableCandidates.length} {tr("tersedia) --")}</option>
                    {availableCandidates.map((c) => {
                      const empId = cleanEmployeeId(c.employee_id);
                      const prefix = c.is_training_graduate
                        ? `[Lulusan ${c.batch_code || "Pelatihan"}] `
                        : "";
                      return (
                        <option key={c.agent_id} value={c.agent_id}>
                          {prefix}{c.full_name} {empId !== "-" ? `(${empId})` : ""}
                        </option>
                      );
                    })}
                  </select>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-[#25232A]">
                    {tr("Tim Operasional Target")}{" "}<span className="text-[#C65D69]">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickTeamError(null);
                      setQuickTeamModalOpen(true);
                    }}
                    className="text-[11px] text-[#9B6672] hover:text-[#7b4652] font-semibold flex items-center gap-1 hover:underline cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>{tr("+ Buat Tim Baru")}</span>
                  </button>
                </div>

                {teamsLoading ? (
                  <div className="flex items-center gap-2 p-2.5 rounded-lg border border-[#EEE7E9] text-xs text-[#77727A] bg-gray-50">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>{tr("Memuat daftar tim operasional...")}</span>
                  </div>
                ) : teams.length === 0 ? (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs space-y-2">
                    <div className="text-[#C58A35] font-semibold flex items-center gap-1.5">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{tr("Belum ada data tim operasional yang terdaftar")}</span>
                    </div>
                    <p className="text-[11px] text-[#77727A] leading-relaxed">
                      {tr("Kandidat agent hanya dapat dialokasikan jika sudah ada minimal 1 tim operasional aktif di sistem.")}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setQuickTeamError(null);
                          setQuickTeamModalOpen(true);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#EEC0C8] hover:bg-[#E39CA9] text-xs font-semibold text-[#9B6672] transition-colors shadow-xs cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{tr("+ Tambah Tim Cepat Langsung")}</span>
                      </button>
                      <Link
                        href="/workforce/teams"
                        target="_blank"
                        className="inline-flex items-center gap-1 text-[11px] text-[#77727A] hover:text-[#25232A] underline"
                      >
                        <span>{tr("Buka Menu Tim & Manpower")}</span>
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                    </div>
                  </div>
                ) : (
                  <select
                    required
                    value={allocTeamId}
                    onChange={(e) => setAllocTeamId(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                  >
                    <option value="">{tr("-- Pilih Tim Target (")}{teams.length} {tr("tim tersedia) --")}</option>
                    {teams.map((t) => {
                      const shortage = Math.max(t.target_hc - t.actual_hc, 0);
                      const hcInfo =
                        t.target_hc > 0
                          ? ` - Realisasi: ${t.actual_hc}/${t.target_hc} HC${
                              shortage > 0 ? ` (Kurang ${shortage})` : " (Penuh)"
                            }`
                          : "";
                      const tlInfo = t.team_leader_name
                        ? ` - ${t.team_leader_name}`
                        : "";
                      return (
                        <option key={t.id} value={t.id}>
                          {getSpecialTeamLabel(t) ||
                            `${t.team_name} (${t.team_code})${tlInfo}${hcInfo}`}
                        </option>
                      );
                    })}
                  </select>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
                    {tr("Tanggal Mulai Penugasan")}{" "}<span className="text-[#C65D69]">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={allocStartDate}
                    onChange={(e) => setAllocStartDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
                    {tr("Jenis Penugasan")}{" "}<span className="text-[#C65D69]">*</span>
                  </label>
                  <select
                    value={allocType}
                    onChange={(e) => setAllocType(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                  >
                    <option value="tandem">{tr("Tandem (Rekomendasi Pelatihan)")}</option>
                    <option value="backup_bayangan">{tr("Backup Bayangan")}</option>
                    <option value="reassignment">{tr("Penugasan Ulang (Reassignment)")}</option>
                    <option value="transfer">{tr("Mutasi (Transfer Tim)")}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
                  {tr("Catatan / Keterangan Penugasan")}
                </label>
                <textarea
                  rows={2}
                  value={allocNotes}
                  onChange={(e) => setAllocNotes(e.target.value)}
                  placeholder={tr("Keterangan alokasi tandem, arahan Team Leader, dll...")}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                />
              </div>

              <div className="p-2.5 bg-[#FAF1F3] rounded-lg border border-[#EEE7E9] text-[11px] text-[#9B6672]">
                {tr("Agent akan aktif sebagai personil di tim tersebut mulai tanggal efektif dan langsung tercatat pada daftar presensi harian tim.")}
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#EEE7E9]">
                <button
                  type="button"
                  onClick={() => setAllocModalOpen(false)}
                  className="px-3.5 py-2 rounded-lg border border-[#EEE7E9] text-xs font-medium text-[#77727A] hover:bg-[#FAF1F3]"
                >
                  {tr("Batal")}
                </button>
                <button
                  type="submit"
                  disabled={allocLoading || !allocAgentId || !allocTeamId}
                  className="px-4 py-2 rounded-lg bg-[#EEC0C8] hover:bg-[#E39CA9] text-xs font-semibold text-[#9B6672] transition-colors flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  {allocLoading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>{tr("Memproses...")}</span>
                    </>
                  ) : (
                    <span>{tr("Konfirmasi Alokasi Tandem")}</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Create Team Modal */}
      {quickTeamModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl border border-[#EEE7E9] w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#EEE7E9] pb-3">
              <div>
                <h3 className="text-base font-bold text-[#25232A]">
                  {tr("Tambah Tim Operasional Baru")}
                </h3>
                <p className="text-xs text-[#77727A]">
                  {tr("Buat tim operasional dengan cepat untuk tujuan penugasan tandem ini.")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQuickTeamModalOpen(false)}
                className="text-[#77727A] hover:text-[#25232A] p-1 rounded-md"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {quickTeamError && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-[#C65D69] text-xs">
                {quickTeamError}
              </div>
            )}

            <form onSubmit={handleQuickCreateTeam} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#25232A] mb-1">
                  {tr("Nama Tim")}{" "}<span className="text-[#C65D69]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={quickTeamName}
                  onChange={(e) => setQuickTeamName(e.target.value)}
                  placeholder={tr("Contoh: Tim Inbound Alpha")}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#25232A] mb-1">
                    {tr("Kode Tim")}
                  </label>
                  <input
                    type="text"
                    value={quickTeamCode}
                    onChange={(e) => setQuickTeamCode(e.target.value)}
                    placeholder={tr("Contoh: ALPHA")}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] font-mono uppercase text-[#25232A]"
                  />
                  <span className="text-[10px] text-[#77727A]">{tr("Otomatis diisi jika kosong")}</span>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#25232A] mb-1">
                    {tr("Target Headcount (HC)")}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={quickTargetHC}
                    onChange={(e) => setQuickTargetHC(parseInt(e.target.value) || 0)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#25232A] mb-1">
                  {tr("Nama Team Leader (Opsional)")}
                </label>
                <input
                  type="text"
                  value={quickTeamLeader}
                  onChange={(e) => setQuickTeamLeader(e.target.value)}
                  placeholder={tr("Contoh: Supervisor Budi")}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#EEE7E9]">
                <button
                  type="button"
                  onClick={() => setQuickTeamModalOpen(false)}
                  className="px-3.5 py-2 rounded-lg border border-[#EEE7E9] text-xs font-medium text-[#77727A] hover:bg-[#FAF1F3]"
                >
                  {tr("Batal")}
                </button>
                <button
                  type="submit"
                  disabled={quickTeamLoading || !quickTeamName.trim()}
                  className="px-4 py-2 rounded-lg bg-[#EEC0C8] hover:bg-[#E39CA9] text-xs font-semibold text-[#9B6672] transition-colors flex items-center gap-1.5 disabled:opacity-50"
                >
                  {quickTeamLoading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>{tr("Menyimpan...")}</span>
                    </>
                  ) : (
                    <span>{tr("Simpan & Pilih Tim")}</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
