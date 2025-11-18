/**
 * Simulation script for complete order-to-production flow
 * Run with: npx tsx src/scripts/simulateOrderToProductionFlow.ts
 * or: node --loader ts-node/esm src/scripts/simulateOrderToProductionFlow.ts
 */

import {
  getFinishedGoodsStockSnapshot,
  getRawMaterialsStockSnapshot,
} from "../domain/queries";
import { getOrderById } from "../services/orderService";
import { computeOrderMissingQuantity } from "../services/orderService";
import { createProductionForOrder } from "../domain/usecases/createProductionForOrder";
import { launchProduction, validateProduction } from "../services/productionService";
import { fulfillOrder } from "../domain/usecases/fulfillOrder";

console.log("=== Order to Production Flow Simulation ===\n");

// 1. Show initial stock
console.log("1. Initial Finished Goods Stock:");
const initialFgStock = getFinishedGoodsStockSnapshot();
initialFgStock.forEach((item) => {
  console.log(
    `   - ${item.itemId}: Available=${item.availableQty}, Allocated=${item.allocatedQty}, Remaining=${item.remainingQty}`
  );
});

console.log("\n2. Initial Raw Materials Stock:");
const initialRmStock = getRawMaterialsStockSnapshot();
initialRmStock.forEach((item) => {
  console.log(
    `   - ${item.itemId}: Available=${item.availableQty}, Allocated=${item.allocatedQty}, Remaining=${item.remainingQty}`
  );
});

// 2. Load an order (ORD001)
console.log("\n3. Loading order ORD001...");
const order = getOrderById("ORD001");
if (!order) {
  console.error("Order ORD001 not found!");
  process.exit(1);
}
console.log(`   Order: ${order.id} - ${order.clientName}`);
console.log(`   Product: ${order.productId}, Quantity: ${order.quantity}`);
console.log(`   Current delivery status: ${order.deliveryStatus}`);

// 3. Compute missing quantity
console.log("\n4. Computing missing quantity...");
const missingInfo = computeOrderMissingQuantity("ORD001");
console.log(`   Missing Qty: ${missingInfo.missingQty}`);
console.log(`   Available: ${missingInfo.availableQty}, Allocated: ${missingInfo.allocatedQty}, Remaining: ${missingInfo.remainingQty}`);

if (missingInfo.missingQty <= 0) {
  console.log("   ✓ Stock is sufficient, no production needed");
} else {
  // 4. Create production batch
  console.log("\n5. Creating production batch for order...");
  const createResult = createProductionForOrder("ORD001");

  if (!createResult.success) {
    console.log(`   ✗ Failed: ${createResult.reason}`);
    if (createResult.missing) {
      console.log("   Missing materials:");
      createResult.missing.forEach((m) => {
        console.log(`     - ${m.id}: ${m.requiredQty}`);
      });
    }
    process.exit(1);
  }

  console.log(`   ✓ Batch created: ${createResult.batchId}`);
  console.log(`   Missing quantity: ${createResult.missingQty}`);

  // 5. Launch production
  console.log("\n6. Launching production...");
  const launchResult = launchProduction(createResult.batchId!);

  if (!launchResult.success) {
    console.log(`   ✗ Launch failed: ${launchResult.reason}`);
    if (launchResult.missing) {
      console.log("   Missing materials:");
      launchResult.missing.forEach((m) => {
        console.log(`     - ${m.id}: ${m.requiredQty}`);
      });
    }
    process.exit(1);
  }

  console.log("   ✓ Production launched successfully");
  console.log(`   Started at: ${launchResult.updatedBatch?.startedAt}`);

  // 6. Validate production with casse
  console.log("\n7. Validating production (with 5 pieces casse)...");
  const casse = 5;
  const validateResult = validateProduction(createResult.batchId!, casse);

  if (!validateResult.success) {
    console.log(`   ✗ Validation failed: ${validateResult.reason}`);
    process.exit(1);
  }

  console.log("   ✓ Production validated successfully");
  console.log(`   Casse: ${validateResult.updatedBatch?.casse}`);
  console.log(`   Net Produced: ${validateResult.updatedBatch?.netProduced}`);
  console.log(`   Added to stock: ${validateResult.result?.addedQty}`);
  console.log(`   New available: ${validateResult.result?.newAvailableQty}`);

  // 7. Fulfill order
  console.log("\n8. Fulfilling order...");
  const fulfillResult = fulfillOrder("ORD001");

  if (!fulfillResult.success) {
    console.log(`   ✗ Fulfillment failed: ${fulfillResult.reason}`);
  } else {
    console.log("   ✓ Order fulfilled successfully");
    const updatedOrder = getOrderById("ORD001");
    console.log(`   New delivery status: ${updatedOrder?.deliveryStatus}`);
  }
}

// 8. Show final stock
console.log("\n9. Final Finished Goods Stock:");
const finalFgStock = getFinishedGoodsStockSnapshot();
finalFgStock.forEach((item) => {
  console.log(
    `   - ${item.itemId}: Available=${item.availableQty}, Allocated=${item.allocatedQty}, Remaining=${item.remainingQty}`
  );
});

console.log("\n10. Final Raw Materials Stock:");
const finalRmStock = getRawMaterialsStockSnapshot();
finalRmStock.forEach((item) => {
  console.log(
    `   - ${item.itemId}: Available=${item.availableQty}, Allocated=${item.allocatedQty}, Remaining=${item.remainingQty}`
  );
});

console.log("\n=== Simulation Complete ===");

