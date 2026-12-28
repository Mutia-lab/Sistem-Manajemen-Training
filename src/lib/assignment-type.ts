import { getActiveLocale } from "@/lib/i18n/types";
import { translateText } from "@/lib/i18n/context";

export type ExtendedAssignmentType =
  | "tandem"
  | "reassignment"
  | "transfer"
  | "backup_bayangan";

export const BACKUP_BAYANGAN_TAG = "[TIPE:BACKUP_BAYANGAN]";

export function resolveAssignmentType(
  assignmentType: string | null | undefined,
  notes?: string | null
): ExtendedAssignmentType {
  if (
    assignmentType === "backup_bayangan" ||
    (notes && notes.includes(BACKUP_BAYANGAN_TAG))
  ) {
    return "backup_bayangan";
  }
  if (assignmentType === "transfer") return "transfer";
  if (assignmentType === "reassignment") return "reassignment";
  return "tandem";
}

export function formatAssignmentTypeLabel(
  assignmentType: string | null | undefined,
  notes?: string | null
): string {
  const resolved = resolveAssignmentType(assignmentType, notes);
  let baseLabel = "Tandem";
  switch (resolved) {
    case "backup_bayangan":
      baseLabel = "Backup Bayangan";
      break;
    case "transfer":
      baseLabel = "Mutasi Tim";
      break;
    case "reassignment":
      baseLabel = "Penugasan Ulang";
      break;
    case "tandem":
    default:
      baseLabel = "Tandem";
      break;
  }
  return translateText(baseLabel, getActiveLocale());
}

export type AssignmentDisplayCategory = "lulus" | "free_agent" | "tandem";

const CATEGORY_TAG_REGEX = /\[KATEGORI:(LULUS|FREE_AGENT|TANDEM)\]\s*/gi;

export function extractCategoryOverride(
  notes: string | null | undefined
): AssignmentDisplayCategory | null {
  if (!notes) return null;
  const match = notes.match(/\[KATEGORI:(LULUS|FREE_AGENT|TANDEM)\]/i);
  if (!match) return null;
  const val = match[1].toLowerCase();
  if (val === "lulus" || val === "free_agent" || val === "tandem") {
    return val;
  }
  return null;
}

export function encodeCategoryOverrideInNotes(
  notes: string | null | undefined,
  category: AssignmentDisplayCategory
): string {
  const withoutCat = (notes || "").replace(CATEGORY_TAG_REGEX, "").trim();
  const tag = `[KATEGORI:${category.toUpperCase()}]`;
  return withoutCat ? `${tag} ${withoutCat}` : tag;
}

export function stripAssignmentTypeTag(notes: string | null | undefined): string {
  if (!notes) return "";
  return notes
    .replace(/\[TIPE:BACKUP_BAYANGAN\]\s*/g, "")
    .replace(CATEGORY_TAG_REGEX, "")
    .trim();
}

export function encodeAssignmentNotes(
  assignmentType: ExtendedAssignmentType,
  notes: string | null | undefined
): string | null {
  const clean = stripAssignmentTypeTag(notes);
  if (assignmentType !== "backup_bayangan") {
    return clean || null;
  }
  return clean ? `${BACKUP_BAYANGAN_TAG} ${clean}` : BACKUP_BAYANGAN_TAG;
}

/**
 * Inserts one or more `agent_team_assignments` rows with automatic fallbacks for
 * missing audit/FK columns AND for the `assignment_type` CHECK constraint when
 * `backup_bayangan` has not yet been migrated on the Postgres instance.
 */
export async function insertAssignmentsWithTypeFallback(
  supabase: any,
  rows: Record<string, any>[],
  selectedType: ExtendedAssignmentType
): Promise<{ error: any }> {
  const runInsert = async (payloadRows: Record<string, any>[]) => {
    let { error } = await supabase
      .from("agent_team_assignments")
      .insert(payloadRows);

    if (error && error.message?.includes("created_by")) {
      const retry = await supabase
        .from("agent_team_assignments")
        .insert(payloadRows.map((p) => ({ ...p, created_by: null })));
      error = retry.error;
    }

    if (error && error.message?.includes("source_training_history_id")) {
      const retry = await supabase
        .from("agent_team_assignments")
        .insert(
          payloadRows.map((p) => ({
            ...p,
            source_training_history_id: null,
            created_by: null,
          }))
        );
      error = retry.error;
    }

    return { error };
  };

  const initialRows = rows.map((r) => ({
    ...r,
    assignment_type: selectedType,
  }));
  let res = await runInsert(initialRows);

  if (
    res.error &&
    selectedType === "backup_bayangan" &&
    (res.error.code === "23514" ||
      res.error.message?.toLowerCase().includes("assignment_type") ||
      res.error.message?.toLowerCase().includes("check"))
  ) {
    const fallbackRows = rows.map((r) => ({
      ...r,
      assignment_type: "reassignment",
      notes: encodeAssignmentNotes("backup_bayangan", r.notes),
    }));
    res = await runInsert(fallbackRows);
  }

  return res;
}
