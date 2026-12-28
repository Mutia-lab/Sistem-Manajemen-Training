"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import {
  formatDate,
  cleanEmployeeId,
  compareEmployeeIdDesc,
  resolveTrainingOutcome,
} from "@/lib/utils";
import {
  encodeHeadcountInDescription,
  decodeHeadcountFromDescription,
  isSpecialTeamRecord,
} from "@/lib/team-headcount";
import {
  Users,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Loader2,
  Sparkles,
} from "lucide-react";
import { useLanguage } from "@/lib/i18n/context";

interface TeamAllocationPlan {
  team_id: string;
  team_code: string;
  team_name: string;
  app_name: string | null;
  team_leader_name: string | null;
  raw_description: string | null;
  target_hc: number; // Jumlah yang ditetapkan
  actual_hc: number; // Jumlah actual tim saat ini
  minus_hc: number;  // Kebutuhan agent tandem
  allocated_count: number;
  active_tandem_count: number;
  is_dirty?: boolean;
}

function decodeSavedAllocation(desc: string | null | undefined): {
  savedAlloc: number | null;
  cleanDesc: string;
} {
  if (!desc) return { savedAlloc: null, cleanDesc: "" };
  const match = desc.match(/<!--alloc:(\d+)-->/);
  if (!match) return { savedAlloc: null, cleanDesc: desc };
  return {
    savedAlloc: parseInt(match[1], 10),
    cleanDesc: desc.replace(match[0], "").trim(),
  };
}

function encodeSavedAllocation(desc: string, allocCount: number): string {
  const clean = desc.replace(/<!--alloc:\d+-->/g, "").trim();
  if (allocCount <= 0) return clean;
  return clean ? `${clean} <!--alloc:${allocCount}-->` : `<!--alloc:${allocCount}-->`;
}

interface PassedCandidate {
  agent_id: string;
  employee_id: string;
  full_name: string;
  batch_code: string;
  final_score: number | null;
  history_id: string | null;
  status_label: string;
}

