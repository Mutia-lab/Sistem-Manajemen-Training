/**
 * Manajemen Informasi Aset & Kepemilikan Aset Agent.
 * Mendukung penyimpanan ke tabel `asset_inventory` & `agent_assets`
 * dengan fallback otomatis ke metadata terstruktur agar langsung berfungsi
 * meskipun migrasi SQL belum dijalankan.
 */

export interface AssetInventoryItem {
  id: string;
  asset_code: string | null;
  asset_name: string;
  category: string | null;
  total_stock: number;
  notes: string | null;
}

export interface AgentAssetAssignment {
  asset_id: string;
  serial_number: string | null;
  assigned_date: string;
  notes: string | null;
}

const ASSET_TAG_REGEX = /\[ASSET_DATA:(\[[\s\S]*?\])\]/i;
const SYS_ASSET_TEAM_CODE = "SYS_ASSET_INVENTORY";

function isMissingTableError(err: any): boolean {
  if (!err) return false;
  const code = String(err.code || "");
  const msg = String(err.message || "").toLowerCase();
  return (
    code === "42P01" ||
    code === "PGRST205" ||
    msg.includes("does not exist") ||
    msg.includes("could not find the table")
  );
}

export function stripAssetTag(notes: string | null | undefined): string {
  if (!notes) return "";
  return notes.replace(/\[ASSET_DATA:\[[\s\S]*?\]\]/gi, "").trim();
}

export function parseAgentAssetsFromNotes(
  notes: string | null | undefined
): AgentAssetAssignment[] {
  if (!notes) return [];
  const match = notes.match(ASSET_TAG_REGEX);
  if (!match) return [];
  try {
    const parsed = JSON.parse(match[1]);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && typeof item.asset_id === "string")
      .map((item) => ({
        asset_id: item.asset_id,
        serial_number: item.serial_number ? String(item.serial_number) : null,
        assigned_date: item.assigned_date
          ? String(item.assigned_date)
          : new Date().toISOString().split("T")[0],
        notes: item.notes ? String(item.notes) : null,
      }));
  } catch {
    return [];
  }
}

export function encodeAgentAssetsInNotes(
  existingNotes: string | null | undefined,
  assignments: AgentAssetAssignment[]
): string | null {
  const cleaned = stripAssetTag(existingNotes);
  if (assignments.length === 0) {
    return cleaned || null;
  }
  const tag = `[ASSET_DATA:${JSON.stringify(assignments)}]`;
  return cleaned ? `${cleaned}\n${tag}` : tag;
}

async function getFallbackInventoryTeam(supabase: any) {
  const { data } = await supabase
    .from("teams")
    .select("id, description")
    .eq("team_code", SYS_ASSET_TEAM_CODE)
    .maybeSingle();
  return data || null;
}

async function saveFallbackInventoryList(
  supabase: any,
  items: AssetInventoryItem[]
) {
  const payload = JSON.stringify(items);
  const existing = await getFallbackInventoryTeam(supabase);
  if (existing?.id) {
    const { error } = await supabase
      .from("teams")
      .update({ description: payload, is_active: false })
      .eq("id", existing.id);
    if (error) throw error;
    return;
  }
  const { error } = await supabase.from("teams").insert({
    team_code: SYS_ASSET_TEAM_CODE,
    team_name: SYS_ASSET_TEAM_CODE,
    description: payload,
    is_active: false,
  });
  if (error) throw error;
}

export async function loadAssetInventory(
  supabase: any
): Promise<{ items: AssetInventoryItem[]; usingFallback: boolean }> {
  const { data, error } = await supabase
    .from("asset_inventory")
    .select("id, asset_code, asset_name, category, total_stock, notes")
    .order("asset_name", { ascending: true });

  if (!error) {
    return {
      items: (data || []).map((row: any) => ({
        id: row.id,
        asset_code: row.asset_code || null,
        asset_name: row.asset_name,
        category: row.category || null,
        total_stock: Number(row.total_stock) || 0,
        notes: row.notes || null,
      })),
      usingFallback: false,
    };
  }

  if (!isMissingTableError(error)) {
    throw error;
  }

  const teamRec = await getFallbackInventoryTeam(supabase);
  if (!teamRec?.description) {
    return { items: [], usingFallback: true };
  }
  try {
    const parsed = JSON.parse(teamRec.description);
    if (!Array.isArray(parsed)) return { items: [], usingFallback: true };
    return {
      items: parsed.map((row: any) => ({
        id: String(row.id),
        asset_code: row.asset_code || null,
        asset_name: String(row.asset_name || ""),
        category: row.category || null,
        total_stock: Number(row.total_stock) || 0,
        notes: row.notes || null,
      })),
      usingFallback: true,
    };
  } catch {
    return { items: [], usingFallback: true };
  }
}

