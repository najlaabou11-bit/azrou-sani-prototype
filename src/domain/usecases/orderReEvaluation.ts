import { orderStore } from "@/state/orderStore";
import * as orderService from "@/services/orderService";
import * as stockService from "@/services/stockService";
import { calculateRequiredRawMaterials } from "./materialsAllocation";
import { ClientOrder } from "@/domain/models";

/**
 * Helper to safely read properties in camelCase or snake_case.
 */
function readProp(obj: any, variants: string[]) {
  for (const k of variants) {
    if (obj && Object.prototype.hasOwnProperty.call(obj, k)) {
      return obj[k];
    }
  }
  return undefined;
}

/**
 * Normalizes status strings for matching.
 */
function norm(x: any): string {
  if (x == null) return "";
  return String(x).trim().toLowerCase();
}

/**
 * Re-evaluates all orders with insufficient raw materials and updates their status.
 *
 * Important behavior:
 * - neededForProduction is computed from finished goods (allocated - available) as before.
 * - raw material sufficiency is decided purely from raw materials (available - allocated).
 * - Only rawMaterialStatus is updated here; productionStatus is left untouched.
 */
export async function reEvaluateOrdersWithInsufficientMaterials(): Promise<{
  evaluated: number;
  updated: number;
  details: Array<{ orderId: string; becameSufficient: boolean; reason?: string }>;
}> {
  let allOrders: ClientOrder[] = [];

  try {
    if (orderService?.getAllOrders) {
      allOrders = (await orderService.getAllOrders()) || [];
    } else {
      allOrders = orderStore?.getState()?.orders || [];
    }
  } catch (err) {
    console.error("[orderReEvaluation] Failed to load orders, fallback to store:", err);
    allOrders = orderStore?.getState()?.orders || [];
  }

  const toCheck = allOrders.filter((o: any) => {
    const prodStatus = norm(readProp(o, ["productionStatus", "production_status"]));
    const rawStatus = norm(readProp(o, ["rawMaterialStatus", "raw_material_status"]));

    const needsProduction =
      prodStatus === "production requise" ||
      prodStatus === "production_required" ||
      prodStatus === "productionrequired";

    const insufficient =
      rawStatus === "insuffisant" ||
      rawStatus === "insufficient" ||
      rawStatus === "insuffisante";

    return needsProduction && insufficient;
  });

  const details: Array<{ orderId: string; becameSufficient: boolean; reason?: string }> = [];
  let updated = 0;

  for (const order of toCheck) {
    try {
      const orderId = readProp(order, ["id", "orderId"]) || "<unknown>";
      const productId = readProp(order, ["productId", "product_id"]);
      if (!productId) {
        details.push({ orderId, becameSufficient: false, reason: "product_id_missing" });
        continue;
      }

      // 1) Compute how many finished units actually need production (based on finished goods)
      const fg = await stockService.getStockLevelByItemId(productId);
      if (!fg) {
        details.push({ orderId, becameSufficient: false, reason: "finished_good_missing" });
        continue;
      }

      const fgAvailable = Number(fg.availableQty ?? fg.available_qty ?? 0);
      const fgAllocated = Number(fg.allocatedQty ?? fg.allocated_qty ?? 0);
      const remainingFg = fgAvailable - fgAllocated;
      const neededForProduction = remainingFg < 0 ? Math.abs(remainingFg) : 0;

      // If no production is needed, mark as sufficient (quick path)
      if (neededForProduction <= 0) {
        try {
          await orderService.updateOrder(orderId, {
            rawMaterialStatus: "Suffisant",
            raw_material_status: "Suffisant",
          });
          details.push({ orderId, becameSufficient: true, reason: "no_production_needed" });
          updated++;
        } catch (e) {
          console.warn("[orderReEvaluation] quick update failed:", orderId, e);
          details.push({ orderId, becameSufficient: false, reason: "update_failed_quick" });
        }
        continue;
      }

      // 2) Calculate raw material requirements for the missing finished goods
      const requirements = await calculateRequiredRawMaterials(productId, neededForProduction);

      // 3) For each required raw material, check (available - allocated) >= requiredQty
      let sufficient = true;
      const debugReqs: Array<{ id: string; requiredQty: number; avail: number; alloc: number; remain: number }> = [];

      for (const req of requirements) {
        const rm = await stockService.getStockLevelByItemId(req.id);
        if (!rm) {
          sufficient = false;
          debugReqs.push({
            id: req.id,
            requiredQty: req.requiredQty,
            avail: 0,
            alloc: 0,
            remain: -req.requiredQty,
          });
          break;
        }

        const rmAvail = Number(rm.availableQty ?? rm.available_qty ?? 0);
        const rmAlloc = Number(rm.allocatedQty ?? rm.allocated_qty ?? 0);
        const rmRemain = rmAvail - rmAlloc;

        debugReqs.push({
          id: req.id,
          requiredQty: req.requiredQty,
          avail: rmAvail,
          alloc: rmAlloc,
          remain: rmRemain,
        });

        // Correct logic: raw material is sufficient when remaining >= 0
        if (rmRemain < 0) {
          sufficient = false;
          break;
        }
      }

      // 4) If raw materials sufficient => update rawMaterialStatus only
      if (sufficient) {
        try {
          await orderService.updateOrder(orderId, {
            rawMaterialStatus: "Suffisant",
            raw_material_status: "Suffisant",
          });
          updated++;
          details.push({ orderId, becameSufficient: true });
          console.log(
            "[orderReEvaluation] Order marked Suffisant",
            orderId,
            { productId, neededForProduction, requirements: debugReqs }
          );
        } catch (e) {
          console.error("[orderReEvaluation] failed to update order to Suffisant:", orderId, e);
          details.push({ orderId, becameSufficient: false, reason: "update_failed" });
        }
      } else {
        details.push({ orderId, becameSufficient: false, reason: "materials_still_insufficient" });
        console.log(
          "[orderReEvaluation] materials insufficient for order",
          orderId,
          { productId, neededForProduction, requirements: debugReqs }
        );
      }
    } catch (err) {
      console.error("[orderReEvaluation] exception processing order", readProp(order, ["id", "orderId"]), err);
      details.push({ orderId: readProp(order, ["id", "orderId"]) || "unknown", becameSufficient: false, reason: "exception" });
    }
  }

  // Refresh order store so UI shows updated statuses
  try {
    if (orderStore?.loadOrders) {
      await orderStore.loadOrders();
    }
  } catch (err) {
    console.warn("[orderReEvaluation] Failed to reload order store:", err);
  }

  return { evaluated: toCheck.length, updated, details };
}
