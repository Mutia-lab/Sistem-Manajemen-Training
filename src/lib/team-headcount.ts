/**
 * Utility functions to gracefully handle team headcount (target_hc and actual_hc)
 * both when direct database columns exist AND when falling back to encoded metadata in description.
 */

export interface DecodedHeadcount {
  targetHC: number | null;
  actualHC: number | null;
  appName: string | null;
  cleanDescription: string;
}

export function encodeHeadcountInDescription(
  desc: string | null | undefined,
  targetHC: number,
  actualHC: number,
  appName?: string | null
): string {
  const base = (desc || "").replace(/<!--hc:[\s\S]*?-->/g, "").trim();
  const meta: any = { target: Number(targetHC) || 0, actual: Number(actualHC) || 0 };
  if (appName && appName.trim()) {
    meta.appName = appName.trim();
  }
  return base ? `${base} <!--hc:${JSON.stringify(meta)}-->` : `<!--hc:${JSON.stringify(meta)}-->`;
}

export function decodeHeadcountFromDescription(
  desc: string | null | undefined
): DecodedHeadcount {
  if (!desc) {
    return { targetHC: null, actualHC: null, appName: null, cleanDescription: "" };
  }
  const match = desc.match(/<!--hc:(\{.*?\})-->/);
  if (match) {
    try {
      const parsed = JSON.parse(match[1]);
      const clean = desc.replace(match[0], "").trim();
      return {
        targetHC: typeof parsed.target === "number" ? parsed.target : null,
        actualHC: typeof parsed.actual === "number" ? parsed.actual : null,
        appName: parsed.appName || parsed.app_name || null,
        cleanDescription: clean,
      };
    } catch {
      // ignore JSON parse error
    }
  }
  return { targetHC: null, actualHC: null, appName: null, cleanDescription: desc };
}

/**
 * Checks whether a Postgres / PostgREST error is caused by a unique constraint violation.
 */
export function isUniqueConstraintError(
  err: { code?: string; message?: string } | null | undefined
): boolean {
  if (!err) return false;
  const msg = (err.message || "").toLowerCase();
  return (
    err.code === "23505" ||
    msg.includes("unique") ||
    msg.includes("duplicate key")
  );
}

function buildInvisibleCodeVariant(baseCode: string, attempt: number): string {
  // First few attempts use simple \u200B repetition for compatibility,
  // then switch to random 10-bit zero-width binary suffixes so large numbers of
  // teams can share the same visible code without hitting sequential retry limits.
  if (attempt <= 4) {
    return `${baseCode}${"\u200B".repeat(attempt)}`;
  }
  const bits = Array.from({ length: 10 }, () =>
    Math.random() < 0.5 ? "\u200B" : "\u200C"
  ).join("");
  return `${baseCode}\u200D${bits}`;
}

/**
 * Executes a team insert or update callback and automatically retries with
 * invisible zero-width suffixes (stripped on display by cleanEmployeeId) if
 * the database still enforces a unique constraint on teams.team_code.
 */
export async function writeWithReusableTeamCode<T = any>(
  baseCode: string,
  writeFn: (codeToWrite: string) => Promise<{ data?: T | null; error: any }>,
  preferredExistingCode?: string | null
): Promise<{ data?: T | null; error: any; usedCode: string }> {
  const initialCode =
    preferredExistingCode && preferredExistingCode.trim()
      ? preferredExistingCode
      : baseCode;

  let res = await writeFn(initialCode);
  let usedCode = initialCode;

  if (!res.error || !isUniqueConstraintError(res.error)) {
    return { ...res, usedCode };
  }

  for (let attempt = 1; attempt <= 20; attempt++) {
    const variant = buildInvisibleCodeVariant(baseCode, attempt);
    const retryRes = await writeFn(variant);
    if (!retryRes.error) {
      return { ...retryRes, usedCode: variant };
    }
    res = retryRes;
    if (!isUniqueConstraintError(retryRes.error)) {
      break;
    }
  }

  return { ...res, usedCode };
}

export const TRAINING_TEAM_VIRTUAL_ID = "__TRAINING__";
export const FREE_AGENT_TEAM_VIRTUAL_ID = "__FREE_AGENT__";
export const TELEMARKETING_TEAM_VIRTUAL_ID = "__TELEMARKETING__";

function normalizeTeamNameAndCode(t: {
  team_name?: string | null;
  team_code?: string | null;
}) {
  const nameLower = (t.team_name || "").trim().toLowerCase();
  const codeUpper = (t.team_code || "")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .trim()
    .toUpperCase();
  return { nameLower, codeUpper };
}

export function isTrainingTeamRecord(t: {
  team_name?: string | null;
  team_code?: string | null;
}): boolean {
  const { nameLower, codeUpper } = normalizeTeamNameAndCode(t);
  return nameLower === "training" || codeUpper === "TRAINING";
}

export function isFreeAgentTeamRecord(t: {
  team_name?: string | null;
  team_code?: string | null;
}): boolean {
  const { nameLower, codeUpper } = normalizeTeamNameAndCode(t);
  return (
    nameLower === "free agent" ||
    nameLower === "free_agent" ||
    nameLower === "free-agent" ||
    codeUpper === "FREE AGENT" ||
    codeUpper === "FREE_AGENT" ||
    codeUpper === "FREE-AGENT" ||
    codeUpper === "FREEAGENT"
  );
}

export function isTelemarketingTeamRecord(t: {
  team_name?: string | null;
  team_code?: string | null;
}): boolean {
  const { nameLower, codeUpper } = normalizeTeamNameAndCode(t);
  return nameLower === "telemarketing" || codeUpper === "TELEMARKETING";
}

