/**
 * Evaluasi Agent berdasarkan:
 * 1. Penilaian Trainer (Komunikasi & Komputerisasi Dasar)
 * 2. Penilaian Team Leader (6 aspek)
 * 3. Penilaian Absensi (otomatis dari Presensi Harian + edit manual & waktu penilaian)
 *
 * Mendukung penyimpanan ke tabel `agent_evaluations` dan fallback otomatis ke
 * tag terstruktur di `agents.notes` agar tetap persisten meskipun migrasi SQL belum dijalankan.
 */

export const TRAINER_KOMUNIKASI_ASPECTS = [
  { key: "opening_closing", label: "Opening hingga Closing" },
  { key: "negosiasi", label: "Negosiasi" },
  { key: "solusi", label: "Solusi" },
  { key: "intonasi", label: "Intonasi" },
  { key: "artikulasi", label: "Artikulasi" },
  { key: "kecepatan_berbicara", label: "Kecepatan Berbicara" },
] as const;

export const TRAINER_KOMPUTERISASI_ASPECTS = [
  {
    key: "tools_penagihan",
    label: "Penggunaan Tools Penagihan (Excel/Spreadsheet, WhatsApp, Email, dan Telepon)",
  },
  {
    key: "menjelaskan_sistem",
    label: "Menjelaskan Informasi pada Sistem",
  },
] as const;

export const TEAM_LEADER_ASPECTS = [
  { key: "attitude", label: "Attitude" },
  { key: "tugas_tanggung_jawab", label: "Tugas & Tanggung Jawab" },
  { key: "product_knowledge", label: "Product Knowledge" },
  { key: "menangani_kendala", label: "Menangani Kendala" },
  { key: "sop_compliance", label: "SOP dan Compliance" },
  { key: "sikap_inisiatif", label: "Sikap Inisiatif" },
] as const;

export type TrainerKomunikasiKey = (typeof TRAINER_KOMUNIKASI_ASPECTS)[number]["key"];
export type TrainerKomputerisasiKey = (typeof TRAINER_KOMPUTERISASI_ASPECTS)[number]["key"];
export type TrainerAspectKey = TrainerKomunikasiKey | TrainerKomputerisasiKey;
export type TeamLeaderAspectKey = (typeof TEAM_LEADER_ASPECTS)[number]["key"];

export type EvalType = "trainer" | "team_leader" | "attendance";
export type QualitativeScale = "kurang" | "cukup" | "baik";

export const SCALE_OPTIONS: { value: QualitativeScale; label: string; score: 1 | 2 | 3 }[] = [
  { value: "kurang", label: "Kurang", score: 1 },
  { value: "cukup", label: "Cukup", score: 2 },
  { value: "baik", label: "Baik", score: 3 },
];

export function normalizeScoreToScale(
  val: number | string | null | undefined
): QualitativeScale | null {
  if (val === null || val === undefined || val === "") return null;
  if (typeof val === "string") {
    const lower = val.trim().toLowerCase();
    if (lower === "kurang" || lower === "cukup" || lower === "baik") {
      return lower;
    }
    const parsed = parseFloat(lower);
    if (Number.isNaN(parsed)) return null;
    val = parsed;
  }
  if (val <= 1.5 || (val > 3 && val < 60)) return "kurang";
  if (val <= 2.5 || (val >= 60 && val < 80)) return "cukup";
  return "baik";
}

export function scaleToNumeric(scale: QualitativeScale): 1 | 2 | 3 {
  if (scale === "kurang") return 1;
  if (scale === "cukup") return 2;
  return 3;
}

export function averageToScale(avg: number | null): QualitativeScale | null {
  if (avg === null || Number.isNaN(avg)) return null;
  if (avg < 1.5) return "kurang";
  if (avg < 2.5) return "cukup";
  return "baik";
}

export function autoPercentToScale(pct: number | null): QualitativeScale | null {
  if (pct === null || Number.isNaN(pct)) return null;
  if (pct < 60) return "kurang";
  if (pct < 80) return "cukup";
  return "baik";
}

export function formatScaleLabel(scale: QualitativeScale | null | undefined): string {
  if (scale === "kurang") return "Kurang";
  if (scale === "cukup") return "Cukup";
  if (scale === "baik") return "Baik";
  return "-";
}

export function getScaleText(
  scale: QualitativeScale | null | undefined,
  locale: "id" | "zh" | "jv"
): string {
  if (!scale) return "-";
  if (locale === "zh") {
    if (scale === "kurang") return "差";
    if (scale === "cukup") return "中等";
    return "良好";
  }
  if (locale === "jv") {
    if (scale === "kurang") return "Kirang";
    if (scale === "cukup") return "Cekap";
    return "Sae";
  }
  return formatScaleLabel(scale);
}

