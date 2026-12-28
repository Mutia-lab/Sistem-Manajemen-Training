"use client";

import React, { useEffect, useState, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  Users,
  GraduationCap,
  UserCheck,
  Building2,
  TrendingDown,
  CalendarCheck,
  Percent,
  RefreshCw,
  Clock,
  ArrowUpRight,
  Bell,
} from "lucide-react";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  LineChart,
  Line,
  CartesianGrid,
} from "recharts";
import Link from "next/link";
import { useLanguage } from "@/lib/i18n/context";
import {
  decodeHeadcountFromDescription,
  isFreeAgentTeamRecord,
  isSpecialTeamRecord,
  isTrainingTeamRecord,
} from "@/lib/team-headcount";
import { cleanEmployeeId, formatDate, resolveTrainingOutcome } from "@/lib/utils";
import {
  syncRemainingOneDayTrainingNotifications,
  TrainingReminderItem,
} from "@/lib/training-reminders";

interface DashboardMetrics {
  inTrainingAgents: number;
  activeOperationalAgents: number;
  passedAwaitingAllocation: number;
  totalTargetHC: number;
  totalActualHC: number;
  freeAgentCount: number;
  totalManpowerShortage: number;
  presentToday: number;
  attendanceRateToday: number;
}

export default function DashboardPage() {
  const { tr } = useLanguage();
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useState<DashboardMetrics>({
    inTrainingAgents: 0,
    activeOperationalAgents: 0,
    passedAwaitingAllocation: 0,
    totalTargetHC: 0,
    totalActualHC: 0,
    freeAgentCount: 0,
    totalManpowerShortage: 0,
    presentToday: 0,
    attendanceRateToday: 0,
  });

  const [trainingDistribution, setTrainingDistribution] = useState<
    { name: string; value: number; color: string }[]
  >([]);
  const [teamFulfillmentData, setTeamFulfillmentData] = useState<
    { team: string; target: number; actual: number; shortage: number }[]
  >([]);
  const [recentNotifications, setRecentNotifications] = useState<
    { id: string; title: string; message: string; type: string; created_at: string }[]
  >([]);
  const [trainingReminders, setTrainingReminders] = useState<TrainingReminderItem[]>([]);

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    try {
      const todayStr = new Date().toISOString().split("T")[0];

      const [
        agentsRes,
        historiesRes,
        assignmentsRes,
        teamsRes,
        manpowerRes,
        attendanceRes,
        notifsRes,
      ] = await Promise.all([
        supabase
          .from("agents")
          .select("id, employment_status")
          .eq("employment_status", "active"),
        supabase
          .from("agent_training_history")
          .select("agent_id, training_status, final_result, outcome_notes, created_at")
          .order("created_at", { ascending: false }),
        supabase
          .from("agent_team_assignments")
          .select(
            "agent_id, team_id, assignment_status, teams(id, team_name, team_code)"
          )
          .eq("assignment_status", "active"),
        supabase
          .from("teams")
          .select("id, team_name, team_code, description, is_active")
          .order("team_name", { ascending: true }),
        supabase.rpc("get_manpower_summary", {
          as_of_date: todayStr,
        }),
        supabase
          .from("attendance")
          .select("status")
          .eq("attendance_date", todayStr),
        supabase
          .from("notifications")
          .select("id, title, message, type, created_at")
          .order("created_at", { ascending: false })
          .limit(4),
      ]);

      // Map active assignments & latest training outcome per Master Data Agent
      const operationalAssignedAgentIds = new Set<string>();
      const freeAgentActiveIds = new Set<string>();
      const activeTeamByAgent = new Map<string, any>();

      (assignmentsRes.data || []).forEach((asgn: any) => {
        const team = asgn.teams;
        if (asgn.agent_id && !activeTeamByAgent.has(asgn.agent_id)) {
          activeTeamByAgent.set(asgn.agent_id, team || null);
        }
        if (team && isFreeAgentTeamRecord(team) && asgn.agent_id) {
          freeAgentActiveIds.add(asgn.agent_id);
        } else if (team && !isSpecialTeamRecord(team) && asgn.agent_id) {
          operationalAssignedAgentIds.add(asgn.agent_id);
        }
      });

      const latestOutcomeByAgent = new Map<
        string,
        { training_status: string; final_result: string }
      >();
      const allHistories = historiesRes.data || [];

      allHistories.forEach((h: any) => {
        const outcome = resolveTrainingOutcome(
          h.training_status,
          h.final_result,
          h.outcome_notes
        );
        if (h.agent_id && !latestOutcomeByAgent.has(h.agent_id)) {
          latestOutcomeByAgent.set(h.agent_id, outcome);
        }
      });

      // 1, 3 & 6. Master Data Agent counts & pipeline distribution:
      // - Dalam Pelatihan: active agents still in training OR tandem
      // - Dalam Tandem: active agents in tandem only
      let inTrainingAndTandemCount = 0;
      let inTandemCount = 0;
      let inTraining = 0;
      let passed = 0;
      let failed = 0;
      let pending = 0;

      (agentsRes.data || []).forEach((ag: any) => {
        const outcome = latestOutcomeByAgent.get(ag.id);
        const activeTeam = activeTeamByAgent.get(ag.id);
        const isTrainingTeam = Boolean(
          activeTeam && isTrainingTeamRecord(activeTeam)
        );

        if (outcome?.final_result === "passed") {
          passed++;
          return;
        }
        if (
          outcome &&
          (outcome.final_result === "failed" ||
            outcome.final_result === "repeat_batch" ||
            outcome.final_result === "resigned")
        ) {
          failed++;
          return;
        }

        const isTandem = Boolean(
          outcome &&
            (outcome.training_status === "tandem" ||
              outcome.final_result === "tandem" ||
              outcome.final_result === "tandem_recommended" ||
              outcome.final_result === "tandem_not_recommended")
        );

        const isTrainingStatus = Boolean(
          outcome &&
            (outcome.training_status === "registered" ||
              outcome.training_status === "in_training" ||
              outcome.training_status === "evaluation")
        );

        if (isTandem) {
          inTandemCount++;
        }
        if (isTandem || isTrainingStatus || isTrainingTeam) {
          inTrainingAndTandemCount++;
        }

        if (isTandem || outcome?.training_status === "in_training" || isTrainingTeam) {
          inTraining++;
        } else if (outcome) {
          pending++;
        }
      });

      setTrainingDistribution([
        { name: "Dalam Pelatihan", value: inTraining, color: "#EEC0C8" },
        { name: "Lulus", value: passed, color: "#238568" },
        { name: "Evaluasi/Menunggu", value: pending, color: "#C58A35" },
        { name: "Tidak Lulus/Keluar", value: failed, color: "#C65D69" },
      ]);

      // 4. Manpower summary matching Tim & Manpower (teams table + decoded description HC + RPC fallback)
      const summaryMap = new Map<string, any>(
        ((manpowerRes.data as any[]) || []).map((s: any) => [s.team_id, s])
      );

      let sumTarget = 0;
      let sumActual = 0;
      let sumShortage = 0;
      const chartTeamData: {
        team: string;
        target: number;
        actual: number;
        shortage: number;
      }[] = [];

      const operationalTeams = (teamsRes.data || []).filter(
        (t: any) => !(t.is_active === false && isSpecialTeamRecord(t))
      );

      operationalTeams.forEach((t: any) => {
        const sum = summaryMap.get(t.id);
        const decoded = decodeHeadcountFromDescription(t.description);

        const target =
          t.target_hc !== undefined &&
          t.target_hc !== null &&
          Number(t.target_hc) > 0
            ? Number(t.target_hc)
            : decoded.targetHC !== null
              ? decoded.targetHC
              : sum
                ? Number(sum.target_hc)
                : 0;

        const actual =
          t.actual_hc !== undefined &&
          t.actual_hc !== null &&
          Number(t.actual_hc) > 0
            ? Number(t.actual_hc)
            : decoded.actualHC !== null
              ? decoded.actualHC
              : sum
                ? Number(sum.actual_hc)
                : 0;

        const shortage = Math.max(target - actual, 0);

        sumTarget += target;
        sumActual += actual;
        sumShortage += shortage;

        const cleanCode = cleanEmployeeId(t.team_code);
        const chartLabel =
          cleanCode && cleanCode !== "-" ? cleanCode : t.team_name;

        chartTeamData.push({
          team: chartLabel,
          target,
          actual,
          shortage,
        });
      });

      chartTeamData.sort(
        (a, b) =>
          b.shortage - a.shortage ||
          b.target - a.target ||
          a.team.localeCompare(b.team)
      );

      // 5. Attendance today (from Presensi Harian)
      const todayAttendance = attendanceRes.data || [];
      const presentCount = todayAttendance.filter(
        (a: any) => a.status === "present" || a.status === "late"
      ).length;
      const eligibleToday = todayAttendance.filter(
        (a: any) => a.status !== "off_day" && a.status !== "holiday"
      ).length;
      const rate =
        eligibleToday > 0 ? (presentCount / eligibleToday) * 100 : 0;

      // 7. Recent notifications & live H-1 / Hari Kelulusan training reminders
      const activeReminders = await syncRemainingOneDayTrainingNotifications(supabase);
      setTrainingReminders(activeReminders);
      setRecentNotifications(notifsRes.data || []);

      const effectiveActualHC =
        sumActual > 0 ? sumActual : operationalAssignedAgentIds.size;

      setMetrics({
        inTrainingAgents: inTrainingAndTandemCount,
        activeOperationalAgents: operationalAssignedAgentIds.size,
        passedAwaitingAllocation: inTandemCount,
        totalTargetHC: sumTarget,
        totalActualHC: effectiveActualHC,
        freeAgentCount: freeAgentActiveIds.size,
        totalManpowerShortage: sumShortage,
        presentToday: presentCount,
        attendanceRateToday: Math.min(100, Math.round(rate * 10) / 10),
      });
      setTeamFulfillmentData(chartTeamData);
    } catch (err) {
      console.error("Dashboard data load error:", err);
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    fetchDashboardData();

    // Setup realtime listener for Master Data Agent & Tim & Manpower updates
    const channel = supabase
      .channel("dashboard-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "agents" }, () => fetchDashboardData())
      .on("postgres_changes", { event: "*", schema: "public", table: "agent_training_history" }, () => fetchDashboardData())
      .on("postgres_changes", { event: "*", schema: "public", table: "agent_team_assignments" }, () => fetchDashboardData())
      .on("postgres_changes", { event: "*", schema: "public", table: "teams" }, () => fetchDashboardData())
      .on("postgres_changes", { event: "*", schema: "public", table: "attendance" }, () => fetchDashboardData())
      .on("postgres_changes", { event: "*", schema: "public", table: "notifications" }, () => fetchDashboardData())
      .subscribe();

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === "visible") {
        fetchDashboardData();
      }
    };
    window.addEventListener("focus", handleVisibilityOrFocus);
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);

    return () => {
      supabase.removeChannel(channel);
      window.removeEventListener("focus", handleVisibilityOrFocus);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
    };
  }, [fetchDashboardData, supabase]);

  const kpiCards = [
    {
      title: "Dalam Pelatihan",
      value: metrics.inTrainingAgents,
      subtitle: "Training & tandem (Master Data)",
      icon: GraduationCap,
      color: "bg-[#FAF1F3] text-[#9B6672]",
      href: "/training/agents",
    },
    {
      title: "Operasional Aktif",
      value: metrics.totalActualHC + metrics.freeAgentCount,
      subtitle: "Agent bertugas aktif",
      icon: Users,
      color: "bg-emerald-50 text-[#238568]",
      href: "/workforce/teams",
    },
    {
      title: "Dalam Tandem",
      value: metrics.passedAwaitingAllocation,
      subtitle: "Agent sedang tahap tandem",
      icon: UserCheck,
      color: "bg-pink-50 text-[#9B6672]",
      href: "/training/agents",
    },
    {
      title: "Target Headcount",
      value: metrics.totalTargetHC,
      subtitle: "Kebutuhan tim aktif",
      icon: Building2,
      color: "bg-blue-50 text-[#557DA8]",
      href: "/workforce/teams",
    },
    {
      title: "Kekurangan Manpower",
      value: metrics.totalManpowerShortage,
      subtitle: "Selisih minus HC",
      icon: TrendingDown,
      color: "bg-rose-50 text-[#C65D69]",
      href: "/workforce/allocation",
    },
    {
      title: "Hadir Hari Ini",
      value: metrics.presentToday,
      subtitle: "Status hadir + terlambat",
      icon: CalendarCheck,
      color: "bg-teal-50 text-teal-700",
      href: "/workforce/attendance",
    },
    {
      title: "Tingkat Presensi",
      value: `${metrics.attendanceRateToday}%`,
      subtitle: "Agent terjadwal aktif",
      icon: Percent,
      color: "bg-purple-50 text-purple-700",
      href: "/workforce/attendance",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Title & Refresh */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#25232A]">{tr("Dasbor Operasional")}</h2>
          <p className="text-xs text-[#77727A]">
            {tr("Pemantauan real-time intake agent, siklus pelatihan, dan kebutuhan manpower tim.")}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => fetchDashboardData()}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#EEE7E9] bg-white hover:bg-[#FAF1F3] text-xs font-medium text-[#25232A] transition-colors shadow-xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-[#9B6672]" : ""}`} />
            <span>{tr("Segarkan")}</span>
          </button>
          <Link
            href="/workforce/allocation"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EEC0C8] hover:bg-[#E39CA9] text-xs font-semibold text-[#9B6672] transition-colors shadow-xs"
          >
            <span>{tr("Rencanakan Alokasi")}</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Training Reminder Bar (H-1 & Hari Kelulusan) */}
      {trainingReminders.length > 0 && (
        <div className="p-4 rounded-xl bg-amber-50/90 border border-amber-200 shadow-xs space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-amber-100 text-amber-800">
                <Bell className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-amber-950">
                  {tr("Pengingat Kelulusan & Sisa 1 Hari Training")} ({trainingReminders.length} {tr("Agent")})
                </h3>
                <p className="text-[11px] text-amber-800">
                  {tr("Agent berikut memasuki H-1 selesai training atau hari ini adalah tanggal kelulusannya.")}
                </p>
              </div>
            </div>
            <Link
              href="/notifications"
              className="text-[11px] font-semibold text-amber-900 hover:underline"
            >
              {tr("Lihat Notifikasi →")}
            </Link>
          </div>

          <div className="flex flex-wrap gap-2">
            {trainingReminders.map((rem) => (
              <Link
                key={rem.history_id}
                href={`/training/batches/${rem.batch_id}`}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-amber-200 hover:border-amber-400 text-xs transition-colors shadow-2xs"
              >
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    rem.reminder_type === "graduation_day"
                      ? "bg-rose-100 text-[#C65D69]"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {rem.reminder_type === "graduation_day"
                    ? tr("Hari Kelulusan")
                    : tr("Sisa 1 Hari (H-1)")}
                </span>
                <span className="font-semibold text-[#25232A]">
                  {rem.full_name}
                  {rem.employee_id !== "-" ? ` (${rem.employee_id})` : ""}
                </span>
                <span className="text-[11px] text-[#77727A]">
                  • {rem.batch_code} • {formatDate(rem.end_date)}
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-3">
        {kpiCards.map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <Link
              key={idx}
              href={kpi.href}
              className="group p-4 bg-white rounded-xl border border-[#EEE7E9] hover:border-[#EEC0C8] shadow-xs hover:shadow-sm transition-all"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-semibold text-[#77727A] truncate">
                  {tr(kpi.title)}
                </span>
                <div className={`p-1.5 rounded-lg ${kpi.color}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl font-bold font-tnum text-[#25232A] group-hover:text-[#9B6672] transition-colors">
                {kpi.value}
              </div>
              <p className="text-[10px] text-[#77727A] mt-1 truncate">
                {tr(kpi.subtitle)}
              </p>
            </Link>
          );
        })}
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Manpower Fulfillment by Team */}
        <div className="lg:col-span-2 p-5 bg-white rounded-xl border border-[#EEE7E9] shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-[#25232A]">
                {tr("Pemenuhan Manpower Tim")}
              </h3>
              <p className="text-[11px] text-[#77727A]">
                {tr("Perbandingan Target HC vs Realisasi HC per tim operasional aktif")}
              </p>
            </div>
            <Link
              href="/workforce/teams"
              className="text-xs text-[#9B6672] hover:underline font-medium"
            >
              {tr("Lihat detail →")}
            </Link>
          </div>

          <div className="h-64 w-full">
            {teamFulfillmentData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-[#77727A]">
                {tr("Belum ada data tim operasional.")}
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={teamFulfillmentData}
                  margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EEE7E9" />
                  <XAxis dataKey="team" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#FFFFFF",
                      borderColor: "#EEE7E9",
                      borderRadius: "8px",
                      fontSize: "12px",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }} />
                  <Bar dataKey="target" name={tr("Target HC")} fill="#EEC0C8" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="actual" name={tr("Realisasi HC")} fill="#9B6672" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="shortage" name={tr("Kekurangan (Minus HC)")} fill="#C65D69" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Training Distribution Donut Chart */}
        <div className="p-5 bg-white rounded-xl border border-[#EEE7E9] shadow-xs space-y-4 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-semibold text-[#25232A]">
              {tr("Distribusi Pipeline Pelatihan")}
            </h3>
            <p className="text-[11px] text-[#77727A]">
              {tr("Status terkini agent dalam batch pelatihan")}
            </p>
          </div>

          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={trainingDistribution.map((d) => ({
                    ...d,
                    name: tr(d.name),
                  }))}
                  innerRadius={50}
                  outerRadius={75}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {trainingDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#FFFFFF",
                    borderColor: "#EEE7E9",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#EEE7E9]">
            {trainingDistribution.map((item, idx) => (
              <div key={idx} className="flex items-center gap-2 text-xs">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: item.color }}
                />
                <span className="text-[#77727A] truncate">{tr(item.name)}:</span>
                <span className="font-semibold text-[#25232A] font-tnum ml-auto">
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Grid: Quick Actions & Operational Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Notifications / Alerts */}
        <div className="lg:col-span-2 p-5 bg-white rounded-xl border border-[#EEE7E9] shadow-xs space-y-3">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-semibold text-[#25232A]">{tr("Peringatan Operasional")}</h3>
            <Link
              href="/notifications"
              className="text-xs text-[#9B6672] hover:underline font-medium"
            >
              {tr("Semua notifikasi (")}{recentNotifications.length}) →
            </Link>
          </div>

          {recentNotifications.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#77727A]">
              {tr("Tidak ada notifikasi baru saat ini.")}
            </div>
          ) : (
            <div className="divide-y divide-[#EEE7E9]">
              {recentNotifications.map((notif) => (
                <div key={notif.id} className="py-2.5 flex items-start justify-between gap-3">
                  <div className="space-y-0.5">
                    <p className="text-xs font-semibold text-[#25232A]">{notif.title}</p>
                    <p className="text-xs text-[#77727A] line-clamp-1">{notif.message}</p>
                  </div>
                  <span className="text-[10px] text-[#77727A] whitespace-nowrap shrink-0">
                    {new Date(notif.created_at).toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "short",
                    })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Fast Action Cards */}
        <div className="p-5 bg-white rounded-xl border border-[#EEE7E9] shadow-xs space-y-4">
          <h3 className="text-sm font-semibold text-[#25232A]">{tr("Aksi Cepat Admin")}</h3>
          <div className="space-y-2">
            <Link
              href="/training/batches/new"
              className="flex items-center justify-between p-3 rounded-lg border border-[#EEE7E9] hover:bg-[#FAF1F3] hover:border-[#EEC0C8] transition-all text-xs group"
            >
              <div className="flex items-center gap-2.5">
                <GraduationCap className="w-4 h-4 text-[#9B6672]" />
                <span className="font-medium text-[#25232A]">{tr("Buat Batch Pelatihan Baru")}</span>
              </div>
              <ArrowUpRight className="w-3.5 h-3.5 text-[#77727A] group-hover:text-[#9B6672]" />
            </Link>

            <Link
              href="/training/agents"
              className="flex items-center justify-between p-3 rounded-lg border border-[#EEE7E9] hover:bg-[#FAF1F3] hover:border-[#EEC0C8] transition-all text-xs group"
            >
              <div className="flex items-center gap-2.5">
                <Users className="w-4 h-4 text-[#9B6672]" />
                <span className="font-medium text-[#25232A]">{tr("Impor Agent dari Excel")}</span>
              </div>
              <ArrowUpRight className="w-3.5 h-3.5 text-[#77727A] group-hover:text-[#9B6672]" />
            </Link>

            <Link
              href="/workforce/attendance"
              className="flex items-center justify-between p-3 rounded-lg border border-[#EEE7E9] hover:bg-[#FAF1F3] hover:border-[#EEC0C8] transition-all text-xs group"
            >
              <div className="flex items-center gap-2.5">
                <CalendarCheck className="w-4 h-4 text-[#9B6672]" />
                <span className="font-medium text-[#25232A]">{tr("Input Presensi Hari Ini")}</span>
              </div>
              <ArrowUpRight className="w-3.5 h-3.5 text-[#77727A] group-hover:text-[#9B6672]" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
