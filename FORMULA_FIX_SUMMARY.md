# Formula System Fix Summary

## ✅ Issue Fixed

The "Formules de production" UI was showing NaN in the "Pétrol" column because of a field name mismatch.

### Root Cause
- Supabase table column: `petrol`
- `materialsAllocation.ts` correctly used: `data.petrol` ✅
- `productsService.ts` incorrectly used: `row.petrel` ❌ (fixed)

---

## 🔧 Changes Applied

### 1. **src/services/productsService.ts**

**Fixed `rowToProductionFormula()` function:**
```typescript
// BEFORE:
petrolLPerUnit: Number(row.petrel), // ❌ Wrong field name

// AFTER:
petrolLPerUnit: Number(row.petrol) || 0, // ✅ Correct field name
```

**Fixed `productionFormulaToRow()` function:**
```typescript
// BEFORE:
petrel: formula.petrolLPerUnit, // ❌ Wrong field name

// AFTER:
petrol: formula.petrolLPerUnit, // ✅ Correct field name
```

**Fixed `upsertProductionFormula()` update:**
```typescript
// BEFORE:
petrel: dbRow.petrel, // ❌ Wrong field name

// AFTER:
petrol: dbRow.petrol, // ✅ Correct field name
```

**Added safety with `|| 0` fallback** to prevent NaN values.

---

### 2. **Field Name Consistency Verified**

All files now consistently use:
- **Domain Model:** `petrolLPerUnit: number` ✅
- **Supabase Column:** `petrol` ✅
- **Mapping Functions:** `row.petrol` / `data.petrol` ✅

---

## ✅ Files Verified

### Consistent ✅
- ✅ `src/domain/models.ts` - Uses `petrolLPerUnit`
- ✅ `src/domain/usecases/materialsAllocation.ts` - Uses `data.petrol`
- ✅ `src/services/productsService.ts` - Now uses `petrol` (fixed)
- ✅ `src/components/logistics/ProductionFormulas.tsx` - Displays `formula.petrolLPerUnit`
- ✅ `src/domain/usecases/orderCreationLogic.ts` - Uses `calculateRequiredRawMaterials()` which is correct

---

## 🎯 Expected Result

After these changes:

1. ✅ **Formules UI** will display correct non-NaN values for "Pétrol" column
2. ✅ **Allocation engine** uses correct petrol numbers from Supabase
3. ✅ **Store and Supabase** remain aligned
4. ✅ All formula fields display correctly:
   - Ciment (kg)
   - Sable (m³)
   - Gravier (m³)
   - Eau (L)
   - **Pétrel (L)** - Now displays correctly! ✅

---

## 📊 Field Mapping Summary

### Domain Model → Supabase → Domain Model

| Domain Field | Supabase Column | Status |
|-------------|-----------------|--------|
| `cementKgPerUnit` | `cement` | ✅ Consistent |
| `sandM3PerUnit` | `sand` | ✅ Consistent |
| `gravelM3PerUnit` | `gravel` | ✅ Consistent |
| `waterLPerUnit` | `water` | ✅ Consistent |
| `petrolLPerUnit` | `petrol` | ✅ **Fixed** |

---

## ✅ Build Status

- ✅ TypeScript compilation: Success
- ✅ Build: Success (1.95s)
- ✅ Linter: No errors

---

## 🚀 Next Steps

1. ✅ Changes applied and verified
2. ⏳ Test the UI to confirm "Pétrol" column shows correct values
3. ⏳ Verify formulas load correctly from Supabase
4. ⏳ Confirm allocation calculations use correct petrol values

---

## 📝 Notes

- All `petrel` references have been replaced with `petrol`
- Added `|| 0` fallback to prevent NaN values
- All mapping functions now use consistent field names
- No breaking changes to the allocation logic

