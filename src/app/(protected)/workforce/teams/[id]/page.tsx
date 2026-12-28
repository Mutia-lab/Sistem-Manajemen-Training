"use client";

import React, { useEffect, useState, useCallback, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { formatDate, cleanEmployeeId } from "@/lib/utils";
import {
  encodeHeadcountInDescription,
  decodeHeadcountFromDescription,
  writeWithReusableTeamCode,
} from "@/lib/team-headcount";
import { formatAssignmentTypeLabel } from "@/lib/assignment-type";
import {
  ArrowLeft,
  Building2,
  Users,
  Target,
  Plus,
  Calendar,
  History,
  TrendingDown,
  Loader2,
  Edit3,
  Trash2,
  AlertTriangle,
  AppWindow,
} from "lucide-react";
import { useLanguage } from "@/lib/i18n/context";

interface TeamDetail {
  id: string;
  team_code: string;
  team_name: string;
  app_name: string | null;
  team_leader_name: string | null;
  description: string | null;
  target_hc: number;
  actual_hc: number;
  is_active: boolean;
}

interface AssignedAgent {
  assignment_id: string;
  agent_id: string;
  employee_id: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  start_date: string;
  assignment_type: string;
  notes?: string | null;
}

export default function TeamDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { tr } = useLanguage();
  const resolvedParams = use(params);
  const teamId = resolvedParams.id;
  const router = useRouter();
  const supabase = createClient();

  const [team, setTeam] = useState<TeamDetail | null>(null);
  const [roster, setRoster] = useState<AssignedAgent[]>([]);
  const [loading, setLoading] = useState(true);

  // Edit team modal
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editTeamCode, setEditTeamCode] = useState("-");
  const [editAppName, setEditAppName] = useState("");
  const [editTargetHC, setEditTargetHC] = useState<number>(0);
  const [editActualHC, setEditActualHC] = useState<number>(0);
  const [editLeaderName, setEditLeaderName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Delete team modal
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const loadTeamData = useCallback(async () => {
    setLoading(true);
    try {
      // 1. Team details
      const { data: teamData, error: teamErr } = await supabase
        .from("teams")
        .select("*")
        .eq("id", teamId)
        .single();

      if (teamErr) throw teamErr;

      // Extract headcount from columns or fallback description metadata
      const decoded = decodeHeadcountFromDescription(teamData.description);
      const targetHC = (teamData.target_hc !== undefined && teamData.target_hc !== null && teamData.target_hc > 0)
        ? Number(teamData.target_hc)
        : (decoded.targetHC !== null ? decoded.targetHC : 0);
      const actualHC = (teamData.actual_hc !== undefined && teamData.actual_hc !== null && teamData.actual_hc > 0)
        ? Number(teamData.actual_hc)
        : (decoded.actualHC !== null ? decoded.actualHC : 0);

      setTeam({
        ...teamData,
        app_name: decoded.appName || null,
        description: decoded.cleanDescription,
        target_hc: targetHC,
        actual_hc: actualHC,
      });
      setEditTeamCode(cleanEmployeeId(teamData.team_code) || "-");
      setEditAppName(decoded.appName || teamData.team_name);
      setEditTargetHC(targetHC);
      setEditActualHC(actualHC);
      setEditLeaderName(teamData.team_leader_name || "");
      setEditDescription(decoded.cleanDescription || "");

      // 2. Active assigned agents
      const { data: assignData } = await supabase
        .from("agent_team_assignments")
        .select(`
          id,
          agent_id,
          start_date,
          assignment_type,
          notes,
          agents (
            id,
            employee_id,
            full_name,
            phone,
            email,
            employment_status
          )
        `)
        .eq("team_id", teamId)
        .eq("assignment_status", "active")
        .order("start_date", { ascending: false });

      if (assignData) {
        const mapped: AssignedAgent[] = assignData
          .filter((a: any) => a.agents?.employment_status === "active")
          .map((a: any) => ({
            assignment_id: a.id,
            agent_id: a.agents?.id || a.agent_id,
            employee_id: a.agents?.employee_id || "N/A",
            full_name: a.agents?.full_name || "Unknown",
            phone: a.agents?.phone || null,
            email: a.agents?.email || null,
            start_date: a.start_date,
            assignment_type: a.assignment_type,
            notes: a.notes || null,
          }));
        setRoster(mapped);
      }
    } catch (err) {
      console.error("Error loading team data:", err);
    } finally {
      setLoading(false);
    }
  }, [teamId, supabase]);

  useEffect(() => {
    loadTeamData();
  }, [loadTeamData]);

  const handleSaveTeamEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEditLoading(true);
    setEditError(null);

    try {
      const finalName = editAppName.trim();
      if (!finalName) {
        setEditError("Aplikasi / Tim yang dihandle wajib diisi.");
        setEditLoading(false);
        return;
      }

      const enteredCode = editTeamCode.trim();
      const finalCode = (!enteredCode || enteredCode === "-") ? "-" : enteredCode.toUpperCase();
      const preferredCode =
        team && cleanEmployeeId(team.team_code).toUpperCase() === finalCode
          ? team.team_code
          : null;

      const { data: { user } } = await supabase.auth.getUser();
      const encodedDesc = encodeHeadcountInDescription(
        editDescription,
        Number(editTargetHC),
        Number(editActualHC),
        finalName
      );

      const updateRes = await writeWithReusableTeamCode(
        finalCode,
        async (codeToWrite) =>
          await supabase
            .from("teams")
            .update({
              team_code: codeToWrite,
              team_name: finalName,
              team_leader_name: editLeaderName.trim() || null,
              description: encodedDesc,
            })
            .eq("id", teamId),
        preferredCode
      );

      if (updateRes.error) throw updateRes.error;

      await supabase.from("activity_logs").insert({
        actor_admin_id: user?.id || null,
        action: "UPDATE_TEAM_HEADCOUNT",
        entity_type: "teams",
        entity_id: teamId,
        new_values: {
          team_code: finalCode,
          team_name: finalName,
          target_hc: editTargetHC,
          actual_hc: editActualHC,
        },
      });

      setEditModalOpen(false);
      loadTeamData();
    } catch (err: any) {
      console.error("Save team edit error:", err);
      setEditError(err?.message || "Gagal memperbarui tim.");
    } finally {
      setEditLoading(false);
    }
  };

  const handleDeleteTeam = async () => {
    if (!team) return;
    setDeleteLoading(true);
    setDeleteError(null);

    try {
      const { data: { user } } = await supabase.auth.getUser();

      // 1. Delete manpower_targets associated with this team
      await supabase
        .from("manpower_targets")
        .delete()
        .eq("team_id", teamId);

      // 2. Delete attendance records associated with this team
      await supabase
        .from("attendance")
        .delete()
        .eq("team_id", teamId);

      // 3. Delete agent_team_assignments associated with this team
      const { error: asgnErr } = await supabase
        .from("agent_team_assignments")
        .delete()
        .eq("team_id", teamId);

      if (asgnErr) throw asgnErr;

      // 4. Delete the team itself
      const { error: teamDelErr } = await supabase
        .from("teams")
        .delete()
        .eq("id", teamId);

      if (teamDelErr) throw teamDelErr;

      // 5. Log activity
      await supabase.from("activity_logs").insert({
        actor_admin_id: user?.id || null,
        action: "DELETE_TEAM",
        entity_type: "teams",
        entity_id: teamId,
        old_values: {
          team_name: team.team_name,
          team_code: team.team_code,
        },
      });

      setDeleteModalOpen(false);
      router.push("/workforce/teams");
    } catch (err: any) {
      console.error("Error deleting team:", err);
      setDeleteError(err?.message || "Gagal menghapus tim.");
    } finally {
      setDeleteLoading(false);
    }
  };

  const currentTarget = team?.target_hc ?? 0;
  const currentActual = team?.actual_hc ?? 0;
  const minusHC = Math.max(currentTarget - currentActual, 0);
  const fulfillment =
    currentTarget > 0 ? Math.round((currentActual / currentTarget) * 100) : null;

  if (loading && !team) {
    return (
      <div className="p-8 text-center text-xs text-[#77727A]">
        {tr("Memuat detail tim...")}
      </div>
    );
  }

  if (!team) {
    return (
      <div className="p-8 text-center text-xs text-[#C65D69]">
        {tr("Tim tidak ditemukan.")}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div>
        <Link
          href="/workforce/teams"
          className="inline-flex items-center gap-1.5 text-xs text-[#77727A] hover:text-[#25232A] transition-colors mb-3"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{tr("Kembali ke daftar tim")}</span>
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-[#FAF1F3] text-[#9B6672] flex items-center justify-center font-bold text-base shadow-xs">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-[#25232A]">
                  {team.app_name || team.team_name}
                </h2>
                {cleanEmployeeId(team.team_code) !== "-" && (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-[#FAF1F3] text-[#9B6672] border border-[#EEC0C8]/50">
                    {cleanEmployeeId(team.team_code)}
                  </span>
                )}
              </div>
              <p className="text-xs text-[#77727A] mt-0.5 flex items-center gap-2 flex-wrap">
                <span>{tr("Team Leader:")}{" "}<strong>{team.team_leader_name || tr("Belum ditentukan")}</strong></span>
                {team.description && <span>• {team.description}</span>}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setDeleteError(null);
                setDeleteModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-rose-200 bg-rose-50/50 hover:bg-rose-100 text-xs font-semibold text-[#C65D69] transition-colors shadow-xs"
            >
              <Trash2 className="w-3.5 h-3.5 text-[#C65D69]" />
              <span>{tr("Hapus Tim")}</span>
            </button>
            <button
              onClick={() => setEditModalOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#EEC0C8] hover:bg-[#E39CA9] text-xs font-semibold text-[#9B6672] transition-colors shadow-xs w-fit"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>{tr("Edit Data & Headcount Tim")}</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI Headcount Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-4 bg-white rounded-xl border border-[#EEE7E9] shadow-xs">
          <span className="text-[11px] text-[#77727A] font-semibold block mb-1">
            {tr("Jumlah Ditetapkan (Target)")}
          </span>
          <div className="text-2xl font-bold font-tnum text-[#25232A]">
            {currentTarget}
          </div>
          <span className="text-[10px] text-[#77727A] block mt-0.5">
            {tr("Kuota ideal yang ditentukan")}
          </span>
        </div>

        <div className="p-4 bg-white rounded-xl border border-[#EEE7E9] shadow-xs">
          <span className="text-[11px] text-[#77727A] font-semibold block mb-1">
            {tr("Jumlah Realisasi Saat Ini")}
          </span>
          <div className="text-2xl font-bold font-tnum text-[#9B6672]">
            {currentActual}
          </div>
          <span className="text-[10px] text-[#77727A] block mt-0.5">
            {tr("Personil aktif bertugas")}
          </span>
        </div>

        <div className="p-4 bg-white rounded-xl border border-[#EEE7E9] shadow-xs">
          <span className="text-[11px] text-[#C65D69] font-semibold block mb-1">
            {tr("Kebutuhan Tandem (Kekurangan HC)")}
          </span>
          <div className="text-2xl font-bold font-tnum text-[#C65D69]">
            {minusHC}
          </div>
          <span className="text-[10px] text-[#77727A] block mt-0.5">
            {tr("Kekurangan personil tandem")}
          </span>
        </div>

        <div className="p-4 bg-white rounded-xl border border-[#EEE7E9] shadow-xs">
          <span className="text-[11px] text-[#77727A] font-semibold block mb-1">
            {tr("Pemenuhan Headcount")}
          </span>
          <div className="text-2xl font-bold font-tnum text-emerald-700">
            {fulfillment !== null ? `${fulfillment}%` : "N/A"}
          </div>
          <span className="text-[10px] text-[#77727A] block mt-0.5">
            {currentActual} {tr("dari")}{" "}{currentTarget} {tr("target")}
          </span>
        </div>
      </div>

      {/* Active Team Roster */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#25232A] flex items-center gap-2">
            <Users className="w-4 h-4 text-[#9B6672]" />
            <span>{tr("Daftar Personil Tim Aktif (")}{roster.length} {tr("Agent)")}</span>
          </h3>
          <Link
            href="/workforce/allocation"
            className="text-xs text-[#9B6672] hover:underline font-semibold"
          >
            {tr("Alokasikan agent tandem ke tim ini →")}
          </Link>
        </div>

        <div className="bg-white rounded-xl border border-[#EEE7E9] shadow-xs overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF1F3] border-b border-[#EEE7E9] text-[#77727A] uppercase text-[10px] font-semibold tracking-wider">
              <tr>
                <th className="py-3 px-4">{tr("Employee ID & Nama")}</th>
                <th className="py-3 px-4">{tr("Kontak")}</th>
                <th className="py-3 px-4">{tr("Tipe Penugasan")}</th>
                <th className="py-3 px-4">{tr("Tanggal Mulai Tandem")}</th>
                <th className="py-3 px-4 text-right">{tr("Aksi")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEE7E9] text-[#25232A]">
              {roster.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-[#77727A]">
                    {tr("Belum ada agent yang ditugaskan ke tim ini.")}
                  </td>
                </tr>
              ) : (
                roster.map((agent) => (
                  <tr key={agent.assignment_id} className="hover:bg-[#FAF1F3]/40 transition-colors">
                    <td className="py-3 px-4">
                      <Link
                        href={`/training/agents/${agent.agent_id}`}
                        className="font-semibold text-[#25232A] hover:text-[#9B6672]"
                      >
                        {agent.full_name}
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
                      <span className="px-2 py-0.5 rounded-full bg-pink-50 text-[#9B6672] border border-pink-200 text-[11px] font-medium">
                        {formatAssignmentTypeLabel(agent.assignment_type, agent.notes)}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-[#77727A]">
                      {formatDate(agent.start_date)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Link
                        href={`/workforce/assignments?agent_id=${agent.agent_id}`}
                        className="text-[11px] text-[#9B6672] hover:underline font-medium"
                      >
                        {tr("Transfer / Kelola")}
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Team Modal */}
      {editModalOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg border border-[#EEE7E9] w-full max-w-md p-6 space-y-4">
            <div>
              <h3 className="text-base font-bold text-[#25232A]">
                {tr("Edit Tim & Headcount")}
              </h3>
              <p className="text-xs text-[#77727A]">
                {tr("Perbarui nama tim, kuota agent yang ditetapkan, dan jumlah actual saat ini.")}
              </p>
            </div>

            {editError && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-[#C65D69] text-xs">
                {editError}
              </div>
            )}

            <form onSubmit={handleSaveTeamEdit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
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
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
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
                  <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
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
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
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
                </div>
              </div>

              <div className="p-3 bg-[#FAF1F3] rounded-lg border border-[#EEC0C8]/50 flex items-center justify-between text-xs">
                <span className="text-[#77727A] font-medium">{tr("Kebutuhan Tandem:")}</span>
                <span className="font-bold text-[#C65D69]">
                  {Math.max(editTargetHC - editActualHC, 0)} {tr("Agent")}
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
                  {tr("Nama Team Leader")}
                </label>
                <input
                  type="text"
                  value={editLeaderName}
                  onChange={(e) => setEditLeaderName(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
                  {tr("Deskripsi Tim")}
                </label>
                <textarea
                  rows={2}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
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
      {/* Delete Team Confirmation Modal */}
      {deleteModalOpen && team && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg border border-[#EEE7E9] w-full max-w-md p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 text-[#C65D69] flex items-center justify-center shrink-0 border border-rose-200">
                <Trash2 className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <h3 className="text-base font-bold text-[#25232A]">{tr("Hapus Tim Operasional")}</h3>
                <p className="text-xs text-[#77727A] mt-0.5">
                  {tr("Apakah Anda yakin ingin menghapus tim")}{" "}<strong className="text-[#25232A]">{team.team_name}</strong> ({cleanEmployeeId(team.team_code)})?
                </p>
              </div>
            </div>

            {roster.length > 0 && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs space-y-1">
                <div className="font-semibold text-[#C58A35] flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{tr("Perhatian: Tim Memiliki")}{" "}{roster.length} {tr("Personil Aktif")}</span>
                </div>
                <p className="text-[11px] text-[#77727A]">
                  {tr("Menghapus tim ini akan sekaligus melepaskan penugasan")}{" "}{roster.length} {tr("agent yang sedang terdaftar di tim ini.")}
                </p>
              </div>
            )}

            {deleteError && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-[#C65D69] text-xs">
                {deleteError}
              </div>
            )}

            <div className="p-2.5 bg-gray-50 rounded-lg border border-gray-200 text-[11px] text-[#77727A]">
              {tr("Tindakan ini permanen. Anda akan dialihkan kembali ke daftar tim.")}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#EEE7E9]">
              <button
                type="button"
                onClick={() => setDeleteModalOpen(false)}
                disabled={deleteLoading}
                className="px-3.5 py-2 rounded-lg border border-[#EEE7E9] text-xs font-medium text-[#77727A] hover:bg-[#FAF1F3]"
              >
                {tr("Batal")}
              </button>
              <button
                type="button"
                onClick={handleDeleteTeam}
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
                    <span>{tr("Hapus Tim Sekarang")}</span>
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
