"use client";

import React, { useEffect, useState, useCallback, useRef, useMemo } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { cleanEmployeeId, compareEmployeeIdDesc, resolveTrainingOutcome, calculateTrainingEndDate, getEmployeeStatusOrderRank } from "@/lib/utils";
import {
  TRAINING_TEAM_VIRTUAL_ID,
  FREE_AGENT_TEAM_VIRTUAL_ID,
  TELEMARKETING_TEAM_VIRTUAL_ID,
  getSpecialTeamLabel,
  isFreeAgentTeamRecord,
  isTelemarketingTeamRecord,
  isTrainingTeamRecord,
  isVirtualTeamId,
  resolveVirtualTeamId,
} from "@/lib/team-headcount";
import { stripEvaluationTags, preserveEvaluationTags } from "@/lib/evaluations";
import { StatusBadge } from "@/components/shared/StatusBadge";
import {
  Users,
  Search,
  Filter,
  Plus,
  FileSpreadsheet,
  Download,
  Upload,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Loader2,
  Check,
  X,
  Edit2,
  Trash2,
  ListChecks,
} from "lucide-react";
import * as XLSX from "xlsx";
import { useLanguage } from "@/lib/i18n/context";

interface Agent {
  id: string;
  employee_id: string | null;
  full_name: string;
  phone: string | null;
  email: string | null;
  employment_status: "active" | "inactive" | "resigned" | "repeat_batch";
  notes: string | null;
  created_at: string;
  current_team?: string | null;
  current_team_id?: string | null;
  training_status?: string | null;
  final_result?: string | null;
  training_end_date?: string | null;
}

interface ParsedRow {
  rowNumber: number;
  employee_id: string;
  full_name: string;
  phone?: string;
  email?: string;
  start_date: string;
  notes?: string;
  isValid: boolean;
  error?: string;
}