export default function AllocationPlanningPage() {
  const { tr } = useLanguage();
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [candidates, setCandidates] = useState<PassedCandidate[]>([]);
  const [teamsPlan, setTeamsPlan] = useState<TeamAllocationPlan[]>([]);
  const [startDate, setStartDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [confirming, setConfirming] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadPlanningData = useCallback(async () => {
    setLoading(true);
    try {
      const todayStr = new Date().toISOString().split("T")[0];

      // 1. Get all active agents & their latest training histories
      const [agentsRes, historiesRes, activeAssignRes] = await Promise.all([
        supabase
          .from("agents")
          .select("id, employee_id, full_name, employment_status")
          .eq("employment_status", "active")
          .order("full_name", { ascending: true }),
        supabase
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
          .order("created_at", { ascending: false }),
        supabase
          .from("agent_team_assignments")
          .select("id, agent_id, team_id, assignment_type, source_training_history_id, notes, start_date, teams(id, team_code, team_name)")
          .eq("assignment_status", "active"),
      ]);

      if (agentsRes.error) throw agentsRes.error;
      if (historiesRes.error) throw historiesRes.error;

      // Count active training/tandem allocated agents per operational team
      const activeTeamCountMap = new Map<string, number>();
      (activeAssignRes.data || []).forEach((a: any) => {
        if (!a.team_id || (a.teams && isSpecialTeamRecord(a.teams))) return;
        const noteLower = (a.notes || "").toLowerCase();
        const isFromTrainingOrAllocation =
          Boolean(a.source_training_history_id) ||
          noteLower.includes("auto-allocated") ||
          noteLower.includes("dialokasikan");
        if (isFromTrainingOrAllocation) {
          activeTeamCountMap.set(a.team_id, (activeTeamCountMap.get(a.team_id) || 0) + 1);
        }
      });

      // Only agents already assigned to a non-special operational team are excluded
      const assignedSet = new Set(
        (activeAssignRes.data || [])
          .filter((a: any) => !a.teams || !isSpecialTeamRecord(a.teams))
          .map((a: any) => a.agent_id)
      );

      // Map latest training history per agent (resolving fallback tandem tags)
      const latestGradMap = new Map<string, any>();
      (historiesRes.data || []).forEach((h: any) => {
        if (latestGradMap.has(h.agent_id)) return;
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
          latestGradMap.set(h.agent_id, { ...h, resolved_result: outcome.final_result });
        }
      });

      const availableCandidates: PassedCandidate[] = [];
      (agentsRes.data || []).forEach((ag: any) => {
        if (assignedSet.has(ag.id)) return;
        const grad = latestGradMap.get(ag.id);
        if (grad) {
          availableCandidates.push({
            agent_id: ag.id,
            employee_id: cleanEmployeeId(ag.employee_id),
            full_name: ag.full_name,
            batch_code: grad.training_batches?.batch_code || "-",
            final_score:
              grad.final_score !== null && grad.final_score !== undefined
                ? Number(grad.final_score)
                : null,
            history_id: grad.id,
            status_label:
              grad.resolved_result === "passed"
                ? "Lulus Training"
                : "Tandem (Siap Alokasi)",
          });
        }
      });

      availableCandidates.sort((a, b) =>
        compareEmployeeIdDesc(a.employee_id, a.full_name, b.employee_id, b.full_name)
      );

      setCandidates(availableCandidates);

      // 2. Fetch active teams cleanly without querying non-existent columns
      const { data: summaryData } = await supabase.rpc("get_manpower_summary", {
        as_of_date: todayStr,
      });
      const summaryMap = new Map(
        (summaryData || []).map((s: any) => [s.team_id, s])
      );

      const { data: basicTeams, error: teamsErr } = await supabase
        .from("teams")
        .select("id, team_code, team_name, team_leader_name, description, is_active")
        .order("team_name", { ascending: true });

      if (teamsErr) throw teamsErr;

      let remainingPool = availableCandidates.length;

      const mappedTeams: TeamAllocationPlan[] = (basicTeams || [])
        .filter((b: any) => !(b.is_active === false && isSpecialTeamRecord(b)))
        .map((b: any) => {
          const sum: any = summaryMap.get(b.id);
          const decoded = decodeHeadcountFromDescription(b.description);
          const { savedAlloc, cleanDesc } = decodeSavedAllocation(
            decoded.cleanDescription
          );
          const target =
            b.target_hc !== undefined && b.target_hc !== null && Number(b.target_hc) > 0
              ? Number(b.target_hc)
              : decoded.targetHC !== null
              ? decoded.targetHC
              : sum
              ? Number(sum.target_hc)
              : 0;
          const actual =
            b.actual_hc !== undefined && b.actual_hc !== null && Number(b.actual_hc) > 0
              ? Number(b.actual_hc)
              : decoded.actualHC !== null
              ? decoded.actualHC
              : sum
              ? Number(sum.actual_hc)
              : 0;
          const minus = Math.max(target - actual, 0);

          return {
            team_id: b.id,
            team_code: cleanEmployeeId(b.team_code),
            team_name: b.team_name,
            app_name: decoded.appName || null,
            team_leader_name: b.team_leader_name || null,
            raw_description: cleanDesc,
            target_hc: target,
            actual_hc: actual,
            minus_hc: minus,
            allocated_count: savedAlloc !== null ? savedAlloc : -1,
            active_tandem_count: activeTeamCountMap.get(b.id) || 0,
            is_dirty: false,
          };
        });

      // Sort by minus_hc descending so shortage teams appear first, then by team name
      mappedTeams.sort(
        (a, b) =>
          b.minus_hc - a.minus_hc ||
          (a.app_name || a.team_name).localeCompare(b.app_name || b.team_name)
      );

      // Keep saved allocation if present; otherwise auto-assign recommendation
      const planned = mappedTeams.map((t) => {
        if (t.allocated_count >= 0) {
          return t;
        }
        const canTake = Math.min(t.minus_hc, remainingPool);
        remainingPool -= canTake;
        return {
          ...t,
          allocated_count: canTake,
        };
      });

      setTeamsPlan(planned);
    } catch (err: any) {
      console.error("Error loading allocation data:", err);
      setErrorMessage(err?.message || "Gagal memuat data alokasi.");
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    loadPlanningData();

    const channel = supabase
      .channel("allocation-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "teams" },
        () => loadPlanningData()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "agent_team_assignments" },
        () => loadPlanningData()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [loadPlanningData, supabase]);

  // Edit target, actual, or allocated_count directly in allocation table
  const handleEditTeamField = (
    teamId: string,
    field: "target_hc" | "actual_hc" | "allocated_count",
    value: number
  ) => {
    setTeamsPlan((prev) =>
      prev.map((t) => {
        if (t.team_id === teamId) {
          const updated = {
            ...t,
            [field]: Math.max(0, value),
            is_dirty: true,
          };
          updated.minus_hc = Math.max(updated.target_hc - updated.actual_hc, 0);
          return updated;
        }
        return t;
      })
    );
  };

  const totalAllocated = teamsPlan.reduce(
    (sum, t) => sum + t.allocated_count,
    0
  );
  const hasDirtyHeadcounts = teamsPlan.some((t) => t.is_dirty);
  const totalTandemNeeded = teamsPlan.reduce(
    (sum, t) => sum + t.minus_hc,
    0
  );
  const remainingCandidates = candidates.length - totalAllocated;

  // Confirm Allocation & Headcount Transaction
  const handleCommitAllocation = async () => {
    if (totalAllocated === 0 && !hasDirtyHeadcounts) {
      setErrorMessage("Belum ada alokasi agent atau perubahan headcount yang perlu disimpan.");
      return;
    }

    setConfirming(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const { data: { user } } = await supabase.auth.getUser();

      let candidateIndex = 0;
      const assignmentsToInsert: any[] = [];

      for (const team of teamsPlan) {
        const additionalNeeded = Math.max(
          0,
          team.allocated_count - team.active_tandem_count
        );
        if (additionalNeeded > 0) {
          for (let i = 0; i < additionalNeeded; i++) {
            const candidate = candidates[candidateIndex];
            if (candidate) {
              assignmentsToInsert.push({
                agent_id: candidate.agent_id,
                team_id: team.team_id,
                source_training_history_id: candidate.history_id || null,
                start_date: startDate,
                assignment_status: "active" as const,
                assignment_type: "tandem" as const,
                notes: "Auto-allocated via tandem planning",
                created_by: user?.id || null,
              });
              candidateIndex++;
            }
          }
        }

        if (team.allocated_count > 0 || team.is_dirty) {
          const encodedHeadcountDesc = encodeHeadcountInDescription(
            team.raw_description,
            team.target_hc,
            team.actual_hc,
            team.app_name || team.team_name
          );
          const encodedDesc = encodeSavedAllocation(
            encodedHeadcountDesc,
            team.allocated_count
          );

          const { error: descErr } = await supabase
            .from("teams")
            .update({ description: encodedDesc })
            .eq("id", team.team_id);

          if (descErr) throw descErr;
        }
      }

      if (assignmentsToInsert.length > 0) {
        // Close any active TRAINING / FREE AGENT special-team assignments first
        const allocatedAgentIds = assignmentsToInsert.map((a) => a.agent_id);
        const { data: activeSpecials } = await supabase
          .from("agent_team_assignments")
          .select("id, start_date")
          .eq("assignment_status", "active")
          .in("agent_id", allocatedAgentIds);

        for (const ex of activeSpecials || []) {
          const safeEndDate =
            ex.start_date && ex.start_date > startDate ? ex.start_date : startDate;
          const { error: closeErr } = await supabase
            .from("agent_team_assignments")
            .update({
              assignment_status: "ended",
              end_date: safeEndDate,
              notes: "Dialokasikan ke tim operasional melalui Perencanaan Alokasi",
            })
            .eq("id", ex.id);
          if (closeErr) throw closeErr;
        }

        let { error: insertErr } = await supabase
          .from("agent_team_assignments")
          .insert(assignmentsToInsert);

        // Defensive retry if created_by profile FK fails
        if (
          insertErr &&
          insertErr.message.includes("created_by")
        ) {
          const fallbackPayload = assignmentsToInsert.map((item) => ({
            ...item,
            created_by: null,
          }));
          const retryRes = await supabase
            .from("agent_team_assignments")
            .insert(fallbackPayload);
          insertErr = retryRes.error;
        }

        if (insertErr) throw insertErr;

        try {
          await supabase.from("activity_logs").insert({
            actor_admin_id: user?.id || null,
            action: "CONFIRM_ALLOCATION",
            entity_type: "agent_team_assignments",
            new_values: {
              total_allocated: assignmentsToInsert.length,
              date: startDate,
            },
          });
        } catch {
          // ignore audit log errors
        }
      }

      if (assignmentsToInsert.length > 0) {
        setSuccessMessage(
          `Berhasil mengalokasikan ${assignmentsToInsert.length} agent tandem dan memperbarui jumlah actual tim!`
        );
      } else {
        setSuccessMessage(
          "Perubahan Target & Realisasi Headcount tim berhasil disimpan!"
        );
      }
      await loadPlanningData();
    } catch (err: any) {
      console.error("Commit allocation error:", err);
      setErrorMessage(err?.message || "Gagal menyimpan alokasi agent.");
    } finally {
      setConfirming(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#25232A]">
            {tr("Perencanaan Alokasi Agent Tandem")}
          </h2>
          <p className="text-xs text-[#77727A]">
            {tr("Input & edit jumlah actual tim dan jumlah agent yang ditetapkan untuk melihat tim mana yang membutuhkan agent tandem.")}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-[#25232A]">{tr("Tanggal Mulai:")}</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="px-3 py-1.5 text-xs rounded-lg border border-[#EEE7E9] bg-white text-[#25232A] focus:outline-none focus:border-[#EEC0C8]"
            />
          </div>
        </div>
      </div>

      {/* Status Alerts */}
      {successMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-[#238568] text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span className="font-semibold">{successMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-[#C65D69] text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Summary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-4 bg-white rounded-xl border border-[#EEE7E9] shadow-xs">
          <span className="text-[11px] text-[#77727A] block mb-1">
            {tr("Total Agent yang Dialokasikan")}
          </span>
          <div className="text-2xl font-bold font-tnum text-[#9B6672]">
            {totalAllocated} {tr("Agent")}
          </div>
          <span className="text-[10px] text-[#77727A] block mt-0.5">
            {tr("Jumlah agent yang direncanakan ke tim")}
          </span>
        </div>

        <div className="p-4 bg-white rounded-xl border border-[#EEE7E9] shadow-xs">
          <span className="text-[11px] text-[#C65D69] block mb-1">
            {tr("Total Kebutuhan Tandem (Kekurangan HC)")}
          </span>
          <div className="text-2xl font-bold font-tnum text-[#C65D69]">
            {totalTandemNeeded} {tr("Agent")}
          </div>
          <span className="text-[10px] text-[#77727A] block mt-0.5">
            {tr("Dihitung dari selisih Target & Realisasi tim")}
          </span>
        </div>
      </div>

      {/* Interactive Table with Input & Edit for Actual & Target */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#9B6672]" />
            <h3 className="text-sm font-bold text-[#25232A]">
              {tr("Tabel Alokasi Tim & Kebutuhan Tandem")}
            </h3>
          </div>
          <span className="text-xs text-[#77727A]">
            {tr("*Anda dapat mengubah Jumlah Ditetapkan dan Realisasi secara langsung pada kolom tabel di bawah")}
          </span>
        </div>

        <div className="bg-white rounded-xl border border-[#EEE7E9] shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF1F3] border-b border-[#EEE7E9] text-[#77727A] uppercase text-[10px] font-semibold tracking-wider">
                <tr>
                  <th className="py-3 px-4">{tr("Aplikasi / Tim & Team Leader")}</th>
                  <th className="py-3 px-4 text-center">{tr("Jumlah Ditetapkan (Target)")}</th>
                  <th className="py-3 px-4 text-center">{tr("Jumlah Realisasi Saat Ini")}</th>
                  <th className="py-3 px-4 text-center">{tr("Kebutuhan Tandem (Kekurangan HC)")}</th>
                  <th className="py-3 px-4 text-center">{tr("Alokasikan Agent")}</th>
                  <th className="py-3 px-4 text-center">{tr("Proyeksi Realisasi")}</th>
                  <th className="py-3 px-4 text-center">{tr("Sisa Kebutuhan")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEE7E9] text-[#25232A]">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-[#77727A]">
                      {tr("Memuat data tim dan alokasi tandem...")}
                    </td>
                  </tr>
                ) : teamsPlan.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-[#77727A]">
                      {tr("Belum ada data tim aktif.")}
                    </td>
                  </tr>
                ) : (
                  teamsPlan.map((team) => {
                    const projectedActual = team.actual_hc + team.allocated_count;
                    const projectedMinus = Math.max(
                      team.target_hc - projectedActual,
                      0
                    );
                    const projectedOver = Math.max(
                      projectedActual - team.target_hc,
                      0
                    );
                    const hasAllocatedAgent =
                      team.minus_hc > 0 &&
                      (team.allocated_count > 0 || team.active_tandem_count > 0);

                    return (
                      <tr
                        key={team.team_id}
                        className={`transition-colors ${
                          hasAllocatedAgent
                            ? "bg-sky-50/80 hover:bg-sky-100/70"
                            : team.minus_hc > 0
                              ? "bg-rose-50/20 hover:bg-rose-50/40"
                              : "hover:bg-[#FAF1F3]/40"
                        }`}
                      >
                        {/* Team Name & Leader */}
                        <td
                          className={`py-3 px-4 ${
                            hasAllocatedAgent ? "border-l-4 border-l-sky-500" : ""
                          }`}
                        >
                          <div className="font-semibold text-[#25232A]">
                            {team.app_name || team.team_name}
                          </div>
                          {team.team_leader_name && (
                            <div className="text-[10px] text-[#77727A]">
                              {team.team_leader_name}
                            </div>
                          )}
                          {hasAllocatedAgent && (
                            <div className="flex flex-wrap items-center gap-1 mt-1">
                              {team.active_tandem_count > 0 && (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-sky-100 text-sky-800 border border-sky-200">
                                  {tr("Sudah Dialokasi")} ({team.active_tandem_count} {tr("Agent")})
                                </span>
                              )}
                              {team.allocated_count > 0 && (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-[#238568] border border-emerald-200">
                                  {tr("Rencana Alokasi")} (+{team.allocated_count} {tr("Agent")})
                                </span>
                              )}
                            </div>
                          )}
                        </td>

                        {/* Input/Edit Target HC */}
                        <td className="py-3 px-4 text-center">
                          <input
                            type="number"
                            min="0"
                            value={team.target_hc}
                            onChange={(e) =>
                              handleEditTeamField(
                                team.team_id,
                                "target_hc",
                                parseInt(e.target.value) || 0
                              )
                            }
                            className="w-20 px-2 py-1 text-xs text-center rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] font-bold font-tnum text-[#25232A]"
                            title={tr("Edit kuota yang ditetapkan")}
                          />
                        </td>

                        {/* Input/Edit Actual HC */}
                        <td className="py-3 px-4 text-center">
                          <input
                            type="number"
                            min="0"
                            value={team.actual_hc}
                            onChange={(e) =>
                              handleEditTeamField(
                                team.team_id,
                                "actual_hc",
                                parseInt(e.target.value) || 0
                              )
                            }
                            className="w-20 px-2 py-1 text-xs text-center rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] font-bold font-tnum text-[#9B6672]"
                            title={tr("Edit jumlah personil riil saat ini")}
                          />
                        </td>

                        {/* Minus HC (Tandem Needed) */}
                        <td className="py-3 px-4 text-center">
                          {team.minus_hc > 0 ? (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-[#C65D69] border border-rose-200">
                              {tr("Butuh")}{" "}{team.minus_hc} {tr("Agent")}
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-[#238568] border border-emerald-200">
                              {tr("Terpenuhi (0)")}
                            </span>
                          )}
                        </td>

                        {/* Allocated count */}
                        <td className="py-3 px-4 text-center">
                          <input
                            type="number"
                            min="0"
                            max={Math.max(candidates.length, team.minus_hc + 10)}
                            value={team.allocated_count}
                            onChange={(e) =>
                              handleEditTeamField(
                                team.team_id,
                                "allocated_count",
                                parseInt(e.target.value) || 0
                              )
                            }
                            className="w-20 px-2.5 py-1 text-xs text-center rounded-lg border border-[#EEC0C8] focus:outline-none focus:ring-1 focus:ring-[#EEC0C8] font-bold text-[#9B6672] font-tnum bg-[#FAF1F3]"
                            title={tr("Tentukan jumlah agent tandem yang dialokasikan")}
                          />
                        </td>

                        {/* Projected Actual */}
                        <td className="py-3 px-4 text-center font-bold font-tnum text-emerald-700">
                          {projectedActual}
                        </td>

                        {/* Remaining Gap */}
                        <td className="py-3 px-4 text-center font-bold font-tnum">
                          {projectedOver > 0 ? (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-sky-50 text-sky-700 border border-sky-200">
                              {tr("Plus")} {projectedOver} {tr("Agent")}
                            </span>
                          ) : projectedMinus === 0 ? (
                            <span className="text-emerald-700">{tr("0 (Lengkap)")}</span>
                          ) : (
                            <span className="text-[#C65D69]">-{projectedMinus}</span>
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

        {/* Action Button */}
        {(errorMessage || successMessage) && (
          <div
            className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
              errorMessage
                ? "bg-rose-50 border-rose-200 text-[#C65D69]"
                : "bg-emerald-50 border-emerald-200 text-[#238568]"
            }`}
          >
            {errorMessage ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            <span>{errorMessage || successMessage}</span>
          </div>
        )}
        <div className="p-4 bg-white rounded-xl border border-[#EEE7E9] shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="text-xs text-[#77727A]">
            {tr("Menyimpan alokasi akan langsung memperbarui jumlah actual tim dan menambahkan penugasan tandem ke database.")}
          </div>
          <button
            type="button"
            onClick={handleCommitAllocation}
            disabled={confirming || (totalAllocated === 0 && !hasDirtyHeadcounts)}
            className="px-5 py-2.5 rounded-lg bg-[#EEC0C8] hover:bg-[#E39CA9] text-xs font-semibold text-[#9B6672] transition-colors flex items-center justify-center gap-2 disabled:opacity-50 shadow-xs cursor-pointer"
          >
            {confirming ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{tr("Menyimpan Alokasi & Headcount...")}</span>
              </>
            ) : (
              <>
                <span>
                  {totalAllocated > 0
                    ? `Simpan Perubahan & Alokasi (${totalAllocated} Agent)`
                    : tr("Simpan Perubahan Headcount")}
                </span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
