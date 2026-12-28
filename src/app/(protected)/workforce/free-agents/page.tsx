"use client";

import React, { useEffect, useState, useCallback, useMemo } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { StatusBadge } from "@/components/shared/StatusBadge";
import {
  cleanEmployeeId,
  compareEmployeeIdDesc,
  resolveTrainingOutcome,
  getEmployeeStatusOrderRank,
} from "@/lib/utils";
import {
  decodeHeadcountFromDescription,
  encodeHeadcountInDescription,
  isFreeAgentTeamRecord,
  isSpecialTeamRecord,
  resolveOrCreateFreeAgentTeamId,
} from "@/lib/team-headcount";
import {
  ExtendedAssignmentType,
  insertAssignmentsWithTypeFallback,
  stripAssignmentTypeTag,
} from "@/lib/assignment-type";
import {
  UserPlus,
  Search,
  Users,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
  ArrowRight,
  ListChecks,
  Building2,
  Plus,
  Trash2,
  Edit2,
  Check,
} from "lucide-react";
import { useLanguage } from "@/lib/i18n/context";

interface FreeAgentItem {
  agent_id: string;
  employee_id: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  history_id: string | null;
  batch_id: string;
  batch_code: string;
  batch_name: string;
  start_date: string | null;
  end_date: string | null;
  evaluation_date: string | null;
  final_result: string;
  final_score: number | null;
  active_training_assignment_id: string | null;
  active_training_assignment_start: string | null;
  is_allocated: boolean;
  allocated_team_label: string | null;
  allocated_team_leader: string | null;
  notes: string | null;
}

interface MasterCandidateItem {
  agent_id: string;
  employee_id: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  current_assignment_id: string | null;
  current_team_label: string | null;
  is_already_free_agent: boolean;
  is_in_training: boolean;
  history_id: string | null;
  batch_code: string;
  final_result: string | null;
  final_score: number | null;
}

interface OperationalTeamOption {
  id: string;
  team_code: string;
  team_name: string;
  app_name: string | null;
  team_leader_name: string | null;
  raw_description: string | null;
  target_hc: number;
  actual_hc: number;
  minus_hc: number;
}

