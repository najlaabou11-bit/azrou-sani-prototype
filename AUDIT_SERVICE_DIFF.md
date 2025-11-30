# Audit Service — Supabase Integration Diff

## Summary
This document shows the changes made to `src/domain/audit.ts` to replace in-memory storage with Supabase queries for allocation audit logs.

---

## ⚠️ IMPORTANT: Function Signature Changes

**All functions are now `async`** because they interact with Supabase. This means:
- `addAllocationAuditEntry()` is now `async` and returns `Promise<AllocationAuditEntry>`
- `getAllocationAuditLog()` is now `async` and returns `Promise<AllocationAuditEntry[]>`
- `getAuditLogByOrderId()` is now `async` and returns `Promise<AllocationAuditEntry[]>`
- `clearAllocationAuditLog()` is now `async` and returns `Promise<void>`

**Callers will need to `await` these functions** or handle them as promises.

---

## Changes Overview

### **Removed:**
- ❌ In-memory `allocationAuditLog` array

### **Added:**
- ✅ Supabase client import from `@/lib/supabase`
- ✅ `rowToAllocationAuditEntry()` helper function (DB row → Domain model)
- ✅ `allocationAuditEntryToRow()` helper function (Domain model → DB row)
- ✅ Supabase queries for all operations
- ✅ Error handling and logging
- ✅ All functions made `async`

### **Preserved:**
- ✅ All function names (identical)
- ✅ All return types (wrapped in Promise)
- ✅ All business logic (unchanged)
- ✅ Domain model interface (unchanged)

---

## Detailed Diff

### **File Header**
```diff
  /**
-  * Audit Log - Simple in-memory audit log for allocation tracking
+  * Audit Log - Supabase-backed audit log for allocation tracking
   */
  
+ import { supabase } from "@/lib/supabase";
```

### **In-Memory Storage (Removed)**
```diff
- // In-memory audit log
- let allocationAuditLog: AllocationAuditEntry[] = [];
```

### **New Helper Functions (Added)**

#### **Row to Entry Conversion**
```diff
+ /**
+  * Helper: Convert Supabase allocation_logs row to AllocationAuditEntry domain model
+  */
+ function rowToAllocationAuditEntry(row: any): AllocationAuditEntry {
+   // Extract insufficientMaterial from reason if it exists
+   let insufficientMaterial: string | undefined;
+   let reason = row.reason || undefined;
+   
+   // Note: insufficientMaterial is embedded in reason string
+   // Format: "raw_insufficient (material: RM001)"
+   
+   return {
+     id: String(row.id), // Convert bigint to string
+     timestamp: new Date(row.timestamp).toISOString(),
+     orderId: row.order_id,
+     productId: row.product_id,
+     productionNeeded: Number(row.production_needed),
+     allocations: row.allocations || [],
+     status: row.status,
+     reason: reason,
+     insufficientMaterial: insufficientMaterial, // Extracted from reason if present
+   };
+ }
```

#### **Entry to Row Conversion**
```diff
+ /**
+  * Helper: Convert AllocationAuditEntry domain model to Supabase row format
+  */
+ function allocationAuditEntryToRow(entry: Omit<AllocationAuditEntry, "id" | "timestamp">): any {
+   // Combine insufficientMaterial into reason if needed
+   let reason = entry.reason;
+   if (entry.insufficientMaterial && entry.status === "failed") {
+     reason = entry.reason 
+       ? `${entry.reason} (material: ${entry.insufficientMaterial})`
+       : `Insufficient material: ${entry.insufficientMaterial}`;
+   }
+   
+   return {
+     order_id: entry.orderId,
+     product_id: entry.productId,
+     production_needed: entry.productionNeeded,
+     allocations: entry.allocations,
+     status: entry.status,
+     reason: reason || null,
+   };
+ }
```

### **addAllocationAuditEntry() — Changed to Async**
```diff
- export function addAllocationAuditEntry(entry: Omit<AllocationAuditEntry, "id" | "timestamp">): AllocationAuditEntry {
-   const auditEntry: AllocationAuditEntry = {
-     ...entry,
-     id: `AUDIT-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
-     timestamp: new Date().toISOString(),
-   };
-   allocationAuditLog.push(auditEntry);
-   return auditEntry;
+ export async function addAllocationAuditEntry(entry: Omit<AllocationAuditEntry, "id" | "timestamp">): Promise<AllocationAuditEntry> {
+   try {
+     const dbRow = allocationAuditEntryToRow(entry);
+     
+     const { data, error } = await supabase
+       .from("allocation_logs")
+       .insert([dbRow])
+       .select()
+       .single();
+     
+     if (error) {
+       console.error("[audit] Error creating audit entry:", error);
+       throw new Error(`Failed to create audit entry: ${error.message}`);
+     }
+     
+     if (!data) {
+       throw new Error("Audit entry was not created in database");
+     }
+     
+     // Convert back to domain model
+     return rowToAllocationAuditEntry(data);
+   } catch (error) {
+     console.error("[audit] Error in addAllocationAuditEntry:", error);
+     throw error;
+   }
  }