export function isAssetInventoryRecord(t: {
  team_name?: string | null;
  team_code?: string | null;
}): boolean {
  const { nameLower, codeUpper } = normalizeTeamNameAndCode(t);
  return nameLower === "sys_asset_inventory" || codeUpper === "SYS_ASSET_INVENTORY";
}

export function isSpecialTeamRecord(t: {
  team_name?: string | null;
  team_code?: string | null;
}): boolean {
  return (
    isTrainingTeamRecord(t) ||
    isFreeAgentTeamRecord(t) ||
    isTelemarketingTeamRecord(t) ||
    isAssetInventoryRecord(t)
  );
}

export function getSpecialTeamLabel(t: {
  team_name?: string | null;
  team_code?: string | null;
}): "TRAINING" | "FREE AGENT" | "TELEMARKETING" | null {
  if (isTrainingTeamRecord(t)) return "TRAINING";
  if (isFreeAgentTeamRecord(t)) return "FREE AGENT";
  if (isTelemarketingTeamRecord(t)) return "TELEMARKETING";
  return null;
}

async function resolveOrCreateSpecialTeamId(
  supabase: any,
  config: {
    virtualId: string;
    label: string;
    descriptionText: string;
    orFilter: string;
    matcher: (t: { team_name?: string | null; team_code?: string | null }) => boolean;
  },
  cachedTeams?: { id: string; team_name?: string | null; team_code?: string | null }[]
): Promise<string> {
  const existingInState = (cachedTeams || []).find(
    (t) => t.id !== config.virtualId && config.matcher(t)
  );
  if (existingInState) return existingInState.id;

  const { data: existingRows } = await supabase
    .from("teams")
    .select("id, team_code, team_name")
    .or(config.orFilter)
    .limit(5);

  const found = (existingRows || []).find((r: any) => config.matcher(r));
  if (found?.id) return found.id;

  const encodedDesc = encodeHeadcountInDescription(
    config.descriptionText,
    0,
    0,
    config.label
  );

  const insertRes = await writeWithReusableTeamCode<{ id: string }>(
    config.label,
    async (codeToWrite) =>
      await supabase
        .from("teams")
        .insert({
          team_code: codeToWrite,
          team_name: config.label,
          team_leader_name: null,
          description: encodedDesc,
          is_active: false,
        })
        .select("id")
        .single()
  );

  if (insertRes.error || !insertRes.data?.id) {
    throw insertRes.error || new Error(`Gagal membuat kategori tim ${config.label}.`);
  }

  return insertRes.data.id;
}

/**
 * Ensures a database record exists for the special "TRAINING" team category
 * and returns its real UUID so foreign keys on attendance / agent_team_assignments succeed.
 */
export async function resolveOrCreateTrainingTeamId(
  supabase: any,
  cachedTeams?: { id: string; team_name?: string | null; team_code?: string | null }[]
): Promise<string> {
  return resolveOrCreateSpecialTeamId(
    supabase,
    {
      virtualId: TRAINING_TEAM_VIRTUAL_ID,
      label: "TRAINING",
      descriptionText: "Kategori khusus penugasan dan presensi agent dalam masa training",
      orFilter: "team_name.ilike.Training,team_code.ilike.TRAINING",
      matcher: isTrainingTeamRecord,
    },
    cachedTeams
  );
}

/**
 * Ensures a database record exists for the special "FREE AGENT" team category
 * and returns its real UUID so foreign keys on attendance / agent_team_assignments succeed.
 */
export async function resolveOrCreateFreeAgentTeamId(
  supabase: any,
  cachedTeams?: { id: string; team_name?: string | null; team_code?: string | null }[]
): Promise<string> {
  return resolveOrCreateSpecialTeamId(
    supabase,
    {
      virtualId: FREE_AGENT_TEAM_VIRTUAL_ID,
      label: "FREE AGENT",
      descriptionText: "Kategori khusus penugasan dan presensi agent dengan status Free Agent",
      orFilter: "team_name.ilike.Free Agent,team_code.ilike.FREE AGENT,team_code.ilike.FREE_AGENT",
      matcher: isFreeAgentTeamRecord,
    },
    cachedTeams
  );
}

export async function resolveOrCreateTelemarketingTeamId(
  supabase: any,
  cachedTeams?: { id: string; team_name?: string | null; team_code?: string | null }[]
): Promise<string> {
  return resolveOrCreateSpecialTeamId(
    supabase,
    {
      virtualId: TELEMARKETING_TEAM_VIRTUAL_ID,
      label: "TELEMARKETING",
      descriptionText: "Kategori khusus penugasan dan presensi agent tim Telemarketing",
      orFilter: "team_name.ilike.Telemarketing,team_code.ilike.TELEMARKETING",
      matcher: isTelemarketingTeamRecord,
    },
    cachedTeams
  );
}

export function isVirtualTeamId(teamId: string): boolean {
  return (
    teamId === TRAINING_TEAM_VIRTUAL_ID ||
    teamId === FREE_AGENT_TEAM_VIRTUAL_ID ||
    teamId === TELEMARKETING_TEAM_VIRTUAL_ID
  );
}

export async function resolveVirtualTeamId(
  supabase: any,
  teamId: string,
  cachedTeams?: { id: string; team_name?: string | null; team_code?: string | null }[]
): Promise<string> {
  if (teamId === TRAINING_TEAM_VIRTUAL_ID) {
    return resolveOrCreateTrainingTeamId(supabase, cachedTeams);
  }
  if (teamId === FREE_AGENT_TEAM_VIRTUAL_ID) {
    return resolveOrCreateFreeAgentTeamId(supabase, cachedTeams);
  }
  if (teamId === TELEMARKETING_TEAM_VIRTUAL_ID) {
    return resolveOrCreateTelemarketingTeamId(supabase, cachedTeams);
  }
  return teamId;
}
