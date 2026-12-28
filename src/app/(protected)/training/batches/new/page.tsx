"use client";

import React, { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ArrowLeft, Calendar, Loader2, Info } from "lucide-react";
import Link from "next/link";
import { calculateTrainingEndDate, getTrainingScheduleBreakdown } from "@/lib/utils";
import { useLanguage } from "@/lib/i18n/context";

export default function NewBatchPage() {
  const { tr } = useLanguage();
  const router = useRouter();
  const supabase = createClient();

  const [batchCode, setBatchCode] = useState("");
  const [batchName, setBatchName] = useState("");
  const [startDate, setStartDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [durationDays, setDurationDays] = useState<number>(14);
  const [trainerName, setTrainerName] = useState("");
  const [targetAgents, setTargetAgents] = useState<number>(20);
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Derive schedule breakdown: 14 effective days, Sundays excluded
  const scheduleBreakdown = useMemo(() => {
    return getTrainingScheduleBreakdown(startDate, durationDays);
  }, [startDate, durationDays]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (durationDays < 1 || durationDays > 14) {
      setError("Durasi pelatihan harus antara 1 sampai 14 hari masuk efektif.");
      setLoading(false);
      return;
    }

    try {
      const { data: { user } } = await supabase.auth.getUser();

      const { data, error: insertError } = await supabase
        .from("training_batches")
        .insert({
          batch_code: batchCode.trim().toUpperCase(),
          batch_name: batchName.trim(),
          start_date: startDate,
          duration_days: Number(durationDays),
          trainer_name: trainerName.trim() || null,
          target_agents: Number(targetAgents) || 0,
          notes: notes.trim() || null,
          status: "upcoming",
          created_by: user?.id || null,
        })
        .select()
        .single();

      if (insertError) {
        if (insertError.message.includes("unique")) {
          setError(`Kode batch '${batchCode}' sudah terdaftar.`);
        } else {
          setError(insertError.message);
        }
        setLoading(false);
        return;
      }

      router.push(`/training/batches/${data.id}`);
      router.refresh();
    } catch (err: any) {
      setError(err?.message || "Gagal membuat batch pelatihan.");
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Back button */}
      <div>
        <Link
          href="/training/batches"
          className="inline-flex items-center gap-1.5 text-xs text-[#77727A] hover:text-[#25232A] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{tr("Kembali ke daftar batch")}</span>
        </Link>
      </div>

      <div className="bg-white rounded-xl border border-[#EEE7E9] shadow-xs p-6 space-y-6">
        <div>
          <h2 className="text-lg font-bold text-[#25232A]">
            {tr("Buat Batch Pelatihan Baru")}
          </h2>
          <p className="text-xs text-[#77727A]">
            {tr("Tentukan kode batch, nama, tanggal mulai, dan durasi (maksimal 14 hari).")}
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-[#C65D69] text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
                {tr("Kode Batch")}{" "}<span className="text-[#C65D69]">*</span>
              </label>
              <input
                type="text"
                required
                value={batchCode}
                onChange={(e) => setBatchCode(e.target.value)}
                placeholder={tr("Contoh: BATCH-2026-004")}
                className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A] uppercase"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
                {tr("Nama Batch")}{" "}<span className="text-[#C65D69]">*</span>
              </label>
              <input
                type="text"
                required
                value={batchName}
                onChange={(e) => setBatchName(e.target.value)}
                placeholder={tr("Contoh: Intake April Batch 4")}
                className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
                {tr("Tanggal Mulai")}{" "}<span className="text-[#C65D69]">*</span>
              </label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
                {tr("Durasi Pelatihan (Hari Masuk)")}{" "}<span className="text-[#C65D69]">*</span>
              </label>
              <input
                type="number"
                min={1}
                max={14}
                required
                value={durationDays}
                onChange={(e) => setDurationDays(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
              />
              <span className="text-[10px] text-[#77727A]">
                {tr("14 hari masuk (Hari Minggu libur)")}
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
                {tr("Estimasi Selesai (14 Hari Masuk)")}
              </label>
              <div className="px-3 py-2 text-xs rounded-lg bg-[#FAF1F3] border border-[#EEC0C8] text-[#9B6672] font-semibold flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" />
                <span>{scheduleBreakdown.endDate}</span>
              </div>
            </div>
          </div>

          <div className="p-3.5 bg-[#FAF1F3] rounded-lg border border-[#EEE7E9] space-y-2.5 text-xs text-[#9B6672]">
            <div className="flex items-start gap-2">
              <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#9B6672]" />
              <div>
                <span className="font-semibold block text-[#25232A]">
                  {tr("Ketentuan Perhitungan Periode Pelatihan (14 Hari Masuk):")}
                </span>
                <span className="text-[11px] leading-relaxed block mt-0.5 text-[#77727A]">
                  {tr("Masa pelatihan dihitung berdasarkan")}{" "}<strong>{tr("14 hari masuk/efektif")}</strong>{tr(". Hari")}{" "}<strong>{tr("Minggu libur dan tidak dihitung")}</strong>{tr(". Apabila di kemudian hari agent memiliki")}{" "}<strong>{tr("izin sakit")}</strong> {tr("atau")}{" "}<strong>{tr("izin satu hari penuh")}</strong>{tr(", hari tersebut tidak dihitung dan tanggal selesai pelatihan agent diperpanjang secara otomatis.")}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-[#EEC0C8]/40 text-[11px]">
              <div className="bg-white/80 p-2 rounded border border-[#EEE7E9]">
                <span className="text-[#77727A] block text-[10px]">{tr("Hari Masuk:")}</span>
                <span className="font-bold text-[#25232A]">{scheduleBreakdown.effectiveDays} {tr("Hari")}</span>
              </div>
              <div className="bg-white/80 p-2 rounded border border-[#EEE7E9]">
                <span className="text-[#77727A] block text-[10px]">{tr("Minggu Libur:")}</span>
                <span className="font-bold text-[#9B6672]">{scheduleBreakdown.sundaysCount} {tr("Hari dilewati")}</span>
              </div>
              <div className="bg-white/80 p-2 rounded border border-[#EEE7E9]">
                <span className="text-[#77727A] block text-[10px]">{tr("Total Kalender:")}</span>
                <span className="font-bold text-[#25232A]">{scheduleBreakdown.totalCalendarDays} {tr("Hari")}</span>
              </div>
              <div className="bg-white/80 p-2 rounded border border-[#EEE7E9]">
                <span className="text-[#77727A] block text-[10px]">{tr("Selesai Batch:")}</span>
                <span className="font-bold text-[#238568]">{scheduleBreakdown.endDate}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
                {tr("Nama Trainer / Instruktur")}
              </label>
              <input
                type="text"
                value={trainerName}
                onChange={(e) => setTrainerName(e.target.value)}
                placeholder={tr("Nama trainer pembimbing")}
                className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
                {tr("Jumlah Peserta")}
              </label>
              <input
                type="number"
                min={0}
                value={targetAgents}
                onChange={(e) => setTargetAgents(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
              {tr("Catatan Batch")}
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={tr("Catatan tambahan mengenai ruang kelas, silabus, dll...")}
              className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
            />
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-[#EEE7E9]">
            <Link
              href="/training/batches"
              className="px-4 py-2 rounded-lg border border-[#EEE7E9] text-xs font-medium text-[#77727A] hover:bg-[#FAF1F3] transition-colors"
            >
              {tr("Batal")}
            </Link>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 rounded-lg bg-[#EEC0C8] hover:bg-[#E39CA9] text-xs font-semibold text-[#9B6672] transition-colors flex items-center gap-1.5 disabled:opacity-50 shadow-xs"
            >
              {loading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>{tr("Menyimpan...")}</span>
                </>
              ) : (
                <span>{tr("Simpan Batch")}</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
