import { FinishedProduct, ProductionFormula } from "@/domain/models";
import { delay, generateId } from "./utils";
import { supabase } from "@/lib/supabase";

/**
 * Helper: Convert Supabase finished_goods row to FinishedProduct domain model
 * Note: Excludes stock quantities (available_qty, allocated_qty) which are handled by stockService
 */
function rowToFinishedProduct(row: any): FinishedProduct {
  return {
    id: row.id,
    name: row.name,
    unit: row.unit,
  };
}

/**
 * Helper: Convert FinishedProduct domain model to Supabase row format
 */
function finishedProductToRow(product: FinishedProduct): any {
  return {
    id: product.id,
    name: product.name,
    unit: product.unit,
  };
}

/**
 * Helper: Convert Supabase formulas row to ProductionFormula domain model
 */
function rowToProductionFormula(row: any): ProductionFormula {
  return {
    productId: row.product_id,
    cementKgPerUnit: Number(row.cement) || 0,
    sandM3PerUnit: Number(row.sand) || 0,
    gravelM3PerUnit: Number(row.gravel) || 0,
    waterLPerUnit: Number(row.water) || 0,
    petrolLPerUnit: Number(row.petrol) || 0,
  };
}

/**
 * Helper: Convert ProductionFormula domain model to Supabase row format
 */
function productionFormulaToRow(formula: ProductionFormula, formulaId?: string): any {
  return {
    id: formulaId || generateId("FORM"),
    product_id: formula.productId,
    cement: formula.cementKgPerUnit,
    sand: formula.sandM3PerUnit,
    gravel: formula.gravelM3PerUnit,
    water: formula.waterLPerUnit,
    petrol: formula.petrolLPerUnit,
  };
}

/**
 * Get all finished products
 */
export async function getProducts(): Promise<FinishedProduct[]> {
  await delay();
  
  try {
    const { data, error } = await supabase
      .from("finished_goods")
      .select("id, name, unit")
      .order("id");
    
    if (error) {
      console.error("[productsService] Error fetching products:", error);
      throw new Error(`Failed to fetch products: ${error.message}`);
    }
    
    return (data || []).map(rowToFinishedProduct);
  } catch (error) {
    console.error("[productsService] Error in getProducts:", error);
    throw error;
  }
}

/**
 * Get product by ID
 */
export async function getProductById(productId: string): Promise<FinishedProduct | undefined> {
  await delay();
  
  try {
    const { data, error } = await supabase
      .from("finished_goods")
      .select("id, name, unit")
      .eq("id", productId)
      .single();
    
    if (error) {
      // If not found, return undefined (matching original behavior)
      if (error.code === "PGRST116") {
        return undefined;
      }
      console.error("[productsService] Error fetching product:", error);
      throw new Error(`Failed to fetch product: ${error.message}`);
    }
    
    if (!data) {
      return undefined;
    }
    
    return rowToFinishedProduct(data);
  } catch (error) {
    console.error("[productsService] Error in getProductById:", error);
    // Return undefined if not found (matching original behavior)
    return undefined;
  }
}

/**
 * Create a new product
 */
export async function createProduct(product: Omit<FinishedProduct, "id">): Promise<FinishedProduct> {
  await delay();
  
  const productId = generateId("FP");
  const newProduct: FinishedProduct = {
    ...product,
    id: productId,
  };
  
  // Convert to database format
  const dbRow = finishedProductToRow(newProduct);
  
  // Insert into Supabase
  try {
    const { data, error } = await supabase
      .from("finished_goods")
      .insert([dbRow])
      .select("id, name, unit")
      .single();
    
    if (error) {
      console.error("[productsService] Error creating product:", error);
      throw new Error(`Failed to create product: ${error.message}`);
    }
    
    if (!data) {
      throw new Error("Product was not created in database");
    }
    
    return rowToFinishedProduct(data);
  } catch (error) {
    console.error("[productsService] Error in createProduct:", error);
    throw error;
  }
}

/**
 * Update a product
 */
export async function updateProduct(productId: string, updates: Partial<FinishedProduct>): Promise<FinishedProduct> {
  await delay();
  
  try {
    // First, get the current product to merge updates
    const currentProduct = await getProductById(productId);
    if (!currentProduct) {
      throw new Error(`Product ${productId} not found`);
    }
    
    // Merge updates
    const updatedProduct: FinishedProduct = {
      ...currentProduct,
      ...updates,
    };
    
    // Convert to database format
    const dbUpdates: any = {};
    if (updates.name !== undefined) dbUpdates.name = updates.name;
    if (updates.unit !== undefined) dbUpdates.unit = updates.unit;
    
    // Update in Supabase
    const { data, error } = await supabase
      .from("finished_goods")
      .update(dbUpdates)
      .eq("id", productId)
      .select("id, name, unit")
      .single();
    
    if (error) {
      console.error("[productsService] Error updating product:", error);
      throw new Error(`Failed to update product: ${error.message}`);
    }
    
    if (!data) {
      throw new Error(`Product ${productId} not found after update`);
    }
    
    return rowToFinishedProduct(data);
  } catch (error) {
    console.error("[productsService] Error in updateProduct:", error);
    throw error;
  }
}

