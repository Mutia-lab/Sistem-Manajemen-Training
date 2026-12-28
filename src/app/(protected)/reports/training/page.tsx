"use client";

import React, { useEffect, useState, useCallback, useMemo } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { StatusBadge } from "@/components/shared/StatusBadge";
import {
  formatDate,
  calculateTrainingEndDate,
  cleanEmployeeId,
  resolveTrainingOutcome,
} from "@/lib/utils";
import {
  ATTITUDE_ASPECTS,
  PERFORMA_ASPECTS,
  AttitudeKey,
  PerformaKey,
  TrainingAssessment,
  AttendanceBreakdown,
  decodeTrainingAssessment,
  encodeTrainingAssessment,
  computeAspectAverage,
  computeAttendanceScore,
} from "@/lib/training-assessment";
import {
  Download,
  Filter,
  Users,
  CheckCircle2,
  Search,
  Edit3,
  Loader2,
  X,
  Save,
  ChevronDown,
  ChevronUp,
  Award,
  CalendarCheck,
  Sparkles,
  AlertCircle,
} from "lucide-react";
import * as XLSX from "xlsx";
import { useLanguage } from "@/lib/i18n/context";

interface TraineeReportItem {
  history_id: string;
  agent_id: string;
  employee_id: string;
  full_name: string;
  batch_id: string;
  batch_code: string;
  batch_name: string;
  start_date: string;
  end_date: string;
  training_status: string;
  final_result: string;
  final_score: number | null;
  raw_outcome_notes: string | null;
  assessment: TrainingAssessment;
  attitude_avg: number | null;
  performa_avg: number | null;
  attendance: AttendanceBreakdown;
  overall_avg: number | null;
}

interface BatchReportRow {
  batch_id: string;
  batch_code: string;
  batch_name: string;
  start_date: string;
  end_date: string;
  duration_days: number;
  total_registered: number;
  in_training: number;
  passed: number;
  failed: number;
  resigned: number;
  repeat_batch: number;
  pass_rate: number | null;
  avg_attitude: number | null;
  avg_attendance: number | null;
  avg_performa: number | null;
  status: string;
}

function meanOfNumbers(nums: (number | null)[]): number | null {
  const valid = nums.filter((n): n is number => n !== null && !Number.isNaN(n));
  if (valid.length === 0) return null;
  return Math.round((valid.reduce((s, n) => s + n, 0) / valid.length) * 10) / 10;
}

