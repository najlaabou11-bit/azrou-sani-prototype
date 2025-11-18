// Types for raw materials logic

export interface RawMaterialRequirement {
  id: string;
  requiredQty: number;
}

export interface RawMaterialCheckResult {
  sufficient: boolean;
  missing: RawMaterialRequirement[];
}

