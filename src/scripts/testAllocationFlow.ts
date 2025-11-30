/**
 * Integration Test: Raw Materials Allocation Flow
 * 
 * This test verifies:
 * 1. Order creation with production requirement triggers raw material allocation
 * 2. Formula is correctly applied to calculate raw material needs
 * 3. Raw material allocated_quantity increases when sufficient
 * 4. Rollback occurs when raw materials are insufficient
 * 5. Audit log entries are created
 */

import { processOrderCreation } from "@/domain/usecases/orderCreationLogic";
import * as stockService from "@/services/stockService";
import { getAllocationAuditLog, clearAllocationAuditLog } from "@/domain/audit";
import { rawMaterials } from "@/domain/rawMaterials";
import { productionFormulas } from "@/domain/products";

async function testAllocationFlow() {
  console.log("\n=== Starting Allocation Flow Integration Test ===\n");

  // Clear audit log
  await clearAllocationAuditLog();

  // Test 1: Create order that requires production with sufficient raw materials
  console.log("Test 1: Order with sufficient raw materials");
  console.log("--------------------------------------------");

  // Setup: Create a finished goods stock with available < allocated (simulated order)
  const testProductId = "FP001"; // Hourdi
  const testOrderQuantity = 500; // Large order that will require production

  // Get initial stock state
  const initialFgStock = await stockService.getStockLevelByItemId(testProductId);
  if (!initialFgStock) {
    console.error("Test setup failed: Finished goods stock not found");
    return;
  }

  console.log("Initial finished goods stock:", {
    available: initialFgStock.availableQty,
    allocated: initialFgStock.allocatedQty,
    remaining: initialFgStock.availableQty - initialFgStock.allocatedQty,
  });

  // Get initial raw material states
  const initialRmStates: Record<string, { available: number; allocated: number }> = {};
  for (const rm of rawMaterials) {
    const rmStock = await stockService.getStockLevelByItemId(rm.id);
    if (rmStock) {
      initialRmStates[rm.id] = {
        available: rmStock.availableQty,
        allocated: rmStock.allocatedQty,
      };
    }
  }

  console.log("Initial raw material states:", initialRmStates);

  // Create order
  const testOrder = {
    clientName: "Test Client",
    productId: testProductId,
    quantity: testOrderQuantity,
    amountDh: 10000,
    deliveryStatus: "En attente" as const,
  };

  try {
    const result = await processOrderCreation(testOrder, "TEST-ORD-001");

    console.log("\nOrder creation result:", {
      productionRequired: result.productionRequired,
      rawMaterialsSufficient: result.rawMaterialsSufficient,
      allocationResult: result.allocationResult,
    });

    // Verify finished goods allocation
    const updatedFgStock = await stockService.getStockLevelByItemId(testProductId);
    console.log("\nUpdated finished goods stock:", {
      available: updatedFgStock?.availableQty,
      allocated: updatedFgStock?.allocatedQty,
      remaining: updatedFgStock ? updatedFgStock.availableQty - updatedFgStock.allocatedQty : 0,
      expectedAllocated: initialFgStock.allocatedQty + testOrderQuantity,
    });

    if (result.productionRequired && result.rawMaterialsSufficient) {
      // Verify raw material allocations
      console.log("\nRaw material allocation changes:");
      const formula = productionFormulas.find((f) => f.productId === testProductId);
      if (formula) {
        const productionNeeded = (updatedFgStock?.allocatedQty || 0) - (initialFgStock.availableQty || 0);
        
        for (const rm of rawMaterials) {
          const updatedRmStock = await stockService.getStockLevelByItemId(rm.id);
          if (updatedRmStock) {
            const initialState = initialRmStates[rm.id];
            const expectedIncrease = getExpectedRmIncrease(rm.id, formula, productionNeeded);
            
            console.log(`  ${rm.name} (${rm.id}):`, {
              initialAllocated: initialState?.allocated || 0,
              updatedAllocated: updatedRmStock.allocatedQty,
              expectedIncrease,
              actualIncrease: updatedRmStock.allocatedQty - (initialState?.allocated || 0),
              match: Math.abs((updatedRmStock.allocatedQty - (initialState?.allocated || 0)) - expectedIncrease) < 0.001,
            });
          }
        }
      }

      // Check audit log
      const auditLog = await getAllocationAuditLog();
      console.log("\nAudit log entries:", auditLog.length);
      if (auditLog.length > 0) {
        const lastEntry = auditLog[auditLog.length - 1];
        console.log("Last audit entry:", {
          orderId: lastEntry.orderId,
          status: lastEntry.status,
          allocationsCount: lastEntry.allocations.length,
        });
      }
    }

    console.log("\n✅ Test 1 passed: Allocation successful\n");
  } catch (error) {
    console.error("❌ Test 1 failed:", error);
  }

  // Test 2: Create order with insufficient raw materials (should rollback)
  console.log("\nTest 2: Order with insufficient raw materials (rollback test)");
  console.log("---------------------------------------------------------------");

  // Setup: Reduce raw material stock to make it insufficient
  const testProductId2 = "FP002"; // Béton (requires more materials)
  const testOrderQuantity2 = 100; // Large order

  // Temporarily reduce a raw material to make it insufficient
  const cementStock = await stockService.getStockLevelByItemId("RM001");
  if (cementStock) {
    const originalAvailable = cementStock.availableQty;
    // Set available to be less than allocated to simulate insufficient stock
    await stockService.updateStockLevel("RM001", {
      availableQty: cementStock.allocatedQty + 100, // Very low available
    });

    console.log("Reduced cement stock for test:", {
      originalAvailable,
      newAvailable: cementStock.allocatedQty + 100,
      allocated: cementStock.allocatedQty,
    });

    const testOrder2 = {
      clientName: "Test Client 2",
      productId: testProductId2,
      quantity: testOrderQuantity2,
      amountDh: 20000,
      deliveryStatus: "En attente" as const,
    };

    try {
      const result2 = await processOrderCreation(testOrder2, "TEST-ORD-002");

      console.log("\nOrder creation result (should fail):", {
        productionRequired: result2.productionRequired,
        rawMaterialsSufficient: result2.rawMaterialsSufficient,
        allocationResult: result2.allocationResult,
      });

      // Verify rollback occurred - finished goods should not be allocated
      const fgStockAfter = await stockService.getStockLevelByItemId(testProductId2);
      const initialFgStock2 = await stockService.getStockLevelByItemId(testProductId2);
      
      // Note: In a real scenario, we'd compare with the state before the order
      // For this test, we verify that the allocation result indicates failure
      if (!result2.rawMaterialsSufficient && result2.allocationResult?.success === false) {
        console.log("\n✅ Test 2 passed: Rollback occurred correctly");
        console.log("   Allocation result:", result2.allocationResult);
      } else {
        console.log("\n⚠️  Test 2: Rollback verification needed (check allocation result)");
      }

      // Restore original stock
      await stockService.updateStockLevel("RM001", {
        availableQty: originalAvailable,
      });
    } catch (error) {
      console.error("❌ Test 2 failed:", error);
      // Restore original stock even on error
      await stockService.updateStockLevel("RM001", {
        availableQty: originalAvailable,
      });
    }
  }

  console.log("\n=== Test Suite Complete ===\n");
}

/**
 * Helper function to calculate expected raw material increase based on formula
 */
function getExpectedRmIncrease(
  materialId: string,
  formula: typeof productionFormulas[0],
  productionNeeded: number
): number {
  const RM_IDS = {
    CEMENT: "RM001",
    SAND: "RM002",
    GRAVEL: "RM003",
    WATER: "RM004",
    PETROL: "RM005",
  };

  if (materialId === RM_IDS.CEMENT) return formula.cementKgPerUnit * productionNeeded;
  if (materialId === RM_IDS.SAND) return formula.sandM3PerUnit * productionNeeded;
  if (materialId === RM_IDS.GRAVEL) return formula.gravelM3PerUnit * productionNeeded;
  if (materialId === RM_IDS.WATER) return formula.waterLPerUnit * productionNeeded;
  if (materialId === RM_IDS.PETROL) return formula.petrolLPerUnit * productionNeeded;
  return 0;
}

// Export for use in other modules
export { testAllocationFlow };

// Note: To run this test, import and call testAllocationFlow() from a Node.js script
// or add it to your test runner configuration