export function getScaleBadgeClass(scale: QualitativeScale | null | undefined): string {
  if (scale === "baik") return "bg-emerald-50 text-[#238568] border-emerald-200";
  if (scale === "cukup") return "bg-amber-50 text-[#C58A35] border-amber-200";
  if (scale === "kurang") return "bg-rose-50 text-[#C65D69] border-rose-200";
  return "bg-gray-100 text-[#77727A] border-gray-200";
}

export function computeScaleSummary(
  scores: Record<string, number> | undefined | null,
  keys: readonly string[]
): { scale: QualitativeScale | null; numericAvg: number | null } {
  if (!scores) return { scale: null, numericAvg: null };
  const mapped = keys
    .map((k) => normalizeScoreToScale(scores[k]))
    .filter((s): s is QualitativeScale => s !== null)
    .map(scaleToNumeric);
  if (mapped.length === 0) return { scale: null, numericAvg: null };
  const avg = mapped.reduce((a, b) => a + b, 0) / mapped.length;
  return { scale: averageToScale(avg), numericAvg: Math.round(avg * 10) / 10 };
}

export interface StoredEvaluationRecord {
  evaluatorName: string | null;
  evaluatedAt: string | null; // ISO or YYYY-MM-DDTHH:mm
  scores: Record<string, number>;
  manualScore: number | null;
  notes: string | null;
  hidden?: boolean;
}

export type AgentEvaluationsBundle = {
  trainer?: StoredEvaluationRecord;
  team_leader?: StoredEvaluationRecord;
  attendance?: StoredEvaluationRecord;
};

const EVAL_TAG_REGEX = /<!--eval_v1:([\s\S]*?)-->/;

export function stripEvaluationTags(notes: string | null | undefined): string {
  if (!notes) return "";
  return notes.replace(EVAL_TAG_REGEX, "").trim();
}

export function decodeEvaluationBundleFromNotes(
  notes: string | null | undefined
): AgentEvaluationsBundle {
  if (!notes) return {};
  const match = notes.match(EVAL_TAG_REGEX);
  if (!match) return {};
  try {
    const parsed = JSON.parse(match[1]);
    if (parsed && typeof parsed === "object") {
      return parsed as AgentEvaluationsBundle;
    }
  } catch {
    // ignore malformed tag
  }
  return {};
}

export function encodeEvaluationBundleInNotes(
  rawNotes: string | null | undefined,
  bundle: AgentEvaluationsBundle
): string | null {
  const clean = stripEvaluationTags(rawNotes);
  const hasAny =
    bundle.trainer || bundle.team_leader || bundle.attendance;
  if (!hasAny) return clean || null;
  const tag = `<!--eval_v1:${JSON.stringify(bundle)}-->`;
  return clean ? `${clean}\n${tag}` : tag;
}

export function preserveEvaluationTags(
  newCleanNotes: string | null | undefined,
  existingRawNotes: string | null | undefined
): string | null {
  const existingBundle = decodeEvaluationBundleFromNotes(existingRawNotes);
  return encodeEvaluationBundleInNotes(newCleanNotes, existingBundle);
}

export function computeAverageFromKeys(
  scores: Record<string, number> | undefined | null,
  keys: readonly string[]
): number | null {
  if (!scores) return null;
  const vals = keys
    .map((k) => scores[k])
    .filter((v): v is number => typeof v === "number" && !Number.isNaN(v));
  if (vals.length === 0) return null;
  const sum = vals.reduce((a, b) => a + b, 0);
  return Math.round((sum / vals.length) * 10) / 10;
}

