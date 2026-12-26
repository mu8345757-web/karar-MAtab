-- ============================================================================
-- Karar Matab — Complete Customer Account Management System
-- Target Database: MySQL 8.0+ (InnoDB, utf8mb4)
-- Non-destructive: reuses existing users, products, orders, order_items tables.
-- ============================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 1;

-- 1. Extend existing customer profiles & addresses tables (uncomment if missing)
-- ALTER TABLE profiles
--   ADD COLUMN avatar_url TEXT NULL,
--   ADD COLUMN date_of_birth DATE NULL,
--   ADD COLUMN gender ENUM('Male','Female','Other','Prefer not to say') NULL,
--   ADD COLUMN email_verified TINYINT(1) NOT NULL DEFAULT 0,
--   ADD COLUMN updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;
--
-- ALTER TABLE addresses
--   ADD COLUMN country VARCHAR(100) NOT NULL DEFAULT 'Pakistan',
--   ADD COLUMN province VARCHAR(120) NULL DEFAULT 'Punjab',
--   ADD COLUMN postal_code VARCHAR(32) NULL DEFAULT '',
--   ADD COLUMN is_default_shipping TINYINT(1) NOT NULL DEFAULT 0,
--   ADD COLUMN is_default_billing TINYINT(1) NOT NULL DEFAULT 0,
--   ADD COLUMN updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;

-- 2. Return Policy Settings
CREATE TABLE IF NOT EXISTS return_policy_settings (
  id VARCHAR(32) PRIMARY KEY DEFAULT 'default',
  return_window_days SMALLINT UNSIGNED NOT NULL DEFAULT 14,
  allow_partial_returns TINYINT(1) NOT NULL DEFAULT 1,
  require_description TINYINT(1) NOT NULL DEFAULT 1,
  require_refund_confirmation TINYINT(1) NOT NULL DEFAULT 1,
  enabled TINYINT(1) NOT NULL DEFAULT 1,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO return_policy_settings (id, return_window_days, allow_partial_returns, require_description, require_refund_confirmation, enabled)
VALUES ('default', 14, 1, 1, 1, 1)
ON DUPLICATE KEY UPDATE updated_at = CURRENT_TIMESTAMP;

-- 3. Customer Return Requests
CREATE TABLE IF NOT EXISTS return_requests (
  id VARCHAR(64) PRIMARY KEY,
  request_number VARCHAR(40) NOT NULL UNIQUE,
  order_code VARCHAR(64) NOT NULL,
  user_id VARCHAR(64) NULL,
  customer_email VARCHAR(190) NOT NULL,
  customer_name VARCHAR(150) NOT NULL,
  customer_phone VARCHAR(40) NOT NULL,
  reason VARCHAR(120) NOT NULL,
  description TEXT NOT NULL,
  supporting_images_json JSON NOT NULL,
  status ENUM(
    'Pending',
    'Approved',
    'Rejected',
    'Return Requested',
    'Product Received',
    'Refund Processing',
    'Refunded'
  ) NOT NULL DEFAULT 'Pending',
  requested_refund_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  refund_confirmed TINYINT(1) NOT NULL DEFAULT 0,
  refund_processed_at TIMESTAMP NULL,
  admin_notes TEXT NULL,
  admin_response TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_rr_order_code (order_code),
  INDEX idx_rr_email (customer_email),
  INDEX idx_rr_status (status, created_at DESC),
  CONSTRAINT chk_rr_refund_confirmed CHECK (status <> 'Refunded' OR refund_confirmed = 1)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Return Request Items
CREATE TABLE IF NOT EXISTS return_request_items (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  return_request_id VARCHAR(64) NOT NULL,
  product_id VARCHAR(64) NOT NULL,
  title VARCHAR(180) NOT NULL,
  pack_size VARCHAR(80) NULL,
  ordered_quantity INT UNSIGNED NOT NULL,
  return_quantity INT UNSIGNED NOT NULL,
  unit_price DECIMAL(10, 2) NOT NULL,
  refund_amount DECIMAL(10, 2) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_rri_req_product (return_request_id, product_id),
  CONSTRAINT fk_rri_request
    FOREIGN KEY (return_request_id) REFERENCES return_requests(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT chk_rri_qty CHECK (return_quantity > 0 AND return_quantity <= ordered_quantity)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Return Status History
CREATE TABLE IF NOT EXISTS return_status_history (
  id VARCHAR(64) PRIMARY KEY,
  return_request_id VARCHAR(64) NOT NULL,
  status ENUM(
    'Pending',
    'Approved',
    'Rejected',
    'Return Requested',
    'Product Received',
    'Refund Processing',
    'Refunded'
  ) NOT NULL,
  note VARCHAR(500) NOT NULL DEFAULT '',
  changed_by VARCHAR(100) NOT NULL DEFAULT 'customer',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_rsh_req_time (return_request_id, created_at DESC),
  CONSTRAINT fk_rsh_request
    FOREIGN KEY (return_request_id) REFERENCES return_requests(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Invoice Records
CREATE TABLE IF NOT EXISTS invoices (
  id VARCHAR(64) PRIMARY KEY,
  invoice_number VARCHAR(50) NOT NULL UNIQUE,
  order_code VARCHAR(64) NOT NULL UNIQUE,
  user_id VARCHAR(64) NULL,
  customer_email VARCHAR(190) NULL,
  customer_name VARCHAR(150) NOT NULL,
  customer_phone VARCHAR(40) NOT NULL,
  billing_address_json JSON NOT NULL,
  shipping_address_json JSON NOT NULL,
  items_json JSON NOT NULL,
  subtotal DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  shipping_charges DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  discount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  tax DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  grand_total DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  payment_method VARCHAR(120) NOT NULL DEFAULT 'Cash on Delivery (COD)',
  payment_status VARCHAR(40) NOT NULL DEFAULT 'pending',
  issued_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_inv_order_code (order_code),
  INDEX idx_inv_email (customer_email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