export async function upsertAssetInventoryItem(
  supabase: any,
  input: Omit<AssetInventoryItem, "id"> & { id?: string },
  currentItems: AssetInventoryItem[]
): Promise<AssetInventoryItem[]> {
  const payload = {
    asset_code: input.asset_code?.trim() || null,
    asset_name: input.asset_name.trim(),
    category: input.category?.trim() || null,
    total_stock: Math.max(0, Math.floor(Number(input.total_stock) || 0)),
    notes: input.notes?.trim() || null,
  };

  if (input.id) {
    const { error } = await supabase
      .from("asset_inventory")
      .update({ ...payload, updated_at: new Date().toISOString() })
      .eq("id", input.id);

    if (!error) {
      return currentItems
        .map((it) => (it.id === input.id ? { ...payload, id: input.id! } : it))
        .sort((a, b) => a.asset_name.localeCompare(b.asset_name));
    }
    if (!isMissingTableError(error)) throw error;

    const next = currentItems
      .map((it) => (it.id === input.id ? { ...payload, id: input.id! } : it))
      .sort((a, b) => a.asset_name.localeCompare(b.asset_name));
    await saveFallbackInventoryList(supabase, next);
    return next;
  }

  const { data, error } = await supabase
    .from("asset_inventory")
    .insert(payload)
    .select("id, asset_code, asset_name, category, total_stock, notes")
    .single();

  if (!error && data) {
    return [
      ...currentItems,
      {
        id: data.id,
        asset_code: data.asset_code || null,
        asset_name: data.asset_name,
        category: data.category || null,
        total_stock: Number(data.total_stock) || 0,
        notes: data.notes || null,
      },
    ].sort((a, b) => a.asset_name.localeCompare(b.asset_name));
  }

  if (error && !isMissingTableError(error)) throw error;

  const generatedId =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `asset_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  const next = [...currentItems, { ...payload, id: generatedId }].sort((a, b) =>
    a.asset_name.localeCompare(b.asset_name)
  );
  await saveFallbackInventoryList(supabase, next);
  return next;
}

export async function deleteAssetInventoryItem(
  supabase: any,
  assetId: string,
  currentItems: AssetInventoryItem[]
): Promise<AssetInventoryItem[]> {
  const { error } = await supabase
    .from("asset_inventory")
    .delete()
    .eq("id", assetId);

  if (!error) {
    return currentItems.filter((it) => it.id !== assetId);
  }
  if (!isMissingTableError(error)) throw error;

  const next = currentItems.filter((it) => it.id !== assetId);
  await saveFallbackInventoryList(supabase, next);
  return next;
}

export async function loadAgentAssetsMap(
  supabase: any,
  agentsData: { id: string; notes?: string | null }[]
): Promise<Map<string, AgentAssetAssignment[]>> {
  const map = new Map<string, AgentAssetAssignment[]>();
  const { data, error } = await supabase
    .from("agent_assets")
    .select("agent_id, asset_id, serial_number, assigned_date, notes");

  if (!error) {
    (data || []).forEach((row: any) => {
      const list = map.get(row.agent_id) || [];
      list.push({
        asset_id: row.asset_id,
        serial_number: row.serial_number || null,
        assigned_date: row.assigned_date || new Date().toISOString().split("T")[0],
        notes: row.notes || null,
      });
      map.set(row.agent_id, list);
    });
    return map;
  }

  if (!isMissingTableError(error)) {
    throw error;
  }

  agentsData.forEach((ag) => {
    const parsed = parseAgentAssetsFromNotes(ag.notes);
    if (parsed.length > 0) {
      map.set(ag.id, parsed);
    }
  });
  return map;
}

export async function saveAgentAssetAssignments(
  supabase: any,
  agentId: string,
  rawAgentNotes: string | null | undefined,
  assignments: AgentAssetAssignment[]
): Promise<string | null> {
  const { error: delError } = await supabase
    .from("agent_assets")
    .delete()
    .eq("agent_id", agentId);

  if (!delError) {
    if (assignments.length > 0) {
      const rows = assignments.map((a) => ({
        agent_id: agentId,
        asset_id: a.asset_id,
        serial_number: a.serial_number?.trim() || null,
        assigned_date: a.assigned_date || new Date().toISOString().split("T")[0],
        notes: a.notes?.trim() || null,
      }));
      const { error: insError } = await supabase.from("agent_assets").insert(rows);
      if (insError) throw insError;
    }
    return rawAgentNotes ?? null;
  }

  if (!isMissingTableError(delError)) {
    throw delError;
  }

  const nextNotes = encodeAgentAssetsInNotes(rawAgentNotes, assignments);
  const { error: updError } = await supabase
    .from("agents")
    .update({ notes: nextNotes })
    .eq("id", agentId);
  if (updError) throw updError;
  return nextNotes;
}