export default function FreeAgentsPage() {
  const { tr } = useLanguage();
  const supabase = createClient();
  const [freeAgents, setFreeAgents] = useState<FreeAgentItem[]>([]);
  const [masterCandidates, setMasterCandidates] = useState<MasterCandidateItem[]>([]);
  const [teams, setTeams] = useState<OperationalTeamOption[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");

  // Multi-select mode
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedAgentIds, setSelectedAgentIds] = useState<string[]>([]);

  // Add from Master Data modal
  const [masterModalOpen, setMasterModalOpen] = useState(false);
  const [masterSearch, setMasterSearch] = useState("");
  const [masterQuickFilter, setMasterQuickFilter] = useState<"all" | "training" | "graduated">("all");
  const [pickedMasterIds, setPickedMasterIds] = useState<string[]>([]);
  const [masterStartDate, setMasterStartDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [masterNotes, setMasterNotes] = useState("");
  const [masterSaving, setMasterSaving] = useState(false);
  const [masterError, setMasterError] = useState<string | null>(null);
  const [removingAgentId, setRemovingAgentId] = useState<string | null>(null);

  // Allocate modal
  const [allocModalOpen, setAllocModalOpen] = useState(false);
  const [targetsToAlloc, setTargetsToAlloc] = useState<FreeAgentItem[]>([]);
  const [allocTeamId, setAllocTeamId] = useState("");
  const [allocStartDate, setAllocStartDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [allocType, setAllocType] = useState<ExtendedAssignmentType>("tandem");
  const [allocNotes, setAllocNotes] = useState("");
  const [updateActualHC, setUpdateActualHC] = useState(false);
  const [allocSaving, setAllocSaving] = useState(false);
  const [allocError, setAllocError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Inline edit note (alasan masuk Free Agent)
  const [editingNoteAgentId, setEditingNoteAgentId] = useState<string | null>(null);
  const [editingNoteText, setEditingNoteText] = useState("");
  const [savingNote, setSavingNote] = useState(false);

  const fetchFreeAgentsData = useCallback(async () => {
    setLoading(true);
    try {
      const [agentsRes, historiesRes, assignmentsRes, teamsRes] = await Promise.all([
        supabase
          .from("agents")
          .select("id, employee_id, full_name, phone, email, employment_status")
          .eq("employment_status", "active"),
        supabase
          .from("agent_training_history")
          .select(`
            id,
            agent_id,
            batch_id,
            start_date,
            end_date,
            evaluation_date,
            training_status,
            final_result,
            final_score,
            outcome_notes,
            training_batches (
              batch_code,
              batch_name
            )
          `)
          .order("created_at", { ascending: false }),
        supabase
          .from("agent_team_assignments")
          .select(`
            id,
            agent_id,
            team_id,
            start_date,
            created_at,
            assignment_status,
            notes,
            teams (
              id,
              team_code,
              team_name,
              team_leader_name
            )
          `)
          .order("created_at", { ascending: false }),
        supabase
          .from("teams")
          .select("id, team_code, team_name, team_leader_name, description, is_active")
          .eq("is_active", true)
          .order("team_name", { ascending: true }),
      ]);

      if (agentsRes.error) throw agentsRes.error;
      if (historiesRes.error) throw historiesRes.error;
      if (assignmentsRes.error) throw assignmentsRes.error;
      if (teamsRes.error) throw teamsRes.error;

      // Map active assignments per agent (ordered newest first; prefer FREE AGENT over TRAINING)
      // Also track agents who were in FREE AGENT and allocated to an operational team
      const activeAssignMap = new Map<string, any>();
      const freeAgentHistMap = new Map<string, any>();
      (assignmentsRes.data || []).forEach((asgn: any) => {
        if (
          asgn.teams &&
          isFreeAgentTeamRecord(asgn.teams) &&
          asgn.notes !== "Dikeluarkan dari daftar Free Agent" &&
          !freeAgentHistMap.has(asgn.agent_id)
        ) {
          freeAgentHistMap.set(asgn.agent_id, asgn);
        }

        if (asgn.assignment_status !== "active") return;
        const existing = activeAssignMap.get(asgn.agent_id);
        if (!existing) {
          activeAssignMap.set(asgn.agent_id, asgn);
          return;
        }
        const existingIsTraining = Boolean(
          existing.teams && isSpecialTeamRecord(existing.teams) && !isFreeAgentTeamRecord(existing.teams)
        );
        const currentIsFreeAgent = Boolean(
          asgn.teams && isFreeAgentTeamRecord(asgn.teams)
        );
        if (existingIsTraining && currentIsFreeAgent) {
          activeAssignMap.set(asgn.agent_id, asgn);
        }
      });

      // Map latest training history per agent (for display of batch / post-test score / graduation result)
      const latestHistoryMap = new Map<string, any>();
      (historiesRes.data || []).forEach((h: any) => {
        if (latestHistoryMap.has(h.agent_id)) return;
        const outcome = resolveTrainingOutcome(
          h.training_status,
          h.final_result,
          h.outcome_notes
        );
        latestHistoryMap.set(h.agent_id, {
          ...h,
          resolved_result: outcome.final_result,
        });
      });

      const list: FreeAgentItem[] = [];
      const candidates: MasterCandidateItem[] = [];

      (agentsRes.data || []).forEach((ag: any) => {
        const latestHist = latestHistoryMap.get(ag.id);
        const activeAsgn = activeAssignMap.get(ag.id);
        const asgnTeam = activeAsgn?.teams;
        const isFreeAgent = Boolean(asgnTeam && isFreeAgentTeamRecord(asgnTeam));

        let currentTeamLabel: string | null = null;
        if (asgnTeam) {
          if (isFreeAgent) {
            currentTeamLabel = "FREE AGENT";
          } else if (!isSpecialTeamRecord(asgnTeam)) {
            currentTeamLabel = `[${cleanEmployeeId(asgnTeam.team_code)}] ${asgnTeam.team_name}`;
          } else {
            currentTeamLabel = "TRAINING";
          }
        }

        candidates.push({
          agent_id: ag.id,
          employee_id: cleanEmployeeId(ag.employee_id),
          full_name: ag.full_name || "Unknown",
          phone: ag.phone || null,
          email: ag.email || null,
          current_assignment_id: activeAsgn ? activeAsgn.id : null,
          current_team_label: currentTeamLabel,
          is_already_free_agent: isFreeAgent,
          is_in_training: Boolean(asgnTeam && !isFreeAgent && isSpecialTeamRecord(asgnTeam)),
          history_id: latestHist ? latestHist.id : null,
          batch_code: latestHist?.training_batches?.batch_code || "-",
          final_result: latestHist ? latestHist.resolved_result : null,
          final_score:
            latestHist && latestHist.final_score !== null && latestHist.final_score !== undefined
              ? Number(latestHist.final_score)
              : null,
        });

        const freeAgentHist = freeAgentHistMap.get(ag.id);
        const isAllocatedFromFreeAgent = Boolean(
          !isFreeAgent &&
            freeAgentHist &&
            asgnTeam &&
            !isSpecialTeamRecord(asgnTeam)
        );

        // Show agents currently in FREE AGENT or allocated to an operational team from FREE AGENT
        if (!isFreeAgent && !isAllocatedFromFreeAgent) return;

        list.push({
          agent_id: ag.id,
          employee_id: cleanEmployeeId(ag.employee_id),
          full_name: ag.full_name || "Unknown",
          phone: ag.phone || null,
          email: ag.email || null,
          history_id: latestHist ? latestHist.id : null,
          batch_id: latestHist ? latestHist.batch_id : "",
          batch_code: latestHist?.training_batches?.batch_code || "-",
          batch_name: latestHist?.training_batches?.batch_name || "",
          start_date: latestHist ? latestHist.start_date : null,
          end_date: latestHist ? latestHist.end_date : null,
          evaluation_date: latestHist?.evaluation_date || null,
          final_result: latestHist ? latestHist.resolved_result : "free_agent",
          final_score:
            latestHist && latestHist.final_score !== null && latestHist.final_score !== undefined
              ? Number(latestHist.final_score)
              : null,
          active_training_assignment_id: isFreeAgent
            ? activeAsgn?.id || null
            : freeAgentHist?.id || null,
          active_training_assignment_start: activeAsgn ? activeAsgn.start_date : null,
          is_allocated: isAllocatedFromFreeAgent,
          allocated_team_label: isAllocatedFromFreeAgent
            ? `[${cleanEmployeeId(asgnTeam.team_code)}] ${asgnTeam.team_name}`
            : null,
          allocated_team_leader: isAllocatedFromFreeAgent
            ? asgnTeam.team_leader_name || null
            : null,
          notes:
            stripAssignmentTypeTag(
              isFreeAgent ? activeAsgn?.notes : freeAgentHist?.notes
            ) || null,
        });
      });

      list.sort((a, b) => {
        const rankDiff =
          getEmployeeStatusOrderRank({ final_result: a.final_result }) -
          getEmployeeStatusOrderRank({ final_result: b.final_result });
        if (rankDiff !== 0) return rankDiff;
        return compareEmployeeIdDesc(a.employee_id, a.full_name, b.employee_id, b.full_name);
      });
      candidates.sort((a, b) =>
        compareEmployeeIdDesc(a.employee_id, a.full_name, b.employee_id, b.full_name)
      );

      setFreeAgents(list);
      setMasterCandidates(candidates);
      const validIds = new Set(list.map((f) => f.agent_id));
      setSelectedAgentIds((prev) => prev.filter((id) => validIds.has(id)));

      const opTeams: OperationalTeamOption[] = (teamsRes.data || [])
        .filter((t: any) => !isSpecialTeamRecord(t))
        .map((t: any) => {
          const decoded = decodeHeadcountFromDescription(t.description);
          const target = decoded.targetHC !== null ? decoded.targetHC : 0;
          const actual = decoded.actualHC !== null ? decoded.actualHC : 0;
          return {
            id: t.id,
            team_code: cleanEmployeeId(t.team_code),
            team_name: t.team_name,
            app_name: decoded.appName || null,
            team_leader_name: t.team_leader_name || null,
            raw_description: decoded.cleanDescription,
            target_hc: target,
            actual_hc: actual,
            minus_hc: Math.max(target - actual, 0),
          };
        })
        .sort((a, b) => {
          if (b.minus_hc !== a.minus_hc) return b.minus_hc - a.minus_hc;
          return (a.app_name || a.team_name).localeCompare(
            b.app_name || b.team_name
          );
        });

      setTeams(opTeams);
    } catch (err) {
      console.error("Error fetching free agents:", err);
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    fetchFreeAgentsData();
  }, [fetchFreeAgentsData]);

  const filteredFreeAgents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return freeAgents.filter((f) => {
      if (!q) return true;
      return (
        f.full_name.toLowerCase().includes(q) ||
        (f.employee_id !== "-" && f.employee_id.toLowerCase().includes(q)) ||
        (f.phone && f.phone.toLowerCase().includes(q)) ||
        (f.email && f.email.toLowerCase().includes(q))
      );
    });
  }, [freeAgents, search]);

  const selectedIdSet = useMemo(() => new Set(selectedAgentIds), [selectedAgentIds]);
  const filteredAgentIds = useMemo(
    () => filteredFreeAgents.map((f) => f.agent_id),
    [filteredFreeAgents]
  );
  const allFilteredSelected =
    filteredAgentIds.length > 0 &&
    filteredAgentIds.every((id) => selectedIdSet.has(id));

  const selectedAgentsList = useMemo(
    () => freeAgents.filter((f) => selectedIdSet.has(f.agent_id)),
    [freeAgents, selectedIdSet]
  );

  const toggleAgentSelection = (agentId: string) => {
    setSelectedAgentIds((prev) =>
      prev.includes(agentId)
        ? prev.filter((id) => id !== agentId)
        : [...prev, agentId]
    );
  };

  const toggleAgentsBatch = (ids: string[]) => {
    if (ids.length === 0) return;
    setSelectedAgentIds((prev) => {
      const next = new Set(prev);
      const allSel = ids.every((id) => next.has(id));
      if (allSel) ids.forEach((id) => next.delete(id));
      else ids.forEach((id) => next.add(id));
      return Array.from(next);
    });
  };

  const openMasterModal = () => {
    setMasterSearch("");
    setMasterQuickFilter("all");
    setPickedMasterIds([]);
    setMasterStartDate(new Date().toISOString().split("T")[0]);
    setMasterNotes("");
    setMasterError(null);
    setMasterModalOpen(true);
  };

  const filteredMasterCandidates = useMemo(() => {
    const q = masterSearch.trim().toLowerCase();
    return masterCandidates.filter((c) => {
      if (masterQuickFilter === "training" && !c.is_in_training) return false;
      if (
        masterQuickFilter === "graduated" &&
        c.final_result !== "passed" &&
        c.final_result !== "tandem_recommended" &&
        c.final_result !== "tandem"
      ) {
        return false;
      }
      if (!q) return true;
      return (
        c.full_name.toLowerCase().includes(q) ||
        (c.employee_id !== "-" && c.employee_id.toLowerCase().includes(q)) ||
        (c.current_team_label && c.current_team_label.toLowerCase().includes(q)) ||
        (c.batch_code !== "-" && c.batch_code.toLowerCase().includes(q))
      );
    });
  }, [masterCandidates, masterSearch, masterQuickFilter]);

  const selectableMasterIds = useMemo(
    () =>
      filteredMasterCandidates
        .filter((c) => !c.is_already_free_agent)
        .map((c) => c.agent_id),
    [filteredMasterCandidates]
  );

  const handleAddFromMasterData = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pickedMasterIds.length === 0) {
      setMasterError("Pilih minimal satu agent dari Master Data.");
      return;
    }

    setMasterSaving(true);
    setMasterError(null);
    setSuccessMsg(null);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      const freeAgentTeamId = await resolveOrCreateFreeAgentTeamId(supabase);

      const pickedSet = new Set(pickedMasterIds);
      const pickedRows = masterCandidates.filter(
        (c) => pickedSet.has(c.agent_id) && !c.is_already_free_agent
      );

      // Close ALL existing active assignments on picked agents before placing into FREE AGENT
      const pickedAgentIds = pickedRows.map((c) => c.agent_id);
      if (pickedAgentIds.length > 0) {
        const { data: existingActives } = await supabase
          .from("agent_team_assignments")
          .select("id, start_date")
          .eq("assignment_status", "active")
          .in("agent_id", pickedAgentIds);

        for (const ex of existingActives || []) {
          const safeEndDate =
            ex.start_date && ex.start_date > masterStartDate
              ? ex.start_date
              : masterStartDate;
          const { error: closeErr } = await supabase
            .from("agent_team_assignments")
            .update({
              assignment_status: "ended",
              end_date: safeEndDate,
              notes: "Dipindahkan ke daftar Free Agent dari Master Data",
            })
            .eq("id", ex.id);

          if (closeErr) throw closeErr;
        }
      }

      const payloads = pickedRows.map((c) => ({
        agent_id: c.agent_id,
        team_id: freeAgentTeamId,
        source_training_history_id: c.history_id || null,
        start_date: masterStartDate,
        assignment_status: "active" as const,
        assignment_type: "reassignment" as const,
        notes: masterNotes.trim() || "Ditambahkan ke daftar Free Agent dari Master Data",
        created_by: user?.id || null,
      }));

      let { error: insErr } = await supabase
        .from("agent_team_assignments")
        .insert(payloads);

      if (insErr && insErr.message.includes("created_by")) {
        const retryRes = await supabase
          .from("agent_team_assignments")
          .insert(payloads.map((p) => ({ ...p, created_by: null })));
        insErr = retryRes.error;
      }

      if (insErr && insErr.message.includes("source_training_history_id")) {
        const retryRes = await supabase
          .from("agent_team_assignments")
          .insert(
            payloads.map((p) => ({
              ...p,
              source_training_history_id: null,
              created_by: null,
            }))
          );
        insErr = retryRes.error;
      }

      if (insErr) throw insErr;

      try {
        await supabase.from("activity_logs").insert(
          pickedRows.map((c) => ({
            actor_admin_id: user?.id || null,
            action: "ADD_FREE_AGENT",
            entity_type: "agent_team_assignments",
            entity_id: c.agent_id,
            new_values: {
              team_id: freeAgentTeamId,
              team_name: "FREE AGENT",
              start_date: masterStartDate,
            },
          }))
        );
      } catch {
        // ignore log errors
      }

      setMasterModalOpen(false);
      setPickedMasterIds([]);
      setSuccessMsg(`${pickedRows.length} agent berhasil ditambahkan ke daftar Free Agent.`);
      await fetchFreeAgentsData();
    } catch (err: any) {
      console.error("Add free agent error:", err);
      setMasterError(err?.message || "Gagal menambahkan Free Agent.");
    } finally {
      setMasterSaving(false);
    }
  };

  const handleStartEditNote = (agent: FreeAgentItem) => {
    setEditingNoteAgentId(agent.agent_id);
    setEditingNoteText(agent.notes && agent.notes !== "-" ? agent.notes : "");
  };

  const handleCancelEditNote = () => {
    setEditingNoteAgentId(null);
    setEditingNoteText("");
  };

  const handleSaveNote = async (agent: FreeAgentItem) => {
    if (!agent.active_training_assignment_id) return;
    setSavingNote(true);
    try {
      const trimmed = editingNoteText.trim();
      const nextNote = trimmed && trimmed !== "-" ? trimmed : null;
      const { error } = await supabase
        .from("agent_team_assignments")
        .update({ notes: nextNote })
        .eq("id", agent.active_training_assignment_id);

      if (error) throw error;

      setFreeAgents((prev) =>
        prev.map((item) =>
          item.agent_id === agent.agent_id ? { ...item, notes: nextNote } : item
        )
      );
      setEditingNoteAgentId(null);
      setEditingNoteText("");
    } catch (err) {
      console.error("Failed to update free agent note:", err);
    } finally {
      setSavingNote(false);
    }
  };

  const handleRemoveFromFreeAgent = async (targets: FreeAgentItem[]) => {
    const activeIds = targets
      .filter((t) => !t.is_allocated)
      .map((t) => t.active_training_assignment_id)
      .filter((id): id is string => !!id);
    const allocatedHistIds = targets
      .filter((t) => t.is_allocated)
      .map((t) => t.active_training_assignment_id)
      .filter((id): id is string => !!id);
    if (activeIds.length === 0 && allocatedHistIds.length === 0) return;

    setRemovingAgentId(targets.length === 1 ? targets[0].agent_id : "__bulk__");
    setSuccessMsg(null);
    try {
      const todayStr = new Date().toISOString().split("T")[0];
      if (activeIds.length > 0) {
        const { error } = await supabase
          .from("agent_team_assignments")
          .update({
            assignment_status: "ended",
            end_date: todayStr,
            notes: "Dikeluarkan dari daftar Free Agent",
          })
          .in("id", activeIds);
        if (error) throw error;
      }
      if (allocatedHistIds.length > 0) {
        const { error } = await supabase
          .from("agent_team_assignments")
          .update({
            notes: "Dikeluarkan dari daftar Free Agent",
          })
          .in("id", allocatedHistIds);
        if (error) throw error;
      }

      setSelectionMode(false);
      setSelectedAgentIds([]);
      setSuccessMsg(
        targets.length === 1
          ? `${targets[0].full_name} dikeluarkan dari daftar Free Agent.`
          : `${targets.length} agent dikeluarkan dari daftar Free Agent.`
      );
      await fetchFreeAgentsData();
    } catch (err: any) {
      console.error("Remove free agent error:", err);
    } finally {
      setRemovingAgentId(null);
    }
  };

  const openAllocateModal = (targets: FreeAgentItem[]) => {
    if (targets.length === 0) return;
    setTargetsToAlloc(targets);
    setAllocTeamId(teams[0]?.id || "");
    setAllocStartDate(new Date().toISOString().split("T")[0]);
    setAllocType("tandem");
    setAllocNotes("");
    setUpdateActualHC(false);
    setAllocError(null);
    setAllocModalOpen(true);
  };

  const handleCommitAllocate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (targetsToAlloc.length === 0 || !allocTeamId || !allocStartDate) {
      setAllocError("Pilih tim operasional target dan tanggal mulai penugasan.");
      return;
    }

    setAllocSaving(true);
    setAllocError(null);
    setSuccessMsg(null);

    try {
      const { data: { user } } = await supabase.auth.getUser();

      // Close ALL existing active assignments on these agents first
      const allocAgentIds = targetsToAlloc.map((t) => t.agent_id);
      if (allocAgentIds.length > 0) {
        const { data: existingActives } = await supabase
          .from("agent_team_assignments")
          .select("id, start_date")
          .eq("assignment_status", "active")
          .in("agent_id", allocAgentIds);

        for (const ex of existingActives || []) {
          const safeEndDate =
            ex.start_date && ex.start_date > allocStartDate
              ? ex.start_date
              : allocStartDate;
          const { error: closeErr } = await supabase
            .from("agent_team_assignments")
            .update({
              assignment_status: "ended",
              end_date: safeEndDate,
            })
            .eq("id", ex.id);

          if (closeErr) throw closeErr;
        }
      }

      const payloads = targetsToAlloc.map((t) => ({
        agent_id: t.agent_id,
        team_id: allocTeamId,
        source_training_history_id: t.history_id || null,
        start_date: allocStartDate,
        assignment_status: "active" as const,
        notes: allocNotes.trim() || "Dialokasikan dari daftar Free Agent",
        created_by: user?.id || null,
      }));

      const { error: insErr } = await insertAssignmentsWithTypeFallback(
        supabase,
        payloads,
        allocType
      );

      if (insErr) throw insErr;

      // Optionally update team actual_hc in description
      const chosenTeam = teams.find((t) => t.id === allocTeamId);
      if (updateActualHC && chosenTeam) {
        const nextActual = chosenTeam.actual_hc + targetsToAlloc.length;
        const encodedDesc = encodeHeadcountInDescription(
          chosenTeam.raw_description,
          chosenTeam.target_hc,
          nextActual,
          chosenTeam.app_name || chosenTeam.team_name
        );
        await supabase
          .from("teams")
          .update({ description: encodedDesc })
          .eq("id", chosenTeam.id);
      }

      try {
        await supabase.from("activity_logs").insert(
          targetsToAlloc.map((t) => ({
            actor_admin_id: user?.id || null,
            action: "ALLOCATE_FREE_AGENT",
            entity_type: "agent_team_assignments",
            entity_id: t.agent_id,
            new_values: {
              team_id: allocTeamId,
              start_date: allocStartDate,
              assignment_type: allocType,
            },
          }))
        );
      } catch {
        // ignore log errors
      }

      setAllocModalOpen(false);
      setSelectionMode(false);
      setSelectedAgentIds([]);
      setSuccessMsg(
        `${targetsToAlloc.length} Free Agent berhasil dialokasikan ke ${
          chosenTeam?.app_name || chosenTeam?.team_name || "tim operasional"
        }.`
      );
      await fetchFreeAgentsData();
    } catch (err: any) {
      console.error("Allocate free agent error:", err);
      setAllocError(err?.message || "Gagal mengalokasikan agent.");
    } finally {
      setAllocSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#25232A]">{tr("Free Agent")}</h2>
          <p className="text-xs text-[#77727A]">
            {tr("Daftar Free Agent yang diisi manual dari Master Data Agent dan siap dialokasikan ke tim operasional.")}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Link
            href="/workforce/assignments"
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#EEE7E9] bg-white hover:bg-[#FAF1F3] text-xs font-semibold text-[#25232A] transition-colors shadow-xs"
          >
            <Building2 className="w-3.5 h-3.5 text-[#9B6672]" />
            <span>{tr("Lihat Penugasan Tandem")}</span>
          </Link>
          <button
            type="button"
            onClick={openMasterModal}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#EEC0C8] hover:bg-[#E39CA9] text-xs font-semibold text-[#9B6672] transition-colors shadow-xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{tr("Tambah dari Master Data")}</span>
          </button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 gap-3">
        <div className="p-4 bg-white rounded-xl border border-[#EEE7E9] shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] text-[#77727A] font-semibold block mb-1">
              {tr("Total Free Agent")}
            </span>
            <div className="text-2xl font-bold font-tnum text-[#9B6672]">
              {freeAgents.length}
            </div>
            <span className="text-[10px] text-[#77727A] block mt-0.5">
              {tr("Siap ditempatkan ke tim")}
            </span>
          </div>
          <div className="p-2.5 rounded-lg bg-pink-50 text-[#9B6672]">
            <Users className="w-5 h-5" />
          </div>
        </div>
      </div>

      {successMsg && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-[#238568] text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="bg-white p-3 rounded-xl border border-[#EEE7E9] shadow-xs flex flex-col lg:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#77727A] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tr("Cari Employee ID atau nama agent...")}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
          />
        </div>
        <div className="flex items-center gap-2 flex-wrap">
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
            {selectionMode ? (
              <>
                <X className="w-3.5 h-3.5" />
                <span>{tr("Batal Pilih")}</span>
              </>
            ) : (
              <>
                <ListChecks className="w-3.5 h-3.5" />
                <span>{tr("Pilih Beberapa")}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Bulk Action Bar */}
      {(selectionMode || selectedAgentIds.length > 0) && (
        <div className="bg-[#FAF1F3] px-4 py-2.5 rounded-xl border border-[#EEC0C8] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 text-xs">
            <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-full bg-[#9B6672] text-white font-bold font-tnum">
              {selectedAgentIds.length}
            </span>
            <span className="font-semibold text-[#25232A]">
              {selectedAgentIds.length > 0
                ? tr("free agent dipilih untuk dialokasikan")
                : tr("Mode pilih aktif — centang agent yang ingin dialokasikan")}
            </span>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {!allFilteredSelected && filteredAgentIds.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  setSelectedAgentIds((prev) =>
                    Array.from(new Set([...prev, ...filteredAgentIds]))
                  )
                }
                className="px-3 py-1.5 rounded-lg bg-white border border-[#EEE7E9] hover:border-[#EEC0C8] text-xs font-semibold text-[#9B6672] transition-colors cursor-pointer"
              >
                {tr("Pilih Semua (")}{filteredAgentIds.length})
              </button>
            )}
            {selectedAgentIds.length > 0 && (
              <button
                type="button"
                onClick={() => setSelectedAgentIds([])}
                className="px-3 py-1.5 rounded-lg bg-white border border-[#EEE7E9] hover:bg-gray-50 text-xs font-medium text-[#77727A] transition-colors cursor-pointer"
              >
                {tr("Kosongkan Pilihan")}
              </button>
            )}
            <button
              type="button"
              disabled={selectedAgentIds.length === 0 || removingAgentId === "__bulk__"}
              onClick={() => handleRemoveFromFreeAgent(selectedAgentsList)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-rose-200 hover:bg-rose-50 disabled:opacity-50 disabled:cursor-not-allowed text-xs font-semibold text-[#C65D69] transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{tr("Keluarkan (")}{selectedAgentIds.length})</span>
            </button>
            <button
              type="button"
              disabled={selectedAgentIds.length === 0 || teams.length === 0}
              onClick={() => openAllocateModal(selectedAgentsList)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#EEC0C8] hover:bg-[#E39CA9] disabled:opacity-50 disabled:cursor-not-allowed text-xs font-semibold text-[#9B6672] transition-colors shadow-xs cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>{tr("Alokasikan Terpilih (")}{selectedAgentIds.length})</span>
            </button>
          </div>
        </div>
      )}

      {/* Free Agents Table */}
      <div className="bg-white rounded-xl border border-[#EEE7E9] shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF1F3] border-b border-[#EEE7E9] text-[#77727A] uppercase text-[10px] font-semibold tracking-wider">
              <tr>
                {selectionMode && (
                  <th className="py-3 pl-4 pr-2 w-10">
                    <input
                      type="checkbox"
                      checked={allFilteredSelected}
                      disabled={filteredAgentIds.length === 0}
                      onChange={() => toggleAgentsBatch(filteredAgentIds)}
                      aria-label={tr("Pilih semua free agent")}
                      className="w-4 h-4 rounded border-[#EEE7E9] accent-[#9B6672] cursor-pointer align-middle disabled:opacity-50"
                    />
                  </th>
                )}
                <th className="py-3 px-4">{tr("Employee ID & Nama")}</th>
                <th className="py-3 px-4">{tr("Kontak")}</th>
                <th className="py-3 px-4">{tr("Status Penempatan")}</th>
                <th className="py-3 px-4 text-center">{tr("Catatan / Alasan")}</th>
                <th className="py-3 px-4 text-right">{tr("Aksi")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEE7E9] text-[#25232A]">
              {loading ? (
                <tr>
                  <td
                    colSpan={selectionMode ? 6 : 5}
                    className="py-8 text-center text-[#77727A]"
                  >
                    {tr("Memuat daftar Free Agent...")}
                  </td>
                </tr>
              ) : filteredFreeAgents.length === 0 ? (
                <tr>
                  <td
                    colSpan={selectionMode ? 6 : 5}
                    className="py-10 text-center text-[#77727A]"
                  >
                    {freeAgents.length === 0
                      ? tr("Belum ada data Free Agent. Klik \"Tambah dari Master Data\" atau pilih tim FREE AGENT pada Master Data Agent.")
                      : tr("Tidak ada Free Agent yang sesuai dengan filter pencarian.")}
                  </td>
                </tr>
              ) : (
                filteredFreeAgents.map((agent) => {
                  const isSelected = selectedIdSet.has(agent.agent_id);
                  return (
                    <tr
                      key={agent.agent_id}
                      className={`transition-colors ${
                        isSelected ? "bg-[#FAF1F3]/80" : "hover:bg-[#FAF1F3]/40"
                      }`}
                    >
                      {selectionMode && (
                        <td className="py-3 pl-4 pr-2 w-10">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleAgentSelection(agent.agent_id)}
                            aria-label={`Pilih ${agent.full_name}`}
                            className="w-4 h-4 rounded border-[#EEE7E9] accent-[#9B6672] cursor-pointer align-middle"
                          />
                        </td>
                      )}
                      <td className="py-3 px-4">
                        <Link
                          href={`/training/agents/${agent.agent_id}`}
                          className="font-semibold text-[#25232A] hover:text-[#9B6672]"
                        >
                          {agent.full_name}
                        </Link>
                        <div className="text-[10px] text-[#77727A] font-mono">
                          {agent.employee_id}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-[#77727A]">
                        <div>{agent.phone || "-"}</div>
                        <div className="text-[10px]">{agent.email || ""}</div>
                      </td>
                      <td className="py-3 px-4">
                        {agent.is_allocated ? (
                          <div className="space-y-0.5">
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-[#238568] border border-emerald-200">
                              {tr("Dialokasikan:")} {agent.allocated_team_label}
                            </span>
                            {agent.allocated_team_leader && (
                              <div className="text-[10px] text-[#77727A]">
                                {agent.allocated_team_leader}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-purple-50 text-purple-700 border border-purple-200">
                            {tr("FREE AGENT (Siap Alokasi)")}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-[#77727A] min-w-[260px] align-middle text-center">
                        {editingNoteAgentId === agent.agent_id ? (
                          <div className="flex items-center justify-center gap-1.5">
                            <textarea
                              rows={2}
                              value={editingNoteText}
                              onChange={(e) => setEditingNoteText(e.target.value)}
                              placeholder={tr("Alasan masuk Free Agent...")}
                              disabled={savingNote}
                              className="w-full min-w-[220px] px-2.5 py-1.5 rounded-md border border-[#EEE7E9] text-xs text-[#25232A] focus:outline-none focus:ring-2 focus:ring-[#EEC0C8] resize-y"
                              onKeyDown={(e) => {
                                if (e.key === "Enter" && !e.shiftKey) {
                                  e.preventDefault();
                                  handleSaveNote(agent);
                                } else if (e.key === "Escape") {
                                  handleCancelEditNote();
                                }
                              }}
                              autoFocus
                            />
                            <button
                              type="button"
                              onClick={() => handleSaveNote(agent)}
                              disabled={savingNote}
                              title={tr("Simpan")}
                              className="p-1.5 rounded-md bg-[#EEC0C8] hover:bg-[#E39CA9] text-[#9B6672] transition-colors disabled:opacity-60 cursor-pointer shrink-0"
                            >
                              {savingNote ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Check className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={handleCancelEditNote}
                              disabled={savingNote}
                              title={tr("Batal")}
                              className="p-1.5 rounded-md border border-[#EEE7E9] hover:bg-[#FAF1F3] text-[#77727A] transition-colors disabled:opacity-60 cursor-pointer shrink-0"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center justify-center gap-2">
                            <span className="whitespace-normal break-words leading-relaxed text-center">
                              {agent.notes || "-"}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleStartEditNote(agent)}
                              title={tr("Edit Catatan")}
                              className="p-1 rounded-md text-[#77727A] hover:text-[#9B6672] hover:bg-[#FAF1F3] transition-colors shrink-0 cursor-pointer"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={removingAgentId === agent.agent_id}
                            onClick={() => handleRemoveFromFreeAgent([agent])}
                            title={tr("Keluarkan dari daftar Free Agent")}
                            className="p-1.5 rounded-md text-[#77727A] hover:text-[#C65D69] hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-colors cursor-pointer disabled:opacity-50"
                          >
                            {removingAgentId === agent.agent_id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            disabled={teams.length === 0}
                            onClick={() => openAllocateModal([agent])}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-[#EEC0C8] hover:bg-[#E39CA9] text-[#9B6672] font-semibold text-[11px] transition-colors shadow-2xs cursor-pointer disabled:opacity-50"
                          >
                            <span>{tr("Alokasikan ke Tim")}</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Tambah Free Agent dari Master Data Agent */}
      {masterModalOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg border border-[#EEE7E9] w-full max-w-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#EEE7E9] pb-3">
              <div>
                <h3 className="text-base font-bold text-[#25232A] flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#9B6672]" />
                  <span>{tr("Tambah Free Agent dari Master Data Agent")}</span>
                </h3>
                <p className="text-xs text-[#77727A]">
                  {tr("Pilih agent dari Master Data untuk dimasukkan ke daftar Free Agent (tim agent akan diperbarui ke FREE AGENT).")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMasterModalOpen(false)}
                className="text-[#77727A] hover:text-[#25232A] p-1 rounded-md cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {masterError && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-[#C65D69] text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{masterError}</span>
              </div>
            )}

            <form onSubmit={handleAddFromMasterData} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#25232A] mb-1">
                    {tr("Tanggal Efektif Free Agent")}{" "}<span className="text-[#C65D69]">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={masterStartDate}
                    onChange={(e) => setMasterStartDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#25232A] mb-1">
                    {tr("Catatan (Opsional)")}
                  </label>
                  <input
                    type="text"
                    value={masterNotes}
                    onChange={(e) => setMasterNotes(e.target.value)}
                    placeholder={tr("Contoh: Lulus Batch 115, siap dialokasikan...")}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-[#25232A]">
                    {tr("Pilih Agent (")}{pickedMasterIds.length} {tr("dipilih)")}
                  </label>
                  <div className="flex items-center gap-2 text-[11px] flex-wrap">
                    <select
                      value={masterQuickFilter}
                      onChange={(e) => setMasterQuickFilter(e.target.value as any)}
                      className="text-[11px] px-2 py-1 rounded-md border border-[#EEE7E9] bg-white text-[#25232A] focus:outline-none focus:border-[#EEC0C8]"
                    >
                      <option value="all">{tr("Semua Master Data")}</option>
                      <option value="graduated">{tr("Lulus / Tandem")}</option>
                      <option value="training">{tr("Sedang di Tim TRAINING")}</option>
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        setPickedMasterIds((prev) =>
                          Array.from(new Set([...prev, ...selectableMasterIds]))
                        )
                      }
                      className="text-[#9B6672] font-semibold hover:underline cursor-pointer"
                    >
                      {tr("Pilih Semua (")}{selectableMasterIds.length})
                    </button>
                    <span className="text-gray-300">|</span>
                    <button
                      type="button"
                      onClick={() => setPickedMasterIds([])}
                      className="text-[#77727A] hover:underline cursor-pointer"
                    >
                      {tr("Kosongkan")}
                    </button>
                  </div>
                </div>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#77727A] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={masterSearch}
                    onChange={(e) => setMasterSearch(e.target.value)}
                    placeholder={tr("Cari nama agent, Employee ID, batch, atau tim saat ini...")}
                    className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8]"
                  />
                </div>

                <div className="max-h-64 overflow-y-auto border border-[#EEE7E9] rounded-lg divide-y divide-[#EEE7E9]">
                  {filteredMasterCandidates.length === 0 ? (
                    <div className="p-4 text-center text-xs text-[#77727A]">
                      {tr("Tidak ada agent ditemukan di Master Data.")}
                    </div>
                  ) : (
                    filteredMasterCandidates.map((cand) => {
                      const checked = pickedMasterIds.includes(cand.agent_id);
                      return (
                        <label
                          key={cand.agent_id}
                          className={`flex items-center justify-between gap-3 px-3 py-2 text-xs transition-colors ${
                            cand.is_already_free_agent
                              ? "bg-gray-50/70 opacity-65 cursor-not-allowed"
                              : checked
                              ? "bg-[#FAF1F3]/80 cursor-pointer"
                              : "hover:bg-[#FAF1F3]/30 cursor-pointer"
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <input
                              type="checkbox"
                              disabled={cand.is_already_free_agent}
                              checked={checked}
                              onChange={() =>
                                setPickedMasterIds((prev) =>
                                  prev.includes(cand.agent_id)
                                    ? prev.filter((id) => id !== cand.agent_id)
                                    : [...prev, cand.agent_id]
                                )
                              }
                              className="w-4 h-4 rounded border-[#EEE7E9] accent-[#9B6672] cursor-pointer shrink-0 disabled:cursor-not-allowed"
                            />
                            <div className="min-w-0">
                              <div className="font-semibold text-[#25232A] truncate">
                                {cand.full_name}
                              </div>
                              <div className="text-[10px] text-[#77727A] font-mono flex items-center gap-2">
                                <span>{cand.employee_id}</span>
                                {cand.batch_code !== "-" && (
                                  <span className="font-sans text-[#9B6672]">
                                    • {cand.batch_code}
                                    {cand.final_score !== null ? ` (${cand.final_score})` : ""}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 text-[10px] shrink-0">
                            {cand.final_result && (
                              <StatusBadge status={cand.final_result} />
                            )}
                            {cand.is_already_free_agent ? (
                              <span className="px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200 font-semibold">
                                {tr("Sudah Free Agent")}
                              </span>
                            ) : cand.current_team_label ? (
                              <span className="px-2 py-0.5 rounded-md bg-gray-100 text-[#77727A] border border-gray-200 font-medium">
                                {cand.current_team_label}
                              </span>
                            ) : (
                              <span className="text-[#77727A] italic">{tr("Belum Bertim")}</span>
                            )}
                          </div>
                        </label>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#EEE7E9]">
                <button
                  type="button"
                  onClick={() => setMasterModalOpen(false)}
                  className="px-3.5 py-2 rounded-lg border border-[#EEE7E9] text-xs font-medium text-[#77727A] hover:bg-[#FAF1F3] cursor-pointer"
                >
                  {tr("Batal")}
                </button>
                <button
                  type="submit"
                  disabled={masterSaving || pickedMasterIds.length === 0}
                  className="px-4 py-2 rounded-lg bg-[#EEC0C8] hover:bg-[#E39CA9] text-xs font-semibold text-[#9B6672] transition-colors flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  {masterSaving ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>{tr("Menyimpan...")}</span>
                    </>
                  ) : (
                    <span>{tr("Tambahkan (")}{pickedMasterIds.length} {tr("Agent)")}</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Alokasi Free Agent ke Tim Operasional */}
      {allocModalOpen && targetsToAlloc.length > 0 && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg border border-[#EEE7E9] w-full max-w-lg p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#EEE7E9] pb-3">
              <div>
                <h3 className="text-base font-bold text-[#25232A]">
                  {tr("Alokasikan Free Agent ke Tim Operasional")}
                </h3>
                <p className="text-xs text-[#77727A]">
                  {targetsToAlloc.length === 1
                    ? `Tempatkan ${targetsToAlloc[0].full_name} ke tim operasional.`
                    : `Tempatkan ${targetsToAlloc.length} free agent sekaligus ke tim operasional.`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAllocModalOpen(false)}
                className="text-[#77727A] hover:text-[#25232A] p-1 rounded-md cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {allocError && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-[#C65D69] text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{allocError}</span>
              </div>
            )}

            <form onSubmit={handleCommitAllocate} className="space-y-4">
              {targetsToAlloc.length > 1 && (
                <div className="max-h-32 overflow-y-auto border border-[#EEE7E9] rounded-lg divide-y divide-[#EEE7E9] bg-[#FAF1F3]/30">
                  {targetsToAlloc.map((t) => (
                    <div
                      key={t.agent_id}
                      className="px-3 py-1.5 flex items-center justify-between text-xs"
                    >
                      <span className="font-semibold text-[#25232A]">
                        {t.full_name}
                      </span>
                      <span className="font-mono text-[10px] text-[#77727A]">
                        {t.employee_id}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
                  {tr("Tim Operasional Target")}{" "}<span className="text-[#C65D69]">*</span>
                </label>
                <select
                  required
                  value={allocTeamId}
                  onChange={(e) => setAllocTeamId(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                >
                  <option value="">{tr("-- Pilih Tim Operasional --")}</option>
                  {teams.map((t) => {
                    const labelName = t.app_name || t.team_name;
                    const tlLabel = t.team_leader_name
                      ? ` — ${t.team_leader_name}`
                      : "";
                    const hcLabel =
                      t.minus_hc > 0
                        ? ` [Kurang ${t.minus_hc} HC]`
                        : t.target_hc > 0
                        ? " [Optimal]"
                        : "";
                    return (
                      <option key={t.id} value={t.id}>
                        {labelName}
                        {tlLabel}
                        {hcLabel}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
                    {tr("Tanggal Mulai")}{" "}<span className="text-[#C65D69]">*</span>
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
                    <option value="tandem">{tr("Tandem (Lulusan Pelatihan)")}</option>
                    <option value="backup_bayangan">{tr("Backup Bayangan")}</option>
                    <option value="reassignment">{tr("Penugasan Ulang")}</option>
                    <option value="transfer">{tr("Mutasi Tim")}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
                  {tr("Catatan (Opsional)")}
                </label>
                <textarea
                  rows={2}
                  value={allocNotes}
                  onChange={(e) => setAllocNotes(e.target.value)}
                  placeholder={tr("Keterangan penempatan...")}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-[#25232A] bg-[#FAF1F3]/60 p-2.5 rounded-lg border border-[#EEE7E9] cursor-pointer">
                <input
                  type="checkbox"
                  checked={updateActualHC}
                  onChange={(e) => setUpdateActualHC(e.target.checked)}
                  className="w-4 h-4 rounded border-[#EEC0C8] accent-[#9B6672] cursor-pointer"
                />
                <span>
                  {tr("Tambahkan otomatis +")}{targetsToAlloc.length} {tr("ke")}{" "}
                  <strong>{tr("Actual HC")}</strong> {tr("tim di Tim & Manpower")}
                </span>
              </label>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#EEE7E9]">
                <button
                  type="button"
                  onClick={() => setAllocModalOpen(false)}
                  className="px-3.5 py-2 rounded-lg border border-[#EEE7E9] text-xs font-medium text-[#77727A] hover:bg-[#FAF1F3] cursor-pointer"
                >
                  {tr("Batal")}
                </button>
                <button
                  type="submit"
                  disabled={allocSaving || !allocTeamId}
                  className="px-4 py-2 rounded-lg bg-[#EEC0C8] hover:bg-[#E39CA9] text-xs font-semibold text-[#9B6672] transition-colors flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  {allocSaving ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>{tr("Menyimpan...")}</span>
                    </>
                  ) : (
                    <span>
                      {tr("Konfirmasi Alokasi (")}{targetsToAlloc.length} {tr("Agent)")}
                    </span>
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
