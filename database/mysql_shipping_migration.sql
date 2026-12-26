-- ============================================================================
-- Karar Matab — Complete Shipping & Delivery Management System
-- Target Database: MySQL 8.0+ (InnoDB, utf8mb4)
-- Non-destructive migration: reuses existing `orders` & `products` tables.
-- Note: The live AI Studio React preview uses Supabase PostgreSQL
--       (`supabase/schema.sql` Section 12). Run this file on your MySQL 8+ server.
-- ============================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 1;

-- ----------------------------------------------------------------------------
-- 0. Extend existing `orders` & `products` tables safely
--    (Run once; comment out any column that already exists in your schema.)
-- ----------------------------------------------------------------------------
-- ALTER TABLE products
--   ADD COLUMN weight_grams INT UNSIGNED NOT NULL DEFAULT 250;
--
-- ALTER TABLE orders
--   ADD COLUMN country VARCHAR(100) NOT NULL DEFAULT 'Pakistan',
--   ADD COLUMN province VARCHAR(120) NULL,
--   ADD COLUMN shipping_method_type VARCHAR(32) NULL,
--   ADD COLUMN shipping_method_name VARCHAR(120) NULL,
--   ADD COLUMN shipping_zone_name VARCHAR(120) NULL,
--   ADD COLUMN pickup_location_id VARCHAR(64) NULL,
--   ADD COLUMN total_weight_grams INT UNSIGNED NOT NULL DEFAULT 0,
--   ADD COLUMN tracking_number VARCHAR(80) NULL,
--   ADD COLUMN courier_name VARCHAR(80) NULL,
--   ADD COLUMN estimated_delivery_date VARCHAR(64) NULL,
--   ADD INDEX idx_orders_tracking_number (tracking_number);