export function toDateTimeLocalValue(val: string | null | undefined): string {
  if (!val) {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
  }
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(val)) {
    return val.slice(0, 16);
  }
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function formatEvalDateTime(val: string | null | undefined): string {
  if (!val) return "-";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return val;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/**
 * Loads evaluations of a given type for all provided agents.
 * Tries `agent_evaluations` table first, and seamlessly merges/falls back to `agents.notes`.
 */
export async function loadEvaluationsByType(
  supabase: any,
  evalType: EvalType,
  agents: { id: string; notes?: string | null }[]
): Promise<Map<string, StoredEvaluationRecord>> {
  const result = new Map<string, StoredEvaluationRecord>();

  // 1. Seed from fallback tags in agents.notes
  for (const ag of agents) {
    const bundle = decodeEvaluationBundleFromNotes(ag.notes);
    const rec = bundle[evalType];
    if (rec) {
      result.set(ag.id, rec);
    }
  }

  // 2. Try dedicated table (overrides fallback if present)
  try {
    const { data, error } = await supabase
      .from("agent_evaluations")
      .select("agent_id, evaluator_name, evaluated_at, scores, manual_score, notes")
      .eq("eval_type", evalType);

    if (!error && Array.isArray(data)) {
      for (const row of data) {
        const rawScores = (row.scores && typeof row.scores === "object" ? row.scores : {}) as Record<string, any>;
        const isHidden = Boolean(rawScores.__hidden);
        result.set(row.agent_id, {
          evaluatorName: row.evaluator_name || null,
          evaluatedAt: row.evaluated_at || null,
          scores: rawScores as Record<string, number>,
          manualScore:
            row.manual_score !== null && row.manual_score !== undefined
              ? Number(row.manual_score)
              : null,
          notes: row.notes || null,
          hidden: isHidden,
        });
      }
    }
  } catch {
    // Table may not exist yet; fallback already populated from agents.notes
  }

  return result;
}

/**
 * Saves an evaluation for an agent. Tries `agent_evaluations` table first,
 * and falls back to encoding inside `agents.notes` if table is not yet migrated.
 */
export async function saveEvaluationRecord(
  supabase: any,
  params: {
    agentId: string;
    currentRawNotes: string | null | undefined;
    evalType: EvalType;
    record: StoredEvaluationRecord;
    userId?: string | null;
  }
): Promise<{ error: any }> {
  const { agentId, currentRawNotes, evalType, record, userId } = params;

  try {
    const { error } = await supabase
      .from("agent_evaluations")
      .upsert(
        {
          agent_id: agentId,
          eval_type: evalType,
          evaluator_name: record.evaluatorName || null,
          evaluated_at: record.evaluatedAt ? new Date(record.evaluatedAt).toISOString() : null,
          scores: record.scores || {},
          manual_score: record.manualScore,
          notes: record.notes || null,
          updated_by: userId || null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "agent_id,eval_type" }
      );

    if (!error) {
      return { error: null };
    }
  } catch {
    // Fallback to agents.notes below
  }

  const existingBundle = decodeEvaluationBundleFromNotes(currentRawNotes);
  const nextBundle: AgentEvaluationsBundle = {
    ...existingBundle,
    [evalType]: record,
  };
  const encodedNotes = encodeEvaluationBundleInNotes(currentRawNotes, nextBundle);

  const { error: notesErr } = await supabase
    .from("agents")
    .update({ notes: encodedNotes })
    .eq("id", agentId);

  return { error: notesErr };
}

/**
 * Removes/hides an agent's row and clears its evaluation data from a specific evaluation menu
 * without deleting the agent from Master Data Agent.
 */
export async function deleteEvaluationRecord(
  supabase: any,
  params: {
    agentId: string;
    currentRawNotes: string | null | undefined;
    evalType: EvalType;
    userId?: string | null;
  }
): Promise<{ error: any }> {
  const { agentId, currentRawNotes, evalType, userId } = params;

  const hiddenRecord: StoredEvaluationRecord = {
    evaluatorName: null,
    evaluatedAt: null,
    scores: { __hidden: 1 },
    manualScore: null,
    notes: null,
    hidden: true,
  };

  return saveEvaluationRecord(supabase, {
    agentId,
    currentRawNotes,
    evalType,
    record: hiddenRecord,
    userId: userId || null,
  });
}

/**
 * Restores previously removed agents back into a specific evaluation menu.
 */
export async function restoreEvaluationRecord(
  supabase: any,
  params: {
    agentId: string;
    currentRawNotes: string | null | undefined;
    evalType: EvalType;
  }
): Promise<{ error: any }> {
  const { agentId, currentRawNotes, evalType } = params;

  try {
    await supabase
      .from("agent_evaluations")
      .delete()
      .eq("agent_id", agentId)
      .eq("eval_type", evalType);
  } catch {
    // ignore if table not migrated
  }

  const existingBundle = decodeEvaluationBundleFromNotes(currentRawNotes);
  if (existingBundle[evalType]) {
    const nextBundle: AgentEvaluationsBundle = { ...existingBundle };
    delete nextBundle[evalType];
    const encodedNotes = encodeEvaluationBundleInNotes(currentRawNotes, nextBundle);

    const { error: notesErr } = await supabase
      .from("agents")
      .update({ notes: encodedNotes })
      .eq("id", agentId);

    return { error: notesErr };
  }

  return { error: null };
}
