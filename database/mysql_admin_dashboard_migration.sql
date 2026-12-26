-- ============================================================================
-- Karar Matab — Enterprise eCommerce Admin Dashboard
-- Target Database: MySQL 8.0+ (InnoDB, utf8mb4)
-- Non-destructive: reuses existing users, profiles, products, orders,
-- order_items, addresses, payments, return_requests, and shipping tables.
-- ============================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 1;

-- 1. Extend existing products & profiles tables (uncomment if columns do not exist yet)
-- ALTER TABLE products
--   ADD COLUMN min_stock_threshold INT UNSIGNED NOT NULL DEFAULT 5,
--   ADD COLUMN cost_price DECIMAL(10, 2) NULL;
--
-- ALTER TABLE profiles
--   ADD COLUMN account_status ENUM('active', 'suspended', 'blocked') NOT NULL DEFAULT 'active',
--   ADD COLUMN admin_notes TEXT NULL;

-- 2. Admin Store Settings
CREATE TABLE IF NOT EXISTS admin_settings (
  id VARCHAR(32) PRIMARY KEY DEFAULT 'default',
  store_name VARCHAR(150) NOT NULL DEFAULT 'Karar Matab',
  contact_email VARCHAR(190) NOT NULL DEFAULT 'support@kararmatab.com',
  contact_phone VARCHAR(40) NOT NULL DEFAULT '+92 300 0000000',
  currency VARCHAR(10) NOT NULL DEFAULT 'PKR',
  default_low_stock_threshold INT UNSIGNED NOT NULL DEFAULT 5,
  tax_rate_percent DECIMAL(5, 2) NOT NULL DEFAULT 0.00,
  enable_dark_mode_default TINYINT(1) NOT NULL DEFAULT 0,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO admin_settings (id, store_name, currency, default_low_stock_threshold, tax_rate_percent)
VALUES ('default', 'Karar Matab', 'PKR', 5, 0.00)
ON DUPLICATE KEY UPDATE updated_at = CURRENT_TIMESTAMP;

-- 3. Admin-Managed Customer Directory Metadata (never stores passwords)
CREATE TABLE IF NOT EXISTS admin_managed_customers (
  id VARCHAR(64) PRIMARY KEY,
  user_id VARCHAR(64) NULL,
  full_name VARCHAR(150) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  phone VARCHAR(40) NOT NULL DEFAULT '',
  city VARCHAR(120) NOT NULL DEFAULT 'Lahore',
  address TEXT NOT NULL,
  account_status ENUM('active', 'suspended', 'blocked') NOT NULL DEFAULT 'active',
  admin_notes TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_amc_status (account_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Admin Activity Audit Logs
CREATE TABLE IF NOT EXISTS admin_activity_logs (
  id VARCHAR(64) PRIMARY KEY,
  actor_email VARCHAR(190) NOT NULL,
  action VARCHAR(100) NOT NULL,
  entity_type ENUM('order', 'product', 'inventory', 'customer', 'refund', 'shipping', 'settings', 'category', 'report') NOT NULL,
  entity_id VARCHAR(80) NOT NULL DEFAULT '',
  summary VARCHAR(500) NOT NULL,
  metadata_json JSON NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_aal_created_at (created_at DESC),
  INDEX idx_aal_entity (entity_type, entity_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Recommended Analytical Indexes (run if not already present)
-- CREATE INDEX idx_orders_created_status ON orders (created_at DESC, status);
-- CREATE INDEX idx_order_items_product ON order_items (product_id);
-- CREATE INDEX idx_products_stock_threshold ON products (stock_count, min_stock_threshold);