/**
 * Delete a product
 */
export async function deleteProduct(productId: string): Promise<void> {
  await delay();
  
  try {
    const { error } = await supabase
      .from("finished_goods")
      .delete()
      .eq("id", productId);
    
    if (error) {
      console.error("[productsService] Error deleting product:", error);
      throw new Error(`Failed to delete product: ${error.message}`);
    }
    
    // Note: Supabase delete returns no data, so we can't check if the product existed
    // This matches the original behavior (only throws if there's an error)
    // Also note: formulas are CASCADE deleted via foreign key constraint
  } catch (error) {
    console.error("[productsService] Error in deleteProduct:", error);
    throw error;
  }
}

/**
 * Get production formula for a product
 */
export async function getProductionFormula(productId: string): Promise<ProductionFormula | undefined> {
  await delay();
  
  try {
    const { data, error } = await supabase
      .from("formulas")
      .select("*")
      .eq("product_id", productId)
      .single();
    
    if (error) {
      // If not found, return undefined (matching original behavior)
      if (error.code === "PGRST116") {
        return undefined;
      }
      console.error("[productsService] Error fetching formula:", error);
      throw new Error(`Failed to fetch formula: ${error.message}`);
    }
    
    if (!data) {
      return undefined;
    }
    
    return rowToProductionFormula(data);
  } catch (error) {
    console.error("[productsService] Error in getProductionFormula:", error);
    // Return undefined if not found (matching original behavior)
    return undefined;
  }
}

/**
 * Get all production formulas
 */
export async function getAllProductionFormulas(): Promise<ProductionFormula[]> {
  await delay();
  
  try {
    const { data, error } = await supabase
      .from("formulas")
      .select("*")
      .order("product_id");
    
    if (error) {
      console.error("[productsService] Error fetching formulas:", error);
      throw new Error(`Failed to fetch formulas: ${error.message}`);
    }
    
    return (data || []).map(rowToProductionFormula);
  } catch (error) {
    console.error("[productsService] Error in getAllProductionFormulas:", error);
    throw error;
  }
}

/**
 * Create or update production formula
 */
export async function upsertProductionFormula(formula: ProductionFormula): Promise<ProductionFormula> {
  await delay();
  
  try {
    // Check if formula exists for this product
    const existingFormula = await getProductionFormula(formula.productId);
    
    const dbRow = productionFormulaToRow(formula);
    
    if (existingFormula) {
      // Update existing formula
      const { data, error } = await supabase
        .from("formulas")
        .update({
          cement: dbRow.cement,
          sand: dbRow.sand,
          gravel: dbRow.gravel,
          water: dbRow.water,
          petrol: dbRow.petrol,
        })
        .eq("product_id", formula.productId)
        .select()
        .single();
      
      if (error) {
        console.error("[productsService] Error updating formula:", error);
        throw new Error(`Failed to update formula: ${error.message}`);
      }
      
      if (!data) {
        throw new Error(`Formula for product ${formula.productId} not found after update`);
      }
      
      return rowToProductionFormula(data);
    } else {
      // Insert new formula
      const { data, error } = await supabase
        .from("formulas")
        .insert([dbRow])
        .select()
        .single();
      
      if (error) {
        console.error("[productsService] Error creating formula:", error);
        throw new Error(`Failed to create formula: ${error.message}`);
      }
      
      if (!data) {
        throw new Error("Formula was not created in database");
      }
      
      return rowToProductionFormula(data);
    }
  } catch (error) {
    console.error("[productsService] Error in upsertProductionFormula:", error);
    throw error;
  }
}

/**
 * Delete production formula
 */
export async function deleteProductionFormula(productId: string): Promise<void> {
  await delay();
  
  try {
    const { error } = await supabase
      .from("formulas")
      .delete()
      .eq("product_id", productId);
    
    if (error) {
      console.error("[productsService] Error deleting formula:", error);
      throw new Error(`Failed to delete formula: ${error.message}`);
    }
    
    // Note: Supabase delete returns no data, so we can't check if the formula existed
    // This matches the original behavior (only throws if there's an error)
  } catch (error) {
    console.error("[productsService] Error in deleteProductionFormula:", error);
    throw error;
  }
}