-- ----------------------------------------------------------------------------
-- 1. shipping_methods — Master toggle & configuration for all 5 rate methods
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS shipping_methods (
  id ENUM('flat_rate', 'free_shipping', 'local_pickup', 'city_based', 'weight_based') PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  description VARCHAR(255) NOT NULL DEFAULT '',
  enabled TINYINT(1) NOT NULL DEFAULT 1,
  flat_rate_fee DECIMAL(10, 2) NOT NULL DEFAULT 200.00,
  free_shipping_min_order DECIMAL(10, 2) NOT NULL DEFAULT 2000.00,
  estimated_days_min TINYINT UNSIGNED NOT NULL DEFAULT 2,
  estimated_days_max TINYINT UNSIGNED NOT NULL DEFAULT 4,
  extra_kg_rate DECIMAL(10, 2) NOT NULL DEFAULT 120.00,
  sort_order SMALLINT UNSIGNED NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT chk_sm_days CHECK (estimated_days_max >= estimated_days_min)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 2. shipping_zones — Geographic regions controlling applicable methods
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS shipping_zones (
  id VARCHAR(64) PRIMARY KEY,
  zone_name VARCHAR(120) NOT NULL UNIQUE,
  countries_json JSON NOT NULL COMMENT 'Array of country names, e.g. ["Pakistan"]',
  provinces_json JSON NOT NULL COMMENT 'Array of province/state names or ["*"]',
  allowed_methods_json JSON NOT NULL COMMENT 'Array of shipping_methods.id values',
  estimated_days_min TINYINT UNSIGNED NOT NULL DEFAULT 2,
  estimated_days_max TINYINT UNSIGNED NOT NULL DEFAULT 5,
  priority INT NOT NULL DEFAULT 10,
  active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_sz_active_priority (active, priority DESC),
  CONSTRAINT chk_sz_days CHECK (estimated_days_max >= estimated_days_min)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 3. shipping_zone_cities — Normalized cities belonging to each shipping zone
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS shipping_zone_cities (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  zone_id VARCHAR(64) NOT NULL,
  country VARCHAR(100) NOT NULL DEFAULT 'Pakistan',
  province VARCHAR(120) NOT NULL DEFAULT '*',
  city VARCHAR(120) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_zone_city (zone_id, country, city),
  INDEX idx_szc_lookup (country, city),
  CONSTRAINT fk_szc_zone
    FOREIGN KEY (zone_id) REFERENCES shipping_zones(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 4. city_shipping_rates — Explicit delivery rates per city
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS city_shipping_rates (
  id VARCHAR(64) PRIMARY KEY,
  city VARCHAR(120) NOT NULL,
  province VARCHAR(120) NOT NULL DEFAULT 'Punjab',
  country VARCHAR(100) NOT NULL DEFAULT 'Pakistan',
  rate DECIMAL(10, 2) NOT NULL DEFAULT 200.00,
  estimated_days_min TINYINT UNSIGNED NOT NULL DEFAULT 1,
  estimated_days_max TINYINT UNSIGNED NOT NULL DEFAULT 3,
  active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_city_rate_loc (country, province, city),
  INDEX idx_csr_active_city (active, city),
  CONSTRAINT chk_csr_rate CHECK (rate >= 0),
  CONSTRAINT chk_csr_days CHECK (estimated_days_max >= estimated_days_min)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 5. weight_shipping_rates — Tiered shipping charges by total cart weight (g)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS weight_shipping_rates (
  id VARCHAR(64) PRIMARY KEY,
  label VARCHAR(120) NOT NULL,
  zone_id VARCHAR(64) NULL COMMENT 'Optional zone scope; NULL applies globally',
  min_weight_grams INT UNSIGNED NOT NULL DEFAULT 0,
  max_weight_grams INT UNSIGNED NOT NULL,
  rate DECIMAL(10, 2) NOT NULL,
  active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_wsr_range (active, min_weight_grams, max_weight_grams),
  CONSTRAINT chk_wsr_weight CHECK (max_weight_grams > min_weight_grams),
  CONSTRAINT chk_wsr_rate CHECK (rate >= 0),
  CONSTRAINT fk_wsr_zone
    FOREIGN KEY (zone_id) REFERENCES shipping_zones(id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 6. pickup_locations — Dawakhana / Store branches for Rs. 0 Local Pickup
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS pickup_locations (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  city VARCHAR(120) NOT NULL,
  province VARCHAR(120) NOT NULL,
  country VARCHAR(100) NOT NULL DEFAULT 'Pakistan',
  address VARCHAR(255) NOT NULL,
  phone VARCHAR(40) NOT NULL,
  hours VARCHAR(120) NOT NULL DEFAULT 'Mon-Sat, 9:00 AM - 8:00 PM',
  active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_pl_active_city (active, city)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 7. shipments — One active shipment record per order
--    (Add FK to orders(order_code) if your existing orders table has a UNIQUE
--     index on order_code with matching collation.)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS shipments (
  id VARCHAR(64) PRIMARY KEY,
  order_code VARCHAR(64) NOT NULL UNIQUE,
  tracking_number VARCHAR(80) NOT NULL UNIQUE,
  courier_name VARCHAR(100) NOT NULL DEFAULT 'Karar Express / Pending',
  shipping_method_id ENUM('flat_rate', 'free_shipping', 'local_pickup', 'city_based', 'weight_based') NOT NULL,
  shipping_method_name VARCHAR(120) NOT NULL,
  shipping_zone_id VARCHAR(64) NULL,
  shipping_zone_name VARCHAR(120) NOT NULL DEFAULT 'Nationwide',
  pickup_location_id VARCHAR(64) NULL,
  delivery_status ENUM(
    'Order Confirmed',
    'Processing',
    'Shipped',
    'Out for Delivery',
    'Delivered',
    'Cancelled'
  ) NOT NULL DEFAULT 'Order Confirmed',
  shipping_cost DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  total_weight_grams INT UNSIGNED NOT NULL DEFAULT 0,
  estimated_delivery_date VARCHAR(64) NULL,
  country VARCHAR(100) NOT NULL DEFAULT 'Pakistan',
  province VARCHAR(120) NOT NULL DEFAULT '',
  city VARCHAR(120) NOT NULL,
  address TEXT NOT NULL,
  recipient_name VARCHAR(150) NOT NULL,
  recipient_phone VARCHAR(40) NOT NULL,
  recipient_email VARCHAR(190) NULL,
  courier_api_last_sync TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_shipments_tracking (tracking_number),
  INDEX idx_shipments_status (delivery_status),
  INDEX idx_shipments_email (recipient_email),
  INDEX idx_shipments_created (created_at DESC),
  CONSTRAINT fk_shipments_method
    FOREIGN KEY (shipping_method_id) REFERENCES shipping_methods(id)
    ON UPDATE CASCADE,
  CONSTRAINT fk_shipments_zone
    FOREIGN KEY (shipping_zone_id) REFERENCES shipping_zones(id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_shipments_pickup
    FOREIGN KEY (pickup_location_id) REFERENCES pickup_locations(id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 8. shipment_events — Chronological tracking timeline events
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS shipment_events (
  id VARCHAR(64) PRIMARY KEY,
  shipment_id VARCHAR(64) NOT NULL,
  status ENUM(
    'Order Confirmed',
    'Processing',
    'Shipped',
    'Out for Delivery',
    'Delivered',
    'Cancelled'
  ) NOT NULL,
  location VARCHAR(150) NOT NULL DEFAULT 'Lahore Hub',
  description VARCHAR(500) NOT NULL,
  source ENUM('system', 'admin', 'courier_api') NOT NULL DEFAULT 'admin',
  event_timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_se_shipment_time (shipment_id, event_timestamp DESC),
  CONSTRAINT fk_se_shipment
    FOREIGN KEY (shipment_id) REFERENCES shipments(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 9. Seed Default Shipping Data (Idempotent)
-- ----------------------------------------------------------------------------
INSERT INTO shipping_methods
  (id, name, description, enabled, flat_rate_fee, free_shipping_min_order, estimated_days_min, estimated_days_max, extra_kg_rate, sort_order)
VALUES
  ('free_shipping', 'Free Shipping', 'Complimentary delivery on qualifying orders', 1, 0.00, 2000.00, 2, 4, 0.00, 1),
  ('flat_rate', 'Flat Rate Shipping', 'Fixed nationwide parcel rate regardless of weight', 1, 220.00, 0.00, 2, 5, 0.00, 2),
  ('city_based', 'City-Based Delivery', 'Tailored rate calculated for your selected city', 1, 200.00, 0.00, 1, 4, 0.00, 3),
  ('weight_based', 'Weight-Based Shipping', 'Fair courier pricing based on total parcel weight', 1, 180.00, 0.00, 2, 5, 120.00, 4),
  ('local_pickup', 'Local Pickup (Dawakhana)', 'Collect directly from our Lahore or Rawalpindi branch', 1, 0.00, 0.00, 0, 1, 0.00, 5)
ON DUPLICATE KEY UPDATE updated_at = CURRENT_TIMESTAMP;

INSERT INTO shipping_zones
  (id, zone_name, countries_json, provinces_json, allowed_methods_json, estimated_days_min, estimated_days_max, priority, active)
VALUES
  ('zone-lahore', 'Lahore Local Zone', '["Pakistan"]', '["Punjab"]', '["free_shipping","local_pickup","city_based","flat_rate","weight_based"]', 1, 2, 100, 1),
  ('zone-major', 'Major Cities Zone', '["Pakistan"]', '["Punjab","Sindh","Islamabad Capital Territory"]', '["free_shipping","city_based","flat_rate","weight_based","local_pickup"]', 2, 3, 80, 1),
  ('zone-nationwide', 'Pakistan Nationwide Zone', '["Pakistan"]', '["*"]', '["free_shipping","flat_rate","city_based","weight_based"]', 3, 6, 50, 1),
  ('zone-international', 'International Express Zone', '["United Arab Emirates","Saudi Arabia","United Kingdom","United States"]', '["*"]', '["weight_based","flat_rate"]', 7, 14, 40, 1)
ON DUPLICATE KEY UPDATE updated_at = CURRENT_TIMESTAMP;

INSERT IGNORE INTO shipping_zone_cities (zone_id, country, province, city) VALUES
  ('zone-lahore', 'Pakistan', 'Punjab', 'Lahore'),
  ('zone-major', 'Pakistan', 'Sindh', 'Karachi'),
  ('zone-major', 'Pakistan', 'Islamabad Capital Territory', 'Islamabad'),
  ('zone-major', 'Pakistan', 'Punjab', 'Rawalpindi'),
  ('zone-major', 'Pakistan', 'Punjab', 'Faisalabad'),
  ('zone-major', 'Pakistan', 'Punjab', 'Multan'),
  ('zone-nationwide', 'Pakistan', '*', '*'),
  ('zone-international', '*', '*', '*');

INSERT INTO city_shipping_rates (id, city, province, country, rate, estimated_days_min, estimated_days_max, active) VALUES
  ('rate-lhr', 'Lahore', 'Punjab', 'Pakistan', 150.00, 1, 2, 1),
  ('rate-rwp', 'Rawalpindi', 'Punjab', 'Pakistan', 180.00, 1, 2, 1),
  ('rate-isb', 'Islamabad', 'Islamabad Capital Territory', 'Pakistan', 190.00, 2, 3, 1),
  ('rate-khi', 'Karachi', 'Sindh', 'Pakistan', 220.00, 2, 4, 1),
  ('rate-fsd', 'Faisalabad', 'Punjab', 'Pakistan', 180.00, 2, 3, 1),
  ('rate-mul', 'Multan', 'Punjab', 'Pakistan', 200.00, 2, 3, 1),
  ('rate-psh', 'Peshawar', 'Khyber Pakhtunkhwa', 'Pakistan', 250.00, 3, 5, 1),
  ('rate-qta', 'Quetta', 'Balochistan', 'Pakistan', 320.00, 4, 6, 1),
  ('rate-skt', 'Sialkot', 'Punjab', 'Pakistan', 190.00, 2, 3, 1),
  ('rate-guj', 'Gujranwala', 'Punjab', 'Pakistan', 180.00, 2, 3, 1)
ON DUPLICATE KEY UPDATE updated_at = CURRENT_TIMESTAMP;

INSERT INTO weight_shipping_rates (id, label, zone_id, min_weight_grams, max_weight_grams, rate, active) VALUES
  ('wt-light', 'Light Parcel (0 – 500g)', NULL, 0, 500, 160.00, 1),
  ('wt-std', 'Standard Parcel (501g – 1kg)', NULL, 501, 1000, 220.00, 1),
  ('wt-med', 'Medium Parcel (1kg – 2kg)', NULL, 1001, 2000, 320.00, 1),
  ('wt-heavy', 'Heavy Parcel (2kg – 5kg)', NULL, 2001, 5000, 480.00, 1),
  ('wt-intl', 'International Base (0 – 1kg)', 'zone-international', 0, 1000, 4500.00, 1)
ON DUPLICATE KEY UPDATE updated_at = CURRENT_TIMESTAMP;

INSERT INTO pickup_locations (id, name, city, province, country, address, phone, hours, active) VALUES
  ('pickup-lhr-hq', 'Karar Matab Main Dawakhana (Lahore)', 'Lahore', 'Punjab', 'Pakistan', '14-B Main Market, Gulberg II, Lahore', '0305-8886882', 'Mon–Sat, 9:30 AM – 8:30 PM', 1),
  ('pickup-rwp-branch', 'Karar Matab Saddar Clinic (Rawalpindi)', 'Rawalpindi', 'Punjab', 'Pakistan', 'Shop 7, Herbal Arcade, Saddar, Rawalpindi', '0300-1116282', 'Mon–Sat, 10:00 AM – 8:00 PM', 1)
ON DUPLICATE KEY UPDATE updated_at = CURRENT_TIMESTAMP;
