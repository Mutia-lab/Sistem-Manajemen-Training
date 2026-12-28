"use client";

import React, { useEffect, useState, useCallback, useMemo } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { cleanEmployeeId } from "@/lib/utils";
import {
  encodeHeadcountInDescription,
  decodeHeadcountFromDescription,
  writeWithReusableTeamCode,
  isSpecialTeamRecord,
} from "@/lib/team-headcount";
import {
  Building2,
  Plus,
  Search,
  Users,
  Target,
  TrendingDown,
  TrendingUp,
  CheckCircle2,
  ChevronRight,
  Loader2,
  Edit2,
  Sparkles,
  Trash2,
  AlertTriangle,
  User,
  AppWindow,
  Table,
  ListChecks,
  X,
} from "lucide-react";
import { useLanguage } from "@/lib/i18n/context";

interface TeamWithManpower {
  id: string;
  team_code: string;
  raw_team_code?: string | null;
  team_name: string;
  app_name: string | null;
  team_leader_name: string | null;
  description: string | null;
  is_active: boolean;
  target_hc: number; // Jumlah agent yang memang sudah ditetapkan
  actual_hc: number; // Jumlah actual tim saat ini
  minus_hc: number;  // Kebutuhan agent tandem
  over_capacity_hc: number;
  fulfillment_rate: number | null;
}

