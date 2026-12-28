"use client";

import React, { useEffect, useState, useCallback, useMemo } from "react";
import { createClient } from "@/lib/supabase/client";
import { StatusBadge } from "@/components/shared/StatusBadge";
import {
  cleanEmployeeId,
  compareEmployeeIdDesc,
  resolveTrainingOutcome,
  getEmployeeStatusOrderRank,
  formatDate,
} from "@/lib/utils";
import { getSpecialTeamLabel, isSpecialTeamRecord } from "@/lib/team-headcount";
import {
  AssetInventoryItem,
  AgentAssetAssignment,
  loadAssetInventory,
  upsertAssetInventoryItem,
  deleteAssetInventoryItem,
  loadAgentAssetsMap,
  saveAgentAssetAssignments,
} from "@/lib/assets";
import {
  Package,
  CheckCircle2,
  AlertCircle,
  Users,
  Plus,
  Search,
  Edit2,
  Trash2,
  Download,
  Loader2,
  X,
  Laptop,
  Box,
} from "lucide-react";
import * as XLSX from "xlsx";
import { useLanguage } from "@/lib/i18n/context";

interface AgentAssetRow {
  agent_id: string;
  employee_id: string;
  full_name: string;
  employment_status: string;
  training_status: string | null;
  final_result: string | null;
  raw_notes: string | null;
  team_label: string;
  assets: AgentAssetAssignment[];
  has_asset: boolean;
  status_order_rank: number;
}

