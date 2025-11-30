import { supabase } from "@/lib/supabase";

/**
 * ============================
 * FIELD MAPPERS
 * ============================
 */
function mapFinishedGoods(item: any) {
  return {
    itemId: item.id,
    name: item.name,
    unit: item.unit,
    availableQty: Number(item.available_qty ?? 0),
    allocatedQty: Number(item.allocated_qty ?? 0),
    updatedAt: item.updated_at,
    itemType: "finished" as const,
  };
}

function mapRawMaterials(item: any) {
  return {
    itemId: item.id,
    name: item.name,
    unit: item.unit,
    availableQty: Number(item.available_qty ?? 0),
    allocatedQty: Number(item.allocated_qty ?? 0),
    minThreshold: Number(item.min_threshold ?? 0),
    updatedAt: item.updated_at,
    itemType: "raw" as const,
  };
}

/**
 * Build update payload but keep only defined fields.
 * This prevents accidentally writing null/undefined to DB columns.
 */
function buildUpdatePayload(updates: any) {
  const payload: any = {};
  if (typeof updates.availableQty === "number") payload.available_qty = updates.availableQty;
  if (typeof updates.allocatedQty === "number") payload.allocated_qty = updates.allocatedQty;
  return payload;
}

/**
 * ============================
 * GET INDIVIDUAL STOCK ITEM
 * ============================
 */
export async function getStockLevelByItemId(id: string) {
  // Try finished_goods
  const { data: fg, error: fgErr } = await supabase
    .from("finished_goods")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (fg) return mapFinishedGoods(fg);

  // Try raw_materials
  const { data: rm, error: rmErr } = await supabase
    .from("raw_materials")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (rm) return mapRawMaterials(rm);

  return null;
}

/**
 * ============================
 * UPDATE STOCK
 *
 * - Updates only provided fields (availableQty / allocatedQty)
 * - Tries to update finished_goods first; if no row updated, tries raw_materials
 * - Returns the UPDATED mapped row so callers can use it immediately
 * ============================
 */
export async function updateStockLevel(id: string, updates: any) {
  const payload = buildUpdatePayload(updates);
  if (Object.keys(payload).length === 0) {
    throw new Error("updateStockLevel: no valid update fields provided");
  }

  // 1) Try update finished_goods
  try {
    const { data: fgData, error: fgErr } = await supabase
      .from("finished_goods")
      .update(payload)
      .eq("id", id)
      .select()
      .maybeSingle();

    if (!fgErr && fgData) {
      // return mapped finished goods
      return mapFinishedGoods(fgData);
    }
  } catch (e) {
    // continue to try raw materials
    console.warn("[stockService] update finished_goods attempt failed:", e);
  }

  // 2) Try update raw_materials
  try {
    const { data: rmData, error: rmErr } = await supabase
      .from("raw_materials")
      .update(payload)
      .eq("id", id)
      .select()
      .maybeSingle();

    if (!rmErr && rmData) {
      return mapRawMaterials(rmData);
    }
  } catch (e) {
    console.warn("[stockService] update raw_materials attempt failed:", e);
  }

  // If we reach here both updates failed or no rows matched
  throw new Error("Stock update failed for ID: " + id);
}

/**
 * ============================
 * FETCH FULL TABLES
 * ============================
 */
export async function getFinishedGoodsStock() {
  const { data, error } = await supabase
    .from("finished_goods")
    .select("*")
    .order("id", { ascending: true });

  if (error) throw error;
  return (data || []).map(mapFinishedGoods);
}

export async function getRawMaterialsStock() {
  const { data, error } = await supabase
    .from("raw_materials")
    .select("*")
    .order("id", { ascending: true });

  if (error) throw error;
  return (data || []).map(mapRawMaterials);
}

/**
 * ============================
 * UNIFIED STOCK FETCHER
 * ============================
 */
export async function getStockLevels() {
  const { data: finishedGoods, error: fgErr } = await supabase
    .from("finished_goods")
    .select("*")
    .order("id", { ascending: true });

  const { data: rawMaterials, error: rmErr } = await supabase
    .from("raw_materials")
    .select("*")
    .order("id", { ascending: true });

  if (fgErr || rmErr) {
    console.error("[stockService] getStockLevels error:", fgErr || rmErr);
    // return empty arrays to avoid "cannot read map" errors in UI
    return [];
  }

  const mappedFinished = (finishedGoods || []).map(mapFinishedGoods);
  const mappedRaw = (rawMaterials || []).map(mapRawMaterials);

  return [...mappedFinished, ...mappedRaw];
}