export default function TeamsPage() {
  const { tr } = useLanguage();
  const supabase = createClient();
  const [teams, setTeams] = useState<TeamWithManpower[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<"grouped" | "flat">("grouped");

  // Create team modal
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [teamCode, setTeamCode] = useState("-");
  const [appName, setAppName] = useState("");
  const [leaderName, setLeaderName] = useState("");
  const [targetHC, setTargetHC] = useState<number>(10);
  const [actualHC, setActualHC] = useState<number>(0);
  const [description, setDescription] = useState("");
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Edit team & agent counts modal
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [selectedTeam, setSelectedTeam] = useState<TeamWithManpower | null>(null);
  const [editTeamCode, setEditTeamCode] = useState("-");
  const [editAppName, setEditAppName] = useState("");
  const [editTargetHC, setEditTargetHC] = useState<number>(0);
  const [editActualHC, setEditActualHC] = useState<number>(0);
  const [editLeaderName, setEditLeaderName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Multi-select state
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedTeamIds, setSelectedTeamIds] = useState<string[]>([]);

  // Delete team modal (single & bulk)
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [teamsToDelete, setTeamsToDelete] = useState<TeamWithManpower[]>([]);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [assignedCount, setAssignedCount] = useState<number>(0);

  const fetchTeamsData = useCallback(async () => {
    setLoading(true);
    try {
      const todayStr = new Date().toISOString().split("T")[0];

      // Call stored RPC get_manpower_summary or fallback to teams directly
      const { data: summaryData } = await supabase.rpc(
        "get_manpower_summary",
        { as_of_date: todayStr }
      );

      const { data: teamDetails, error: teamsErr } = await supabase
        .from("teams")
        .select("id, team_name, team_code, team_leader_name, description, is_active")
        .order("team_name", { ascending: true });

      if (teamsErr) throw teamsErr;

      const summaryMap = new Map<string, any>(
        (summaryData || []).map((s: any) => [s.team_id, s])
      );

      const combined: TeamWithManpower[] = (teamDetails || [])
        .filter((t: any) => !(t.is_active === false && isSpecialTeamRecord(t)))
        .map((t: any) => {
        const sum = summaryMap.get(t.id);
        const decoded = decodeHeadcountFromDescription(t.description);

        const target = (t.target_hc !== undefined && t.target_hc !== null && t.target_hc > 0)
          ? Number(t.target_hc)
          : (decoded.targetHC !== null ? decoded.targetHC : (sum ? Number(sum.target_hc) : 0));

        const actual = (t.actual_hc !== undefined && t.actual_hc !== null && t.actual_hc > 0)
          ? Number(t.actual_hc)
          : (decoded.actualHC !== null ? decoded.actualHC : (sum ? Number(sum.actual_hc) : 0));

        const minus = Math.max(target - actual, 0);
        const over = Math.max(actual - target, 0);
        const rate = target > 0 ? Math.round((actual / target) * 100) : null;

        return {
          id: t.id,
          team_code: cleanEmployeeId(t.team_code),
          raw_team_code: t.team_code,
          team_name: t.team_name,
          app_name: decoded.appName || null,
          team_leader_name: t.team_leader_name,
          description: decoded.cleanDescription,
          is_active: t.is_active,
          target_hc: target,
          actual_hc: actual,
          minus_hc: minus,
          over_capacity_hc: over,
          fulfillment_rate: rate,
        };
      });

      setTeams(combined);
      const validIds = new Set(combined.map((t) => t.id));
      setSelectedTeamIds((prev) => prev.filter((id) => validIds.has(id)));
    } catch (err) {
      console.error("Error fetching teams data:", err);
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    fetchTeamsData();
  }, [fetchTeamsData]);

  // Distinct existing leaders for datalist suggestion
  const existingLeaders = useMemo(() => {
    const set = new Set<string>();
    teams.forEach((t) => {
      if (t.team_leader_name && t.team_leader_name.trim()) {
        set.add(t.team_leader_name.trim());
      }
    });
    return Array.from(set).sort();
  }, [teams]);

  const openCreateForLeader = (specificLeaderName?: string) => {
    setTeamCode("-");
    setAppName("");
    setLeaderName(specificLeaderName || "");
    setTargetHC(10);
    setActualHC(0);
    setDescription("");
    setCreateError(null);
    setCreateModalOpen(true);
  };

  const openEditModal = (team: TeamWithManpower) => {
    setSelectedTeam(team);
    setEditTeamCode(cleanEmployeeId(team.team_code) || "-");
    setEditAppName(team.app_name || team.team_name);
    setEditTargetHC(team.target_hc);
    setEditActualHC(team.actual_hc);
    setEditLeaderName(team.team_leader_name || "");
    setEditDescription(team.description || "");
    setEditError(null);
    setEditModalOpen(true);
  };

  // Submit Create Team
  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateLoading(true);
    setCreateError(null);

    try {
      const finalName = appName.trim();
      if (!finalName) {
        setCreateError("Aplikasi / Tim yang dihandle wajib diisi.");
        setCreateLoading(false);
        return;
      }
      const encodedDesc = encodeHeadcountInDescription(
        description,
        Number(targetHC),
        Number(actualHC),
        finalName
      );
      const enteredCode = teamCode.trim();
      const finalTeamCode = (!enteredCode || enteredCode === "-") ? "-" : enteredCode.toUpperCase();

      const insertRes = await writeWithReusableTeamCode(
        finalTeamCode,
        async (codeToWrite) =>
          await supabase
            .from("teams")
            .insert({
              team_code: codeToWrite,
              team_name: finalName,
              team_leader_name: leaderName.trim() || null,
              description: encodedDesc,
              is_active: true,
            })
            .select("id")
            .single()
      );

      if (insertRes.error) {
        setCreateError(insertRes.error.message);
        setCreateLoading(false);
        return;
      }

      setCreateModalOpen(false);
      setTeamCode("-");
      setAppName("");
      setLeaderName("");
      setTargetHC(10);
      setActualHC(0);
      setDescription("");
      fetchTeamsData();
    } catch (err: any) {
      setCreateError(err?.message || "Gagal membuat tim.");
    } finally {
      setCreateLoading(false);
    }
  };

  // Submit Edit Team & Headcounts
  const handleSaveEditTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTeam) return;

    setEditLoading(true);
    setEditError(null);

    try {
      const finalEditName = editAppName.trim();
      if (!finalEditName) {
        setEditError("Aplikasi / Tim yang dihandle wajib diisi.");
        setEditLoading(false);
        return;
      }
      const enteredCode = editTeamCode.trim();
      const finalCode = (!enteredCode || enteredCode === "-") ? "-" : enteredCode.toUpperCase();
      const preferredCode =
        cleanEmployeeId(selectedTeam.raw_team_code || selectedTeam.team_code).toUpperCase() === finalCode
          ? selectedTeam.raw_team_code
          : null;

      const { data: { user } } = await supabase.auth.getUser();
      const encodedDesc = encodeHeadcountInDescription(
        editDescription,
        Number(editTargetHC),
        Number(editActualHC),
        finalEditName
      );

      const updateRes = await writeWithReusableTeamCode(
        finalCode,
        async (codeToWrite) =>
          await supabase
            .from("teams")
            .update({
              team_code: codeToWrite,
              team_name: finalEditName,
              team_leader_name: editLeaderName.trim() || null,
              description: encodedDesc,
            })
            .eq("id", selectedTeam.id),
        preferredCode
      );

      if (updateRes.error) throw updateRes.error;

      // Log activity
      await supabase.from("activity_logs").insert({
        actor_admin_id: user?.id || null,
        action: "UPDATE_TEAM_HEADCOUNT",
        entity_type: "teams",
        entity_id: selectedTeam.id,
        new_values: {
          team_code: finalCode,
          team_name: finalEditName,
          app_name: finalEditName,
          team_leader_name: editLeaderName,
          target_hc: editTargetHC,
          actual_hc: editActualHC,
        },
      });

      setEditModalOpen(false);
      fetchTeamsData();
    } catch (err: any) {
      setEditError(err?.message || "Gagal mengupdate tim.");
    } finally {
      setEditLoading(false);
    }
  };

  const selectedIdSet = useMemo(() => new Set(selectedTeamIds), [selectedTeamIds]);

  const selectedTeams = useMemo(
    () => teams.filter((t) => selectedIdSet.has(t.id)),
    [teams, selectedIdSet]
  );

  const toggleTeamSelection = (teamId: string) => {
    setSelectedTeamIds((prev) =>
      prev.includes(teamId) ? prev.filter((id) => id !== teamId) : [...prev, teamId]
    );
  };

  const toggleTeamsBatch = (teamIds: string[]) => {
    if (teamIds.length === 0) return;
    setSelectedTeamIds((prev) => {
      const next = new Set(prev);
      const allSelected = teamIds.every((id) => next.has(id));
      if (allSelected) {
        teamIds.forEach((id) => next.delete(id));
      } else {
        teamIds.forEach((id) => next.add(id));
      }
      return Array.from(next);
    });
  };

  const openDeleteModal = async (targets: TeamWithManpower[]) => {
    if (targets.length === 0) return;
    setTeamsToDelete(targets);
    setDeleteError(null);
    setDeleteLoading(false);
    setDeleteModalOpen(true);

    try {
      const { count } = await supabase
        .from("agent_team_assignments")
        .select("id", { count: "exact", head: true })
        .in("team_id", targets.map((t) => t.id))
        .eq("assignment_status", "active");

      setAssignedCount(count || 0);
    } catch {
      setAssignedCount(0);
    }
  };

  const handleDeleteTeams = async () => {
    if (teamsToDelete.length === 0) return;
    setDeleteLoading(true);
    setDeleteError(null);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      const targetIds = teamsToDelete.map((t) => t.id);

      // 1. Delete manpower_targets associated with selected teams
      const { error: mpErr } = await supabase
        .from("manpower_targets")
        .delete()
        .in("team_id", targetIds);

      if (mpErr) throw mpErr;

      // 2. Delete attendance records associated with selected teams
      const { error: attErr } = await supabase
        .from("attendance")
        .delete()
        .in("team_id", targetIds);

      if (attErr) throw attErr;

      // 3. Delete agent_team_assignments associated with selected teams
      const { error: asgnErr } = await supabase
        .from("agent_team_assignments")
        .delete()
        .in("team_id", targetIds);

      if (asgnErr) throw asgnErr;

      // 4. Delete the teams themselves
      const { error: teamDelErr } = await supabase
        .from("teams")
        .delete()
        .in("id", targetIds);

      if (teamDelErr) throw teamDelErr;

      // 5. Log activity
      const logEntries = teamsToDelete.map((t) => ({
        actor_admin_id: user?.id || null,
        action: "DELETE_TEAM",
        entity_type: "teams",
        entity_id: t.id,
        old_values: {
          team_name: t.team_name,
          team_code: t.team_code,
        },
      }));
      await supabase.from("activity_logs").insert(logEntries);

      const deletedSet = new Set(targetIds);
      setSelectedTeamIds((prev) => prev.filter((id) => !deletedSet.has(id)));
      setSelectionMode(false);
      setDeleteModalOpen(false);
      setTeamsToDelete([]);
      fetchTeamsData();
    } catch (err: any) {
      console.error("Error deleting teams:", err);
      setDeleteError(err?.message || "Gagal menghapus tim.");
    } finally {
      setDeleteLoading(false);
    }
  };

  const compareTeamCode = (a: TeamWithManpower, b: TeamWithManpower) => {
    const codeA = cleanEmployeeId(a.team_code);
    const codeB = cleanEmployeeId(b.team_code);
    const emptyA = codeA === "-";
    const emptyB = codeB === "-";
    if (emptyA !== emptyB) return emptyA ? 1 : -1;
    const codeCmp = codeA.localeCompare(codeB, undefined, {
      numeric: true,
      sensitivity: "base",
    });
    if (codeCmp !== 0) return codeCmp;
    return (a.app_name || a.team_name).localeCompare(b.app_name || b.team_name);
  };

  const compareTeamsByMinusAndCode = (a: TeamWithManpower, b: TeamWithManpower) => {
    const aHasMinus = a.minus_hc > 0;
    const bHasMinus = b.minus_hc > 0;
    if (aHasMinus !== bHasMinus) return aHasMinus ? -1 : 1;
    if (aHasMinus && bHasMinus && b.minus_hc !== a.minus_hc) {
      return b.minus_hc - a.minus_hc;
    }
    return compareTeamCode(a, b);
  };

  const filteredTeams = useMemo(() => {
    const q = search.trim().toLowerCase();
    return teams
      .filter((t) => {
        const cleanCode = cleanEmployeeId(t.team_code);
        return (
          !q ||
          (cleanCode !== "-" && cleanCode.toLowerCase().includes(q)) ||
          t.team_name.toLowerCase().includes(q) ||
          (t.app_name && t.app_name.toLowerCase().includes(q)) ||
          (t.team_leader_name && t.team_leader_name.toLowerCase().includes(q))
        );
      })
      .sort(compareTeamsByMinusAndCode);
  }, [teams, search]);

  const filteredTeamIds = useMemo(
    () => filteredTeams.map((t) => t.id),
    [filteredTeams]
  );

  const allFilteredSelected =
    filteredTeamIds.length > 0 && filteredTeamIds.every((id) => selectedIdSet.has(id));

  // Group teams by Team Leader (ordered from highest shortage/minus to optimal)
  const groupedByLeader = useMemo(() => {
    const map = new Map<string, TeamWithManpower[]>();

    filteredTeams.forEach((t) => {
      const leader = (t.team_leader_name && t.team_leader_name.trim())
        ? t.team_leader_name.trim()
        : "Belum Ditentukan (Tanpa Team Leader)";
      if (!map.has(leader)) {
        map.set(leader, []);
      }
      map.get(leader)!.push(t);
    });

    const groups: {
      leader_name: string;
      total_teams: number;
      total_target_hc: number;
      total_actual_hc: number;
      total_minus_hc: number;
      teams: TeamWithManpower[];
    }[] = [];

    map.forEach((leaderTeams, leader) => {
      const sortedLeaderTeams = [...leaderTeams].sort(compareTeamsByMinusAndCode);
      const totalTarget = sortedLeaderTeams.reduce((acc, curr) => acc + curr.target_hc, 0);
      const totalActual = sortedLeaderTeams.reduce((acc, curr) => acc + curr.actual_hc, 0);
      const totalMinus = sortedLeaderTeams.reduce((acc, curr) => acc + curr.minus_hc, 0);

      groups.push({
        leader_name: leader,
        total_teams: sortedLeaderTeams.length,
        total_target_hc: totalTarget,
        total_actual_hc: totalActual,
        total_minus_hc: totalMinus,
        teams: sortedLeaderTeams,
      });
    });

    groups.sort((a, b) => {
      const aHasMinus = a.total_minus_hc > 0;
      const bHasMinus = b.total_minus_hc > 0;
      if (aHasMinus !== bHasMinus) return aHasMinus ? -1 : 1;
      if (aHasMinus && bHasMinus && b.total_minus_hc !== a.total_minus_hc) {
        return b.total_minus_hc - a.total_minus_hc;
      }
      const firstCodeA = a.teams[0] ? cleanEmployeeId(a.teams[0].team_code) : "-";
      const firstCodeB = b.teams[0] ? cleanEmployeeId(b.teams[0].team_code) : "-";
      const codeCmp = firstCodeA.localeCompare(firstCodeB, undefined, {
        numeric: true,
        sensitivity: "base",
      });
      if (codeCmp !== 0) return codeCmp;
      if (a.leader_name.startsWith("Belum Ditentukan")) return 1;
      if (b.leader_name.startsWith("Belum Ditentukan")) return -1;
      return a.leader_name.localeCompare(b.leader_name);
    });

    return groups;
  }, [filteredTeams]);

  const totalTargetAll = filteredTeams.reduce((sum, t) => sum + t.target_hc, 0);
  const totalActualAll = filteredTeams.reduce((sum, t) => sum + t.actual_hc, 0);
  const totalTandemNeeded = filteredTeams.reduce((sum, t) => sum + t.minus_hc, 0);

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#25232A]">{tr("Tim & Manpower")}</h2>
          <p className="text-xs text-[#77727A]">
            {tr("Pengelompokan tim & aplikasi berdasarkan Team Leader, target kuota, dan kebutuhan tandem agent.")}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/workforce/allocation"
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#EEE7E9] bg-white hover:bg-[#FAF1F3] text-xs font-semibold text-[#9B6672] transition-colors shadow-xs"
          >
            <Sparkles className="w-4 h-4 text-[#9B6672]" />
            <span>{tr("Alokasi Tandem")}</span>
          </Link>
          <button
            onClick={() => openCreateForLeader("")}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#EEC0C8] hover:bg-[#E39CA9] text-xs font-semibold text-[#9B6672] transition-colors shadow-xs w-fit cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{tr("Buat Tim / Aplikasi Baru")}</span>
          </button>
        </div>
      </div>

      {/* Summary KPI Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div className="p-4 bg-white rounded-xl border border-[#EEE7E9] shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] text-[#77727A] font-semibold block">
              {tr("Total Team Leader")}
            </span>
            <span className="text-2xl font-bold font-tnum text-[#25232A]">
              {existingLeaders.length}
            </span>
          </div>
          <div className="p-2.5 rounded-lg bg-purple-50 text-[#8B5CF6]">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 bg-white rounded-xl border border-[#EEE7E9] shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] text-[#77727A] font-semibold block">
              {tr("Total Kuota Target")}
            </span>
            <span className="text-2xl font-bold font-tnum text-[#25232A]">
              {totalTargetAll}
            </span>
          </div>
          <div className="p-2.5 rounded-lg bg-blue-50 text-[#557DA8]">
            <Target className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 bg-white rounded-xl border border-[#EEE7E9] shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] text-[#77727A] font-semibold block">
              {tr("Total Realisasi Saat Ini")}
            </span>
            <span className="text-2xl font-bold font-tnum text-[#9B6672]">
              {totalActualAll}
            </span>
          </div>
          <div className="p-2.5 rounded-lg bg-pink-50 text-[#9B6672]">
            <Building2 className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 bg-white rounded-xl border border-[#EEE7E9] shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] text-[#C65D69] font-semibold block">
              {tr("Kebutuhan Agent")}
            </span>
            <span className="text-2xl font-bold font-tnum text-[#C65D69]">
              {totalTandemNeeded} {tr("Agent")}
            </span>
          </div>
          <div className="p-2.5 rounded-lg bg-rose-50 text-[#C65D69]">
            <TrendingDown className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Search Toolbar & View Switcher */}
      <div className="bg-white p-3 rounded-xl border border-[#EEE7E9] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#77727A] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tr("Cari nama Team Leader, nama tim, aplikasi, atau kode tim...")}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
          />
        </div>
        <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
          <button
            type="button"
            onClick={() => {
              if (selectionMode) {
                setSelectionMode(false);
                setSelectedTeamIds([]);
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

          <div className="flex items-center gap-1 border border-[#EEE7E9] p-0.5 rounded-lg bg-gray-50">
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
              <span>{tr("Tabel Semua Tim")}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Bulk Action Bar */}
      {(selectionMode || selectedTeamIds.length > 0) && (
        <div className="bg-[#FAF1F3] px-4 py-2.5 rounded-xl border border-[#EEC0C8] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 text-xs">
            <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-full bg-[#9B6672] text-white font-bold font-tnum">
              {selectedTeamIds.length}
            </span>
            <span className="font-semibold text-[#25232A]">
              {selectedTeamIds.length > 0
                ? tr("tim dipilih untuk aksi massal")
                : tr("Mode pilih aktif — centang tim yang ingin dipilih")}
            </span>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {!allFilteredSelected && filteredTeamIds.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  setSelectedTeamIds((prev) =>
                    Array.from(new Set([...prev, ...filteredTeamIds]))
                  )
                }
                className="px-3 py-1.5 rounded-lg bg-white border border-[#EEE7E9] hover:border-[#EEC0C8] text-xs font-semibold text-[#9B6672] transition-colors cursor-pointer"
              >
                {tr("Pilih Semua (")}{filteredTeamIds.length})
              </button>
            )}
            {selectedTeamIds.length > 0 && (
              <button
                type="button"
                onClick={() => setSelectedTeamIds([])}
                className="px-3 py-1.5 rounded-lg bg-white border border-[#EEE7E9] hover:bg-gray-50 text-xs font-medium text-[#77727A] transition-colors cursor-pointer"
              >
                {tr("Kosongkan Pilihan")}
              </button>
            )}
            <button
              type="button"
              disabled={selectedTeamIds.length === 0}
              onClick={() => openDeleteModal(selectedTeams)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-50 disabled:cursor-not-allowed text-xs font-semibold text-white transition-colors shadow-xs cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{tr("Hapus Terpilih (")}{selectedTeamIds.length})</span>
            </button>
          </div>
        </div>
      )}

      {/* Content: Grouped by Leader or Flat Table */}
      {viewMode === "grouped" ? (
        <div className="space-y-4">
          {loading ? (
            <div className="bg-white p-8 rounded-xl border border-[#EEE7E9] text-center text-xs text-[#77727A]">
              <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-[#9B6672]" />
              <span>{tr("Memuat data tim dan pengelompokan Team Leader...")}</span>
            </div>
          ) : groupedByLeader.length === 0 ? (
            <div className="bg-white p-8 rounded-xl border border-[#EEE7E9] text-center text-xs text-[#77727A]">
              {tr("Belum ada data tim atau team leader yang ditemukan.")}
            </div>
          ) : (
            groupedByLeader.map((group) => {
              const isUnassignedLeader = group.leader_name.startsWith("Belum Ditentukan");
              const groupTeamIds = group.teams.map((t) => t.id);
              const groupSelectedCount = groupTeamIds.filter((id) =>
                selectedIdSet.has(id)
              ).length;
              const allGroupSelected =
                groupTeamIds.length > 0 && groupSelectedCount === groupTeamIds.length;
              return (
                <div
                  key={group.leader_name}
                  className="bg-white rounded-xl border border-[#EEE7E9] shadow-xs overflow-hidden"
                >
                  {/* Leader Group Header */}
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
                          {groupSelectedCount > 0 && (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#9B6672] text-white">
                              {groupSelectedCount} {tr("dipilih")}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#77727A] mt-0.5">
                          {tr("Menangani portofolio tim & aplikasi operasional di bawah pengawasan Team Leader ini.")}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap self-end md:self-center">
                      <div className="flex items-center gap-2 text-xs bg-white px-3 py-1.5 rounded-lg border border-[#EEE7E9]">
                        <span className="text-[#77727A]">{tr("Target:")}{" "}<strong className="text-[#25232A]">{group.total_target_hc}</strong></span>
                        <span className="text-gray-300">|</span>
                        <span className="text-[#77727A]">{tr("Realisasi:")}{" "}<strong className="text-[#9B6672]">{group.total_actual_hc}</strong></span>
                        <span className="text-gray-300">|</span>
                        {group.total_minus_hc > 0 ? (
                          <span className="font-bold text-[#C65D69]">{tr("Kurang")}{" "}{group.total_minus_hc} {tr("HC")}</span>
                        ) : (
                          <span className="font-semibold text-[#238568]">{tr("Optimal")}</span>
                        )}
                      </div>

                      <button
                        onClick={() => openCreateForLeader(isUnassignedLeader ? "" : group.leader_name)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#EEC0C8] hover:bg-[#E39CA9] text-xs font-semibold text-[#9B6672] transition-colors shadow-2xs cursor-pointer"
                        title={tr("Tambah tim atau aplikasi baru untuk leader ini")}
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{tr("+ Tim/Aplikasi")}</span>
                      </button>
                    </div>
                  </div>

                  {/* Table of Teams & Apps under this Leader */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#FAF1F3]/40 border-b border-[#EEE7E9] text-[#77727A] uppercase text-[10px] font-semibold tracking-wider">
                        <tr>
                          {selectionMode && (
                            <th className="py-2.5 pl-4 pr-2 w-10">
                              <input
                                type="checkbox"
                                checked={allGroupSelected}
                                onChange={() => toggleTeamsBatch(groupTeamIds)}
                                aria-label={`Pilih semua tim di grup ${group.leader_name}`}
                                title={tr("Pilih semua tim di grup ini")}
                                className="w-4 h-4 rounded border-[#EEE7E9] accent-[#9B6672] focus:ring-[#EEC0C8] cursor-pointer align-middle"
                              />
                            </th>
                          )}
                          <th className="py-2.5 px-4">{tr("Aplikasi / Tim yang Dihandle")}</th>
                          <th className="py-2.5 px-4 text-center">{tr("Target HC")}</th>
                          <th className="py-2.5 px-4 text-center">{tr("Actual HC")}</th>
                          <th className="py-2.5 px-4 text-center">{tr("Kebutuhan Tandem")}</th>
                          <th className="py-2.5 px-4 text-center">{tr("Pemenuhan")}</th>
                          <th className="py-2.5 px-4 text-right">{tr("Aksi")}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EEE7E9] text-[#25232A]">
                        {group.teams.map((team) => {
                          const isSelected = selectedIdSet.has(team.id);
                          return (
                          <tr
                            key={team.id}
                            className={`transition-colors ${
                              isSelected ? "bg-[#FAF1F3]/70" : "hover:bg-[#FAF1F3]/30"
                            }`}
                          >
                            {selectionMode && (
                              <td className="py-3 pl-4 pr-2 w-10">
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={() => toggleTeamSelection(team.id)}
                                  aria-label={`Pilih tim ${team.app_name || team.team_name}`}
                                  className="w-4 h-4 rounded border-[#EEE7E9] accent-[#9B6672] focus:ring-[#EEC0C8] cursor-pointer align-middle"
                                />
                              </td>
                            )}
                            <td className="py-3 px-4">
                              <div className="font-semibold text-[#25232A]">
                                {team.app_name || team.team_name}
                              </div>
                              {cleanEmployeeId(team.team_code) !== "-" && (
                                <div className="text-[10px] text-[#77727A] font-mono mt-0.5">
                                  {tr("Kode:")}{" "}{cleanEmployeeId(team.team_code)}
                                </div>
                              )}
                            </td>
                            <td className="py-3 px-4 text-center font-bold font-tnum text-sm text-[#25232A]">
                              {team.target_hc}
                            </td>
                            <td className="py-3 px-4 text-center font-bold font-tnum text-sm text-[#9B6672]">
                              {team.actual_hc}
                            </td>
                            <td className="py-3 px-4 text-center">
                              {team.minus_hc > 0 ? (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-[#C65D69] border border-rose-200">
                                  {tr("Butuh")}{" "}{team.minus_hc} {tr("Agent")}
                                </span>
                              ) : team.over_capacity_hc > 0 ? (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-[#C58A35] border border-amber-200">
                                  +{team.over_capacity_hc} {tr("Over")}
                                </span>
                              ) : (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-[#238568] border border-emerald-200">
                                  {tr("Optimal (0)")}
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-center font-bold font-tnum">
                              {team.fulfillment_rate !== null ? `${team.fulfillment_rate}%` : "N/A"}
                            </td>
                            <td className="py-3 px-4 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  onClick={() => openEditModal(team)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#FAF1F3] hover:bg-[#EEC0C8]/40 text-[#9B6672] font-semibold text-[11px] border border-[#EEC0C8]/50 transition-colors cursor-pointer"
                                  title={tr("Edit tim / aplikasi")}
                                >
                                  <Edit2 className="w-3 h-3" />
                                  <span>{tr("Edit")}</span>
                                </button>
                                <button
                                  onClick={() => openDeleteModal([team])}
                                  className="inline-flex items-center gap-1 p-1 rounded-md text-[#77727A] hover:text-[#C65D69] hover:bg-rose-50 transition-colors border border-transparent hover:border-rose-200 cursor-pointer"
                                  title={tr("Hapus tim")}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                                <Link
                                  href={`/workforce/teams/${team.id}`}
                                  className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[#77727A] hover:text-[#25232A] hover:underline"
                                >
                                  <span>{tr("Detail")}</span>
                                  <ChevronRight className="w-3.5 h-3.5" />
                                </Link>
                              </div>
                            </td>
                          </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : (
        /* Flat Table View */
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
                        disabled={filteredTeamIds.length === 0}
                        onChange={() => toggleTeamsBatch(filteredTeamIds)}
                        aria-label={tr("Pilih semua tim yang tampil")}
                        title={tr("Pilih semua tim yang tampil")}
                        className="w-4 h-4 rounded border-[#EEE7E9] accent-[#9B6672] focus:ring-[#EEC0C8] cursor-pointer align-middle disabled:opacity-50"
                      />
                    </th>
                  )}
                  <th className="py-3 px-4">{tr("Aplikasi / Tim yang Dihandle")}</th>
                  <th className="py-3 px-4">{tr("Team Leader")}</th>
                  <th className="py-3 px-4 text-center">{tr("Jumlah Ditetapkan (Target)")}</th>
                  <th className="py-3 px-4 text-center">{tr("Jumlah Realisasi Saat Ini")}</th>
                  <th className="py-3 px-4 text-center">{tr("Kebutuhan Tandem")}</th>
                  <th className="py-3 px-4 text-center">{tr("Pemenuhan")}</th>
                  <th className="py-3 px-4 text-right">{tr("Aksi")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEE7E9] text-[#25232A]">
                {loading ? (
                  <tr>
                    <td colSpan={selectionMode ? 8 : 7} className="py-8 text-center text-[#77727A]">
                      {tr("Memuat data tim dan headcount...")}
                    </td>
                  </tr>
                ) : filteredTeams.length === 0 ? (
                  <tr>
                    <td colSpan={selectionMode ? 8 : 7} className="py-8 text-center text-[#77727A]">
                      {tr("Tidak ada tim yang ditemukan.")}
                    </td>
                  </tr>
                ) : (
                  filteredTeams.map((team) => {
                    const isSelected = selectedIdSet.has(team.id);
                    return (
                    <tr
                      key={team.id}
                      className={`transition-colors group ${
                        isSelected ? "bg-[#FAF1F3]/80" : "hover:bg-[#FAF1F3]/40"
                      }`}
                    >
                      {selectionMode && (
                        <td className="py-3 pl-4 pr-2 w-10">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleTeamSelection(team.id)}
                            aria-label={`Pilih tim ${team.app_name || team.team_name}`}
                            className="w-4 h-4 rounded border-[#EEE7E9] accent-[#9B6672] focus:ring-[#EEC0C8] cursor-pointer align-middle"
                          />
                        </td>
                      )}
                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#25232A] group-hover:text-[#9B6672]">
                          {team.app_name || team.team_name}
                        </div>
                        {cleanEmployeeId(team.team_code) !== "-" && (
                          <div className="text-[10px] text-[#77727A] font-mono mt-0.5">
                            {tr("Kode:")}{" "}{cleanEmployeeId(team.team_code)}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-[#77727A] font-medium">
                        {team.team_leader_name || "-"}
                      </td>
                      <td className="py-3 px-4 text-center font-bold font-tnum text-sm text-[#25232A]">
                        {team.target_hc}
                      </td>
                      <td className="py-3 px-4 text-center font-bold font-tnum text-sm text-[#9B6672]">
                        {team.actual_hc}
                      </td>
                      <td className="py-3 px-4 text-center">
                        {team.minus_hc > 0 ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-[#C65D69] border border-rose-200">
                            {tr("Butuh")}{" "}{team.minus_hc} {tr("Agent")}
                          </span>
                        ) : team.over_capacity_hc > 0 ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-[#C58A35] border border-amber-200">
                            +{team.over_capacity_hc} {tr("Over")}
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-[#238568] border border-emerald-200">
                            {tr("Optimal (0)")}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center font-bold font-tnum">
                        {team.fulfillment_rate !== null ? `${team.fulfillment_rate}%` : "N/A"}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => openEditModal(team)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#FAF1F3] hover:bg-[#EEC0C8]/40 text-[#9B6672] font-semibold text-[11px] border border-[#EEC0C8]/50 transition-colors cursor-pointer"
                            title={tr("Edit nama tim dan jumlah agent")}
                          >
                            <Edit2 className="w-3 h-3" />
                            <span>{tr("Edit")}</span>
                          </button>
                          <button
                            onClick={() => openDeleteModal([team])}
                            className="inline-flex items-center gap-1 p-1 rounded-md text-[#77727A] hover:text-[#C65D69] hover:bg-rose-50 transition-colors border border-transparent hover:border-rose-200 cursor-pointer"
                            title={tr("Hapus tim")}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                          <Link
                            href={`/workforce/teams/${team.id}`}
                            className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[#77727A] hover:text-[#25232A] hover:underline"
                          >
                            <span>{tr("Detail")}</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </Link>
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
      )}

      {/* Edit Modal for Team Name & Agent Headcounts */}
      {editModalOpen && selectedTeam && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg border border-[#EEE7E9] w-full max-w-md p-6 space-y-4">
            <div>
              <h3 className="text-base font-bold text-[#25232A]">
                {tr("Edit Tim & Jumlah Agent")}
              </h3>
              <p className="text-xs text-[#77727A]">
                {tr("Perbarui data Team Leader, aplikasi/tim, kode tim, dan kuota agent.")}
              </p>
            </div>

            {editError && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-[#C65D69] text-xs">
                {editError}
              </div>
            )}

            <form onSubmit={handleSaveEditTeam} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#25232A] mb-1">
                  {tr("Nama Team Leader")}{" "}<span className="text-[#C65D69]">*</span>
                </label>
                <input
                  type="text"
                  required
                  list="team-leader-options"
                  value={editLeaderName}
                  onChange={(e) => setEditLeaderName(e.target.value)}
                  placeholder={tr("Ketik manual nama Team Leader")}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                />
                <span className="text-[10px] text-[#77727A] mt-0.5 block">
                  {tr("Pengelompokan tim & manpower dikelompokkan berdasarkan nama ini.")}
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#25232A] mb-1">
                  {tr("Aplikasi / Tim yang Dihandle")}{" "}<span className="text-[#C65D69]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={editAppName}
                  onChange={(e) => setEditAppName(e.target.value)}
                  placeholder={tr("Ketik manual, contoh: RPD S1, PG S1&S2, DR 900+ atau Web CRM")}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                />
                <span className="text-[10px] text-[#77727A] mt-0.5 block">
                  {tr("Nama aplikasi atau tim operasional yang dihandle.")}
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#25232A] mb-1">
                  {tr("Kode Tim")}
                </label>
                <input
                  type="text"
                  value={editTeamCode}
                  onChange={(e) => setEditTeamCode(e.target.value)}
                  onBlur={() => {
                    if (!editTeamCode.trim()) setEditTeamCode("-");
                  }}
                  placeholder={tr("Contoh: RPD, PG, DR")}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A] uppercase font-mono"
                />
                <span className="text-[10px] text-[#77727A] mt-0.5 block">
                  {tr("Kode singkatan tim operasional (masukkan \"-\" jika tanpa kode tim).")}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#25232A] mb-1">
                    {tr("Jumlah Ditetapkan (Target)")}{" "}<span className="text-[#C65D69]">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={editTargetHC}
                    onChange={(e) => setEditTargetHC(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A] font-bold"
                  />
                  <span className="text-[10px] text-[#77727A]">
                    {tr("Kuota ideal tim")}
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#25232A] mb-1">
                    {tr("Jumlah Actual Saat Ini")}{" "}<span className="text-[#C65D69]">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={editActualHC}
                    onChange={(e) => setEditActualHC(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#9B6672] font-bold"
                  />
                  <span className="text-[10px] text-[#77727A]">
                    {tr("Personil riil bertugas")}
                  </span>
                </div>
              </div>

              {/* Dynamic Gap Preview */}
              <div className="p-2.5 bg-[#FAF1F3] rounded-lg border border-[#EEC0C8]/50 flex items-center justify-between text-xs">
                <span className="text-[#77727A] font-medium">{tr("Kebutuhan Tandem:")}</span>
                <span className="font-bold text-[#C65D69]">
                  {Math.max(editTargetHC - editActualHC, 0)} {tr("Agent")}
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#25232A] mb-1">
                  {tr("Deskripsi / Catatan Tambahan")}
                </label>
                <textarea
                  rows={2}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  placeholder={tr("Catatan portofolio, shift kerja, dll...")}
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
                  className="px-4 py-1.5 rounded-lg bg-[#EEC0C8] hover:bg-[#E39CA9] text-xs font-semibold text-[#9B6672] transition-colors flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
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

      {/* Create Team Modal */}
      {createModalOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg border border-[#EEE7E9] w-full max-w-md p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div>
              <h3 className="text-base font-bold text-[#25232A]">{tr("Buat Tim / Aplikasi Baru")}</h3>
              <p className="text-xs text-[#77727A]">
                {tr("Input manual nama Team Leader, tim, serta aplikasi yang di-handle.")}
              </p>
            </div>

            {createError && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-[#C65D69] text-xs">
                {createError}
              </div>
            )}

            <form onSubmit={handleCreateTeam} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#25232A] mb-1">
                  {tr("Nama Team Leader")}{" "}<span className="text-[#C65D69]">*</span>
                </label>
                <input
                  type="text"
                  required
                  list="team-leader-options"
                  value={leaderName}
                  onChange={(e) => setLeaderName(e.target.value)}
                  placeholder={tr("Ketik manual, contoh: Supervisor Budi Santoso")}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                />
                <datalist id="team-leader-options">
                  {existingLeaders.map((lead) => (
                    <option key={lead} value={lead} />
                  ))}
                </datalist>
                <span className="text-[10px] text-[#77727A] mt-0.5 block">
                  {tr("Pengelompokan tim & manpower dikelompokkan berdasarkan nama ini.")}
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#25232A] mb-1">
                  {tr("Aplikasi / Tim yang Dihandle")}{" "}<span className="text-[#C65D69]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={appName}
                  onChange={(e) => setAppName(e.target.value)}
                  placeholder={tr("Ketik manual, contoh: RPD S1, PG S1&S2, DR 900+ atau Web CRM")}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                />
                <span className="text-[10px] text-[#77727A] mt-0.5 block">
                  {tr("Aplikasi atau tim operasional yang di-handle oleh Team Leader ini.")}
                </span>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-[#25232A]">
                    {tr("Kode Tim")}
                  </label>
                </div>
                <input
                  type="text"
                  value={teamCode}
                  onChange={(e) => setTeamCode(e.target.value)}
                  onBlur={() => {
                    if (!teamCode.trim()) setTeamCode("-");
                  }}
                  placeholder={tr("Contoh: ECHO")}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A] uppercase font-mono"
                />
                <span className="text-[10px] text-[#77727A]">{tr("Otomatis diisi \"-\" jika kosong")}</span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#25232A] mb-1">
                    {tr("Jumlah Ditetapkan (Target)")}{" "}<span className="text-[#C65D69]">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={targetHC}
                    onChange={(e) => setTargetHC(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A] font-bold"
                  />
                  <span className="text-[10px] text-[#77727A]">
                    {tr("Kuota ideal tim")}
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#25232A] mb-1">
                    {tr("Jumlah Actual Saat Ini")}{" "}<span className="text-[#C65D69]">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={actualHC}
                    onChange={(e) => setActualHC(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#9B6672] font-bold"
                  />
                  <span className="text-[10px] text-[#77727A]">
                    {tr("Personil riil bertugas")}
                  </span>
                </div>
              </div>

              {/* Dynamic Gap Preview */}
              <div className="p-2.5 bg-[#FAF1F3] rounded-lg border border-[#EEC0C8]/50 flex items-center justify-between text-xs">
                <span className="text-[#77727A] font-medium">{tr("Kebutuhan Tandem:")}</span>
                <span className="font-bold text-[#C65D69]">
                  {Math.max(targetHC - actualHC, 0)} {tr("Agent")}
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#25232A] mb-1">
                  {tr("Deskripsi / Catatan Tambahan")}
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={tr("Tugas tim, fokus portofolio, shift kerja...")}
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
                  disabled={createLoading}
                  className="px-4 py-1.5 rounded-lg bg-[#EEC0C8] hover:bg-[#E39CA9] text-xs font-semibold text-[#9B6672] transition-colors flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  {createLoading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>{tr("Menyimpan...")}</span>
                    </>
                  ) : (
                    <span>{tr("Simpan Tim & Aplikasi")}</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Team Confirmation Modal */}
      {deleteModalOpen && teamsToDelete.length > 0 && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg border border-[#EEE7E9] w-full max-w-md p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 text-[#C65D69] flex items-center justify-center shrink-0 border border-rose-200">
                <Trash2 className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <h3 className="text-base font-bold text-[#25232A]">
                  {teamsToDelete.length > 1
                    ? `Hapus ${teamsToDelete.length} Tim Operasional`
                    : tr("Hapus Tim Operasional")}
                </h3>
                {teamsToDelete.length === 1 ? (
                  <p className="text-xs text-[#77727A] mt-0.5">
                    {tr("Apakah Anda yakin ingin menghapus tim")}{" "}
                    <strong className="text-[#25232A]">
                      {teamsToDelete[0].app_name || teamsToDelete[0].team_name}
                    </strong>{" "}
                    ({cleanEmployeeId(teamsToDelete[0].team_code)})?
                  </p>
                ) : (
                  <p className="text-xs text-[#77727A] mt-0.5">
                    {tr("Apakah Anda yakin ingin menghapus")}{" "}
                    <strong className="text-[#25232A]">{teamsToDelete.length} {tr("tim")}</strong>{" "}
                    {tr("yang dipilih secara bersamaan?")}
                  </p>
                )}
              </div>
            </div>

            {teamsToDelete.length > 1 && (
              <div className="max-h-40 overflow-y-auto border border-[#EEE7E9] rounded-lg divide-y divide-[#EEE7E9] bg-[#FAF1F3]/30">
                {teamsToDelete.map((t) => (
                  <div
                    key={t.id}
                    className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-[#25232A] truncate">
                        {t.app_name || t.team_name}
                      </div>
                      <div className="text-[10px] text-[#77727A] truncate">
                        {tr("TL:")}{" "}{t.team_leader_name || "-"}
                      </div>
                    </div>
                    {cleanEmployeeId(t.team_code) !== "-" && (
                      <span className="text-[10px] font-mono text-[#77727A] shrink-0">
                        {cleanEmployeeId(t.team_code)}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}

            {assignedCount > 0 && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs space-y-1">
                <div className="font-semibold text-[#C58A35] flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>
                    {tr("Perhatian:")}{" "}{teamsToDelete.length > 1 ? tr("Tim Terpilih") : tr("Tim")} {tr("Memiliki")}{" "}
                    {assignedCount} {tr("Personil Aktif")}
                  </span>
                </div>
                <p className="text-[11px] text-[#77727A]">
                  {tr("Menghapus")}{" "}{teamsToDelete.length > 1 ? tr("tim-tim") : tr("tim")} {tr("ini akan sekaligus melepaskan penugasan")}{" "}{assignedCount} {tr("agent yang sedang aktif.")}
                </p>
              </div>
            )}

            {deleteError && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-[#C65D69] text-xs">
                {deleteError}
              </div>
            )}

            <div className="p-2.5 bg-gray-50 rounded-lg border border-gray-200 text-[11px] text-[#77727A]">
              {tr("Tindakan ini permanen dan data tim yang dipilih akan dihapus dari sistem.")}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#EEE7E9]">
              <button
                type="button"
                onClick={() => setDeleteModalOpen(false)}
                disabled={deleteLoading}
                className="px-3.5 py-2 rounded-lg border border-[#EEE7E9] text-xs font-medium text-[#77727A] hover:bg-[#FAF1F3] cursor-pointer"
              >
                {tr("Batal")}
              </button>
              <button
                type="button"
                onClick={handleDeleteTeams}
                disabled={deleteLoading}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-xs font-semibold text-white transition-colors flex items-center gap-1.5 disabled:opacity-50 cursor-pointer shadow-xs"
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
                      {teamsToDelete.length > 1
                        ? `Hapus ${teamsToDelete.length} Tim Sekarang`
                        : tr("Hapus Tim Sekarang")}
                    </span>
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