export default function AssetsPage() {
  const supabase = createClient();
  const { tr } = useLanguage();

  const [inventory, setInventory] = useState<AssetInventoryItem[]>([]);
  const [agentRows, setAgentRows] = useState<AgentAssetRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [ownershipFilter, setOwnershipFilter] = useState<"all" | "owned" | "unowned">("all");
  const [assetFilter, setAssetFilter] = useState<string>("all");
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [bannerSuccess, setBannerSuccess] = useState<string | null>(null);

  // Inline edit ringkasan Total Stok & Ketersediaan
  const [summaryEditMode, setSummaryEditMode] = useState(false);
  const [summaryTotalInput, setSummaryTotalInput] = useState<string>("0");
  const [summaryAvailInput, setSummaryAvailInput] = useState<string>("0");
  const [summarySaving, setSummarySaving] = useState(false);

  // Inline edit stok per baris tabel inventaris
  const [inlineEditingId, setInlineEditingId] = useState<string | null>(null);
  const [inlineTotalInput, setInlineTotalInput] = useState<string>("0");
  const [inlineAvailInput, setInlineAvailInput] = useState<string>("0");
  const [inlineSaving, setInlineSaving] = useState(false);

  // Modal Tambah/Edit Jenis Aset
  const [assetModalOpen, setAssetModalOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState<AssetInventoryItem | null>(null);
  const [formCode, setFormCode] = useState("");
  const [formName, setFormName] = useState("");
  const [formCategory, setFormCategory] = useState("");
  const [formStock, setFormStock] = useState<string>("0");
  const [formNotes, setFormNotes] = useState("");
  const [assetSaving, setAssetSaving] = useState(false);

  // Modal Kelola Aset Agent
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [editingAgent, setEditingAgent] = useState<AgentAssetRow | null>(null);
  const [draftAssignments, setDraftAssignments] = useState<
    Record<string, { checked: boolean; serial_number: string; assigned_date: string; notes: string }>
  >({});
  const [assignSaving, setAssignSaving] = useState(false);

  const fetchAllData = useCallback(async () => {
    setLoading(true);
    setBannerError(null);
    try {
      const [invRes, agentsRes, histRes, assignRes] = await Promise.all([
        loadAssetInventory(supabase),
        supabase
          .from("agents")
          .select("id, employee_id, full_name, employment_status, notes")
          .order("full_name", { ascending: true }),
        supabase
          .from("agent_training_history")
          .select("agent_id, training_status, final_result, outcome_notes, created_at")
          .order("created_at", { ascending: false }),
        supabase
          .from("agent_team_assignments")
          .select("agent_id, assignment_status, teams(team_name, team_code)")
          .eq("assignment_status", "active"),
      ]);

      if (agentsRes.error) throw agentsRes.error;
      const agentsData = agentsRes.data || [];
      const agentAssetsMap = await loadAgentAssetsMap(supabase, agentsData);

      const latestOutcomeMap = new Map<
        string,
        { training_status: string; final_result: string }
      >();
      (histRes.data || []).forEach((h: any) => {
        if (!latestOutcomeMap.has(h.agent_id)) {
          latestOutcomeMap.set(
            h.agent_id,
            resolveTrainingOutcome(h.training_status, h.final_result, h.outcome_notes)
          );
        }
      });

      const activeTeamMap = new Map<string, string>();
      (assignRes.data || []).forEach((a: any) => {
        if (activeTeamMap.has(a.agent_id)) return;
        const t = a.teams;
        if (!t) return;
        const special = getSpecialTeamLabel(t);
        if (special) {
          activeTeamMap.set(a.agent_id, special);
        } else if (!isSpecialTeamRecord(t)) {
          activeTeamMap.set(
            a.agent_id,
            t.team_code ? `[${t.team_code}] ${t.team_name}` : t.team_name
          );
        }
      });

      const mapped: AgentAssetRow[] = agentsData
        .filter((ag: any) => {
          if (ag.employment_status !== "active") return false;
          const outcome = latestOutcomeMap.get(ag.id);
          return Boolean(
            outcome &&
              (outcome.training_status === "tandem" ||
                outcome.final_result === "tandem" ||
                outcome.final_result === "tandem_recommended" ||
                outcome.final_result === "tandem_not_recommended")
          );
        })
        .map((ag: any) => {
        const outcome = latestOutcomeMap.get(ag.id);
        const owned = agentAssetsMap.get(ag.id) || [];
        return {
          agent_id: ag.id,
          employee_id: cleanEmployeeId(ag.employee_id),
          full_name: ag.full_name || "Unknown",
          employment_status: ag.employment_status || "active",
          training_status: outcome?.training_status || null,
          final_result: outcome?.final_result || null,
          raw_notes: ag.notes || null,
          team_label: activeTeamMap.get(ag.id) || "-",
          assets: owned,
          has_asset: owned.length > 0,
          status_order_rank: getEmployeeStatusOrderRank({
            employment_status: ag.employment_status,
            training_status: outcome?.training_status,
            final_result: outcome?.final_result,
          }),
        };
      });

      mapped.sort((a, b) => {
        const rankDiff = a.status_order_rank - b.status_order_rank;
        if (rankDiff !== 0) return rankDiff;
        return compareEmployeeIdDesc(a.employee_id, a.full_name, b.employee_id, b.full_name);
      });

      setInventory(invRes.items);
      setAgentRows(mapped);
    } catch (err: any) {
      console.error("Error loading assets page:", err);
      setBannerError(err?.message || "Gagal memuat data informasi aset.");
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  // Usage count per asset_id
  const usageCountMap = useMemo(() => {
    const map = new Map<string, number>();
    agentRows.forEach((row) => {
      row.assets.forEach((a) => {
        map.set(a.asset_id, (map.get(a.asset_id) || 0) + 1);
      });
    });
    return map;
  }, [agentRows]);

  const inventoryMap = useMemo(() => {
    return new Map(inventory.map((it) => [it.id, it]));
  }, [inventory]);

  // KPI summary
  const summary = useMemo(() => {
    const totalStock = inventory.reduce((acc, it) => acc + it.total_stock, 0);
    const totalUsed = inventory.reduce(
      (acc, it) => acc + (usageCountMap.get(it.id) || 0),
      0
    );
    const totalAvailable = totalStock - totalUsed;
    const totalAgents = agentRows.length;
    const ownedAgents = agentRows.filter((r) => r.has_asset).length;
    const unownedAgents = totalAgents - ownedAgents;
    const ownedPct = totalAgents > 0 ? Math.round((ownedAgents / totalAgents) * 100) : 0;
    return {
      totalStock,
      totalUsed,
      totalAvailable,
      totalAgents,
      ownedAgents,
      unownedAgents,
      ownedPct,
      assetTypesCount: inventory.length,
    };
  }, [inventory, usageCountMap, agentRows]);

  const filteredAgents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return agentRows.filter((row) => {
      if (ownershipFilter === "owned" && !row.has_asset) return false;
      if (ownershipFilter === "unowned" && row.has_asset) return false;
      if (assetFilter !== "all") {
        const hasSpecific = row.assets.some((a) => a.asset_id === assetFilter);
        if (!hasSpecific) return false;
      }
      if (!q) return true;
      const assetNames = row.assets
        .map((a) => {
          const item = inventoryMap.get(a.asset_id);
          return `${item?.asset_name || ""} ${a.serial_number || ""}`.toLowerCase();
        })
        .join(" ");
      return (
        row.full_name.toLowerCase().includes(q) ||
        row.employee_id.toLowerCase().includes(q) ||
        row.team_label.toLowerCase().includes(q) ||
        assetNames.includes(q)
      );
    });
  }, [agentRows, ownershipFilter, assetFilter, search, inventoryMap]);

  // Inventory Modal Handlers
  const openCreateAssetModal = () => {
    setEditingAsset(null);
    setFormCode("");
    setFormName("");
    setFormCategory("");
    setFormStock("0");
    setFormNotes("");
    setAssetModalOpen(true);
  };

  const openEditAssetModal = (item: AssetInventoryItem) => {
    const used = usageCountMap.get(item.id) || 0;
    setEditingAsset(item);
    setFormCode(item.asset_code || "");
    setFormName(item.asset_name);
    setFormCategory(item.category || "");
    setFormStock(String(Math.max(0, item.total_stock - used)));
    setFormNotes(item.notes || "");
    setAssetModalOpen(true);
  };

  const handleSaveAssetItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) return;
    setAssetSaving(true);
    setBannerError(null);
    setBannerSuccess(null);
    try {
      const availInput = Math.max(0, parseInt(formStock || "0", 10) || 0);
      const used = editingAsset ? usageCountMap.get(editingAsset.id) || 0 : 0;
      const next = await upsertAssetInventoryItem(
        supabase,
        {
          id: editingAsset?.id,
          asset_code: formCode.trim() || null,
          asset_name: formName.trim(),
          category: formCategory.trim() || null,
          total_stock: availInput + used,
          notes: formNotes.trim() || null,
        },
        inventory
      );
      setInventory(next);
      setAssetModalOpen(false);
      setBannerSuccess(
        editingAsset
          ? `Aset "${formName.trim()}" berhasil diperbarui.`
          : `Aset "${formName.trim()}" berhasil ditambahkan.`
      );
    } catch (err: any) {
      setBannerError(err?.message || "Gagal menyimpan data aset.");
    } finally {
      setAssetSaving(false);
    }
  };

  const handleDeleteAssetItem = async (item: AssetInventoryItem) => {
    const used = usageCountMap.get(item.id) || 0;
    const msg =
      used > 0
        ? `Aset "${item.asset_name}" masih tercatat dimiliki oleh ${used} agent. Tetap hapus aset ini?`
        : `Hapus aset "${item.asset_name}" dari inventaris?`;
    if (!window.confirm(msg)) return;

    setBannerError(null);
    setBannerSuccess(null);
    try {
      const next = await deleteAssetInventoryItem(supabase, item.id, inventory);
      setInventory(next);
      setBannerSuccess(`Aset "${item.asset_name}" berhasil dihapus.`);
    } catch (err: any) {
      setBannerError(err?.message || "Gagal menghapus aset.");
    }
  };

  // Agent Asset Assignment Modal
  const openAssignModal = (row: AgentAssetRow) => {
    setEditingAgent(row);
    const today = new Date().toISOString().split("T")[0];
    const existingMap = new Map(row.assets.map((a) => [a.asset_id, a]));
    const nextDraft: Record<
      string,
      { checked: boolean; serial_number: string; assigned_date: string; notes: string }
    > = {};
    inventory.forEach((it) => {
      const found = existingMap.get(it.id);
      nextDraft[it.id] = {
        checked: !!found,
        serial_number: found?.serial_number || "",
        assigned_date: found?.assigned_date || today,
        notes: found?.notes || "",
      };
    });
    setDraftAssignments(nextDraft);
    setAssignModalOpen(true);
  };

  const handleSaveAgentAssets = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAgent) return;
    setAssignSaving(true);
    setBannerError(null);
    setBannerSuccess(null);
    try {
      const selectedList: AgentAssetAssignment[] = [];
      inventory.forEach((it) => {
        const d = draftAssignments[it.id];
        if (d?.checked) {
          selectedList.push({
            asset_id: it.id,
            serial_number: d.serial_number.trim() || null,
            assigned_date: d.assigned_date || new Date().toISOString().split("T")[0],
            notes: d.notes.trim() || null,
          });
        }
      });

      const updatedRawNotes = await saveAgentAssetAssignments(
        supabase,
        editingAgent.agent_id,
        editingAgent.raw_notes,
        selectedList
      );

      setAgentRows((prev) =>
        prev.map((r) =>
          r.agent_id === editingAgent.agent_id
            ? {
                ...r,
                raw_notes: updatedRawNotes,
                assets: selectedList,
                has_asset: selectedList.length > 0,
              }
            : r
        )
      );
      setAssignModalOpen(false);
      setBannerSuccess(`Kepemilikan aset untuk ${editingAgent.full_name} berhasil disimpan.`);
    } catch (err: any) {
      setBannerError(err?.message || "Gagal menyimpan kepemilikan aset agent.");
    } finally {
      setAssignSaving(false);
    }
  };

  // Inline Edit Handlers for Summary Card & Table Row
  const openSummaryInlineEdit = () => {
    setSummaryTotalInput(String(summary.totalStock));
    setSummaryAvailInput(String(Math.max(0, summary.totalAvailable)));
    setSummaryEditMode(true);
  };

  const handleSaveSummaryInline = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetTotal = Math.max(0, parseInt(summaryTotalInput || "0", 10) || 0);
    setSummarySaving(true);
    setBannerError(null);
    setBannerSuccess(null);
    try {
      if (inventory.length === 0) {
        const next = await upsertAssetInventoryItem(
          supabase,
          {
            asset_code: "AST-01",
            asset_name: "Aset Operasional",
            category: "Perangkat Kerja",
            total_stock: targetTotal,
            notes: null,
          },
          inventory
        );
        setInventory(next);
      } else if (inventory.length === 1) {
        const only = inventory[0];
        const next = await upsertAssetInventoryItem(
          supabase,
          { ...only, total_stock: targetTotal },
          inventory
        );
        setInventory(next);
      } else {
        const otherSum = inventory
          .slice(1)
          .reduce((acc, it) => acc + it.total_stock, 0);
        const firstNewStock = Math.max(0, targetTotal - otherSum);
        const next = await upsertAssetInventoryItem(
          supabase,
          { ...inventory[0], total_stock: firstNewStock },
          inventory
        );
        setInventory(next);
      }
      setSummaryEditMode(false);
      setBannerSuccess("Total stok dan ketersediaan aset berhasil diperbarui.");
    } catch (err: any) {
      setBannerError(err?.message || "Gagal memperbarui stok aset.");
    } finally {
      setSummarySaving(false);
    }
  };

  const openInlineRowEdit = (item: AssetInventoryItem, used: number) => {
    setInlineEditingId(item.id);
    setInlineTotalInput(String(item.total_stock));
    setInlineAvailInput(String(Math.max(0, item.total_stock - used)));
  };

  const handleSaveInlineRow = async (item: AssetInventoryItem) => {
    const newTotal = Math.max(0, parseInt(inlineTotalInput || "0", 10) || 0);
    setInlineSaving(true);
    setBannerError(null);
    setBannerSuccess(null);
    try {
      const next = await upsertAssetInventoryItem(
        supabase,
        { ...item, total_stock: newTotal },
        inventory
      );
      setInventory(next);
      setInlineEditingId(null);
      setBannerSuccess(`Stok aset "${item.asset_name}" berhasil diperbarui.`);
    } catch (err: any) {
      setBannerError(err?.message || "Gagal memperbarui stok aset.");
    } finally {
      setInlineSaving(false);
    }
  };

  // Export Excel
  const handleExportExcel = () => {
    const ownershipSheetData = filteredAgents.map((r, idx) => ({
      No: idx + 1,
      "Employee ID": r.employee_id,
      "Nama Agent": r.full_name,
      "Tim Operasional": r.team_label,
      "Status Kepemilikan": r.has_asset ? "Sudah Memiliki" : "Belum Memiliki",
      "Daftar Aset":
        r.assets.length > 0
          ? r.assets
              .map((a) => {
                const it = inventoryMap.get(a.asset_id);
                const label = it?.asset_name || a.asset_id;
                return a.serial_number ? `${label} (${a.serial_number})` : label;
              })
              .join(", ")
          : "-",
    }));

    const stockSheetData = inventory.map((it, idx) => {
      const used = usageCountMap.get(it.id) || 0;
      return {
        No: idx + 1,
        "Kode Aset": it.asset_code || "-",
        "Nama Aset": it.asset_name,
        Kategori: it.category || "-",
        "Digunakan Agent": used,
        "Jumlah Ketersediaan": it.total_stock - used,
        Keterangan: it.notes || "-",
      };
    });

    const wb = XLSX.utils.book_new();
    const ws1 = XLSX.utils.json_to_sheet(ownershipSheetData);
    const ws2 = XLSX.utils.json_to_sheet(stockSheetData);
    XLSX.utils.book_append_sheet(wb, ws1, "Kepemilikan Aset Agent");
    XLSX.utils.book_append_sheet(wb, ws2, "Ketersediaan Aset");
    XLSX.writeFile(wb, `Informasi_Aset_${new Date().toISOString().split("T")[0]}.xlsx`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#25232A]">{tr("Informasi Aset")}</h2>
          <p className="text-xs text-[#77727A] mt-0.5">
            {tr("Pantau ketersediaan stok aset dan daftar agent yang masih tandem (sudah maupun belum memiliki aset).")}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportExcel}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-white border border-[#EEE7E9] text-[#25232A] hover:bg-[#FAF1F3] transition-colors cursor-pointer disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5 text-[#9B6672]" />
            <span>{tr("Ekspor Excel (.xlsx)")}</span>
          </button>
          <button
            type="button"
            onClick={openCreateAssetModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#EEC0C8] hover:bg-[#E5B0B9] text-[#25232A] transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{tr("Tambah Jenis Aset")}</span>
          </button>
        </div>
      </div>

      {/* Banners */}
      {bannerError && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{bannerError}</span>
        </div>
      )}
      {bannerSuccess && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{bannerSuccess}</span>
        </div>
      )}

      {/* KPI Summary Cards (3 Cards: Jumlah Ketersediaan Aset bisa diedit manual) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-[#EEE7E9] p-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold text-[#77727A] uppercase tracking-wider">
                {tr("Jumlah Ketersediaan Aset")}
              </p>
              {!summaryEditMode && (
                <>
                  <p
                    className={`text-2xl font-bold font-tnum mt-1 ${
                      summary.totalAvailable > 0
                        ? "text-emerald-700"
                        : summary.totalAvailable === 0
                        ? "text-amber-600"
                        : "text-rose-600"
                    }`}
                  >
                    {summary.totalAvailable}
                  </p>
                  <p className="text-[11px] text-[#77727A] mt-0.5">
                    {summary.totalUsed} {tr("unit sedang digunakan")} • {summary.assetTypesCount}{" "}
                    {tr("Jenis Aset")}
                  </p>
                </>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              {!summaryEditMode && (
                <button
                  type="button"
                  onClick={openSummaryInlineEdit}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold bg-[#FAF1F3] hover:bg-[#EEC0C8] text-[#25232A] border border-[#EEC0C8]/60 transition-colors cursor-pointer"
                  title={tr("Edit Manual Jumlah Ketersediaan Aset")}
                >
                  <Edit2 className="w-3 h-3" />
                  <span>{tr("Edit")}</span>
                </button>
              )}
              <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-700 shrink-0">
                <Package className="w-5 h-5" />
              </div>
            </div>
          </div>

          {summaryEditMode && (
            <form onSubmit={handleSaveSummaryInline} className="mt-3 pt-3 border-t border-[#EEE7E9] space-y-2.5">
              <div>
                <label className="block text-[10px] font-semibold text-[#77727A] mb-1">
                  {tr("Jumlah Ketersediaan Aset")}
                </label>
                <input
                  type="number"
                  min={0}
                  value={summaryAvailInput}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSummaryAvailInput(val);
                    const num = Math.max(0, parseInt(val || "0", 10) || 0);
                    setSummaryTotalInput(String(num + summary.totalUsed));
                  }}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] font-tnum"
                />
              </div>
              <div className="flex items-center justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => setSummaryEditMode(false)}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-[#77727A] hover:bg-gray-100 cursor-pointer"
                >
                  {tr("Batal")}
                </button>
                <button
                  type="submit"
                  disabled={summarySaving}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-lg text-[11px] font-semibold bg-[#EEC0C8] hover:bg-[#E5B0B9] text-[#25232A] cursor-pointer disabled:opacity-50"
                >
                  {summarySaving && <Loader2 className="w-3 h-3 animate-spin" />}
                  <span>{tr("Simpan")}</span>
                </button>
              </div>
            </form>
          )}
        </div>

        <div className="bg-white rounded-xl border border-[#EEE7E9] p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold text-[#77727A] uppercase tracking-wider">
              {tr("Sudah Memiliki Aset")}
            </p>
            <p className="text-2xl font-bold text-emerald-700 font-tnum mt-1">
              {summary.ownedAgents}
            </p>
            <p className="text-[11px] text-[#77727A] mt-0.5">
              {summary.ownedPct}% {tr("dari")} {summary.totalAgents} {tr("Agent")}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-700">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#EEE7E9] p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold text-[#77727A] uppercase tracking-wider">
              {tr("Belum Memiliki Aset")}
            </p>
            <p className="text-2xl font-bold text-amber-600 font-tnum mt-1">
              {summary.unownedAgents}
            </p>
            <p className="text-[11px] text-[#77727A] mt-0.5">
              {tr("Perlu alokasi aset")}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
            <Users className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Section 1: Ketersediaan & Inventaris Aset */}
      <div className="bg-white rounded-xl border border-[#EEE7E9] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#EEE7E9] flex items-center justify-between gap-2 bg-[#FAF1F3]/50">
          <div className="flex items-center gap-2">
            <Laptop className="w-4 h-4 text-[#9B6672]" />
            <h3 className="text-sm font-bold text-[#25232A]">
              {tr("Ketersediaan Stok Aset")}
            </h3>
          </div>
          <span className="text-[11px] text-[#77727A]">
            {inventory.length} {tr("Jenis Aset")}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF1F3] border-b border-[#EEE7E9] text-[#77727A] uppercase text-[10px] font-semibold tracking-wider">
              <tr>
                <th className="py-3 px-4">{tr("Kode & Nama Aset")}</th>
                <th className="py-3 px-4">{tr("Kategori")}</th>
                <th className="py-3 px-4 text-center">{tr("Digunakan Agent")}</th>
                <th className="py-3 px-4">{tr("Jumlah Ketersediaan")}</th>
                <th className="py-3 px-4">{tr("Keterangan")}</th>
                <th className="py-3 px-4 text-right">{tr("Aksi")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEE7E9] text-[#25232A]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-[#77727A]">
                    {tr("Memuat data ketersediaan aset...")}
                  </td>
                </tr>
              ) : inventory.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-[#77727A]">
                    {tr("Belum ada data jenis aset. Klik \"Tambah Jenis Aset\" untuk menambahkan stok aset.")}
                  </td>
                </tr>
              ) : (
                inventory.map((item) => {
                  const used = usageCountMap.get(item.id) || 0;
                  const available = item.total_stock - used;
                  return (
                    <tr key={item.id} className="hover:bg-[#FAF1F3]/30 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#25232A]">{item.asset_name}</div>
                        {item.asset_code && (
                          <div className="text-[10px] text-[#77727A] font-mono">
                            {item.asset_code}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-[#77727A]">{item.category || "-"}</td>
                      <td className="py-3 px-4 text-center font-semibold font-tnum text-[#9B6672]">
                        {used}
                      </td>
                      <td className="py-3 px-4">
                        {inlineEditingId === item.id ? (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <input
                              type="number"
                              min={0}
                              value={inlineAvailInput}
                              onChange={(e) => {
                                const val = e.target.value;
                                setInlineAvailInput(val);
                                const num = Math.max(0, parseInt(val || "0", 10) || 0);
                                setInlineTotalInput(String(num + used));
                              }}
                              className="w-20 px-2 py-1 text-xs rounded-lg border border-[#EEC0C8] font-tnum focus:outline-none"
                            />
                            <button
                              type="button"
                              disabled={inlineSaving}
                              onClick={() => handleSaveInlineRow(item)}
                              className="px-2 py-1 rounded-md text-[10px] font-semibold bg-[#EEC0C8] hover:bg-[#E5B0B9] text-[#25232A] cursor-pointer disabled:opacity-50"
                            >
                              {tr("Simpan")}
                            </button>
                            <button
                              type="button"
                              onClick={() => setInlineEditingId(null)}
                              className="px-2 py-1 rounded-md text-[10px] font-semibold text-[#77727A] hover:bg-gray-100 cursor-pointer"
                            >
                              {tr("Batal")}
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold font-tnum border ${
                                available > 0
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                  : available === 0
                                  ? "bg-amber-50 text-amber-700 border-amber-200"
                                  : "bg-rose-50 text-rose-700 border-rose-200"
                              }`}
                            >
                              {available} {tr("Tersedia")}
                            </span>
                            <button
                              type="button"
                              onClick={() => openInlineRowEdit(item, used)}
                              className="p-1 rounded-md text-[#77727A] hover:text-[#25232A] hover:bg-[#FAF1F3] transition-colors cursor-pointer"
                              title={tr("Edit Manual Jumlah Ketersediaan")}
                            >
                              <Edit2 className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-[#77727A]">{item.notes || "-"}</td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditAssetModal(item)}
                            className="p-1.5 rounded-lg text-[#77727A] hover:text-[#25232A] hover:bg-[#FAF1F3] transition-colors cursor-pointer"
                            title={tr("Edit Aset")}
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteAssetItem(item)}
                            className="p-1.5 rounded-lg text-rose-500 hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
                            title={tr("Hapus Aset")}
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

      {/* Section 2: Status Kepemilikan Aset Agent */}
      <div className="bg-white rounded-xl border border-[#EEE7E9] overflow-hidden">
        <div className="p-4 border-b border-[#EEE7E9] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#77727A] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={tr("Cari nama agent, Employee ID, tim, atau nama aset...")}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={ownershipFilter}
              onChange={(e) => setOwnershipFilter(e.target.value as any)}
              className="px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] bg-white text-[#25232A] focus:outline-none focus:border-[#EEC0C8]"
            >
              <option value="all">{tr("Semua Status Kepemilikan")}</option>
              <option value="owned">{tr("Sudah Memiliki Aset")}</option>
              <option value="unowned">{tr("Belum Memiliki Aset")}</option>
            </select>

            <select
              value={assetFilter}
              onChange={(e) => setAssetFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] bg-white text-[#25232A] focus:outline-none focus:border-[#EEC0C8]"
            >
              <option value="all">{tr("Semua Jenis Aset")}</option>
              {inventory.map((it) => (
                <option key={it.id} value={it.id}>
                  {it.asset_name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF1F3] border-b border-[#EEE7E9] text-[#77727A] uppercase text-[10px] font-semibold tracking-wider">
              <tr>
                <th className="py-3 px-4">{tr("Employee ID & Nama")}</th>
                <th className="py-3 px-4">{tr("Tim Operasional")}</th>
                <th className="py-3 px-4">{tr("Status Agent")}</th>
                <th className="py-3 px-4">{tr("Status Kepemilikan Aset")}</th>
                <th className="py-3 px-4">{tr("Daftar Aset Dimiliki")}</th>
                <th className="py-3 px-4 text-right">{tr("Aksi")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEE7E9] text-[#25232A]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[#77727A]">
                    {tr("Memuat data kepemilikan aset agent...")}
                  </td>
                </tr>
              ) : filteredAgents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[#77727A]">
                    {tr("Tidak ada data agent yang sesuai dengan filter.")}
                  </td>
                </tr>
              ) : (
                filteredAgents.map((row) => {
                  const statusToDisplay =
                    row.final_result && row.final_result !== "pending"
                      ? row.final_result
                      : row.training_status || row.employment_status;
                  return (
                    <tr key={row.agent_id} className="hover:bg-[#FAF1F3]/30 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#25232A]">{row.full_name}</div>
                        <div className="text-[10px] text-[#77727A] font-mono">{row.employee_id}</div>
                      </td>
                      <td className="py-3 px-4 text-[#77727A]">{row.team_label}</td>
                      <td className="py-3 px-4">
                        <StatusBadge status={statusToDisplay} />
                      </td>
                      <td className="py-3 px-4">
                        {row.has_asset ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>{tr("Sudah Memiliki")}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                            <AlertCircle className="w-3 h-3" />
                            <span>{tr("Belum Memiliki")}</span>
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        {row.assets.length === 0 ? (
                          <span className="text-[#77727A]">-</span>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {row.assets.map((a) => {
                              const it = inventoryMap.get(a.asset_id);
                              return (
                                <span
                                  key={a.asset_id}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#FAF1F3] border border-[#EEC0C8]/60 text-[11px] text-[#25232A]"
                                  title={
                                    a.assigned_date
                                      ? `${tr("Tanggal Terima")}: ${formatDate(a.assigned_date)}`
                                      : undefined
                                  }
                                >
                                  <span className="font-semibold">
                                    {it?.asset_name || tr("Aset")}
                                  </span>
                                  {a.serial_number && (
                                    <span className="text-[10px] text-[#77727A] font-mono">
                                      ({a.serial_number})
                                    </span>
                                  )}
                                </span>
                              );
                            })}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => openAssignModal(row)}
                          className="px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-[#FAF1F3] hover:bg-[#EEC0C8] text-[#25232A] border border-[#EEC0C8]/60 transition-colors cursor-pointer"
                        >
                          {tr("Kelola Aset")}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Tambah / Edit Jenis Aset */}
      {assetModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-2xl border border-[#EEE7E9] w-full max-w-md shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#EEE7E9] flex items-center justify-between bg-[#FAF1F3]/60">
              <h3 className="text-sm font-bold text-[#25232A]">
                {editingAsset ? tr("Edit Jenis Aset") : tr("Tambah Jenis Aset")}
              </h3>
              <button
                type="button"
                onClick={() => setAssetModalOpen(false)}
                className="p-1 rounded-lg text-[#77727A] hover:text-[#25232A] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveAssetItem} className="p-5 space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#25232A] mb-1">
                    {tr("Kode Aset")}
                  </label>
                  <input
                    type="text"
                    value={formCode}
                    onChange={(e) => setFormCode(e.target.value)}
                    placeholder="AST-01"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#25232A] mb-1">
                    {tr("Kategori")}
                  </label>
                  <input
                    type="text"
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    placeholder={tr("Elektronik / Perangkat")}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#25232A] mb-1">
                  {tr("Nama Aset")} <span className="text-[#C65D69]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder={tr("Contoh: Laptop, Headset, HP Operasional")}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#25232A] mb-1">
                  {tr("Jumlah Ketersediaan Aset")} <span className="text-[#C65D69]">*</span>
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  value={formStock}
                  onChange={(e) => setFormStock(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8] font-tnum"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#25232A] mb-1">
                  {tr("Keterangan (Opsional)")}
                </label>
                <input
                  type="text"
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder={tr("Spesifikasi atau lokasi penyimpanan...")}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#EEE7E9] focus:outline-none focus:border-[#EEC0C8]"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAssetModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-[#77727A] hover:bg-gray-100 cursor-pointer"
                >
                  {tr("Batal")}
                </button>
                <button
                  type="submit"
                  disabled={assetSaving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#EEC0C8] hover:bg-[#E5B0B9] text-[#25232A] cursor-pointer disabled:opacity-50"
                >
                  {assetSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{tr("Simpan")}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Kelola Aset Agent */}
      {assignModalOpen && editingAgent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-2xl border border-[#EEE7E9] w-full max-w-lg shadow-xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-5 py-4 border-b border-[#EEE7E9] flex items-center justify-between bg-[#FAF1F3]/60">
              <div>
                <h3 className="text-sm font-bold text-[#25232A]">
                  {tr("Kelola Aset Agent")}
                </h3>
                <p className="text-[11px] text-[#77727A]">
                  {editingAgent.full_name} ({editingAgent.employee_id})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAssignModalOpen(false)}
                className="p-1 rounded-lg text-[#77727A] hover:text-[#25232A] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveAgentAssets} className="p-5 space-y-3 overflow-y-auto">
              {inventory.length === 0 ? (
                <div className="py-6 text-center text-xs text-[#77727A]">
                  {tr("Belum ada jenis aset di inventaris. Tambahkan jenis aset terlebih dahulu.")}
                </div>
              ) : (
                inventory.map((it) => {
                  const draft = draftAssignments[it.id] || {
                    checked: false,
                    serial_number: "",
                    assigned_date: new Date().toISOString().split("T")[0],
                    notes: "",
                  };
                  const currentlyUsed = usageCountMap.get(it.id) || 0;
                  const alreadyOwnedByThisAgent = editingAgent.assets.some(
                    (a) => a.asset_id === it.id
                  );
                  const availableForPick =
                    it.total_stock - currentlyUsed + (alreadyOwnedByThisAgent ? 1 : 0);

                  return (
                    <div
                      key={it.id}
                      className={`p-3 rounded-xl border transition-colors ${
                        draft.checked
                          ? "border-[#EEC0C8] bg-[#FAF1F3]/40"
                          : "border-[#EEE7E9] bg-white"
                      }`}
                    >
                      <label className="flex items-center justify-between gap-2 cursor-pointer">
                        <div className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={draft.checked}
                            onChange={(e) =>
                              setDraftAssignments((prev) => ({
                                ...prev,
                                [it.id]: { ...draft, checked: e.target.checked },
                              }))
                            }
                            className="rounded border-[#EEC0C8] text-[#9B6672] focus:ring-[#EEC0C8]"
                          />
                          <div>
                            <div className="text-xs font-semibold text-[#25232A]">
                              {it.asset_name}
                            </div>
                            {it.category && (
                              <div className="text-[10px] text-[#77727A]">{it.category}</div>
                            )}
                          </div>
                        </div>
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                            availableForPick > 0
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {tr("Sisa Stok")}: {availableForPick}
                        </span>
                      </label>

                      {draft.checked && (
                        <div className="mt-3 pt-3 border-t border-[#EEE7E9] grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <div>
                            <label className="block text-[10px] font-semibold text-[#77727A] mb-1">
                              {tr("No. Seri / Kode Unit")}
                            </label>
                            <input
                              type="text"
                              value={draft.serial_number}
                              onChange={(e) =>
                                setDraftAssignments((prev) => ({
                                  ...prev,
                                  [it.id]: { ...draft, serial_number: e.target.value },
                                }))
                              }
                              placeholder="SN-12345"
                              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#EEE7E9] bg-white focus:outline-none focus:border-[#EEC0C8]"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-semibold text-[#77727A] mb-1">
                              {tr("Tanggal Terima")}
                            </label>
                            <input
                              type="date"
                              value={draft.assigned_date}
                              onChange={(e) =>
                                setDraftAssignments((prev) => ({
                                  ...prev,
                                  [it.id]: { ...draft, assigned_date: e.target.value },
                                }))
                              }
                              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#EEE7E9] bg-white focus:outline-none focus:border-[#EEC0C8]"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAssignModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-[#77727A] hover:bg-gray-100 cursor-pointer"
                >
                  {tr("Batal")}
                </button>
                <button
                  type="submit"
                  disabled={assignSaving || inventory.length === 0}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#EEC0C8] hover:bg-[#E5B0B9] text-[#25232A] cursor-pointer disabled:opacity-50"
                >
                  {assignSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{tr("Simpan Perubahan")}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
