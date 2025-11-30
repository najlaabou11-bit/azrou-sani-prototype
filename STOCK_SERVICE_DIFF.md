# stockService.ts - Supabase Integration Diff

## Summary
This file replaces in-memory storage (`currentStock` array) with Supabase queries to `finished_goods` and `raw_materials` tables.

## Key Changes

### 1. Imports
**REMOVED:**
```typescript
import { stockLevels } from "@/domain/stock";
```

**ADDED:**
```typescript
import { supabase } from "@/lib/supabase";
```

**REMOVED:**
```typescript
// In-memory stock state
let currentStock: StockLevel[] = [...stockLevels];
```

### 2. New Helper Functions (ADDED)
```typescript
/**
 * Helper: Convert Supabase finished_goods row to StockLevel
 */
function finishedGoodsToStockLevel(row: any): StockLevel {
  return {
    itemId: row.id,
    itemType: "finished",
    availableQty: Number(row.available_qty),
    allocatedQty: Number(row.allocated_qty),
  };
}

/**
 * Helper: Convert Supabase raw_materials row to StockLevel
 */
function rawMaterialToStockLevel(row: any): StockLevel {
  return {
    itemId: row.id,
    itemType: "raw",
    availableQty: Number(row.available_qty),
    allocatedQty: Number(row.allocated_qty),
    minThreshold: row.min_threshold ? Number(row.min_threshold) : undefined,
  };
}

/**
 * Helper: Determine which table to use based on itemType
 */
function getTableName(itemType: "raw" | "finished"): "raw_materials" | "finished_goods" {
  return itemType === "raw" ? "raw_materials" : "finished_goods";
}
```

### 3. getStockLevels() - CHANGED

**BEFORE:**
```typescript
export async function getStockLevels(): Promise<StockLevel[]> {
  await delay();
  return [...currentStock];
}
```

**AFTER:**
```typescript
export async function getStockLevels(): Promise<StockLevel[]> {
  await delay();
  
  try {
    // Fetch finished goods
    const { data: finishedData, error: finishedError } = await supabase
      .from("finished_goods")
      .select("*");
    
    if (finishedError) {
      console.error("[stockService] Error fetching finished goods:", finishedError);
      throw new Error(`Failed to fetch finished goods: ${finishedError.message}`);
    }
    
    // Fetch raw materials
    const { data: rawData, error: rawError } = await supabase
      .from("raw_materials")
      .select("*");
    
    if (rawError) {
      console.error("[stockService] Error fetching raw materials:", rawError);
      throw new Error(`Failed to fetch raw materials: ${rawError.message}`);
    }
    
    // Convert and combine
    const finishedLevels = (finishedData || []).map(finishedGoodsToStockLevel);
    const rawLevels = (rawData || []).map(rawMaterialToStockLevel);
    
    return [...finishedLevels, ...rawLevels];
  } catch (error) {
    console.error("[stockService] Error in getStockLevels:", error);
    throw error;
  }
}
```

**CHANGES:**
- Queries both `finished_goods` and `raw_materials` tables
- Converts DB rows to `StockLevel` format
- Adds error handling
- Returns same structure as before

### 4. getStockLevelByItemId() - CHANGED

**BEFORE:**
```typescript
export async function getStockLevelByItemId(itemId: string): Promise<StockLevel | undefined> {
  await delay();
  return currentStock.find((s) => s.itemId === itemId);
}
```

**AFTER:**
```typescript
export async function getStockLevelByItemId(itemId: string): Promise<StockLevel | undefined> {
  await delay();
  
  try {
    // Try finished_goods first
    const { data: finishedData, error: finishedError } = await supabase
      .from("finished_goods")
      .select("*")
      .eq("id", itemId)
      .single();
    
    if (!finishedError && finishedData) {
      return finishedGoodsToStockLevel(finishedData);
    }
    
    // Try raw_materials
    const { data: rawData, error: rawError } = await supabase
      .from("raw_materials")
      .select("*")
      .eq("id", itemId)
      .single();
    
    if (!rawError && rawData) {
      return rawMaterialToStockLevel(rawData);
    }
    
    // Not found in either table
    return undefined;
  } catch (error) {
    console.error("[stockService] Error in getStockLevelByItemId:", error);
    // Return undefined if not found (matching original behavior)
    return undefined;
  }
}
```

**CHANGES:**
- Checks both tables (finished_goods, then raw_materials)
- Returns `undefined` if not found (matching original behavior)
- Adds error handling

### 5. getStockLevelsByType() - CHANGED

**BEFORE:**
```typescript
export async function getStockLevelsByType(itemType: "raw" | "finished"): Promise<StockLevel[]> {
  await delay();
  return currentStock.filter((s) => s.itemType === itemType);
}
```

