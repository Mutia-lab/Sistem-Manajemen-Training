"use client";

import React, { useEffect, useState, useCallback, useMemo } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  formatDate,
  cleanEmployeeId,
  compareEmployeeIdDesc,
  resolveTrainingOutcome,
  getEmployeeStatusOrderRank,
} from "@/lib/utils";
import {
  decodeHeadcountFromDescription,
  TRAINING_TEAM_VIRTUAL_ID,
  FREE_AGENT_TEAM_VIRTUAL_ID,
  TELEMARKETING_TEAM_VIRTUAL_ID,
  isFreeAgentTeamRecord,
  isTelemarketingTeamRecord,
  isTrainingTeamRecord,
  isVirtualTeamId,
  resolveVirtualTeamId,
} from "@/lib/team-headcount";
import {
  Calendar,
  Filter,
  AlertCircle,
  Clock,
  Save,
  CheckCircle2,
  Loader2,
  Search,
  ChevronLeft,
  ChevronRight,
  UserPlus,
  Trash2,
  X,
  Users,
} from "lucide-react";
import { useLanguage } from "@/lib/i18n/context";

interface TeamOption {
  id: string;
  team_code: string;
  team_name: string;
  team_leader_name: string | null;
}

interface AttendanceRosterItem {
  agent_id: string;
  employee_id: string;
  agent_name: string;
  batch_code: string;
  batch_name: string;
  team_id: string;
  team_name: string;
  record_id?: string;
  status: string;
  notes: string;
  is_saved: boolean;
  is_dirty: boolean;
  has_assignment: boolean;
  status_order_rank: number;
}

const ATTENDANCE_STATUS_OPTIONS = [
  { value: "present", label: "Hadir" },
  { value: "late", label: "Terlambat" },
  { value: "absent", label: "Alpha / Mangkir" },
  { value: "sick", label: "Sakit" },
  { value: "leave", label: "Cuti" },
  { value: "permission", label: "Izin" },
  { value: "off_day", label: "Libur Rutin (Off Day)" },
  { value: "holiday", label: "Hari Libur Nasional" },
];

function getAttendanceStatusColorClass(status: string): string {
  switch (status) {
    case "sick":
      return "bg-green-100 border-green-400 text-green-800";
    case "absent":
      return "bg-rose-100 border-rose-400 text-rose-700";
    case "permission":
      return "bg-orange-100 border-orange-400 text-orange-700";
    case "late":
      return "bg-amber-50 border-amber-300 text-amber-700";
    case "off_day":
    case "holiday":
      return "bg-gray-200 border-gray-400 text-gray-700";
    case "leave":
      return "bg-blue-50 border-blue-300 text-blue-700";
    case "present":
    default:
      return "bg-white border-[#EEE7E9] text-[#25232A]";
  }
}

function shiftIsoDate(isoDate: string, deltaDays: number): string {
  const parts = isoDate.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + deltaDays));
  return d.toISOString().split("T")[0];
}

