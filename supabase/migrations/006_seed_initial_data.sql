-- Migration: Seed initial data
-- Description: Populates tables with initial data from domain models
-- Created: 2025-01-XX
-- NOTE: This migration should be run AFTER all table creation migrations

-- ============================================
-- 1. Seed finished_goods table
-- ============================================
INSERT INTO finished_goods (id, name, unit, available_qty, allocated_qty) VALUES
  ('FP001', 'Hourdi', 'piece', 850, 200),
  ('FP002', 'Béton', 'm3', 25, 10),
  ('FP003', 'Poutrelle', 'poutrelle', 120, 40),
  ('FP004', 'Brique', 'piece', 3500, 1200)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  unit = EXCLUDED.unit,
  available_qty = EXCLUDED.available_qty,
  allocated_qty = EXCLUDED.allocated_qty,
  updated_at = NOW();

-- ============================================
-- 2. Seed raw_materials table
-- ============================================
INSERT INTO raw_materials (id, name, unit, available_qty, allocated_qty, min_threshold) VALUES
  ('RM001', 'Ciment', 'kg', 2500, 1500, 500),
  ('RM002', 'Sable', 'm3', 15, 8, 5),
  ('RM003', 'Gravier', 'm3', 12, 6, 5),
  ('RM004', 'Eau', 'L', 5000, 2000, 1000),
  ('RM005', 'Pétrel', 'L', 200, 150, 100)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  unit = EXCLUDED.unit,
  available_qty = EXCLUDED.available_qty,
  allocated_qty = EXCLUDED.allocated_qty,
  min_threshold = EXCLUDED.min_threshold,
  updated_at = NOW();

-- ============================================
-- 3. Seed formulas table
-- ============================================
-- Formula for FP001 (Hourdi)
INSERT INTO formulas (id, product_id, cement, sand, gravel, water, petrel) VALUES
  ('FORMULA-001', 'FP001', 6, 0.010, 0.015, 3, 0.02)
ON CONFLICT (id) DO UPDATE SET
  product_id = EXCLUDED.product_id,
  cement = EXCLUDED.cement,
  sand = EXCLUDED.sand,
  gravel = EXCLUDED.gravel,
  water = EXCLUDED.water,
  petrel = EXCLUDED.petrel;

-- Formula for FP002 (Béton)
INSERT INTO formulas (id, product_id, cement, sand, gravel, water, petrel) VALUES
  ('FORMULA-002', 'FP002', 320, 0.50, 0.70, 180, 0.10)
ON CONFLICT (id) DO UPDATE SET
  product_id = EXCLUDED.product_id,
  cement = EXCLUDED.cement,
  sand = EXCLUDED.sand,
  gravel = EXCLUDED.gravel,
  water = EXCLUDED.water,
  petrel = EXCLUDED.petrel;

-- Formula for FP003 (Poutrelle)
INSERT INTO formulas (id, product_id, cement, sand, gravel, water, petrel) VALUES
  ('FORMULA-003', 'FP003', 25, 0.035, 0.050, 15, 0.05)
ON CONFLICT (id) DO UPDATE SET
  product_id = EXCLUDED.product_id,
  cement = EXCLUDED.cement,
  sand = EXCLUDED.sand,
  gravel = EXCLUDED.gravel,
  water = EXCLUDED.water,
  petrel = EXCLUDED.petrel;

-- Formula for FP004 (Brique)
INSERT INTO formulas (id, product_id, cement, sand, gravel, water, petrel) VALUES
  ('FORMULA-004', 'FP004', 3, 0.006, 0.008, 2, 0.015)
ON CONFLICT (id) DO UPDATE SET
  product_id = EXCLUDED.product_id,
  cement = EXCLUDED.cement,
  sand = EXCLUDED.sand,
  gravel = EXCLUDED.gravel,
  water = EXCLUDED.water,
  petrel = EXCLUDED.petrel;

-- ============================================
-- 4. Seed client_orders table (optional - can start empty)
-- ============================================
-- Uncomment below if you want to seed initial orders
/*
INSERT INTO client_orders (id, client, product_id, quantity, amount, production_status, raw_material_status, delivery_status, driver) VALUES
  ('ORD001', 'Construction Maroc Ltd', 'FP001', 500, 47500, 'N/A', 'Suffisant', 'Prête', 'Ibrahim Hassan'),
  ('ORD002', 'Bâtiment Plus', 'FP002', 2000, 16000, 'Production requise', 'Insuffisant', 'En attente', NULL),
  ('ORD003', 'Projet Grand Atlas', 'FP001', 50, 7500, 'N/A', 'Suffisant', 'Livrée', NULL),
  ('ORD004', 'Client Example', 'FP001', 120, 12000, 'Production requise', 'Suffisant', 'En attente', NULL)
ON CONFLICT (id) DO UPDATE SET
  client = EXCLUDED.client,
  product_id = EXCLUDED.product_id,
  quantity = EXCLUDED.quantity,
  amount = EXCLUDED.amount,
  production_status = EXCLUDED.production_status,
  raw_material_status = EXCLUDED.raw_material_status,
  delivery_status = EXCLUDED.delivery_status,
  driver = EXCLUDED.driver;
*/