**AFTER:**
```typescript
export async function getStockLevelsByType(itemType: "raw" | "finished"): Promise<StockLevel[]> {
  await delay();
  
  try {
    const tableName = getTableName(itemType);
    
    const { data, error } = await supabase
      .from(tableName)
      .select("*");
    
    if (error) {
      console.error(`[stockService] Error fetching ${itemType} stock:`, error);
      throw new Error(`Failed to fetch ${itemType} stock: ${error.message}`);
    }
    
    // Convert based on type
    if (itemType === "raw") {
      return (data || []).map(rawMaterialToStockLevel);
    } else {
      return (data || []).map(finishedGoodsToStockLevel);
    }
  } catch (error) {
    console.error("[stockService] Error in getStockLevelsByType:", error);
    throw error;
  }
}
```

**CHANGES:**
- Queries appropriate table based on itemType
- Converts DB rows to StockLevel format
- Adds error handling

### 6. updateStockLevel() - CHANGED

**BEFORE:**
```typescript
export async function updateStockLevel(itemId: string, updates: Partial<StockLevel>): Promise<StockLevel> {
  await delay();
  const index = currentStock.findIndex((s) => s.itemId === itemId);
  if (index === -1) {
    throw new Error(`Stock level for item ${itemId} not found`);
  }
  currentStock[index] = { ...currentStock[index], ...updates };
  // Also update domain stock for consistency
  const domainIndex = stockLevels.findIndex((s) => s.itemId === itemId);
  if (domainIndex !== -1) {
    stockLevels[domainIndex] = currentStock[index];
  }
  return currentStock[index];
}
```

**AFTER:**
```typescript
export async function updateStockLevel(itemId: string, updates: Partial<StockLevel>): Promise<StockLevel> {
  await delay();
  
  try {
    // First, get the current stock to determine itemType
    const currentStock = await getStockLevelByItemId(itemId);
    if (!currentStock) {
      throw new Error(`Stock level for item ${itemId} not found`);
    }
    
    const tableName = getTableName(currentStock.itemType);
    
    // Prepare update object for Supabase (map domain fields to DB fields)
    const dbUpdates: any = {};
    if (updates.availableQty !== undefined) {
      dbUpdates.available_qty = updates.availableQty;
    }
    if (updates.allocatedQty !== undefined) {
      dbUpdates.allocated_qty = updates.allocatedQty;
    }
    if (updates.minThreshold !== undefined && currentStock.itemType === "raw") {
      dbUpdates.min_threshold = updates.minThreshold;
    }
    dbUpdates.updated_at = new Date().toISOString();
    
    // Update in Supabase
    const { data, error } = await supabase
      .from(tableName)
      .update(dbUpdates)
      .eq("id", itemId)
      .select()
      .single();
    
    if (error) {
      console.error(`[stockService] Error updating stock level:`, error);
      throw new Error(`Failed to update stock level: ${error.message}`);
    }
    
    if (!data) {
      throw new Error(`Stock level for item ${itemId} not found after update`);
    }
    
    // Convert back to StockLevel format
    return currentStock.itemType === "raw" 
      ? rawMaterialToStockLevel(data)
      : finishedGoodsToStockLevel(data);
  } catch (error) {
    console.error("[stockService] Error in updateStockLevel:", error);
    throw error;
  }
}
```

**CHANGES:**
- Fetches current stock first to determine itemType
- Maps domain field names to DB field names (availableQty → available_qty, etc.)
- Updates appropriate table in Supabase
- Updates `updated_at` timestamp automatically
- Removes domain stock update (no longer needed)
- Returns converted StockLevel

### 7. Helper Functions - UNCHANGED
- `updateAvailableQty()` - No changes (calls updateStockLevel)
- `updateAllocatedQty()` - No changes (calls updateStockLevel)
- `incrementAvailableQty()` - No changes (calls updateStockLevel)
- `decrementAvailableQty()` - No changes (calls updateStockLevel)

## Field Mapping

| Domain Model (StockLevel) | Supabase Table | Database Column |
|---------------------------|----------------|-----------------|
| itemId | finished_goods / raw_materials | id |
| itemType: "finished" | finished_goods | (determined by table) |
| itemType: "raw" | raw_materials | (determined by table) |
| availableQty | finished_goods / raw_materials | available_qty |
| allocatedQty | finished_goods / raw_materials | allocated_qty |
| minThreshold | raw_materials | min_threshold |

## Function Signatures - ALL IDENTICAL

✅ All function signatures remain exactly the same
✅ All return types remain exactly the same
✅ All business logic preserved
✅ Only storage layer changed

## Error Handling

- All Supabase errors are caught and converted to Error objects
- Error messages maintain similar format to original
- Console logging added for debugging
- Original error behavior preserved (throws on errors, returns undefined when not found)

## Testing Notes

- Function signatures unchanged → existing code will work
- Return types unchanged → TypeScript will compile
- Error behavior preserved → existing error handling will work
- Need to ensure Supabase tables exist and are seeded before testing

