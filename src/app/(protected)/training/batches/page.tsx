"use client";

import React, { useEffect, useState, useCallback, useMemo } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { formatDate, calculateTrainingEndDate, resolveTrainingOutcome } from "@/lib/utils";
import {
  GraduationCap,
  Plus,
  Search,
  Filter,
  Calendar,
  Users,
  ChevronRight,
  Layers,
  Edit2,
  Trash2,
  Loader2,
  AlertCircle,
  X,
  ListChecks,
} from "lucide-react";
import { useLanguage } from "@/lib/i18n/context";

interface TrainingBatch {
  id: string;
  batch_code: string;
  batch_name: string;
  start_date: string;
  duration_days: number;
  end_date: string;
  trainer_name: string | null;
  target_agents: number;
  notes: string | null;
  status: "upcoming" | "ongoing" | "completed" | "cancelled";
  agent_count?: number;
  passed_count?: number;
  graduation_eligible_count?: number;
  evaluated_count?: number;
}

export default function TrainingBatchesPage() {
  const { tr } = useLanguage();
  const supabase = createClient();
  const [batches, setBatches] = useState<TrainingBatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  // Edit batch modal
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingBatch, setEditingBatch] = useState<TrainingBatch | null>(null);
  const [editBatchCode, setEditBatchCode] = useState("");
  const [editBatchName, setEditBatchName] = useState("");
  const [editStartDate, setEditStartDate] = useState("");
  const [editDuration, setEditDuration] = useState<number>(14);
  const [editTrainer, setEditTrainer] = useState("");
  const [editTargetAgents, setEditTargetAgents] = useState<number>(20);
  const [editStatus, setEditStatus] = useState<"upcoming" | "ongoing" | "completed" | "cancelled">("upcoming");
  const [editNotes, setEditNotes] = useState("");
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Multi-select & Delete batch modal (single & bulk)
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedBatchIds, setSelectedBatchIds] = useState<string[]>([]);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [batchesToDelete, setBatchesToDelete] = useState<TrainingBatch[]>([]);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const fetchBatches = useCallback(async () => {
    setLoading(true);
    try {
      let query = supabase
        .from("training_batches")
        .select(`
          *,
          agent_training_history (
            id,
            training_status,
            final_result,
            final_score,
            outcome_notes
          )
        `)
        .order("start_date", { ascending: false });

      if (statusFilter !== "all") {
        query = query.eq("status", statusFilter);
      }

      const { data, error } = await query;
      if (error) throw error;

      if (data) {
        const mapped = data.map((b: any) => {
          const histories = b.agent_training_history || [];
          let passedCount = 0;
          let graduationEligibleCount = 0;
          let evaluatedCount = 0;

          histories.forEach((h: any) => {
            const outcome = resolveTrainingOutcome(
              h.training_status,
              h.final_result,
              h.outcome_notes
            );
            if (outcome.final_result === "passed") {
              passedCount++;
            }
            if (
              outcome.final_result === "passed" ||
              outcome.final_result === "tandem_recommended"
            ) {
              graduationEligibleCount++;
            }
            if (
              outcome.final_result === "passed" ||
              outcome.final_result === "tandem_recommended" ||
              outcome.final_result === "failed" ||
              outcome.final_result === "tandem_not_recommended" ||
              outcome.final_result === "repeat_batch" ||
              outcome.final_result === "resigned"
            ) {
              evaluatedCount++;
            }
          });

          return {
            ...b,
            agent_count: histories.length,
            passed_count: passedCount,
            graduation_eligible_count: graduationEligibleCount,
            evaluated_count: evaluatedCount,
          };
        });
        setBatches(mapped);
        const validIds = new Set(mapped.map((b: TrainingBatch) => b.id));
        setSelectedBatchIds((prev) => prev.filter((id) => validIds.has(id)));
      }
    } catch (err) {
      console.error("Error fetching batches:", err);
    } finally {
      setLoading(false);
    }
  }, [supabase, statusFilter]);

  useEffect(() => {
    fetchBatches();

    const channel = supabase
      .channel("batches-list-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "agent_training_history" },
        () => fetchBatches()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "training_batches" },
        () => fetchBatches()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchBatches, supabase]);

  const openEditBatch = (batch: TrainingBatch) => {
    setEditingBatch(batch);
    setEditBatchCode(batch.batch_code);
    setEditBatchName(batch.batch_name);
    setEditStartDate(batch.start_date);
    setEditDuration(batch.duration_days || 14);
    setEditTrainer(batch.trainer_name || "");
    setEditTargetAgents(batch.target_agents || 20);
    setEditStatus(batch.status);
    setEditNotes(batch.notes || "");
    setEditError(null);
    setEditModalOpen(true);
  };

  const handleUpdateBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBatch) return;

    if (editDuration < 1 || editDuration > 14) {
      setEditError("Durasi batch harus antara 1 sampai 14 hari kalender.");
      return;
    }

    setEditLoading(true);
    setEditError(null);

    try {
      const { data: { user } } = await supabase.auth.getUser();

      const { error } = await supabase
        .from("training_batches")
        .update({
          batch_code: editBatchCode.trim().toUpperCase(),
          batch_name: editBatchName.trim(),
          start_date: editStartDate,
          duration_days: Number(editDuration),
          trainer_name: editTrainer.trim() || null,
          target_agents: Number(editTargetAgents) || 0,
          status: editStatus,
          notes: editNotes.trim() || null,
          updated_by: user?.id || null,
        })
        .eq("id", editingBatch.id);

      if (error) {
        if (error.message.includes("unique")) {
          setEditError(`Kode batch '${editBatchCode}' sudah digunakan.`);
        } else {
          setEditError(error.message);
        }
        setEditLoading(false);
        return;
      }

      await supabase.from("activity_logs").insert({
        actor_admin_id: user?.id || null,
        action: "UPDATE",
        entity_type: "training_batches",
        entity_id: editingBatch.id,
        new_values: {
          batch_code: editBatchCode,
          batch_name: editBatchName,
          status: editStatus,
        },
      });

      setEditModalOpen(false);
      setEditingBatch(null);
      fetchBatches();
    } catch (err: any) {
      setEditError(err?.message || "Gagal memperbarui batch pelatihan.");
    } finally {
      setEditLoading(false);
    }
  };

  const selectedBatchIdSet = useMemo(() => new Set(selectedBatchIds), [selectedBatchIds]);

  const selectedBatches = useMemo(
    () => batches.filter((b) => selectedBatchIdSet.has(b.id)),
    [batches, selectedBatchIdSet]
  );

  const toggleBatchSelection = (batchId: string) => {
    setSelectedBatchIds((prev) =>
      prev.includes(batchId) ? prev.filter((id) => id !== batchId) : [...prev, batchId]
    );
  };

  const toggleBatchesBatch = (batchIds: string[]) => {
    if (batchIds.length === 0) return;
    setSelectedBatchIds((prev) => {
      const next = new Set(prev);
      const allSelected = batchIds.every((id) => next.has(id));
      if (allSelected) {
        batchIds.forEach((id) => next.delete(id));
      } else {
        batchIds.forEach((id) => next.add(id));
      }
      return Array.from(next);
    });
  };

  const openDeleteBatch = (targets: TrainingBatch[]) => {
    if (targets.length === 0) return;
    setBatchesToDelete(targets);
    setDeleteError(null);
    setDeleteModalOpen(true);
  };

  const handleDeleteBatches = async () => {
    if (batchesToDelete.length === 0) return;
    setDeleteLoading(true);
    setDeleteError(null);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      const targetIds = batchesToDelete.map((b) => b.id);

      // 1. Fetch all training history IDs associated with selected batches
      const { data: histories, error: fetchHistErr } = await supabase
        .from("agent_training_history")
        .select("id")
        .in("batch_id", targetIds);

      if (fetchHistErr) throw fetchHistErr;

      const historyIds = (histories || []).map((h) => h.id);

      if (historyIds.length > 0) {
        // 2. Unlink team assignments referencing these training histories
        const { error: unlinkAssignErr } = await supabase
          .from("agent_team_assignments")
          .update({ source_training_history_id: null })
          .in("source_training_history_id", historyIds);

        if (unlinkAssignErr) {
          console.warn("Notice unlinking team assignments:", unlinkAssignErr);
        }

        // 3. Unlink repeat_of_history_id referencing these histories
        const { error: unlinkRepeatErr } = await supabase
          .from("agent_training_history")
          .update({ repeat_of_history_id: null })
          .in("repeat_of_history_id", historyIds);

        if (unlinkRepeatErr) {
          console.warn("Notice unlinking repeat history:", unlinkRepeatErr);
        }

        // 4. Delete associated training histories
        const { error: histDelErr } = await supabase
          .from("agent_training_history")
          .delete()
          .in("batch_id", targetIds);

        if (histDelErr) throw histDelErr;
      }

      // 5. Delete training batches
      const { error: batchDelErr } = await supabase
        .from("training_batches")
        .delete()
        .in("id", targetIds);

      if (batchDelErr) throw batchDelErr;

      const logEntries = batchesToDelete.map((b) => ({
        actor_admin_id: user?.id || null,
        action: "DELETE",
        entity_type: "training_batches",
        entity_id: b.id,
        old_values: {
          batch_code: b.batch_code,
          batch_name: b.batch_name,
        },
        new_values: null,
      }));
      await supabase.from("activity_logs").insert(logEntries);

      const deletedSet = new Set(targetIds);
      setSelectedBatchIds((prev) => prev.filter((id) => !deletedSet.has(id)));
      setSelectionMode(false);
      setDeleteModalOpen(false);
      setBatchesToDelete([]);
      fetchBatches();
    } catch (err: any) {
      console.error("Delete batch error:", err);
      setDeleteError(err?.message || "Gagal menghapus batch pelatihan.");
    } finally {
      setDeleteLoading(false);
    }
  };

  const filteredBatches = useMemo(() => {
    return batches.filter((b) => {
      const matchSearch =
        b.batch_code.toLowerCase().includes(search.toLowerCase()) ||
        b.batch_name.toLowerCase().includes(search.toLowerCase()) ||
        (b.trainer_name && b.trainer_name.toLowerCase().includes(search.toLowerCase()));
      return matchSearch;
    });
  }, [batches, search]);

  const filteredBatchIds = useMemo(
    () => filteredBatches.map((b) => b.id),
    [filteredBatches]
  );

  const allFilteredSelected =
    filteredBatchIds.length > 0 && filteredBatchIds.every((id) => selectedBatchIdSet.has(id));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#25232A]">{tr("Batch Pelatihan")}</h2>
          <p className="text-xs text-[#77727A]">
            {tr("Kelola jadwal batch pelatihan agent (maksimal 14 hari kalender).")}
          </p>
        </div>
        <Link
          href="/training/batches/new"
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#EEC0C8] hover:bg-[#E39CA9] text-xs font-semibold text-[#9B6672] transition-colors shadow-xs w-fit"
        >
          <Plus className="w-4 h-4" />
          <span>{tr("Buat Batch Baru")}</span>
        </Link>
      </div>

      {/* Toolbar: Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-3 bg-white p-3 rounded-xl border border-[#EEE7E9] shadow-xs">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#77727A] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tr("Cari kode batch, nama, atau trainer...")}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] focus:ring-1 focus:ring-[#EEC0C8] text-[#25232A]"
          />
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Filter className="w-4 h-4 text-[#77727A]" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs px-2.5 py-1.5 rounded-lg border border-[#EEE7E9] bg-white text-[#25232A] focus:outline-none focus:border-[#EEC0C8]"
          >
            <option value="all">{tr("Semua Status")}</option>
            <option value="upcoming">{tr("Akan Datang")}</option>
            <option value="ongoing">{tr("Sedang Berjalan")}</option>
            <option value="completed">{tr("Selesai")}</option>
            <option value="cancelled">{tr("Dibatalkan")}</option>
          </select>
          <button
            type="button"
            onClick={() => {
              if (selectionMode) {
                setSelectionMode(false);
                setSelectedBatchIds([]);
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
      {(selectionMode || selectedBatchIds.length > 0) && (
        <div className="bg-[#FAF1F3] px-4 py-2.5 rounded-xl border border-[#EEC0C8] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 text-xs">
            <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-full bg-[#9B6672] text-white font-bold font-tnum">
              {selectedBatchIds.length}
            </span>
            <span className="font-semibold text-[#25232A]">
              {selectedBatchIds.length > 0
                ? tr("batch dipilih untuk aksi massal")
                : tr("Mode pilih aktif — centang batch yang ingin dipilih")}
            </span>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {!allFilteredSelected && filteredBatchIds.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  setSelectedBatchIds((prev) =>
                    Array.from(new Set([...prev, ...filteredBatchIds]))
                  )
                }
                className="px-3 py-1.5 rounded-lg bg-white border border-[#EEE7E9] hover:border-[#EEC0C8] text-xs font-semibold text-[#9B6672] transition-colors cursor-pointer"
              >
                {tr("Pilih Semua (")}{filteredBatchIds.length})
              </button>
            )}
            {selectedBatchIds.length > 0 && (
              <button
                type="button"
                onClick={() => setSelectedBatchIds([])}
                className="px-3 py-1.5 rounded-lg bg-white border border-[#EEE7E9] hover:bg-gray-50 text-xs font-medium text-[#77727A] transition-colors cursor-pointer"
              >
                {tr("Kosongkan Pilihan")}
              </button>
            )}
            <button
              type="button"
              disabled={selectedBatchIds.length === 0}
              onClick={() => openDeleteBatch(selectedBatches)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-50 disabled:cursor-not-allowed text-xs font-semibold text-white transition-colors shadow-xs cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{tr("Hapus Terpilih (")}{selectedBatchIds.length})</span>
            </button>
          </div>
        </div>
      )}

      {/* Batches Table */}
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
                      disabled={filteredBatchIds.length === 0}
                      onChange={() => toggleBatchesBatch(filteredBatchIds)}
                      aria-label={tr("Pilih semua batch yang tampil")}
                      title={tr("Pilih semua batch yang tampil")}
                      className="w-4 h-4 rounded border-[#EEE7E9] accent-[#9B6672] focus:ring-[#EEC0C8] cursor-pointer align-middle disabled:opacity-50"
                    />
                  </th>
                )}
                <th className="py-3 px-4">{tr("Kode & Nama Batch")}</th>
                <th className="py-3 px-4">{tr("Trainer")}</th>
                <th className="py-3 px-4">{tr("Periode & Durasi")}</th>
                <th className="py-3 px-4">{tr("Jumlah Peserta")}</th>
                <th className="py-3 px-4">{tr("Lulus Pelatihan")}</th>
                <th className="py-3 px-4">{tr("Status")}</th>
                <th className="py-3 px-4 text-right">{tr("Aksi")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEE7E9] text-[#25232A]">
              {loading ? (
                <tr>
                  <td colSpan={selectionMode ? 8 : 7} className="py-8 text-center text-[#77727A]">
                    {tr("Memuat data batch pelatihan...")}
                  </td>
                </tr>
              ) : filteredBatches.length === 0 ? (
                <tr>
                  <td colSpan={selectionMode ? 8 : 7} className="py-8 text-center text-[#77727A]">
                    {tr("Tidak ada batch pelatihan ditemukan.")}
                  </td>
                </tr>
              ) : (
                filteredBatches.map((batch) => {
                  const isSelected = selectedBatchIdSet.has(batch.id);
                  const passRate =
                    batch.evaluated_count && batch.evaluated_count > 0
                      ? Math.round(
                          ((batch.graduation_eligible_count || 0) / batch.evaluated_count) * 100
                        )
                      : batch.agent_count && batch.agent_count > 0
                        ? 0
                        : null;

                  return (
                    <tr
                      key={batch.id}
                      className={`transition-colors group ${
                        isSelected ? "bg-[#FAF1F3]/80" : "hover:bg-[#FAF1F3]/40"
                      }`}
                    >
                      {selectionMode && (
                        <td className="py-3 pl-4 pr-2 w-10">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleBatchSelection(batch.id)}
                            aria-label={`Pilih batch ${batch.batch_code}`}
                            className="w-4 h-4 rounded border-[#EEE7E9] accent-[#9B6672] focus:ring-[#EEC0C8] cursor-pointer align-middle"
                          />
                        </td>
                      )}
                      <td className="py-3 px-4">
                        <Link
                          href={`/training/batches/${batch.id}`}
                          className="font-semibold text-[#25232A] group-hover:text-[#9B6672] flex items-center gap-1.5"
                        >
                          <span>{batch.batch_code}</span>
                        </Link>
                        <div className="text-[11px] text-[#77727A]">
                          {batch.batch_name}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-[#77727A]">
                        {batch.trainer_name || "-"}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1 text-[#25232A]">
                          <Calendar className="w-3.5 h-3.5 text-[#9B6672]" />
                          <span>
                            {formatDate(batch.start_date)} -{" "}
                            {formatDate(calculateTrainingEndDate(batch.start_date, batch.duration_days || 14))}
                          </span>
                        </div>
                        <div className="text-[10px] text-[#77727A]">
                          {tr("Durasi:")}{" "}{batch.duration_days} {tr("hari masuk (Minggu libur)")}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5 text-[#77727A]" />
                          <span className="font-semibold font-tnum">
                            {batch.agent_count || 0} {tr("Peserta")}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold font-tnum text-emerald-700">
                          {batch.passed_count || 0} {tr("agent")}
                        </div>
                        {passRate !== null && (
                          <div className="text-[10px] text-[#77727A]">
                            {tr("Tingkat Kelulusan:")}{" "}{passRate}%
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge status={batch.status} />
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            href={`/training/batches/${batch.id}`}
                            className="px-2 py-1 rounded-md text-[11px] font-medium text-[#9B6672] hover:bg-[#FAF1F3] border border-transparent hover:border-[#EEE7E9] transition-colors inline-flex items-center gap-1"
                            title={tr("Kelola & Lihat Peserta Batch")}
                          >
                            <span>{tr("Kelola")}</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </Link>
                          <button
                            onClick={() => openEditBatch(batch)}
                            className="p-1.5 rounded-md text-[#77727A] hover:text-[#9B6672] hover:bg-[#FAF1F3] border border-transparent hover:border-[#EEE7E9] transition-colors"
                            title={tr("Ubah Batch Pelatihan")}
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => openDeleteBatch([batch])}
                            className="p-1.5 rounded-md text-[#77727A] hover:text-[#C65D69] hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-colors cursor-pointer"
                            title={tr("Hapus Batch Pelatihan")}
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

      {/* Edit Batch Modal */}
      {editModalOpen && editingBatch && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg border border-[#EEE7E9] w-full max-w-lg p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#EEE7E9] pb-3">
              <div>
                <h3 className="text-base font-bold text-[#25232A]">{tr("Ubah Batch Pelatihan")}</h3>
                <p className="text-xs text-[#77727A]">
                  {tr("Edit data jadwal dan profil batch")}{" "}{editingBatch.batch_code}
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

            <form onSubmit={handleUpdateBatch} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
                    {tr("Kode Batch")}{" "}<span className="text-[#C65D69]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={editBatchCode}
                    onChange={(e) => setEditBatchCode(e.target.value)}
                    placeholder={tr("Contoh: BATCH-2026-004")}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A] uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
                    {tr("Status Batch")}{" "}<span className="text-[#C65D69]">*</span>
                  </label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                  >
                    <option value="upcoming">{tr("Akan Datang")}</option>
                    <option value="ongoing">{tr("Sedang Berjalan")}</option>
                    <option value="completed">{tr("Selesai")}</option>
                    <option value="cancelled">{tr("Dibatalkan")}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
                  {tr("Nama Batch")}{" "}<span className="text-[#C65D69]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={editBatchName}
                  onChange={(e) => setEditBatchName(e.target.value)}
                  placeholder={tr("Contoh: Intake Maret Batch 1")}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
                    {tr("Tanggal Mulai")}{" "}<span className="text-[#C65D69]">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={editStartDate}
                    onChange={(e) => setEditStartDate(e.target.value)}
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
                    value={editDuration}
                    onChange={(e) => setEditDuration(parseInt(e.target.value) || 1)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                  />
                  <span className="text-[10px] text-[#77727A]">
                    {tr("Selesai:")}{" "}{calculateTrainingEndDate(editStartDate, editDuration)} {tr("(Minggu libur)")}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
                    {tr("Nama Trainer")}
                  </label>
                  <input
                    type="text"
                    value={editTrainer}
                    onChange={(e) => setEditTrainer(e.target.value)}
                    placeholder={tr("Contoh: Coach Rendra")}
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
                    value={editTargetAgents}
                    onChange={(e) => setEditTargetAgents(parseInt(e.target.value) || 0)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] text-[#25232A]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#25232A] mb-1.5">
                  {tr("Catatan Tambahan")}
                </label>
                <textarea
                  rows={2}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  placeholder={tr("Catatan ruang kelas, target kompetensi...")}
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
                  className="px-4 py-1.5 rounded-lg bg-[#EEC0C8] hover:bg-[#E39CA9] text-xs font-semibold text-[#9B6672] transition-colors flex items-center gap-1.5 disabled:opacity-50 shadow-xs"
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

      {/* Delete Batch Modal */}
      {deleteModalOpen && batchesToDelete.length > 0 && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg border border-[#EEE7E9] w-full max-w-md p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 text-[#C65D69] flex items-center justify-center shrink-0 border border-rose-200">
                <Trash2 className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <h3 className="text-base font-bold text-[#25232A]">
                  {batchesToDelete.length > 1
                    ? `Hapus ${batchesToDelete.length} Batch Pelatihan`
                    : tr("Hapus Batch Pelatihan")}
                </h3>
                <p className="text-xs text-[#77727A] mt-0.5">
                  {batchesToDelete.length > 1
                    ? `Apakah Anda yakin ingin menghapus ${batchesToDelete.length} batch pelatihan yang dipilih secara bersamaan?`
                    : tr("Apakah Anda yakin ingin menghapus batch pelatihan ini?")}
                </p>
              </div>
            </div>

            {batchesToDelete.length === 1 ? (
              <div className="bg-[#FAF1F3] p-3.5 rounded-xl border border-[#EEE7E9] text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-[#77727A]">{tr("Kode Batch:")}</span>
                  <span className="font-mono font-bold text-[#25232A]">{batchesToDelete[0].batch_code}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#77727A]">{tr("Nama Batch:")}</span>
                  <span className="font-semibold text-[#25232A]">{batchesToDelete[0].batch_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#77727A]">{tr("Total Peserta Terdaftar:")}</span>
                  <span className="font-semibold text-[#9B6672]">{batchesToDelete[0].agent_count || 0} {tr("Agent")}</span>
                </div>
              </div>
            ) : (
              <div className="max-h-40 overflow-y-auto border border-[#EEE7E9] rounded-lg divide-y divide-[#EEE7E9] bg-[#FAF1F3]/30">
                {batchesToDelete.map((b) => (
                  <div
                    key={b.id}
                    className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-[#25232A] truncate">
                        {b.batch_code} — {b.batch_name}
                      </div>
                      <div className="text-[10px] text-[#77727A] truncate">
                        {b.agent_count || 0} {tr("peserta terdaftar")}
                      </div>
                    </div>
                    <StatusBadge status={b.status} />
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
                {tr("Menghapus")}{" "}{batchesToDelete.length > 1 ? tr("batch-batch") : tr("batch")} {tr("ini akan menghapus riwayat pelatihan peserta di dalam")}{" "}{batchesToDelete.length > 1 ? tr("batch-batch") : tr("batch")} {tr("ini secara permanen dari sistem.")}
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
                onClick={handleDeleteBatches}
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
                      {batchesToDelete.length > 1
                        ? `Ya, Hapus ${batchesToDelete.length} Batch`
                        : tr("Ya, Hapus Batch")}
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