export default function AgentsMasterPage() {
  const { tr } = useLanguage();
  const supabase = createClient();
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Create agent modal
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [formEmployeeId, setFormEmployeeId] = useState("-");
  const [formFullName, setFormFullName] = useState("");
  const [formPhone, setFormPhone] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formNotes, setFormNotes] = useState("");
  const [formTeamId, setFormTeamId] = useState("");
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Edit agent modal
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingAgent, setEditingAgent] = useState<Agent | null>(null);
  const [editEmployeeId, setEditEmployeeId] = useState("");
  const [editFullName, setEditFullName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editStatus, setEditStatus] = useState<"active" | "inactive" | "resigned" | "repeat_batch">("active");
  const [editNotes, setEditNotes] = useState("");
  const [editTeamId, setEditTeamId] = useState("");
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Teams list for assignment
  const [availableTeams, setAvailableTeams] = useState<
    { id: string; team_code: string; team_name: string }[]
  >([]);

  // Multi-select & Delete agent modal (single & bulk)
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedAgentIds, setSelectedAgentIds] = useState<string[]>([]);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [agentsToDelete, setAgentsToDelete] = useState<Agent[]>([]);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Bulk Excel import state
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [batches, setBatches] = useState<{ id: string; batch_code: string; batch_name: string }[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState("");
  const [parsedRows, setParsedRows] = useState<ParsedRow[]>([]);
  const [importing, setImporting] = useState(false);
  const [importSummary, setImportSummary] = useState<{
    total: number;
    success: number;
    failed: number;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadTeams = useCallback(async () => {
    const { data } = await supabase
      .from("teams")
      .select("id, team_code, team_name, is_active")
      .order("team_name", { ascending: true });

    const regularTeams: { id: string; team_code: string; team_name: string }[] = [];
    let trainingOption: { id: string; team_code: string; team_name: string } | null = null;
    let freeAgentOption: { id: string; team_code: string; team_name: string } | null = null;
    let telemarketingOption: { id: string; team_code: string; team_name: string } | null = null;

    (data || []).forEach((t: any) => {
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
  }, [supabase]);

  useEffect(() => {
    loadTeams();
  }, [loadTeams]);

  const fetchAgents = useCallback(async () => {
    setLoading(true);
    try {
      let query = supabase
        .from("agents")
        .select(`
          *,
          agent_team_assignments!left (
            team_id,
            assignment_status,
            teams ( id, team_code, team_name )
          ),
          agent_training_history!left (
            training_status,
            final_result,
            outcome_notes,
            end_date,
            batch_id,
            training_batches ( batch_code )
          )
        `)
        .order("created_at", { ascending: false });

      if (statusFilter !== "all") {
        query = query.eq("employment_status", statusFilter);
      }

      const { data, error } = await query;
      if (error) throw error;

      if (data) {
        const mapped = data.map((a: any) => {
          const activeAssignment = a.agent_team_assignments?.find(
            (ata: any) => ata.assignment_status === "active"
          );
          const specialLabel = activeAssignment?.teams
            ? getSpecialTeamLabel(activeAssignment.teams)
            : null;
          const currentTeamName = activeAssignment?.teams?.team_name
            ? specialLabel ||
              `[${cleanEmployeeId(activeAssignment.teams.team_code)}] ${activeAssignment.teams.team_name}`
            : null;
          const latestTraining = a.agent_training_history?.[0];
          const outcome = latestTraining
            ? resolveTrainingOutcome(latestTraining.training_status, latestTraining.final_result, latestTraining.outcome_notes)
            : null;

          return {
            ...a,
            current_team: currentTeamName,
            current_team_id: activeAssignment?.team_id || null,
            training_status: outcome?.training_status || null,
            final_result: outcome?.final_result || null,
            training_end_date: latestTraining?.end_date || null,
          };
        });
        setAgents(mapped);
        const validIds = new Set(mapped.map((a: Agent) => a.id));
        setSelectedAgentIds((prev) => prev.filter((id) => validIds.has(id)));
      }
    } catch (err) {
      console.error("Error fetching agents:", err);
    } finally {
      setLoading(false);
    }
  }, [supabase, statusFilter]);

  useEffect(() => {
    fetchAgents();
  }, [fetchAgents]);

  // Load batches for import modal
  const loadBatches = async () => {
    const { data } = await supabase
      .from("training_batches")
      .select("id, batch_code, batch_name")
      .in("status", ["upcoming", "ongoing"])
      .order("start_date", { ascending: false });
    setBatches(data || []);
    if (data && data.length > 0 && !selectedBatchId) {
      setSelectedBatchId(data[0].id);
    }
  };

  const openImportModal = () => {
    setImportModalOpen(true);
    setParsedRows([]);
    setImportSummary(null);
    loadBatches();
  };

  const handleCreateAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormLoading(true);
    setFormError(null);

    try {
      const { data: { user } } = await supabase.auth.getUser();

      const enteredId = formEmployeeId.trim();
      const finalEmpId: string = (!enteredId || enteredId === "-") ? "-" : enteredId.toUpperCase();

      let { data: newAgent, error } = await supabase
        .from("agents")
        .insert({
          employee_id: finalEmpId,
          full_name: formFullName.trim(),
          phone: formPhone.trim() || null,
          email: formEmail.trim() || null,
          notes: formNotes.trim() || null,
          employment_status: "active",
        })
        .select("id, employee_id, full_name")
        .single();

      // If database has strict unique constraint on employee_id, retry with invisible zero-width padding
      if (error && error.message.includes("unique")) {
        let saved = false;
        for (let i = 1; i <= 20; i++) {
          const paddedId = finalEmpId + "\u200B".repeat(i);
          const retryRes = await supabase
            .from("agents")
            .insert({
              employee_id: paddedId,
              full_name: formFullName.trim(),
              phone: formPhone.trim() || null,
              email: formEmail.trim() || null,
              notes: formNotes.trim() || null,
              employment_status: "active",
            })
            .select("id, employee_id, full_name")
            .single();

          if (!retryRes.error) {
            newAgent = retryRes.data;
            error = null;
            saved = true;
            break;
          }
        }

        if (!saved && finalEmpId === "-") {
          const nullRes = await supabase
            .from("agents")
            .insert({
              employee_id: null,
              full_name: formFullName.trim(),
              phone: formPhone.trim() || null,
              email: formEmail.trim() || null,
              notes: formNotes.trim() || null,
              employment_status: "active",
            })
            .select("id, employee_id, full_name")
            .single();

          if (!nullRes.error) {
            newAgent = nullRes.data;
            error = null;
            saved = true;
          }
        }
      }

      if (error) {
        setFormError(error.message);
        setFormLoading(false);
        return;
      }

      if (newAgent) {
        await supabase.from("activity_logs").insert({
          actor_admin_id: user?.id || null,
          action: "CREATE",
          entity_type: "agents",
          entity_id: newAgent.id,
          old_values: null,
          new_values: {
            employee_id: newAgent.employee_id,
            full_name: newAgent.full_name,
            employment_status: "active",
          },
        });
      }

      if (newAgent && formTeamId) {
        const todayStr = new Date().toISOString().split("T")[0];
        const effectiveTeamId = await resolveVirtualTeamId(
          supabase,
          formTeamId,
          availableTeams
        );
        if (isVirtualTeamId(formTeamId)) {
          await loadTeams();
        }
        await supabase.from("agent_team_assignments").insert({
          agent_id: newAgent.id,
          team_id: effectiveTeamId,
          start_date: todayStr,
          assignment_status: "active",
          assignment_type: "tandem",
          notes: "Penugasan tim saat pendaftaran agent",
          created_by: user?.id || null,
        });
      }

      setCreateModalOpen(false);
      setFormEmployeeId("-");
      setFormFullName("");
      setFormPhone("");
      setFormEmail("");
      setFormNotes("");
      setFormTeamId("");
      fetchAgents();
    } catch (err: any) {
      setFormError(err?.message || "Gagal membuat agent.");
    } finally {
      setFormLoading(false);
    }
  };

  const openEditModal = (agent: Agent) => {
    setEditingAgent(agent);
    setEditEmployeeId(cleanEmployeeId(agent.employee_id));
    setEditFullName(agent.full_name);
    setEditPhone(agent.phone || "");
    setEditEmail(agent.email || "");
    setEditStatus(agent.employment_status);
    setEditNotes(stripEvaluationTags(agent.notes));
    setEditTeamId(agent.current_team_id || "");
    setEditError(null);
    setEditModalOpen(true);
  };

  const handleUpdateAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAgent) return;
    setEditLoading(true);
    setEditError(null);

    try {
      const { data: { user } } = await supabase.auth.getUser();

      // If status changed to resigned, close any active team assignment
      if (editStatus === "resigned" && editingAgent.employment_status !== "resigned") {
        const todayStr = new Date().toISOString().split("T")[0];
        await supabase
          .from("agent_team_assignments")
          .update({
            assignment_status: "ended",
            end_date: todayStr,
            notes: "Closed due to agent resignation",
          })
          .eq("agent_id", editingAgent.id)
          .eq("assignment_status", "active");
      }

      // Handle team assignment change
      if (editTeamId !== (editingAgent.current_team_id || "")) {
        const todayStr = new Date().toISOString().split("T")[0];
        // 1. Close current active assignment if exists
        await supabase
          .from("agent_team_assignments")
          .update({
            assignment_status: "ended",
            end_date: todayStr,
            notes: "Closed due to team change in agent edit",
          })
          .eq("agent_id", editingAgent.id)
          .eq("assignment_status", "active");

        // 2. Open new assignment if a team was selected
        if (editTeamId && editStatus !== "resigned") {
          const effectiveEditTeamId = await resolveVirtualTeamId(
            supabase,
            editTeamId,
            availableTeams
          );
          if (isVirtualTeamId(editTeamId)) {
            await loadTeams();
          }
          await supabase.from("agent_team_assignments").insert({
            agent_id: editingAgent.id,
            team_id: effectiveEditTeamId,
            start_date: todayStr,
            assignment_status: "active",
            assignment_type: "tandem",
            notes: "Diubah melalui edit data agent",
            created_by: user?.id || null,
          });
        }
      }

      const enteredId = editEmployeeId.trim();
      const finalEmpId: string = (!enteredId || enteredId === "-") ? "-" : enteredId.toUpperCase();

      const preservedNotes = preserveEvaluationTags(editNotes.trim() || null, editingAgent.notes);

      let { error } = await supabase
        .from("agents")
        .update({
          employee_id: finalEmpId,
          full_name: editFullName.trim(),
          phone: editPhone.trim() || null,
          email: editEmail.trim() || null,
          employment_status: editStatus,
          notes: preservedNotes,
        })
        .eq("id", editingAgent.id);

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
              phone: editPhone.trim() || null,
              email: editEmail.trim() || null,
              employment_status: editStatus,
              notes: preservedNotes,
            })
            .eq("id", editingAgent.id);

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
              phone: editPhone.trim() || null,
              email: editEmail.trim() || null,
              employment_status: editStatus,
              notes: editNotes.trim() || null,
            })
            .eq("id", editingAgent.id);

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
        entity_id: editingAgent.id,
        old_values: {
          employee_id: editingAgent.employee_id,
          full_name: editingAgent.full_name,
          employment_status: editingAgent.employment_status,
        },
        new_values: {
          employee_id: finalEmpId,
          full_name: editFullName.trim(),
          employment_status: editStatus,
        },
      });

      setEditModalOpen(false);
      setEditingAgent(null);
      fetchAgents();
    } catch (err: any) {
      setEditError(err?.message || "Gagal memperbarui data agent.");
    } finally {
      setEditLoading(false);
    }
  };

  const selectedAgentIdSet = useMemo(() => new Set(selectedAgentIds), [selectedAgentIds]);

  const selectedAgents = useMemo(
    () => agents.filter((a) => selectedAgentIdSet.has(a.id)),
    [agents, selectedAgentIdSet]
  );

  const toggleAgentSelection = (agentId: string) => {
    setSelectedAgentIds((prev) =>
      prev.includes(agentId) ? prev.filter((id) => id !== agentId) : [...prev, agentId]
    );
  };

  const toggleAgentsBatch = (agentIds: string[]) => {
    if (agentIds.length === 0) return;
    setSelectedAgentIds((prev) => {
      const next = new Set(prev);
      const allSelected = agentIds.every((id) => next.has(id));
      if (allSelected) {
        agentIds.forEach((id) => next.delete(id));
      } else {
        agentIds.forEach((id) => next.add(id));
      }
      return Array.from(next);
    });
  };

  const openDeleteModal = (targets: Agent[]) => {
    if (targets.length === 0) return;
    setAgentsToDelete(targets);
    setDeleteError(null);
    setDeleteModalOpen(true);
  };

  const handleDeleteAgents = async () => {
    if (agentsToDelete.length === 0) return;
    setDeleteLoading(true);
    setDeleteError(null);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      const targetIds = agentsToDelete.map((a) => a.id);

      // Delete dependent records first to handle foreign keys
      const { error: attErr } = await supabase
        .from("attendance")
        .delete()
        .in("agent_id", targetIds);
      if (attErr) throw attErr;

      const { error: asgnErr } = await supabase
        .from("agent_team_assignments")
        .delete()
        .in("agent_id", targetIds);
      if (asgnErr) throw asgnErr;

      const { error: histErr } = await supabase
        .from("agent_training_history")
        .delete()
        .in("agent_id", targetIds);
      if (histErr) throw histErr;

      const { error } = await supabase.from("agents").delete().in("id", targetIds);
      if (error) throw error;

      const logEntries = agentsToDelete.map((a) => ({
        actor_admin_id: user?.id || null,
        action: "DELETE",
        entity_type: "agents",
        entity_id: a.id,
        old_values: {
          employee_id: a.employee_id,
          full_name: a.full_name,
        },
        new_values: null,
      }));
      await supabase.from("activity_logs").insert(logEntries);

      const deletedSet = new Set(targetIds);
      setSelectedAgentIds((prev) => prev.filter((id) => !deletedSet.has(id)));
      setSelectionMode(false);
      setDeleteModalOpen(false);
      setAgentsToDelete([]);
      fetchAgents();
    } catch (err: any) {
      console.error("Delete agent error:", err);
      setDeleteError(err?.message || "Gagal menghapus data agent.");
    } finally {
      setDeleteLoading(false);
    }
  };

  // Download Sample Excel Template
  const downloadTemplate = () => {
    const templateData = [
      {
        employee_id: "AGT-101",
        full_name: "Muhammad Arya",
        phone: "081234567890",
        email: "arya@example.com",
        start_date: "2026-03-01",
        notes: "Candidate intake batch",
      },
      {
        employee_id: "AGT-102",
        full_name: "Siti Nurhaliza",
        phone: "081234567891",
        email: "siti.n@example.com",
        start_date: "2026-03-01",
        notes: "Good background",
      },
    ];

    const ws = XLSX.utils.json_to_sheet(templateData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Agent_Import_Template");
    XLSX.writeFile(wb, "Agent_Import_Template.xlsx");
  };

  // Handle Excel File Upload & Parse
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: "binary" });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const rawRows: any[] = XLSX.utils.sheet_to_json(ws);

        // Employee ID is optional and can be shared/reused across agents
        const parsed: ParsedRow[] = rawRows.map((r, index) => {
          let empId = String(r.employee_id || "").trim().toUpperCase();
          if (!empId) empId = "-";
          const name = String(r.full_name || "").trim();
          const startDate = String(r.start_date || "").trim();

          let isValid = true;
          let error = "";

          if (!name) {
            isValid = false;
            error = "Nama lengkap agent wajib diisi";
          } else if (!startDate) {
            isValid = false;
            error = "Tanggal mulai (start_date) wajib diisi (YYYY-MM-DD)";
          }

          return {
            rowNumber: index + 2,
            employee_id: empId,
            full_name: name,
            phone: r.phone ? String(r.phone).trim() : undefined,
            email: r.email ? String(r.email).trim() : undefined,
            start_date: startDate,
            notes: r.notes ? String(r.notes).trim() : undefined,
            isValid,
            error,
          };
        });

        setParsedRows(parsed);
      } catch (err) {
        console.error("Excel parse error:", err);
      }
    };
    reader.readAsBinaryString(file);
  };

  // Commit valid imported rows
  const handleCommitImport = async () => {
    if (!selectedBatchId || parsedRows.length === 0) return;
    setImporting(true);

    const validRows = parsedRows.filter((r) => r.isValid);
    let successCount = 0;
    let failedCount = parsedRows.length - validRows.length;

    try {
      const { data: { user } } = await supabase.auth.getUser();

      // Get target batch info for duration and end_date
      const { data: batch } = await supabase
        .from("training_batches")
        .select("start_date, end_date, duration_days")
        .eq("id", selectedBatchId)
        .single();

      for (const row of validRows) {
        // 1. Insert Master Agent with unique fallback
        let newAgent: any = null;
        let agentErr: any = null;

        const res1 = await supabase
          .from("agents")
          .insert({
            employee_id: row.employee_id,
            full_name: row.full_name,
            phone: row.phone || null,
            email: row.email || null,
            notes: row.notes || null,
            employment_status: "active",
          })
          .select("id")
          .single();

        if (!res1.error) {
          newAgent = res1.data;
        } else if (res1.error.message.includes("unique")) {
          for (let i = 1; i <= 20; i++) {
            const paddedId = row.employee_id + "\u200B".repeat(i);
            const retryRes = await supabase
              .from("agents")
              .insert({
                employee_id: paddedId,
                full_name: row.full_name,
                phone: row.phone || null,
                email: row.email || null,
                notes: row.notes || null,
                employment_status: "active",
              })
              .select("id")
              .single();

            if (!retryRes.error) {
              newAgent = retryRes.data;
              agentErr = null;
              break;
            }
          }

          if (!newAgent && row.employee_id === "-") {
            const nullRes = await supabase
              .from("agents")
              .insert({
                employee_id: null,
                full_name: row.full_name,
                phone: row.phone || null,
                email: row.email || null,
                notes: row.notes || null,
                employment_status: "active",
              })
              .select("id")
              .single();

            if (!nullRes.error) {
              newAgent = nullRes.data;
              agentErr = null;
            }
          }
        } else {
          agentErr = res1.error;
        }

        if (agentErr || !newAgent) {
          failedCount++;
          continue;
        }

        // 2. Insert Training History in selected batch
        const agentStartDate = row.start_date || batch?.start_date;
        const effectiveDuration = batch?.duration_days || 14;
        const agentEndDate = agentStartDate
          ? calculateTrainingEndDate(agentStartDate, effectiveDuration)
          : (batch?.end_date || row.start_date);

        await supabase.from("agent_training_history").insert({
          agent_id: newAgent.id,
          batch_id: selectedBatchId,
          start_date: agentStartDate,
          end_date: agentEndDate,
          training_status: "in_training",
          final_result: "pending",
          created_by: user?.id || null,
        });

        successCount++;
      }

      setImportSummary({
        total: parsedRows.length,
        success: successCount,
        failed: failedCount,
      });

      fetchAgents();
    } catch (err) {
      console.error("Import commit error:", err);
    } finally {
      setImporting(false);
    }
  };

  const filteredAgents = useMemo(() => {
    return agents
      .filter((a) => {
        const cleanId = cleanEmployeeId(a.employee_id);
        const matchSearch =
          (cleanId !== "-" && cleanId.toLowerCase().includes(search.toLowerCase())) ||
          a.full_name.toLowerCase().includes(search.toLowerCase()) ||
          (a.email && a.email.toLowerCase().includes(search.toLowerCase())) ||
          (a.current_team && a.current_team.toLowerCase().includes(search.toLowerCase()));
        return matchSearch;
      })
      .sort((a, b) => {
        const rankDiff =
          getEmployeeStatusOrderRank({
            employment_status: a.employment_status,
            training_status: a.training_status,
            final_result: a.final_result,
          }) -
          getEmployeeStatusOrderRank({
            employment_status: b.employment_status,
            training_status: b.training_status,
            final_result: b.final_result,
          });
        if (rankDiff !== 0) return rankDiff;
        if (a.final_result === "passed" && b.final_result === "passed") {
          const dateA = a.training_end_date || "";
          const dateB = b.training_end_date || "";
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
  }, [agents, search]);

  const filteredAgentIds = useMemo(
    () => filteredAgents.map((a) => a.id),
    [filteredAgents]
  );

  const allFilteredSelected =
    filteredAgentIds.length > 0 && filteredAgentIds.every((id) => selectedAgentIdSet.has(id));

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#25232A]">{tr("Master Data Agent")}</h2>
          <p className="text-xs text-[#77727A]">
            {tr("Data induk seluruh agent, status pelatihan, dan penugasan tim.")}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={openImportModal}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#EEE7E9] bg-white hover:bg-[#FAF1F3] text-xs font-semibold text-[#25232A] transition-colors shadow-xs"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#9B6672]" />
            <span>{tr("Impor Excel Massal")}</span>
          </button>
          <button
            onClick={() => {
              setFormEmployeeId("-");
              setFormFullName("");
              setFormPhone("");
              setFormEmail("");
              setFormNotes("");
              setFormError(null);
              setCreateModalOpen(true);
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#EEC0C8] hover:bg-[#E39CA9] text-xs font-semibold text-[#9B6672] transition-colors shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>{tr("Tambah Agent Baru")}</span>
          </button>
        </div>
      </div>

      {/* Toolbar: Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-3 bg-white p-3 rounded-xl border border-[#EEE7E9] shadow-xs">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#77727A] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tr("Cari Employee ID, nama agent, atau tim...")}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
          />
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Filter className="w-4 h-4 text-[#77727A]" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs px-2.5 py-1.5 rounded-lg border border-[#EEE7E9] bg-white text-[#25232A] focus:outline-none focus:border-[#EEC0C8]"
          >
            <option value="all">{tr("Semua Status Kepegawaian")}</option>
            <option value="active">{tr("Aktif")}</option>
            <option value="inactive">{tr("Tidak Aktif")}</option>
            <option value="repeat_batch">{tr("Mengulang Batch")}</option>
            <option value="resigned">{tr("Mengundurkan Diri")}</option>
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
                ? tr("agent dipilih untuk aksi massal")
                : tr("Mode pilih aktif — centang agent yang ingin dipilih")}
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
              disabled={selectedAgentIds.length === 0}
              onClick={() => openDeleteModal(selectedAgents)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-50 disabled:cursor-not-allowed text-xs font-semibold text-white transition-colors shadow-xs cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{tr("Hapus Terpilih (")}{selectedAgentIds.length})</span>
            </button>
          </div>
        </div>
      )}

      {/* Agents Table */}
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
                      aria-label={tr("Pilih semua agent yang tampil")}
                      title={tr("Pilih semua agent yang tampil")}
                      className="w-4 h-4 rounded border-[#EEE7E9] accent-[#9B6672] focus:ring-[#EEC0C8] cursor-pointer align-middle disabled:opacity-50"
                    />
                  </th>
                )}
                <th className="py-3 px-4">{tr("Employee ID & Nama")}</th>
                <th className="py-3 px-4">{tr("Kontak")}</th>
                <th className="py-3 px-4">{tr("Status Kepegawaian")}</th>
                <th className="py-3 px-4">{tr("Status Pelatihan")}</th>
                <th className="py-3 px-4">{tr("Hasil Pelatihan")}</th>
                <th className="py-3 px-4">{tr("Tim Operasional")}</th>
                <th className="py-3 px-4 text-right">{tr("Aksi")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEE7E9] text-[#25232A]">
              {loading ? (
                <tr>
                  <td colSpan={selectionMode ? 8 : 7} className="py-8 text-center text-[#77727A]">
                    {tr("Memuat data agent...")}
                  </td>
                </tr>
              ) : filteredAgents.length === 0 ? (
                <tr>
                  <td colSpan={selectionMode ? 8 : 7} className="py-8 text-center text-[#77727A]">
                    {tr("Tidak ada data agent yang sesuai.")}
                  </td>
                </tr>
              ) : (
                filteredAgents.map((agent) => {
                  const isSelected = selectedAgentIdSet.has(agent.id);
                  return (
                  <tr
                    key={agent.id}
                    className={`transition-colors group ${
                      isSelected ? "bg-[#FAF1F3]/80" : "hover:bg-[#FAF1F3]/40"
                    }`}
                  >
                    {selectionMode && (
                      <td className="py-3 pl-4 pr-2 w-10">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleAgentSelection(agent.id)}
                          aria-label={`Pilih agent ${agent.full_name}`}
                          className="w-4 h-4 rounded border-[#EEE7E9] accent-[#9B6672] focus:ring-[#EEC0C8] cursor-pointer align-middle"
                        />
                      </td>
                    )}
                    <td className="py-3 px-4">
                      <Link
                        href={`/training/agents/${agent.id}`}
                        className="font-semibold text-[#25232A] group-hover:text-[#9B6672] flex items-center gap-1.5"
                      >
                        <span>{agent.full_name}</span>
                      </Link>
                      <div className="text-[10px] text-[#77727A] font-mono">
                        {cleanEmployeeId(agent.employee_id)}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-[#77727A]">
                      <div>{agent.phone || "-"}</div>
                      <div className="text-[10px]">{agent.email || ""}</div>
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={agent.employment_status} />
                    </td>
                    <td className="py-3 px-4">
                      {(agent.current_team || "").trim().toUpperCase() !== "TRAINING" &&
                      agent.training_status ? (
                        <StatusBadge status={agent.training_status} />
                      ) : (
                        <span className="text-[#77727A] text-[11px]">-</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      {(agent.current_team || "").trim().toUpperCase() !== "TRAINING" &&
                      agent.final_result ? (
                        <StatusBadge status={agent.final_result} />
                      ) : (
                        <span className="text-[#77727A] text-[11px]">-</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      {agent.current_team ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 text-xs font-medium border border-purple-200">
                          {agent.current_team}
                        </span>
                      ) : (
                        <span className="text-[11px] text-[#77727A]">{tr("Belum ditandemkan")}</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          href={`/training/agents/${agent.id}`}
                          className="px-2 py-1 rounded-md text-[11px] font-medium text-[#9B6672] hover:bg-[#FAF1F3] border border-transparent hover:border-[#EEE7E9] transition-colors inline-flex items-center gap-1"
                          title={tr("Lihat Detail & Lifecycle Agent")}
                        >
                          <span>{tr("Detail")}</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </Link>
                        <button
                          onClick={() => openEditModal(agent)}
                          className="p-1.5 rounded-md text-[#77727A] hover:text-[#9B6672] hover:bg-[#FAF1F3] border border-transparent hover:border-[#EEE7E9] transition-colors"
                          title={tr("Edit Manual Data Agent")}
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => openDeleteModal([agent])}
                          className="p-1.5 rounded-md text-[#77727A] hover:text-[#C65D69] hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-colors cursor-pointer"
                          title={tr("Hapus Agent")}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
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

      {/* Create Agent Modal */}
      {createModalOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg border border-[#EEE7E9] w-full max-w-md p-6 space-y-4">
            <div>
              <h3 className="text-base font-bold text-[#25232A]">{tr("Tambah Master Agent")}</h3>
              <p className="text-xs text-[#77727A]">
                {tr("Tambahkan data induk agent baru ke dalam sistem.")}
              </p>
            </div>

            {formError && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-[#C65D69] text-xs">
                {formError}
              </div>
            )}

            <form onSubmit={handleCreateAgent} className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-[#25232A]">
                    {tr("Employee ID")}
                  </label>
                  <span className="text-[10px] text-[#77727A] font-normal">{tr("(Otomatis diisi \"-\" jika kosong)")}</span>
                </div>
                <input
                  type="text"
                  value={formEmployeeId}
                  onChange={(e) => setFormEmployeeId(e.target.value)}
                  onBlur={() => {
                    if (!formEmployeeId.trim()) setFormEmployeeId("-");
                  }}
                  placeholder="-"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A] uppercase"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
                  {tr("Nama Lengkap")}{" "}<span className="text-[#C65D69]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formFullName}
                  onChange={(e) => setFormFullName(e.target.value)}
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
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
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
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    placeholder="email@example.com"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
                  {tr("Tim Penempatan (Opsional)")}
                </label>
                <select
                  value={formTeamId}
                  onChange={(e) => setFormTeamId(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                >
                  <option value="">{tr("-- Belum Ditugaskan ke Tim --")}</option>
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
                  {tr("Catatan Tambahan")}
                </label>
                <textarea
                  rows={2}
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder={tr("Catatan keahlian, background...")}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#EEE7E9]">
                <button
                  type="button"
                  onClick={() => setCreateModalOpen(false)}
                  className="px-3 py-1.5 rounded-lg border border-[#EEE7E9] text-xs font-medium text-[#77727A] hover:bg-[#FAF1F3]"
                >
                  {tr("Batal")}
                </button>
                <button
                  type="submit"
                  disabled={formLoading}
                  className="px-4 py-1.5 rounded-lg bg-[#EEC0C8] hover:bg-[#E39CA9] text-xs font-semibold text-[#9B6672] transition-colors flex items-center gap-1.5 disabled:opacity-50"
                >
                  {formLoading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>{tr("Menyimpan...")}</span>
                    </>
                  ) : (
                    <span>{tr("Simpan Agent")}</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Agent Modal */}
      {editModalOpen && editingAgent && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg border border-[#EEE7E9] w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#EEE7E9] pb-3">
              <div>
                <h3 className="text-base font-bold text-[#25232A]">{tr("Edit Data Agent")}</h3>
                <p className="text-xs text-[#77727A]">
                  {tr("Edit manual data master agent (")}{cleanEmployeeId(editingAgent.employee_id)})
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
                    onChange={(e) => setEditStatus(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                  >
                    <option value="active">{tr("Active")}</option>
                    <option value="inactive">{tr("Inactive")}</option>
                    <option value="repeat_batch">{tr("Mengulang Batch")}</option>
                    <option value="resigned">{tr("Resigned")}</option>
                  </select>
                </div>
              </div>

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
                  {tr("Catatan Tambahan")}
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
                  className="px-4 py-1.5 rounded-lg bg-[#EEC0C8] hover:bg-[#E39CA9] text-xs font-semibold text-[#9B6672] transition-colors flex items-center gap-1.5 disabled:opacity-50"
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
      {deleteModalOpen && agentsToDelete.length > 0 && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg border border-[#EEE7E9] w-full max-w-md p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 text-[#C65D69] flex items-center justify-center shrink-0 border border-rose-200">
                <Trash2 className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <h3 className="text-base font-bold text-[#25232A]">
                  {agentsToDelete.length > 1
                    ? `Hapus ${agentsToDelete.length} Data Agent`
                    : tr("Hapus Data Agent")}
                </h3>
                <p className="text-xs text-[#77727A] mt-0.5">
                  {agentsToDelete.length > 1
                    ? `Apakah Anda yakin ingin menghapus ${agentsToDelete.length} data agent yang dipilih secara bersamaan?`
                    : tr("Apakah Anda yakin ingin menghapus data agent ini?")}
                </p>
              </div>
            </div>

            {agentsToDelete.length === 1 ? (
              <div className="bg-[#FAF1F3] p-3.5 rounded-xl border border-[#EEE7E9] text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-[#77727A]">{tr("Nama Agent:")}</span>
                  <span className="font-semibold text-[#25232A]">{agentsToDelete[0].full_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#77727A]">{tr("Employee ID:")}</span>
                  <span className="font-mono text-[#25232A]">{cleanEmployeeId(agentsToDelete[0].employee_id)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#77727A]">{tr("Status:")}</span>
                  <StatusBadge status={agentsToDelete[0].employment_status} />
                </div>
              </div>
            ) : (
              <div className="max-h-40 overflow-y-auto border border-[#EEE7E9] rounded-lg divide-y divide-[#EEE7E9] bg-[#FAF1F3]/30">
                {agentsToDelete.map((a) => (
                  <div
                    key={a.id}
                    className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-[#25232A] truncate">
                        {a.full_name}
                      </div>
                      {cleanEmployeeId(a.employee_id) !== "-" && (
                        <div className="text-[10px] font-mono text-[#77727A] truncate">
                          {cleanEmployeeId(a.employee_id)}
                        </div>
                      )}
                    </div>
                    <StatusBadge status={a.employment_status} />
                  </div>
                ))}
              </div>
            )}

            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-[11px] text-[#C65D69] space-y-1">
              <div className="font-semibold flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{tr("Peringatan Penghapusan Data")}</span>
              </div>
              <p>
                {tr("Menghapus")}{" "}{agentsToDelete.length > 1 ? tr("agent-agent") : tr("agent")} {tr("ini akan menghapus riwayat pelatihan, data absensi harian, dan alokasi tim yang bersangkutan secara permanen dari sistem.")}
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
                className="px-3.5 py-1.5 rounded-lg border border-[#EEE7E9] text-xs font-medium text-[#77727A] hover:bg-[#FAF1F3] cursor-pointer"
              >
                {tr("Batal")}
              </button>
              <button
                type="button"
                disabled={deleteLoading}
                onClick={handleDeleteAgents}
                className="px-4 py-1.5 rounded-lg bg-[#C65D69] hover:bg-[#b04f5b] text-xs font-semibold text-white transition-colors flex items-center gap-1.5 disabled:opacity-50 shadow-xs cursor-pointer"
              >
                {deleteLoading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>{tr("Menghapus...")}</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>
                      {agentsToDelete.length > 1
                        ? `Ya, Hapus ${agentsToDelete.length} Agent`
                        : tr("Ya, Hapus Agent")}
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
      {importModalOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg border border-[#EEE7E9] w-full max-w-2xl p-6 space-y-4 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-[#EEE7E9] pb-3">
              <div>
                <h3 className="text-base font-bold text-[#25232A]">
                  {tr("Impor Massal Agent dari Excel")}
                </h3>
                <p className="text-xs text-[#77727A]">
                  {tr("Impor banyak agent sekaligus dari file Excel (.xlsx) langsung ke batch pelatihan.")}
                </p>
              </div>
              <button
                onClick={() => setImportModalOpen(false)}
                className="text-[#77727A] hover:text-[#25232A]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-4 pr-1">
              {importSummary ? (
                /* Import Summary Result */
                <div className="p-6 text-center space-y-4 bg-emerald-50/50 rounded-xl border border-emerald-200">
                  <CheckCircle2 className="w-12 h-12 text-[#238568] mx-auto" />
                  <div>
                    <h4 className="text-base font-bold text-[#238568]">
                      {tr("Impor Berhasil Diproses!")}
                    </h4>
                    <p className="text-xs text-[#77727A] mt-1">
                      {tr("Ringkasan proses impor agent:")}
                    </p>
                  </div>
                  <div className="grid grid-cols-3 gap-3 max-w-sm mx-auto text-xs">
                    <div className="p-3 bg-white rounded-lg border border-[#EEE7E9]">
                      <span className="text-[#77727A] block text-[10px]">{tr("Total Baris")}</span>
                      <span className="font-bold text-sm text-[#25232A] font-tnum">
                        {importSummary.total}
                      </span>
                    </div>
                    <div className="p-3 bg-white rounded-lg border border-[#EEE7E9]">
                      <span className="text-[#238568] block text-[10px]">{tr("Berhasil")}</span>
                      <span className="font-bold text-sm text-[#238568] font-tnum">
                        {importSummary.success}
                      </span>
                    </div>
                    <div className="p-3 bg-white rounded-lg border border-[#EEE7E9]">
                      <span className="text-[#C65D69] block text-[10px]">{tr("Gagal / Dilewati")}</span>
                      <span className="font-bold text-sm text-[#C65D69] font-tnum">
                        {importSummary.failed}
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  {/* Step 1: Batch & Template */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
                        {tr("Pilih Target Batch Pelatihan")}{" "}<span className="text-[#C65D69]">*</span>
                      </label>
                      <select
                        value={selectedBatchId}
                        onChange={(e) => setSelectedBatchId(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                      >
                        {batches.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.batch_code} - {b.batch_name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#77727A] mb-1.5">
                        {tr("Template Excel")}
                      </label>
                      <button
                        type="button"
                        onClick={downloadTemplate}
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] hover:bg-[#FAF1F3] text-[#9B6672] font-semibold transition-colors flex items-center justify-center gap-1.5 shadow-xs"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{tr("Unduh Template Excel")}</span>
                      </button>
                    </div>
                  </div>

                  {/* Step 2: Upload File */}
                  <div>
                    <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
                      {tr("Unggah File (.xlsx)")}
                    </label>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".xlsx, .xls, .csv"
                      onChange={handleFileUpload}
                      className="block w-full text-xs text-[#77727A] file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#EEC0C8] file:text-[#9B6672] hover:file:bg-[#E39CA9] file:cursor-pointer cursor-pointer border border-[#EEE7E9] rounded-lg p-1"
                    />
                  </div>

                  {/* Step 3: Preview Table */}
                  {parsedRows.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#25232A]">
                          {tr("Preview Validasi (")}{parsedRows.length} {tr("baris)")}
                        </span>
                        <div className="flex items-center gap-3">
                          <span className="text-emerald-700 font-medium">
                            {tr("Valid:")}{" "}{parsedRows.filter((r) => r.isValid).length}
                          </span>
                          <span className="text-rose-600 font-medium">
                            {tr("Invalid:")}{" "}{parsedRows.filter((r) => !r.isValid).length}
                          </span>
                        </div>
                      </div>

                      <div className="border border-[#EEE7E9] rounded-lg overflow-x-auto max-h-56">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-[#FAF1F3] text-[#77727A] text-[10px] font-semibold uppercase sticky top-0">
                            <tr>
                              <th className="py-2 px-3">{tr("Baris")}</th>
                              <th className="py-2 px-3">{tr("Employee ID")}</th>
                              <th className="py-2 px-3">{tr("Nama")}</th>
                              <th className="py-2 px-3">{tr("Tgl Mulai")}</th>
                              <th className="py-2 px-3">{tr("Status Validasi")}</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#EEE7E9]">
                            {parsedRows.map((row) => (
                              <tr
                                key={row.rowNumber}
                                className={row.isValid ? "bg-white" : "bg-rose-50/40"}
                              >
                                <td className="py-2 px-3 font-mono text-[11px]">
                                  #{row.rowNumber}
                                </td>
                                <td className="py-2 px-3 font-semibold">
                                  {cleanEmployeeId(row.employee_id)}
                                </td>
                                <td className="py-2 px-3">{row.full_name}</td>
                                <td className="py-2 px-3">{row.start_date}</td>
                                <td className="py-2 px-3">
                                  {row.isValid ? (
                                    <span className="inline-flex items-center gap-1 text-emerald-700 text-[11px] font-medium">
                                      <Check className="w-3.5 h-3.5" />
                                      <span>{tr("Siap Import")}</span>
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 text-rose-600 text-[11px] font-medium" title={row.error}>
                                      <X className="w-3.5 h-3.5" />
                                      <span>{row.error}</span>
                                    </span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Footer Actions */}
            <div className="flex justify-end gap-2 pt-3 border-t border-[#EEE7E9]">
              {importSummary ? (
                <button
                  type="button"
                  onClick={() => setImportModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-[#EEC0C8] text-xs font-semibold text-[#9B6672]"
                >
                  {tr("Selesai")}
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setImportModalOpen(false)}
                    className="px-3 py-1.5 rounded-lg border border-[#EEE7E9] text-xs font-medium text-[#77727A] hover:bg-[#FAF1F3]"
                  >
                    {tr("Batal")}
                  </button>
                  <button
                    type="button"
                    disabled={
                      importing ||
                      parsedRows.filter((r) => r.isValid).length === 0 ||
                      !selectedBatchId
                    }
                    onClick={handleCommitImport}
                    className="px-4 py-1.5 rounded-lg bg-[#EEC0C8] hover:bg-[#E39CA9] text-xs font-semibold text-[#9B6672] transition-colors flex items-center gap-1.5 disabled:opacity-50 shadow-xs"
                  >
                    {importing ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>{tr("Mengimpor...")}</span>
                      </>
                    ) : (
                      <span>
                        {tr("Konfirmasi Impor (")}
                        {parsedRows.filter((r) => r.isValid).length} {tr("Agent)")}
                      </span>
                    )}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