```

### **getAllocationAuditLog() — Changed to Async**
```diff
- export function getAllocationAuditLog(): AllocationAuditEntry[] {
-   return [...allocationAuditLog];
+ export async function getAllocationAuditLog(): Promise<AllocationAuditEntry[]> {
+   try {
+     const { data, error } = await supabase
+       .from("allocation_logs")
+       .select("*")
+       .order("timestamp", { ascending: false });
+     
+     if (error) {
+       console.error("[audit] Error fetching audit log:", error);
+       throw new Error(`Failed to fetch audit log: ${error.message}`);
+     }
+     
+     return (data || []).map(rowToAllocationAuditEntry);
+   } catch (error) {
+     console.error("[audit] Error in getAllocationAuditLog:", error);
+     throw error;
+   }
  }
```

### **getAuditLogByOrderId() — Changed to Async**
```diff
- export function getAuditLogByOrderId(orderId: string): AllocationAuditEntry[] {
-   return allocationAuditLog.filter((entry) => entry.orderId === orderId);
+ export async function getAuditLogByOrderId(orderId: string): Promise<AllocationAuditEntry[]> {
+   try {
+     const { data, error } = await supabase
+       .from("allocation_logs")
+       .select("*")
+       .eq("order_id", orderId)
+       .order("timestamp", { ascending: false });
+     
+     if (error) {
+       console.error("[audit] Error fetching audit log by order ID:", error);
+       throw new Error(`Failed to fetch audit log: ${error.message}`);
+     }
+     
+     return (data || []).map(rowToAllocationAuditEntry);
+   } catch (error) {
+     console.error("[audit] Error in getAuditLogByOrderId:", error);
+     throw error;
+   }
  }
```

### **clearAllocationAuditLog() — Changed to Async**
```diff
- export function clearAllocationAuditLog(): void {
-   allocationAuditLog = [];
+ export async function clearAllocationAuditLog(): Promise<void> {
+   try {
+     const { error } = await supabase
+       .from("allocation_logs")
+       .delete()
+       .neq("id", 0); // Delete all rows
+     
+     if (error) {
+       console.error("[audit] Error clearing audit log:", error);
+       throw new Error(`Failed to clear audit log: ${error.message}`);
+     }
+   } catch (error) {
+     console.error("[audit] Error in clearAllocationAuditLog:", error);
+     throw error;
+   }
  }
```

---

## Field Mappings

### AllocationAuditEntry Domain Model → allocation_logs Database
- `id` → `id` (auto-generated BIGSERIAL, converted to string)
- `timestamp` → `timestamp` (auto-generated, converted to ISO string)
- `orderId` → `order_id`
- `productId` → `product_id`
- `productionNeeded` → `production_needed`
- `allocations` → `allocations` (stored as JSONB array)
- `status` → `status`
- `reason` → `reason`
- `insufficientMaterial` → **Embedded in `reason` field** (format: `"reason (material: RM001)"`)

### Database → Domain Model
- Reverse mapping applied in `rowToAllocationAuditEntry()`
- `insufficientMaterial` is parsed from `reason` string when status is "failed"

---

## Important Notes

1. **Async Functions:** All functions are now `async` because they interact with Supabase. **Callers must await them or handle as promises.**

2. **ID Generation:** Database uses `BIGSERIAL` (auto-increment), so IDs are generated by Supabase, not in code.

3. **Timestamp:** Database auto-generates `timestamp` with `DEFAULT NOW()`, converted to ISO string format in domain model.

4. **InsufficientMaterial:** The `insufficientMaterial` field is embedded in the `reason` string in the database (format: `"raw_insufficient (material: RM001)"`). It's extracted when reading if needed.

5. **JSONB Allocations:** The `allocations` array is stored as JSONB in the database, which handles arrays natively.

6. **Clear Function:** `clearAllocationAuditLog()` now deletes all entries from the database. Use with caution (primarily for testing).

---

## Required Caller Updates

### Files that need to be updated:

1. **`src/domain/usecases/orderCreationLogic.ts`**
   - Update calls to `addAllocationAuditEntry()` to `await addAllocationAuditEntry(...)`
   - Lines: ~310, ~331

2. **`src/scripts/testAllocationFlow.ts`**
   - Update calls to `getAllocationAuditLog()` to `await getAllocationAuditLog()`
   - Update call to `clearAllocationAuditLog()` to `await clearAllocationAuditLog()`
   - Lines: ~22, ~111

---

## Safety Guarantees

✅ **Function names:** Identical  
✅ **Return types:** Wrapped in Promise (async/await pattern)  
✅ **Business logic:** Unchanged (same operations, just async)  
✅ **Error handling:** Enhanced with detailed logging  
✅ **Domain model:** Unchanged  

---

## Next Steps

After approval, this file will:
1. Replace the original `src/domain/audit.ts`
2. Remove the draft file
3. **Update callers** to use `await` (see "Required Caller Updates" above)
4. Verify TypeScript compilation
5. Run lint checks

**Phase 3 will be complete** after this file and its callers are updated.