export default function AttendancePage() {
  const { tr } = useLanguage();
  const supabase = createClient();
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [teams, setTeams] = useState<TeamOption[]>([]);
  const [selectedTeamId, setSelectedTeamId] = useState<string>("all");
  const [selectedBatchCode, setSelectedBatchCode] = useState<string>("all");
  const [sourceFilter, setSourceFilter] = useState<"all_master" | "scheduled_or_saved">("all_master");
  const [search, setSearch] = useState("");
  const [roster, setRoster] = useState<AttendanceRosterItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingRowId, setSavingRowId] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Modal Tambah / Input dari Master Data Agent
  const [masterModalOpen, setMasterModalOpen] = useState(false);
  const [masterSearch, setMasterSearch] = useState("");
  const [pickedAgentIds, setPickedAgentIds] = useState<string[]>([]);
  const [modalTeamId, setModalTeamId] = useState("");
  const [modalStatus, setModalStatus] = useState("present");
  const [modalNotes, setModalNotes] = useState("");
  const [modalSaving, setModalSaving] = useState(false);

  const teamMap = useMemo(() => {
    return new Map(teams.map((t) => [t.id, t]));
  }, [teams]);

  // Load active teams + ensure "Training" team option is always available
  const loadTeams = useCallback(async () => {
    const { data, error } = await supabase
      .from("teams")
      .select("id, team_code, team_name, team_leader_name, description, is_active")
      .order("team_name", { ascending: true });

    if (error) {
      console.error("Error loading teams:", error);
      return;
    }

    const mapped: TeamOption[] = [];
    let trainingOption: TeamOption | null = null;
    let freeAgentOption: TeamOption | null = null;
    let telemarketingOption: TeamOption | null = null;

    (data || []).forEach((t: any) => {
      const decoded = decodeHeadcountFromDescription(t.description);
      const displayName = decoded.appName || t.team_name;
      const item: TeamOption = {
        id: t.id,
        team_code: cleanEmployeeId(t.team_code),
        team_name: displayName,
        team_leader_name: t.team_leader_name || null,
      };

      if (isTrainingTeamRecord({ team_name: displayName, team_code: t.team_code })) {
        if (!trainingOption) {
          trainingOption = { ...item, team_name: displayName || "Training" };
        }
      } else if (isFreeAgentTeamRecord({ team_name: displayName, team_code: t.team_code })) {
        if (!freeAgentOption) {
          freeAgentOption = { ...item, team_name: "FREE AGENT", team_code: "FREE AGENT" };
        }
      } else if (isTelemarketingTeamRecord({ team_name: displayName, team_code: t.team_code })) {
        if (!telemarketingOption) {
          telemarketingOption = { ...item, team_name: "TELEMARKETING", team_code: "TELEMARKETING" };
        }
      } else if (t.is_active) {
        mapped.push(item);
      }
    });

    const finalTeams: TeamOption[] = [
      trainingOption || {
        id: TRAINING_TEAM_VIRTUAL_ID,
        team_code: "TRAINING",
        team_name: "Training",
        team_leader_name: null,
      },
      freeAgentOption || {
        id: FREE_AGENT_TEAM_VIRTUAL_ID,
        team_code: "FREE AGENT",
        team_name: "FREE AGENT",
        team_leader_name: null,
      },
      telemarketingOption || {
        id: TELEMARKETING_TEAM_VIRTUAL_ID,
        team_code: "TELEMARKETING",
        team_name: "TELEMARKETING",
        team_leader_name: null,
      },
      ...mapped,
    ];

    setTeams(finalTeams);
  }, [supabase]);

  // Resolves virtual team selection ("Training" or "FREE AGENT") into a real teams.id UUID in Postgres
  const resolveTeamSelection = useCallback(
    async (teamId: string): Promise<string> => {
      const id = await resolveVirtualTeamId(supabase, teamId, teams);
      if (isVirtualTeamId(teamId)) {
        await loadTeams();
      }
      return id;
    },
    [supabase, teams, loadTeams]
  );

  useEffect(() => {
    loadTeams();
  }, [loadTeams]);

  // Load daily attendance merged with Master Data Agent & active assignments
  const loadDailyAttendance = useCallback(async () => {
    setLoading(true);
    setSaveError(null);

    try {
      // 1-3. Fetch active agents, existing attendance on selectedDate, and latest training batch per agent
      const [agentsRes, attendanceRes, histRes] = await Promise.all([
        supabase
          .from("agents")
          .select(`
            id,
            employee_id,
            full_name,
            employment_status,
            agent_team_assignments (
              id,
              team_id,
              start_date,
              assignment_status
            )
          `)
          .eq("employment_status", "active")
          .order("full_name", { ascending: true }),
        supabase
          .from("attendance")
          .select(`
            id,
            agent_id,
            team_id,
            attendance_date,
            status,
            check_in_time,
            notes,
            agents (
              id,
              employee_id,
              full_name,
              employment_status
            )
          `)
          .eq("attendance_date", selectedDate),
        supabase
          .from("agent_training_history")
          .select(`
            agent_id,
            start_date,
            training_status,
            final_result,
            outcome_notes,
            training_batches (
              batch_code,
              batch_name,
              start_date
            )
          `)
          .order("created_at", { ascending: false }),
      ]);

      if (agentsRes.error) throw agentsRes.error;
      if (attendanceRes.error) throw attendanceRes.error;

      const agentsData = agentsRes.data;
      const attendanceData = attendanceRes.data;

      const latestBatchMap = new Map<
        string,
        { batch_code: string; batch_name: string; start_date: string | null }
      >();
      const latestOutcomeMap = new Map<string, { training_status: string; final_result: string }>();
      const graduatedAgentIds = new Set<string>();
      (histRes.data || []).forEach((h: any) => {
        if (!latestBatchMap.has(h.agent_id) && h.training_batches) {
          latestBatchMap.set(h.agent_id, {
            batch_code: h.training_batches.batch_code || "Tanpa Batch",
            batch_name: h.training_batches.batch_name || "",
            start_date: h.start_date || h.training_batches.start_date || null,
          });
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

      const attMap = new Map<string, any>(
        (attendanceData || []).map((a: any) => [a.agent_id, a])
      );

      const seenAgentIds = new Set<string>();
      const combined: AttendanceRosterItem[] = [];

      // Merge Master Data active agents (excluding graduated agents and batches not yet started on selectedDate)
      (agentsData || []).forEach((agent: any) => {
        if (graduatedAgentIds.has(agent.id)) return;
        const activeAsgn = (agent.agent_team_assignments || []).find(
          (ata: any) =>
            ata.assignment_status === "active" && ata.start_date <= selectedDate
        );
        const att = attMap.get(agent.id);
        const batchInfo = latestBatchMap.get(agent.id);
        const batchStartDate = batchInfo?.start_date
          ? batchInfo.start_date.slice(0, 10)
          : null;

        if (batchStartDate && batchStartDate > selectedDate && !att && !activeAsgn) {
          return;
        }

        seenAgentIds.add(agent.id);
        const resolvedTeamId = att?.team_id || activeAsgn?.team_id || "";
        const teamObj = resolvedTeamId ? teamMap.get(resolvedTeamId) : undefined;
        const initialStatus = att?.status || (activeAsgn ? "present" : "");

        combined.push({
          agent_id: agent.id,
          employee_id: cleanEmployeeId(agent.employee_id),
          agent_name: agent.full_name || "Unknown",
          batch_code: batchInfo?.batch_code || "Tanpa Batch",
          batch_name: batchInfo?.batch_name || "",
          team_id: resolvedTeamId,
          team_name: teamObj?.team_name || "",
          record_id: att?.id,
          status: initialStatus,
          notes: att?.notes || "",
          is_saved: !!att,
          is_dirty: false,
          has_assignment: !!activeAsgn,
          status_order_rank: getEmployeeStatusOrderRank({
            employment_status: agent.employment_status,
            training_status: latestOutcomeMap.get(agent.id)?.training_status,
            final_result: latestOutcomeMap.get(agent.id)?.final_result,
          }),
        });
      });

      // Preserve any historical attendance rows on selectedDate for agents no longer marked active (excluding graduated)
      (attendanceData || []).forEach((att: any) => {
        if (seenAgentIds.has(att.agent_id) || graduatedAgentIds.has(att.agent_id)) return;
        const teamObj = att.team_id ? teamMap.get(att.team_id) : undefined;
        const batchInfo = latestBatchMap.get(att.agent_id);
        combined.push({
          agent_id: att.agent_id,
          employee_id: cleanEmployeeId(att.agents?.employee_id),
          agent_name: att.agents?.full_name || "Agent Non-Aktif",
          batch_code: batchInfo?.batch_code || "Tanpa Batch",
          batch_name: batchInfo?.batch_name || "",
          team_id: att.team_id || "",
          team_name: teamObj?.team_name || "",
          record_id: att.id,
          status: att.status || "present",
          notes: att.notes || "",
          is_saved: true,
          is_dirty: false,
          has_assignment: false,
          status_order_rank: getEmployeeStatusOrderRank({
            employment_status: att.agents?.employment_status,
            training_status: latestOutcomeMap.get(att.agent_id)?.training_status,
            final_result: latestOutcomeMap.get(att.agent_id)?.final_result,
          }),
        });
      });

      combined.sort((a, b) => {
        const rankDiff = a.status_order_rank - b.status_order_rank;
        if (rankDiff !== 0) return rankDiff;
        return compareEmployeeIdDesc(a.employee_id, a.agent_name, b.employee_id, b.agent_name);
      });

      setRoster(combined);
    } catch (err: any) {
      console.error("Attendance loading error:", err);
      setSaveError(err?.message || "Gagal memuat data presensi.");
    } finally {
      setLoading(false);
    }
  }, [selectedDate, supabase, teamMap]);

  useEffect(() => {
    loadDailyAttendance();
  }, [loadDailyAttendance]);

  // Filtered view
  const batchOptions = useMemo(() => {
    const map = new Map<string, string>();
    roster.forEach((r) => {
      if (!map.has(r.batch_code)) {
        map.set(r.batch_code, r.batch_name);
      }
    });
    return Array.from(map.entries())
      .map(([code, name]) => ({ code, name }))
      .sort((a, b) => {
        if (a.code === "Tanpa Batch") return 1;
        if (b.code === "Tanpa Batch") return -1;
        return b.code.localeCompare(a.code, undefined, { numeric: true, sensitivity: "base" });
      });
  }, [roster]);

  const filteredRoster = useMemo(() => {
    const q = search.trim().toLowerCase();
    return roster.filter((r) => {
      if (sourceFilter === "scheduled_or_saved" && !r.has_assignment && !r.is_saved && !r.is_dirty) {
        return false;
      }
      if (selectedBatchCode !== "all" && r.batch_code !== selectedBatchCode) {
        return false;
      }
      if (selectedTeamId === "unassigned" && r.team_id) {
        return false;
      }
      if (selectedTeamId !== "all" && selectedTeamId !== "unassigned" && r.team_id !== selectedTeamId) {
        return false;
      }
      if (!q) return true;
      const teamLabel = teamMap.get(r.team_id)?.team_name || r.team_name || "";
      return (
        (r.employee_id !== "-" && r.employee_id.toLowerCase().includes(q)) ||
        r.agent_name.toLowerCase().includes(q) ||
        r.batch_code.toLowerCase().includes(q) ||
        teamLabel.toLowerCase().includes(q)
      );
    });
  }, [roster, search, sourceFilter, selectedBatchCode, selectedTeamId, teamMap]);

  const groupedRoster = useMemo(() => {
    const map = new Map<string, { batch_code: string; batch_name: string; rows: AttendanceRosterItem[] }>();
    filteredRoster.forEach((row) => {
      const key = row.batch_code || "Tanpa Batch";
      if (!map.has(key)) {
        map.set(key, {
          batch_code: key,
          batch_name: row.batch_name || "",
          rows: [],
        });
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
  }, [filteredRoster]);

  // Inline row field editors
  const updateRowTeam = (agentId: string, newTeamId: string) => {
    const teamObj = teamMap.get(newTeamId);
    setRoster((prev) =>
      prev.map((r) => {
        if (r.agent_id !== agentId) return r;
        const nextStatus = r.status || (newTeamId ? "present" : "");
        return {
          ...r,
          team_id: newTeamId,
          team_name: teamObj?.team_name || "",
          status: nextStatus,
          is_dirty: true,
        };
      })
    );
    setSaveSuccess(null);
  };

  const updateRowStatus = (agentId: string, newStatus: string) => {
    setRoster((prev) =>
      prev.map((r) =>
        r.agent_id === agentId ? { ...r, status: newStatus, is_dirty: true } : r
      )
    );
    setSaveSuccess(null);
  };

  const updateNotes = (agentId: string, note: string) => {
    setRoster((prev) =>
      prev.map((r) =>
        r.agent_id === agentId ? { ...r, notes: note, is_dirty: true } : r
      )
    );
    setSaveSuccess(null);
  };

  // Bulk mark visible filtered rows
  const setAllStatus = (targetStatus: string) => {
    const visibleIds = new Set(filteredRoster.map((r) => r.agent_id));
    const defaultFilterTeamId =
      selectedTeamId !== "all" && selectedTeamId !== "unassigned"
        ? selectedTeamId
        : "";
    const defaultTeamObj = defaultFilterTeamId ? teamMap.get(defaultFilterTeamId) : undefined;

    setRoster((prev) =>
      prev.map((r) => {
        if (!visibleIds.has(r.agent_id)) return r;
        const effectiveTeamId = r.team_id || defaultFilterTeamId;
        const effectiveTeamName =
          r.team_name || defaultTeamObj?.team_name || "";
        return {
          ...r,
          team_id: effectiveTeamId,
          team_name: effectiveTeamName,
          status: targetStatus,
          is_dirty: true,
        };
      })
    );
    setSaveSuccess(null);
  };

  // Save a single row immediately
  const handleSaveSingleRow = async (row: AttendanceRosterItem) => {
    setSaveError(null);
    setSaveSuccess(null);

    if (!row.team_id) {
      setSaveError(`Pilih "Tim Operasional" terlebih dahulu untuk agent ${row.agent_name}.`);
      return;
    }
    if (!row.status) {
      setSaveError(`Pilih "Status Kehadiran" terlebih dahulu untuk agent ${row.agent_name}.`);
      return;
    }

    setSavingRowId(row.agent_id);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const effectiveTeamId = await resolveTeamSelection(row.team_id);

      const payload = {
        agent_id: row.agent_id,
        team_id: effectiveTeamId,
        attendance_date: selectedDate,
        status: row.status,
        check_in_time: null,
        notes: row.notes.trim() || null,
        recorded_by: user?.id || null,
      };

      const { error } = await supabase
        .from("attendance")
        .upsert(payload, { onConflict: "agent_id,attendance_date" });

      if (error) throw error;

      setSaveSuccess(`Presensi ${row.agent_name} tanggal ${formatDate(selectedDate)} berhasil disimpan.`);
      await loadDailyAttendance();
    } catch (err: any) {
      console.error("Save row attendance error:", err);
      setSaveError(err?.message || "Gagal menyimpan presensi agent.");
    } finally {
      setSavingRowId(null);
    }
  };

  // Delete a saved attendance record for selectedDate
  const handleDeleteRowRecord = async (row: AttendanceRosterItem) => {
    if (!row.is_saved) return;
    setSavingRowId(row.agent_id);
    setSaveError(null);
    setSaveSuccess(null);

    try {
      const { error } = await supabase
        .from("attendance")
        .delete()
        .eq("agent_id", row.agent_id)
        .eq("attendance_date", selectedDate);

      if (error) throw error;

      setSaveSuccess(`Catatan presensi ${row.agent_name} pada ${formatDate(selectedDate)} telah dihapus.`);
      await loadDailyAttendance();
    } catch (err: any) {
      console.error("Delete attendance error:", err);
      setSaveError(err?.message || "Gagal menghapus catatan presensi.");
    } finally {
      setSavingRowId(null);
    }
  };

  // Save all pending / modified / scheduled rows
  const rowsReadyToSave = useMemo(() => {
    return roster.filter(
      (r) => r.is_dirty || (r.has_assignment && !r.is_saved && r.status)
    );
  }, [roster]);

  const handleSaveAttendance = async () => {
    setSaveError(null);
    setSaveSuccess(null);

    const targets = rowsReadyToSave.length > 0
      ? rowsReadyToSave
      : roster.filter((r) => r.is_saved || (r.has_assignment && r.team_id && r.status));

    if (targets.length === 0) {
      setSaveError(
        "Belum ada baris presensi yang diubah atau dipilih. Pilih Tim & Status pada agent terlebih dahulu."
      );
      return;
    }

    const missingTeam = targets.filter((r) => !r.team_id);
    if (missingTeam.length > 0) {
      const names = missingTeam.slice(0, 3).map((r) => r.agent_name).join(", ");
      setSaveError(
        `Tim Operasional wajib dipilih sebelum menyimpan (${missingTeam.length} agent belum punya tim: ${names}${missingTeam.length > 3 ? ", ..." : ""}).`
      );
      return;
    }

    const missingStatus = targets.filter((r) => !r.status);
    if (missingStatus.length > 0) {
      setSaveError(
        `Status Kehadiran wajib dipilih untuk ${missingStatus.length} agent yang diubah.`
      );
      return;
    }

    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const virtualIdsNeeded = Array.from(
        new Set(targets.map((r) => r.team_id).filter((id) => isVirtualTeamId(id)))
      );
      const virtualMap = new Map<string, string>();
      for (const vid of virtualIdsNeeded) {
        virtualMap.set(vid, await resolveTeamSelection(vid));
      }

      const recordsToUpsert = targets.map((r) => ({
        agent_id: r.agent_id,
        team_id: virtualMap.get(r.team_id) || r.team_id,
        attendance_date: selectedDate,
        status: r.status,
        check_in_time: null,
        notes: r.notes.trim() || null,
        recorded_by: user?.id || null,
      }));

      const { error } = await supabase
        .from("attendance")
        .upsert(recordsToUpsert, { onConflict: "agent_id,attendance_date" });

      if (error) throw error;

      setSaveSuccess(
        `${recordsToUpsert.length} data absensi tanggal ${formatDate(selectedDate)} berhasil disimpan.`
      );
      await loadDailyAttendance();
    } catch (err: any) {
      console.error("Save attendance error:", err);
      setSaveError(err?.message || "Gagal menyimpan data presensi.");
    } finally {
      setSaving(false);
    }
  };

  // Master Data Modal Helpers
  const openMasterPickerModal = () => {
    setMasterSearch("");
    setPickedAgentIds([]);
    const defaultTeam =
      selectedTeamId !== "all" && selectedTeamId !== "unassigned"
        ? selectedTeamId
        : teams[0]?.id || "";
    setModalTeamId(defaultTeam);
    setModalStatus("present");
    setModalNotes("");
    setMasterModalOpen(true);
  };

  const filteredMasterModalAgents = useMemo(() => {
    const q = masterSearch.trim().toLowerCase();
    return roster.filter(
      (r) =>
        !q ||
        r.agent_name.toLowerCase().includes(q) ||
        (r.employee_id !== "-" && r.employee_id.toLowerCase().includes(q)) ||
        (r.team_name && r.team_name.toLowerCase().includes(q))
    );
  }, [roster, masterSearch]);

  const handleSaveFromMasterModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pickedAgentIds.length === 0 || !modalTeamId) return;

    setModalSaving(true);
    setSaveError(null);
    setSaveSuccess(null);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      const effectiveModalTeamId = await resolveTeamSelection(modalTeamId);

      const records = pickedAgentIds.map((agentId) => ({
        agent_id: agentId,
        team_id: effectiveModalTeamId,
        attendance_date: selectedDate,
        status: modalStatus,
        check_in_time: null,
        notes: modalNotes.trim() || null,
        recorded_by: user?.id || null,
      }));

      const { error } = await supabase
        .from("attendance")
        .upsert(records, { onConflict: "agent_id,attendance_date" });

      if (error) throw error;

      setMasterModalOpen(false);
      setSaveSuccess(
        `${records.length} agent dari Master Data berhasil dicatat pada ${formatDate(selectedDate)}.`
      );
      await loadDailyAttendance();
    } catch (err: any) {
      console.error("Save from master modal error:", err);
      setSaveError(err?.message || "Gagal menyimpan presensi dari Master Data.");
    } finally {
      setModalSaving(false);
    }
  };

  // Metrics
  const savedRows = roster.filter((r) => r.is_saved);
  const presentCount = savedRows.filter(
    (r) => r.status === "present" || r.status === "late"
  ).length;
  const scheduledOrSavedCount = roster.filter(
    (r) => r.has_assignment || r.is_saved
  ).length;
  const missingCount = roster.filter(
    (r) => (r.has_assignment || r.is_dirty) && !r.is_saved
  ).length;
  const eligibleSaved = savedRows.filter(
    (r) => r.status !== "off_day" && r.status !== "holiday"
  ).length;
  const attendanceDenominator = Math.max(eligibleSaved, scheduledOrSavedCount);
  const attendanceRate =
    attendanceDenominator > 0
      ? Math.round((presentCount / attendanceDenominator) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#25232A]">{tr("Presensi Harian")}</h2>
          <p className="text-xs text-[#77727A]">
            {tr("Edit dan catat presensi harian per tanggal langsung menggunakan data dari Master Data Agent.")}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={openMasterPickerModal}
            disabled={teams.length === 0 || roster.length === 0}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#EEE7E9] bg-white hover:bg-[#FAF1F3] text-xs font-semibold text-[#9B6672] transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>{tr("Input Massal dari Master Data")}</span>
          </button>
          <button
            type="button"
            onClick={handleSaveAttendance}
            disabled={saving || roster.length === 0}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#EEC0C8] hover:bg-[#E39CA9] text-xs font-semibold text-[#9B6672] transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
          >
            {saving ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>{tr("Menyimpan...")}</span>
              </>
            ) : (
              <>
                <Save className="w-3.5 h-3.5" />
                <span>
                  {rowsReadyToSave.length > 0
                    ? `Simpan Perubahan (${rowsReadyToSave.length})`
                    : tr("Simpan Semua Absensi")}
                </span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Date, Search & Team Filters */}
      <div className="flex flex-col lg:flex-row gap-3 bg-white p-3 rounded-xl border border-[#EEE7E9] shadow-xs">
        <div className="flex items-center gap-1.5">
          <Calendar className="w-4 h-4 text-[#77727A] shrink-0" />
          <span className="text-xs font-semibold text-[#25232A]">{tr("Tanggal:")}</span>
          <button
            type="button"
            onClick={() => setSelectedDate((d) => shiftIsoDate(d, -1))}
            className="p-1.5 rounded-lg border border-[#EEE7E9] hover:bg-[#FAF1F3] text-[#77727A] hover:text-[#25232A] cursor-pointer"
            title={tr("Hari sebelumnya")}
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="text-xs px-2.5 py-1.5 rounded-lg border border-[#EEE7E9] bg-white text-[#25232A] focus:outline-none focus:border-[#EEC0C8]"
          />
          <button
            type="button"
            onClick={() => setSelectedDate((d) => shiftIsoDate(d, 1))}
            className="p-1.5 rounded-lg border border-[#EEE7E9] hover:bg-[#FAF1F3] text-[#77727A] hover:text-[#25232A] cursor-pointer"
            title={tr("Hari berikutnya")}
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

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
          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value as any)}
            className="text-xs px-2.5 py-1.5 rounded-lg border border-[#EEE7E9] bg-white text-[#25232A] focus:outline-none focus:border-[#EEC0C8]"
          >
            <option value="all_master">{tr("Semua Master Data Agent (")}{roster.length})</option>
            <option value="scheduled_or_saved">
              {tr("Terjadwal / Tercatat (")}{scheduledOrSavedCount})
            </option>
          </select>

          <div className="flex items-center gap-1.5">
            <Filter className="w-4 h-4 text-[#77727A]" />
            <select
              value={selectedBatchCode}
              onChange={(e) => setSelectedBatchCode(e.target.value)}
              className="text-xs px-2.5 py-1.5 rounded-lg border border-[#EEE7E9] bg-white text-[#25232A] focus:outline-none focus:border-[#EEC0C8]"
            >
              <option value="all">{tr("Semua Batch")}</option>
              {batchOptions.map((b) => (
                <option key={b.code} value={b.code}>
                  {b.code === "Tanpa Batch" ? tr("Tanpa Batch") : b.code}
                </option>
              ))}
            </select>
            <select
              value={selectedTeamId}
              onChange={(e) => setSelectedTeamId(e.target.value)}
              className="text-xs px-2.5 py-1.5 rounded-lg border border-[#EEE7E9] bg-white text-[#25232A] focus:outline-none focus:border-[#EEC0C8]"
            >
              <option value="all">{tr("Semua Tim Operasional")}</option>
              <option value="unassigned">{tr("Belum Ada Tim")}</option>
              {teams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.team_name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {saveSuccess && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-[#238568] text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{saveSuccess}</span>
        </div>
      )}

      {saveError && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-[#C65D69] text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{saveError}</span>
        </div>
      )}

      {teams.length === 0 && !loading && (
        <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-[#C58A35] text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>
            {tr("Belum ada data tim operasional di menu")}{" "}<strong>{tr("Tim & Manpower")}</strong>{tr(". Buat minimal 1 tim terlebih dahulu agar presensi dapat disimpan.")}
          </span>
        </div>
      )}

      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-4 bg-white rounded-xl border border-[#EEE7E9] shadow-xs">
          <span className="text-[11px] text-[#77727A] block mb-1">
            {tr("Master Data Agent Aktif")}
          </span>
          <div className="text-2xl font-bold font-tnum text-[#25232A]">
            {roster.length}
          </div>
          <span className="text-[10px] text-[#77727A] block mt-0.5">
            {savedRows.length} {tr("sudah tercatat pada")}{" "}{formatDate(selectedDate)}
          </span>
        </div>

        <div className="p-4 bg-white rounded-xl border border-[#EEE7E9] shadow-xs">
          <span className="text-[11px] text-[#77727A] block mb-1">
            {tr("Hadir (Tepat Waktu / Terlambat)")}
          </span>
          <div className="text-2xl font-bold font-tnum text-[#238568]">
            {presentCount}
          </div>
          <span className="text-[10px] text-[#77727A] block mt-0.5">
            {tr("Tercatat hadir bertugas")}
          </span>
        </div>

        <div className="p-4 bg-white rounded-xl border border-[#EEE7E9] shadow-xs">
          <span className="text-[11px] text-[#77727A] block mb-1">{tr("Tingkat Presensi")}</span>
          <div className="text-2xl font-bold font-tnum text-[#9B6672]">
            {attendanceRate}%
          </div>
          <span className="text-[10px] text-[#77727A] block mt-0.5">
            {tr("Dari")}{" "}{attendanceDenominator} {tr("agent tercatat/terjadwal")}
          </span>
        </div>

        <div className="p-4 bg-white rounded-xl border border-[#EEE7E9] shadow-xs">
          <span className="text-[11px] text-[#77727A] block mb-1">
            {tr("Perubahan / Belum Disimpan")}
          </span>
          <div className="text-2xl font-bold font-tnum text-[#C58A35]">
            {rowsReadyToSave.length || missingCount}
          </div>
          <span className="text-[10px] text-[#77727A] block mt-0.5">
            {tr("Siap dikonfirmasi & disimpan")}
          </span>
        </div>
      </div>

      {/* Roster & Attendance Form Table */}
      <div className="bg-white rounded-xl border border-[#EEE7E9] shadow-xs overflow-hidden">
        {/* Quick batch actions bar */}
        <div className="p-3 bg-[#FAF1F3]/60 border-b border-[#EEE7E9] flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[#77727A] font-semibold">{tr("Tandai Cepat Tampil:")}</span>
            <button
              type="button"
              onClick={() => setAllStatus("present")}
              disabled={filteredRoster.length === 0}
              className="px-2.5 py-1 rounded-md bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-medium border border-emerald-200 transition-colors cursor-pointer disabled:opacity-50"
            >
              {tr("Semua Hadir")}
            </button>
            <button
              type="button"
              onClick={() => setAllStatus("off_day")}
              disabled={filteredRoster.length === 0}
              className="px-2.5 py-1 rounded-md bg-gray-100 hover:bg-gray-200 text-[#77727A] font-medium border border-gray-300 transition-colors cursor-pointer disabled:opacity-50"
            >
              {tr("Semua Libur Rutin")}
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF1F3] border-b border-[#EEE7E9] text-[#77727A] uppercase text-[10px] font-semibold tracking-wider">
              <tr>
                <th className="py-3 px-4">{tr("Employee ID & Nama")}</th>
                <th className="py-3 px-4">{tr("Tim Operasional")}</th>
                <th className="py-3 px-4">{tr("Status Kehadiran")}</th>
                <th className="py-3 px-4">{tr("Catatan")}</th>
                <th className="py-3 px-4 text-center">{tr("Status Simpan")}</th>
                <th className="py-3 px-4 text-right">{tr("Aksi")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEE7E9] text-[#25232A]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[#77727A]">
                    {tr("Memuat data Master Agent dan presensi tanggal")}{" "}{formatDate(selectedDate)}...
                  </td>
                </tr>
              ) : filteredRoster.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[#77727A]">
                    {tr("Tidak ada agent yang sesuai dengan filter pada tanggal ini.")}
                  </td>
                </tr>
              ) : (
                groupedRoster.map((group) => (
                  <React.Fragment key={group.batch_code}>
                    <tr className="bg-[#FAF1F3] border-y border-[#EEE7E9]">
                      <td colSpan={6} className="py-2 px-4">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded-md bg-[#EEC0C8]/60 text-[#9B6672] font-bold text-[11px]">
                              {group.batch_code === "Tanpa Batch"
                                ? tr("Tanpa Batch")
                                : group.batch_code}
                            </span>
                          </div>
                          <span className="text-[11px] font-semibold text-[#77727A]">
                            {group.rows.length} {tr("Agent")}
                          </span>
                        </div>
                      </td>
                    </tr>
                    {group.rows.map((row) => {
                      const isRowBusy = savingRowId === row.agent_id;
                      const canSaveRow = !!row.team_id && !!row.status && (row.is_dirty || !row.is_saved);
                      return (
                        <tr
                          key={row.agent_id}
                          className={`transition-colors ${
                            row.is_dirty ? "bg-[#FAF1F3]/50" : "hover:bg-[#FAF1F3]/30"
                          }`}
                        >
                          <td className="py-3 px-4 font-semibold text-[#25232A]">
                            <div>{row.agent_name}</div>
                            <div className="text-[10px] text-[#77727A] font-mono flex items-center gap-1.5">
                              <span>{row.employee_id}</span>
                              {!row.has_assignment && (
                                <span className="px-1.5 py-0.2 rounded bg-gray-100 text-[#77727A] font-sans">
                                  {tr("Master Data")}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <select
                              value={row.team_id}
                              onChange={(e) => updateRowTeam(row.agent_id, e.target.value)}
                              className={`px-2.5 py-1 text-xs rounded-lg border focus:outline-none focus:border-[#EEC0C8] bg-white max-w-[190px] ${
                                !row.team_id && row.is_dirty
                                  ? "border-rose-300 text-[#C65D69]"
                                  : "border-[#EEE7E9] text-[#25232A]"
                              }`}
                            >
                              <option value="">{tr("-- Pilih Tim --")}</option>
                              {teams.map((t) => (
                                <option key={t.id} value={t.id}>
                                  {t.team_name}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-3 px-4">
                            <select
                              value={row.status}
                              onChange={(e) => updateRowStatus(row.agent_id, e.target.value)}
                              className={`px-2.5 py-1 text-xs rounded-lg border focus:outline-none focus:border-[#EEC0C8] font-semibold transition-colors ${getAttendanceStatusColorClass(
                                row.status
                              )}`}
                            >
                              <option value="">{tr("-- Belum Dicatat --")}</option>
                              {ATTENDANCE_STATUS_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {tr(opt.label)}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-3 px-4">
                            <input
                              type="text"
                              value={row.notes}
                              onChange={(e) => updateNotes(row.agent_id, e.target.value)}
                              placeholder={tr("Keterangan...")}
                              className="w-full min-w-[140px] px-2 py-1 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8]"
                            />
                          </td>
                          <td className="py-3 px-4 text-center">
                            {row.is_dirty ? (
                              <span className="inline-flex items-center gap-1 text-[#9B6672] text-[11px] font-semibold">
                                <Clock className="w-3.5 h-3.5" />
                                <span>{tr("Diedit (Belum Simpan)")}</span>
                              </span>
                            ) : row.is_saved ? (
                              <span className="inline-flex items-center gap-1 text-emerald-700 text-[11px] font-semibold">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>{tr("Tersimpan")}</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-amber-600 text-[11px] font-medium">
                                <Clock className="w-3.5 h-3.5" />
                                <span>{tr("Belum Tercatat")}</span>
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1">
                              {canSaveRow && (
                                <button
                                  type="button"
                                  disabled={isRowBusy}
                                  onClick={() => handleSaveSingleRow(row)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#EEC0C8] hover:bg-[#E39CA9] text-[#9B6672] font-semibold text-[11px] transition-colors cursor-pointer disabled:opacity-50"
                                  title={tr("Simpan presensi agent ini")}
                                >
                                  {isRowBusy ? (
                                    <Loader2 className="w-3 h-3 animate-spin" />
                                  ) : (
                                    <Save className="w-3 h-3" />
                                  )}
                                  <span>{tr("Simpan")}</span>
                                </button>
                              )}
                              {row.is_saved && (
                                <button
                                  type="button"
                                  disabled={isRowBusy}
                                  onClick={() => handleDeleteRowRecord(row)}
                                  className="p-1.5 rounded-md text-[#77727A] hover:text-[#C65D69] hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-colors cursor-pointer disabled:opacity-50"
                                  title={tr("Hapus presensi tanggal ini")}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </React.Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Input Massal dari Master Data Agent */}
      {masterModalOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg border border-[#EEE7E9] w-full max-w-xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#EEE7E9] pb-3">
              <div>
                <h3 className="text-base font-bold text-[#25232A] flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#9B6672]" />
                  <span>{tr("Input Presensi dari Master Data Agent")}</span>
                </h3>
                <p className="text-xs text-[#77727A]">
                  {tr("Pilih beberapa agent sekaligus untuk dicatat presensinya pada tanggal")}{" "}
                  <strong>{formatDate(selectedDate)}</strong>.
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

            <form onSubmit={handleSaveFromMasterModal} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#25232A] mb-1">
                    {tr("Tim Operasional")}{" "}<span className="text-[#C65D69]">*</span>
                  </label>
                  <select
                    required
                    value={modalTeamId}
                    onChange={(e) => setModalTeamId(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] bg-white text-[#25232A]"
                  >
                    <option value="">{tr("-- Pilih Tim --")}</option>
                    {teams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.team_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#25232A] mb-1">
                    {tr("Status Kehadiran")}{" "}<span className="text-[#C65D69]">*</span>
                  </label>
                  <select
                    required
                    value={modalStatus}
                    onChange={(e) => setModalStatus(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] bg-white text-[#25232A]"
                  >
                    {ATTENDANCE_STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#25232A] mb-1">
                  {tr("Catatan (Opsional)")}
                </label>
                <input
                  type="text"
                  value={modalNotes}
                  onChange={(e) => setModalNotes(e.target.value)}
                  placeholder={tr("Shift, keterangan izin, dll...")}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8]"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-[#25232A]">
                    {tr("Pilih Agent (")}{pickedAgentIds.length} {tr("dipilih)")}
                  </label>
                  <div className="flex items-center gap-2 text-[11px]">
                    <button
                      type="button"
                      onClick={() =>
                        setPickedAgentIds(filteredMasterModalAgents.map((a) => a.agent_id))
                      }
                      className="text-[#9B6672] font-semibold hover:underline cursor-pointer"
                    >
                      {tr("Pilih Semua")}
                    </button>
                    <span className="text-gray-300">|</span>
                    <button
                      type="button"
                      onClick={() => setPickedAgentIds([])}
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
                    placeholder={tr("Cari nama agent atau Employee ID...")}
                    className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8]"
                  />
                </div>

                <div className="max-h-56 overflow-y-auto border border-[#EEE7E9] rounded-lg divide-y divide-[#EEE7E9]">
                  {filteredMasterModalAgents.length === 0 ? (
                    <div className="p-4 text-center text-xs text-[#77727A]">
                      {tr("Tidak ada agent ditemukan di Master Data.")}
                    </div>
                  ) : (
                    filteredMasterModalAgents.map((agent) => {
                      const checked = pickedAgentIds.includes(agent.agent_id);
                      return (
                        <label
                          key={agent.agent_id}
                          className={`flex items-center justify-between gap-3 px-3 py-2 text-xs cursor-pointer transition-colors ${
                            checked ? "bg-[#FAF1F3]/80" : "hover:bg-[#FAF1F3]/30"
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setPickedAgentIds((prev) =>
                                  prev.includes(agent.agent_id)
                                    ? prev.filter((id) => id !== agent.agent_id)
                                    : [...prev, agent.agent_id]
                                )
                              }
                              className="w-4 h-4 rounded border-[#EEE7E9] accent-[#9B6672] cursor-pointer shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="font-semibold text-[#25232A] truncate">
                                {agent.agent_name}
                              </div>
                              <div className="text-[10px] text-[#77727A] font-mono">
                                {agent.employee_id}
                              </div>
                            </div>
                          </div>
                          <div className="text-[10px] text-right shrink-0">
                            {agent.is_saved ? (
                              <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-[#238568] border border-emerald-200 font-semibold">
                                {tr("Sudah Tercatat")}
                              </span>
                            ) : agent.team_name ? (
                              <span className="text-[#77727A]">{agent.team_name}</span>
                            ) : (
                              <span className="text-[#77727A] italic">{tr("Master Data")}</span>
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
                  className="px-3.5 py-1.5 rounded-lg border border-[#EEE7E9] text-xs font-medium text-[#77727A] hover:bg-[#FAF1F3] cursor-pointer"
                >
                  {tr("Batal")}
                </button>
                <button
                  type="submit"
                  disabled={modalSaving || pickedAgentIds.length === 0 || !modalTeamId}
                  className="px-4 py-1.5 rounded-lg bg-[#EEC0C8] hover:bg-[#E39CA9] text-xs font-semibold text-[#9B6672] transition-colors flex items-center gap-1.5 disabled:opacity-50 cursor-pointer shadow-xs"
                >
                  {modalSaving ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>{tr("Menyimpan...")}</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-3.5 h-3.5" />
                      <span>{tr("Simpan Presensi (")}{pickedAgentIds.length} {tr("Agent)")}</span>
                    </>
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
