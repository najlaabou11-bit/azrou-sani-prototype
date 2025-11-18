/**
 * Simulation script for production pipeline
 * Run with: npx tsx src/scripts/simulateProduction.ts
 * or: node --loader ts-node/esm src/scripts/simulateProduction.ts
 */

import {
  getFinishedGoodsStockSnapshot,
  getRawMaterialsStockSnapshot,
} from "../domain/queries";
import { requestProductionForOrder, startAndValidateFlow } from "../domain/usecases/productionUsecases";
import { listProductionBatches } from "../services/productionService";

console.log("=== Production Pipeline Simulation ===\n");

// 1. Show current stock
console.log("1. Current Finished Goods Stock:");
const fgStock = getFinishedGoodsStockSnapshot();
fgStock.forEach((item) => {
  console.log(
    `   - ${item.itemId}: Available=${item.availableQty}, Allocated=${item.allocatedQty}, Remaining=${item.remainingQty}`
  );
});

console.log("\n2. Current Raw Materials Stock:");
const rmStock = getRawMaterialsStockSnapshot();
rmStock.forEach((item) => {
  console.log(
    `   - ${item.itemId}: Available=${item.availableQty}, Allocated=${item.allocatedQty}, Remaining=${item.remainingQty}`
  );
});

// 2. Request production for ORD004 (Hourdi 120 pieces)
console.log("\n3. Requesting production for ORD004 (Hourdi 120 pieces)...");
try {
  const batch = requestProductionForOrder("ORD004");

  if (!batch) {
    console.log("   No production needed - stock is sufficient");
  } else {
    console.log(`   Created batch: ${batch.id}`);
    console.log(`   Product: ${batch.productId}, Planned Qty: ${batch.plannedQty}`);
    console.log(`   Status: ${batch.status}`);

    // 3. Launch production
    console.log("\n4. Launching production...");
    const launchResult = startAndValidateFlow(batch.id, 5); // 5 pieces casse

    if (launchResult.launched.success) {
      console.log("   ✓ Production launched successfully");
      console.log(`   Started at: ${launchResult.launched.updatedBatch?.startedAt}`);

      if (launchResult.validated.success) {
        console.log("   ✓ Production validated successfully");
        console.log(
          `   Casse: ${launchResult.validated.updatedBatch?.casse}, Net Produced: ${launchResult.validated.updatedBatch?.netProduced}`
        );
        console.log(
          `   Added to stock: ${launchResult.validated.result?.addedQty}, New available: ${launchResult.validated.result?.newAvailableQty}`
        );
      } else {
        console.log(`   ✗ Validation failed: ${launchResult.validated.reason}`);
      }
    } else {
      console.log(`   ✗ Launch failed: ${launchResult.launched.reason}`);
      if (launchResult.launched.missing) {
        console.log("   Missing materials:");
        launchResult.launched.missing.forEach((m) => {
          console.log(`     - ${m.id}: ${m.requiredQty}`);
        });
      }
    }

    // 4. Show updated stock
    console.log("\n5. Updated Finished Goods Stock:");
    const updatedFgStock = getFinishedGoodsStockSnapshot();
    updatedFgStock.forEach((item) => {
      console.log(
        `   - ${item.itemId}: Available=${item.availableQty}, Allocated=${item.allocatedQty}, Remaining=${item.remainingQty}`
      );
    });

    console.log("\n6. Updated Raw Materials Stock:");
    const updatedRmStock = getRawMaterialsStockSnapshot();
    updatedRmStock.forEach((item) => {
      console.log(
        `   - ${item.itemId}: Available=${item.availableQty}, Allocated=${item.allocatedQty}, Remaining=${item.remainingQty}`
      );
    });

    // 5. List all batches
    console.log("\n7. All Production Batches:");
    const allBatches = listProductionBatches();
    allBatches.forEach((batch) => {
      console.log(
        `   - ${batch.id}: ${batch.productId}, Qty=${batch.plannedQty}, Status=${batch.status}, Net=${batch.netProduced}`
      );
    });
  }
} catch (error) {
  console.error("Error:", error);
}

console.log("\n=== Simulation Complete ===");