export default function TrainingReportPage() {
  const { tr } = useLanguage();
  const supabase = createClient();
  const [batchRows, setBatchRows] = useState<BatchReportRow[]>([]);
  const [trainees, setTrainees] = useState<TraineeReportItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedBatchId, setSelectedBatchId] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null);

  // Modal state for Attitude & Performa scoring
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTrainee, setEditingTrainee] = useState<TraineeReportItem | null>(null);
  const [attitudeForm, setAttitudeForm] = useState<Partial<Record<AttitudeKey, string>>>({});
  const [performaForm, setPerformaForm] = useState<Partial<Record<PerformaKey, string>>>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);

  const fetchTrainingReport = useCallback(async () => {
    setLoading(true);
    try {
      const { data: batches, error } = await supabase
        .from("training_batches")
        .select(`
          id,
          batch_code,
          batch_name,
          start_date,
          end_date,
          duration_days,
          status,
          agent_training_history (
            id,
            agent_id,
            start_date,
            end_date,
            training_status,
            final_result,
            final_score,
            outcome_notes,
            agents (
              id,
              employee_id,
              full_name
            )
          )
        `)
        .order("start_date", { ascending: false });

      if (error) throw error;

      // Collect all agent IDs so we can compute Attendance scores from Presensi Harian
      const allAgentIds = new Set<string>();
      (batches || []).forEach((b: any) => {
        (b.agent_training_history || []).forEach((h: any) => {
          if (h.agent_id) allAgentIds.add(h.agent_id);
        });
      });

      const attendanceByAgent = new Map<
        string,
        { attendance_date: string; status: string }[]
      >();

      if (allAgentIds.size > 0) {
        const { data: attRows, error: attErr } = await supabase
          .from("attendance")
          .select("agent_id, attendance_date, status")
          .in("agent_id", Array.from(allAgentIds));

        if (attErr) throw attErr;

        (attRows || []).forEach((a: any) => {
          if (!attendanceByAgent.has(a.agent_id)) {
            attendanceByAgent.set(a.agent_id, []);
          }
          attendanceByAgent.get(a.agent_id)!.push({
            attendance_date: a.attendance_date,
            status: a.status,
          });
        });
      }

      const builtTrainees: TraineeReportItem[] = [];
      const builtBatches: BatchReportRow[] = [];

      (batches || []).forEach((b: any) => {
        const histories = b.agent_training_history || [];
        const batchCalculatedEnd = calculateTrainingEndDate(
          b.start_date,
          b.duration_days || 14
        );

        const batchTrainees: TraineeReportItem[] = histories.map((h: any) => {
          const outcome = resolveTrainingOutcome(
            h.training_status,
            h.final_result,
            h.outcome_notes
          );
          const { assessment } = decodeTrainingAssessment(h.outcome_notes);
          const attitudeAvg = computeAspectAverage(
            assessment.attitude,
            ATTITUDE_ASPECTS
          );
          const performaAvg = computeAspectAverage(
            assessment.performa,
            PERFORMA_ASPECTS
          );

          const rangeStart =
            h.start_date && h.start_date < b.start_date ? h.start_date : b.start_date;
          const rangeEnd =
            h.end_date && h.end_date > batchCalculatedEnd
              ? h.end_date
              : batchCalculatedEnd;

          const agentAttRecords = (attendanceByAgent.get(h.agent_id) || []).filter(
            (att) => att.attendance_date >= rangeStart && att.attendance_date <= rangeEnd
          );
          const attendance = computeAttendanceScore(agentAttRecords);
          const overallAvg = meanOfNumbers([
            attitudeAvg,
            attendance.score,
            performaAvg,
          ]);

          return {
            history_id: h.id,
            agent_id: h.agent_id,
            employee_id: cleanEmployeeId(h.agents?.employee_id),
            full_name: h.agents?.full_name || "Unknown Agent",
            batch_id: b.id,
            batch_code: b.batch_code,
            batch_name: b.batch_name,
            start_date: h.start_date || b.start_date,
            end_date: h.end_date || batchCalculatedEnd,
            training_status: outcome.training_status,
            final_result: outcome.final_result,
            final_score:
              h.final_score !== null && h.final_score !== undefined
                ? Number(h.final_score)
                : null,
            raw_outcome_notes: h.outcome_notes || null,
            assessment,
            attitude_avg: attitudeAvg,
            performa_avg: performaAvg,
            attendance,
            overall_avg: overallAvg,
          };
        });

        builtTrainees.push(...batchTrainees);

        const total = batchTrainees.length;
        const inTraining = batchTrainees.filter(
          (t) => t.training_status === "in_training"
        ).length;
        const passed = batchTrainees.filter(
          (t) =>
            t.final_result === "passed" ||
            t.final_result === "tandem_recommended"
        ).length;
        const failed = batchTrainees.filter(
          (t) =>
            t.final_result === "failed" ||
            t.final_result === "tandem_not_recommended"
        ).length;
        const resigned = batchTrainees.filter(
          (t) => t.final_result === "resigned"
        ).length;
        const repeat = batchTrainees.filter(
          (t) => t.final_result === "repeat_batch"
        ).length;

        const evaluated = passed + failed;
        const passRate =
          evaluated > 0 ? Math.round((passed / evaluated) * 100) : null;

        builtBatches.push({
          batch_id: b.id,
          batch_code: b.batch_code,
          batch_name: b.batch_name,
          start_date: b.start_date,
          end_date: batchCalculatedEnd,
          duration_days: b.duration_days,
          total_registered: total,
          in_training: inTraining,
          passed,
          failed,
          resigned,
          repeat_batch: repeat,
          pass_rate: passRate,
          avg_attitude: meanOfNumbers(batchTrainees.map((t) => t.attitude_avg)),
          avg_attendance: meanOfNumbers(
            batchTrainees.map((t) => t.attendance.score)
          ),
          avg_performa: meanOfNumbers(batchTrainees.map((t) => t.performa_avg)),
          status: b.status,
        });
      });

      setBatchRows(builtBatches);
      setTrainees(builtTrainees);
    } catch (err) {
      console.error("Training report error:", err);
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    fetchTrainingReport();
  }, [fetchTrainingReport]);

  const filteredTrainees = useMemo(() => {
    const q = search.trim().toLowerCase();
    return trainees.filter((t) => {
      if (selectedBatchId !== "all" && t.batch_id !== selectedBatchId) {
        return false;
      }
      if (!q) return true;
      return (
        t.full_name.toLowerCase().includes(q) ||
        (t.employee_id !== "-" && t.employee_id.toLowerCase().includes(q)) ||
        t.batch_code.toLowerCase().includes(q) ||
        t.batch_name.toLowerCase().includes(q)
      );
    });
  }, [trainees, selectedBatchId, search]);

  const overallAttitudeAvg = useMemo(
    () => meanOfNumbers(filteredTrainees.map((t) => t.attitude_avg)),
    [filteredTrainees]
  );
  const overallAttendanceAvg = useMemo(
    () => meanOfNumbers(filteredTrainees.map((t) => t.attendance.score)),
    [filteredTrainees]
  );
  const overallPerformaAvg = useMemo(
    () => meanOfNumbers(filteredTrainees.map((t) => t.performa_avg)),
    [filteredTrainees]
  );

  // Open modal for Attitude & Performa
  const openAssessmentModal = (trainee: TraineeReportItem) => {
    setEditingTrainee(trainee);
    const attInit: Partial<Record<AttitudeKey, string>> = {};
    ATTITUDE_ASPECTS.forEach(({ key }) => {
      const val = trainee.assessment.attitude[key];
      attInit[key] = typeof val === "number" ? String(val) : "";
    });

    const perfInit: Partial<Record<PerformaKey, string>> = {};
    PERFORMA_ASPECTS.forEach(({ key }) => {
      const val = trainee.assessment.performa[key];
      perfInit[key] = typeof val === "number" ? String(val) : "";
    });

    setAttitudeForm(attInit);
    setPerformaForm(perfInit);
    setSaveError(null);
    setModalOpen(true);
  };

  const parsedModalAttitude = useMemo(() => {
    const out: Partial<Record<AttitudeKey, number>> = {};
    ATTITUDE_ASPECTS.forEach(({ key }) => {
      const raw = attitudeForm[key];
      if (raw !== undefined && raw.trim() !== "") {
        const n = Number(raw);
        if (!Number.isNaN(n)) out[key] = Math.min(100, Math.max(0, n));
      }
    });
    return out;
  }, [attitudeForm]);

  const parsedModalPerforma = useMemo(() => {
    const out: Partial<Record<PerformaKey, number>> = {};
    PERFORMA_ASPECTS.forEach(({ key }) => {
      const raw = performaForm[key];
      if (raw !== undefined && raw.trim() !== "") {
        const n = Number(raw);
        if (!Number.isNaN(n)) out[key] = Math.min(100, Math.max(0, n));
      }
    });
    return out;
  }, [performaForm]);

  const liveModalAttitudeAvg = useMemo(
    () => computeAspectAverage(parsedModalAttitude, ATTITUDE_ASPECTS),
    [parsedModalAttitude]
  );
  const liveModalPerformaAvg = useMemo(
    () => computeAspectAverage(parsedModalPerforma, PERFORMA_ASPECTS),
    [parsedModalPerforma]
  );

  const handleSaveAssessment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTrainee) return;

    setSaving(true);
    setSaveError(null);
    setSaveSuccess(null);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      const updatedNotes = encodeTrainingAssessment(
        editingTrainee.raw_outcome_notes,
        {
          attitude: parsedModalAttitude,
          performa: parsedModalPerforma,
        }
      );

      const { error } = await supabase
        .from("agent_training_history")
        .update({
          outcome_notes: updatedNotes || null,
          updated_by: user?.id || null,
        })
        .eq("id", editingTrainee.history_id);

      if (error) throw error;

      await supabase.from("activity_logs").insert({
        actor_admin_id: user?.id || null,
        action: "UPDATE_TRAINING_ASSESSMENT",
        entity_type: "agent_training_history",
        entity_id: editingTrainee.history_id,
        new_values: {
          agent_name: editingTrainee.full_name,
          attitude_avg: liveModalAttitudeAvg,
          performa_avg: liveModalPerformaAvg,
          attendance_score: editingTrainee.attendance.score,
        },
      });

      setModalOpen(false);
      setSaveSuccess(
        `Penilaian Attitude & Performa untuk ${editingTrainee.full_name} berhasil disimpan.`
      );
      await fetchTrainingReport();
    } catch (err: any) {
      console.error("Error saving assessment:", err);
      setSaveError(err?.message || "Gagal menyimpan penilaian.");
    } finally {
      setSaving(false);
    }
  };

  const handleExport = () => {
    const traineeExport = filteredTrainees.map((t) => {
      const row: Record<string, string | number> = {
        "Kode Batch": t.batch_code,
        "Nama Batch": t.batch_name,
        "Employee ID": t.employee_id,
        "Nama Agent": t.full_name,
        "Periode Pelatihan": `${t.start_date} s/d ${t.end_date}`,
        "Status": t.training_status,
        "Hasil Akhir": t.final_result,
        "Nilai Post Test": t.final_score ?? "-",
        "Absensi (%)": t.attendance.score !== null ? t.attendance.score : "-",
        "Hadir (Hari)": t.attendance.present,
        "Terlambat (Hari)": t.attendance.late,
        "Sakit/Izin/Cuti (Hari)":
          t.attendance.sick + t.attendance.permission + t.attendance.leave,
        "Alpha (Hari)": t.attendance.absent,
        "Rata-rata Attitude": t.attitude_avg ?? "-",
      };

      ATTITUDE_ASPECTS.forEach(({ key, label }) => {
        row[`Attitude - ${label}`] = t.assessment.attitude[key] ?? "-";
      });

      row["Rata-rata Performa"] = t.performa_avg ?? "-";

      PERFORMA_ASPECTS.forEach(({ key, label }) => {
        row[`Performa - ${label}`] = t.assessment.performa[key] ?? "-";
      });

      row["Skor Gabungan (Attitude, Absensi, Performa)"] = t.overall_avg ?? "-";
      return row;
    });

    const batchExport = batchRows.map((r) => ({
      "Kode Batch": r.batch_code,
      "Nama Batch": r.batch_name,
      "Mulai": r.start_date,
      "Selesai": r.end_date,
      "Durasi (Hari Masuk)": `${r.duration_days} hari (Minggu libur)`,
      "Total Peserta": r.total_registered,
      "Dalam Pelatihan": r.in_training,
      "Lulus": r.passed,
      "Tidak Lulus": r.failed,
      "Mengundurkan Diri": r.resigned,
      "Rata-rata Attitude": r.avg_attitude ?? "-",
      "Rata-rata Absensi (%)": r.avg_attendance ?? "-",
      "Rata-rata Performa": r.avg_performa ?? "-",
      "Tingkat Kelulusan (%)": r.pass_rate !== null ? `${r.pass_rate}%` : "N/A",
    }));

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(traineeExport),
      "Penilaian_Peserta"
    );
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(batchExport),
      "Ringkasan_Batch"
    );
    XLSX.writeFile(
      wb,
      `Laporan_Pelatihan_${new Date().toISOString().split("T")[0]}.xlsx`
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#25232A]">
            {tr("Laporan & Analisis Pelatihan")}
          </h2>
          <p className="text-xs text-[#77727A]">
            {tr("Penilaian pelatihan mencakup")}{" "}<strong>{tr("Attitude")}</strong> {tr("(5 aspek),")}{" "}
            <strong>{tr("Absensi")}</strong> {tr("(sumber Presensi Harian), dan")}{" "}
            <strong>{tr("Performa")}</strong> {tr("(7 aspek).")}
          </p>
        </div>
        <button
          onClick={handleExport}
          disabled={batchRows.length === 0}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#EEC0C8] hover:bg-[#E39CA9] text-xs font-semibold text-[#9B6672] transition-colors shadow-xs w-fit cursor-pointer disabled:opacity-50"
        >
          <Download className="w-4 h-4" />
          <span>{tr("Ekspor Excel (.xlsx)")}</span>
        </button>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-4 bg-white rounded-xl border border-[#EEE7E9] shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] text-[#77727A] font-semibold block">
              {tr("Total Peserta")}
            </span>
            <span className="text-2xl font-bold font-tnum text-[#25232A]">
              {filteredTrainees.length}
            </span>
          </div>
          <div className="p-2.5 rounded-lg bg-pink-50 text-[#9B6672]">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 bg-white rounded-xl border border-[#EEE7E9] shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] text-[#77727A] font-semibold block">
              {tr("Rata-rata Attitude")}
            </span>
            <span className="text-2xl font-bold font-tnum text-[#9B6672]">
              {overallAttitudeAvg !== null ? overallAttitudeAvg : "-"}
            </span>
            <span className="text-[10px] text-[#77727A] block">{tr("5 aspek perilaku")}</span>
          </div>
          <div className="p-2.5 rounded-lg bg-purple-50 text-[#8B5CF6]">
            <Sparkles className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 bg-white rounded-xl border border-[#EEE7E9] shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] text-[#77727A] font-semibold block">
              {tr("Rata-rata Absensi")}
            </span>
            <span className="text-2xl font-bold font-tnum text-[#238568]">
              {overallAttendanceAvg !== null ? `${overallAttendanceAvg}%` : "-"}
            </span>
            <span className="text-[10px] text-[#77727A] block">
              {tr("Dari Presensi Harian")}
            </span>
          </div>
          <div className="p-2.5 rounded-lg bg-emerald-50 text-[#238568]">
            <CalendarCheck className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 bg-white rounded-xl border border-[#EEE7E9] shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] text-[#77727A] font-semibold block">
              {tr("Rata-rata Performa")}
            </span>
            <span className="text-2xl font-bold font-tnum text-[#557DA8]">
              {overallPerformaAvg !== null ? overallPerformaAvg : "-"}
            </span>
            <span className="text-[10px] text-[#77727A] block">{tr("7 aspek kompetensi")}</span>
          </div>
          <div className="p-2.5 rounded-lg bg-blue-50 text-[#557DA8]">
            <Award className="w-5 h-5" />
          </div>
        </div>
      </div>

      {saveSuccess && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-[#238568] text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{saveSuccess}</span>
        </div>
      )}

      {/* Batch Summary Table */}
      <div className="bg-white rounded-xl border border-[#EEE7E9] shadow-xs overflow-hidden">
        <div className="px-4 py-3 bg-[#FAF1F3]/60 border-b border-[#EEE7E9] flex items-center justify-between">
          <h3 className="text-xs font-bold text-[#25232A]">
            {tr("Ringkasan Per Batch Pelatihan")}
          </h3>
          {selectedBatchId !== "all" && (
            <button
              type="button"
              onClick={() => setSelectedBatchId("all")}
              className="text-[11px] font-semibold text-[#9B6672] hover:underline cursor-pointer"
            >
              {tr("Tampilkan Semua Batch")}
            </button>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF1F3] border-b border-[#EEE7E9] text-[#77727A] uppercase text-[10px] font-semibold tracking-wider">
              <tr>
                <th className="py-3 px-4">{tr("Batch")}</th>
                <th className="py-3 px-4">{tr("Periode & Durasi")}</th>
                <th className="py-3 px-4 text-center">{tr("Peserta")}</th>
                <th className="py-3 px-4 text-center">{tr("Lulus")}</th>
                <th className="py-3 px-4 text-center">{tr("Tidak Lulus")}</th>
                <th className="py-3 px-4 text-center">{tr("Attitude")}</th>
                <th className="py-3 px-4 text-center">{tr("Absensi")}</th>
                <th className="py-3 px-4 text-center">{tr("Performa")}</th>
                <th className="py-3 px-4 text-center">{tr("Kelulusan")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEE7E9] text-[#25232A]">
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-[#77727A]">
                    {tr("Menghitung laporan pelatihan...")}
                  </td>
                </tr>
              ) : batchRows.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-[#77727A]">
                    {tr("Belum ada data batch pelatihan.")}
                  </td>
                </tr>
              ) : (
                batchRows.map((row) => {
                  const isActiveFilter = selectedBatchId === row.batch_id;
                  return (
                    <tr
                      key={row.batch_id}
                      onClick={() =>
                        setSelectedBatchId(isActiveFilter ? "all" : row.batch_id)
                      }
                      className={`transition-colors cursor-pointer ${
                        isActiveFilter
                          ? "bg-[#FAF1F3]/80"
                          : "hover:bg-[#FAF1F3]/40"
                      }`}
                    >
                      <td className="py-3 px-4 font-semibold text-[#25232A]">
                        {row.batch_code}
                        <div className="text-[10px] text-[#77727A] font-normal">
                          {row.batch_name}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-[#77727A]">
                        {formatDate(row.start_date)} - {formatDate(row.end_date)}
                        <div className="text-[10px] text-[#9B6672]">
                          {row.duration_days} {tr("hari masuk (Minggu libur)")}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-center font-bold font-tnum">
                        {row.total_registered}
                      </td>
                      <td className="py-3 px-4 text-center font-bold font-tnum text-emerald-700">
                        {row.passed}
                      </td>
                      <td className="py-3 px-4 text-center font-bold font-tnum text-[#C65D69]">
                        {row.failed}
                      </td>
                      <td className="py-3 px-4 text-center font-bold font-tnum text-[#9B6672]">
                        {row.avg_attitude !== null ? row.avg_attitude : "-"}
                      </td>
                      <td className="py-3 px-4 text-center font-bold font-tnum text-[#238568]">
                        {row.avg_attendance !== null ? `${row.avg_attendance}%` : "-"}
                      </td>
                      <td className="py-3 px-4 text-center font-bold font-tnum text-[#557DA8]">
                        {row.avg_performa !== null ? row.avg_performa : "-"}
                      </td>
                      <td className="py-3 px-4 text-center font-bold font-tnum text-emerald-700">
                        {row.pass_rate !== null ? `${row.pass_rate}%` : "-"}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Filter Toolbar for Trainee Assessment Table */}
      <div className="bg-white p-3 rounded-xl border border-[#EEE7E9] shadow-xs flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#77727A] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tr("Cari nama agent, Employee ID, atau nama batch...")}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-[#77727A]" />
          <select
            value={selectedBatchId}
            onChange={(e) => setSelectedBatchId(e.target.value)}
            className="text-xs px-2.5 py-1.5 rounded-lg border border-[#EEE7E9] bg-white text-[#25232A] focus:outline-none focus:border-[#EEC0C8]"
          >
            <option value="all">{tr("Semua Batch Pelatihan")}</option>
            {batchRows.map((b) => (
              <option key={b.batch_id} value={b.batch_id}>
                {b.batch_code} — {b.batch_name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Trainee Attitude, Absensi, Performa Table */}
      <div className="bg-white rounded-xl border border-[#EEE7E9] shadow-xs overflow-hidden">
        <div className="px-4 py-3 bg-[#FAF1F3]/60 border-b border-[#EEE7E9] flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-bold text-[#25232A]">
              {tr("Penilaian Peserta Pelatihan (Attitude, Absensi & Performa)")}
            </h3>
            <p className="text-[11px] text-[#77727A]">
              {tr("Nilai Absensi ditarik otomatis dari")}{" "}<strong>{tr("Presensi Harian")}</strong> {tr("selama periode pelatihan.")}
            </p>
          </div>
          <Link
            href="/workforce/attendance"
            className="text-[11px] font-semibold text-[#9B6672] hover:underline"
          >
            {tr("Buka Presensi Harian →")}
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF1F3] border-b border-[#EEE7E9] text-[#77727A] uppercase text-[10px] font-semibold tracking-wider">
              <tr>
                <th className="py-3 px-4">{tr("Agent & Batch")}</th>
                <th className="py-3 px-4 text-center">{tr("Attitude (5 Aspek)")}</th>
                <th className="py-3 px-4 text-center">{tr("Absensi (Presensi)")}</th>
                <th className="py-3 px-4 text-center">{tr("Performa (7 Aspek)")}</th>
                <th className="py-3 px-4 text-center">{tr("Post Test")}</th>
                <th className="py-3 px-4 text-center">{tr("Rata-rata Akhir")}</th>
                <th className="py-3 px-4 text-right">{tr("Aksi")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEE7E9] text-[#25232A]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-[#77727A]">
                    {tr("Memuat data penilaian peserta...")}
                  </td>
                </tr>
              ) : filteredTrainees.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-[#77727A]">
                    {tr("Belum ada peserta pelatihan yang sesuai filter.")}
                  </td>
                </tr>
              ) : (
                filteredTrainees.map((t) => {
                  const isExpanded = expandedRowId === t.history_id;
                  const attFilledCount = ATTITUDE_ASPECTS.filter(
                    ({ key }) => typeof t.assessment.attitude[key] === "number"
                  ).length;
                  const perfFilledCount = PERFORMA_ASPECTS.filter(
                    ({ key }) => typeof t.assessment.performa[key] === "number"
                  ).length;

                  return (
                    <React.Fragment key={t.history_id}>
                      <tr className="hover:bg-[#FAF1F3]/40 transition-colors">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <Link
                              href={`/training/agents/${t.agent_id}`}
                              className="font-semibold text-[#25232A] hover:text-[#9B6672]"
                            >
                              {t.full_name}
                            </Link>
                            <StatusBadge status={t.final_result} />
                          </div>
                          <div className="text-[10px] text-[#77727A] mt-0.5 flex items-center gap-2 flex-wrap">
                            <span className="font-mono">{t.employee_id}</span>
                            <span>•</span>
                            <span className="font-semibold text-[#9B6672]">
                              {t.batch_code}
                            </span>
                            <span>
                              ({formatDate(t.start_date)} - {formatDate(t.end_date)})
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <div className="font-bold font-tnum text-sm text-[#9B6672]">
                            {t.attitude_avg !== null ? t.attitude_avg : "-"}
                          </div>
                          <div className="text-[10px] text-[#77727A]">
                            {attFilledCount}/{ATTITUDE_ASPECTS.length} {tr("aspek")}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-center">
                          {t.attendance.score !== null ? (
                            <>
                              <div className="font-bold font-tnum text-sm text-[#238568]">
                                {t.attendance.score}%
                              </div>
                              <div className="text-[10px] text-[#77727A]">
                                {t.attendance.attendedDays}/{t.attendance.workingDays} {tr("hr masuk")}
                              </div>
                            </>
                          ) : (
                            <span className="text-[11px] text-[#77727A] italic">
                              {tr("Belum ada presensi")}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <div className="font-bold font-tnum text-sm text-[#557DA8]">
                            {t.performa_avg !== null ? t.performa_avg : "-"}
                          </div>
                          <div className="text-[10px] text-[#77727A]">
                            {perfFilledCount}/{PERFORMA_ASPECTS.length} {tr("aspek")}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-center font-semibold font-tnum">
                          {t.final_score !== null ? t.final_score : "-"}
                        </td>
                        <td className="py-3 px-4 text-center font-bold font-tnum text-sm text-[#25232A]">
                          {t.overall_avg !== null ? t.overall_avg : "-"}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => openAssessmentModal(t)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#FAF1F3] hover:bg-[#EEC0C8]/40 text-[#9B6672] font-semibold text-[11px] border border-[#EEC0C8]/50 transition-colors cursor-pointer"
                            >
                              <Edit3 className="w-3 h-3" />
                              <span>{tr("Input Nilai")}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedRowId(isExpanded ? null : t.history_id)
                              }
                              className="p-1 rounded-md text-[#77727A] hover:text-[#25232A] hover:bg-gray-100 transition-colors cursor-pointer"
                              title={tr("Lihat rincian aspek")}
                            >
                              {isExpanded ? (
                                <ChevronUp className="w-4 h-4" />
                              ) : (
                                <ChevronDown className="w-4 h-4" />
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-[#FAF1F3]/30">
                          <td colSpan={7} className="px-4 py-3">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                              {/* Attitude Breakdown */}
                              <div className="p-3 bg-white rounded-lg border border-[#EEE7E9] space-y-2">
                                <div className="font-bold text-[#9B6672] flex items-center justify-between">
                                  <span>{tr("1. Attitude")}</span>
                                  <span>
                                    {tr("Rata-rata:")}{" "}
                                    {t.attitude_avg !== null ? t.attitude_avg : "-"}
                                  </span>
                                </div>
                                <div className="space-y-1 text-[11px]">
                                  {ATTITUDE_ASPECTS.map(({ key, label }) => (
                                    <div
                                      key={key}
                                      className="flex justify-between text-[#25232A]"
                                    >
                                      <span className="text-[#77727A]">{tr(label)}</span>
                                      <span className="font-semibold font-tnum">
                                        {t.assessment.attitude[key] ?? "-"}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </div>

                              {/* Attendance Breakdown */}
                              <div className="p-3 bg-white rounded-lg border border-[#EEE7E9] space-y-2">
                                <div className="font-bold text-[#238568] flex items-center justify-between">
                                  <span>{tr("2. Absensi (Presensi Harian)")}</span>
                                  <span>
                                    {t.attendance.score !== null
                                      ? `${t.attendance.score}%`
                                      : "-"}
                                  </span>
                                </div>
                                <div className="space-y-1 text-[11px]">
                                  <div className="flex justify-between">
                                    <span className="text-[#77727A]">{tr("Hadir")}</span>
                                    <span className="font-semibold font-tnum">
                                      {t.attendance.present} {tr("hari")}
                                    </span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span className="text-[#77727A]">{tr("Terlambat")}</span>
                                    <span className="font-semibold font-tnum">
                                      {t.attendance.late} {tr("hari")}
                                    </span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span className="text-[#77727A]">{tr("Sakit / Izin / Cuti")}</span>
                                    <span className="font-semibold font-tnum">
                                      {t.attendance.sick +
                                        t.attendance.permission +
                                        t.attendance.leave}{" "}
                                      {tr("hari")}
                                    </span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span className="text-[#77727A]">{tr("Alpha / Mangkir")}</span>
                                    <span className="font-semibold font-tnum text-[#C65D69]">
                                      {t.attendance.absent} {tr("hari")}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              {/* Performa Breakdown */}
                              <div className="p-3 bg-white rounded-lg border border-[#EEE7E9] space-y-2">
                                <div className="font-bold text-[#557DA8] flex items-center justify-between">
                                  <span>{tr("3. Performa")}</span>
                                  <span>
                                    {tr("Rata-rata:")}{" "}
                                    {t.performa_avg !== null ? t.performa_avg : "-"}
                                  </span>
                                </div>
                                <div className="space-y-1 text-[11px]">
                                  {PERFORMA_ASPECTS.map(({ key, label }) => (
                                    <div
                                      key={key}
                                      className="flex justify-between text-[#25232A]"
                                    >
                                      <span className="text-[#77727A]">{tr(label)}</span>
                                      <span className="font-semibold font-tnum">
                                        {t.assessment.performa[key] ?? "-"}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Input Penilaian Attitude & Performa */}
      {modalOpen && editingTrainee && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg border border-[#EEE7E9] w-full max-w-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#EEE7E9] pb-3">
              <div>
                <h3 className="text-base font-bold text-[#25232A]">
                  {tr("Penilaian Attitude & Performa Peserta")}
                </h3>
                <p className="text-xs text-[#77727A]">
                  <strong className="text-[#25232A]">{editingTrainee.full_name}</strong>{" "}
                  ({editingTrainee.employee_id}) — {editingTrainee.batch_code}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-[#77727A] hover:text-[#25232A] p-1 rounded-md cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {saveError && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-[#C65D69] text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{saveError}</span>
              </div>
            )}

            {/* Absensi Read-Only Summary sourced from Presensi Harian */}
            <div className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs">
              <div>
                <div className="font-bold text-[#238568]">
                  {tr("Absensi (Otomatis dari Presensi Harian)")}
                </div>
                <div className="text-[11px] text-[#77727A]">
                  {tr("Periode")}{" "}{formatDate(editingTrainee.start_date)} s/d{" "}
                  {formatDate(editingTrainee.end_date)} {tr("• Hadir:")}{" "}
                  {editingTrainee.attendance.present}{tr(", Terlambat:")}{" "}
                  {editingTrainee.attendance.late}{tr(", Sakit/Izin/Cuti:")}{" "}
                  {editingTrainee.attendance.sick +
                    editingTrainee.attendance.permission +
                    editingTrainee.attendance.leave}
                  {tr(", Alpha:")}{" "}{editingTrainee.attendance.absent}
                </div>
              </div>
              <div className="text-lg font-bold font-tnum text-[#238568] shrink-0">
                {editingTrainee.attendance.score !== null
                  ? `${editingTrainee.attendance.score}%`
                  : tr("Belum Ada")}
              </div>
            </div>

            <form onSubmit={handleSaveAssessment} className="space-y-5">
              {/* Section 1: Attitude */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-[#9B6672] uppercase tracking-wider">
                    {tr("1. Penilaian Attitude (Skala 0 - 100)")}
                  </h4>
                  <span className="text-xs font-bold text-[#9B6672]">
                    {tr("Rata-rata:")}{" "}{liveModalAttitudeAvg !== null ? liveModalAttitudeAvg : "-"}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#FAF1F3]/40 p-3.5 rounded-xl border border-[#EEE7E9]">
                  {ATTITUDE_ASPECTS.map(({ key, label }) => (
                    <div key={key} className="flex items-center justify-between gap-3">
                      <label className="text-xs font-medium text-[#25232A]">
                        {tr(label)}
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.5"
                        placeholder="0-100"
                        value={attitudeForm[key] ?? ""}
                        onChange={(e) =>
                          setAttitudeForm((prev) => ({
                            ...prev,
                            [key]: e.target.value,
                          }))
                        }
                        className="w-24 px-2.5 py-1.5 text-xs rounded-lg border border-[#EEE7E9] bg-white focus:outline-none focus:border-[#EEC0C8] text-right font-bold font-tnum"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Section 2: Performa */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-[#557DA8] uppercase tracking-wider">
                    {tr("2. Penilaian Performa (Skala 0 - 100)")}
                  </h4>
                  <span className="text-xs font-bold text-[#557DA8]">
                    {tr("Rata-rata:")}{" "}{liveModalPerformaAvg !== null ? liveModalPerformaAvg : "-"}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-blue-50/30 p-3.5 rounded-xl border border-[#EEE7E9]">
                  {PERFORMA_ASPECTS.map(({ key, label }) => (
                    <div key={key} className="flex items-center justify-between gap-3">
                      <label className="text-xs font-medium text-[#25232A]">
                        {tr(label)}
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.5"
                        placeholder="0-100"
                        value={performaForm[key] ?? ""}
                        onChange={(e) =>
                          setPerformaForm((prev) => ({
                            ...prev,
                            [key]: e.target.value,
                          }))
                        }
                        className="w-24 px-2.5 py-1.5 text-xs rounded-lg border border-[#EEE7E9] bg-white focus:outline-none focus:border-[#EEC0C8] text-right font-bold font-tnum"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Combined Preview */}
              <div className="p-3 bg-[#FAF1F3] rounded-xl border border-[#EEC0C8]/50 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#77727A]">
                  {tr("Rata-rata Gabungan (Attitude, Absensi, Performa):")}
                </span>
                <span className="text-base font-bold font-tnum text-[#25232A]">
                  {meanOfNumbers([
                    liveModalAttitudeAvg,
                    editingTrainee.attendance.score,
                    liveModalPerformaAvg,
                  ]) ?? "-"}
                </span>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#EEE7E9]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-3.5 py-1.5 rounded-lg border border-[#EEE7E9] text-xs font-medium text-[#77727A] hover:bg-[#FAF1F3] cursor-pointer"
                >
                  {tr("Batal")}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-1.5 rounded-lg bg-[#EEC0C8] hover:bg-[#E39CA9] text-xs font-semibold text-[#9B6672] transition-colors flex items-center gap-1.5 disabled:opacity-50 cursor-pointer shadow-xs"
                >
                  {saving ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>{tr("Menyimpan...")}</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-3.5 h-3.5" />
                      <span>{tr("Simpan Penilaian")}</span>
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
