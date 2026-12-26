-- ============================================================================
-- Karar Matab — Advanced 2026 AI-Powered eCommerce Features (All 14 Modules)
-- Target Database: MySQL 8.0+ (InnoDB, utf8mb4)
-- Non-destructive: reuses existing users, profiles, products, orders,
-- order_items, payments, addresses, return_requests, and shipping tables.
-- ============================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE IF NOT EXISTS feature_settings (
  feature_key VARCHAR(64) PRIMARY KEY,
  enabled TINYINT(1) NOT NULL DEFAULT 1,
  config_json JSON NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS customer_browsing_history (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id VARCHAR(64) NULL,
  session_id VARCHAR(96) NOT NULL,
  product_id VARCHAR(64) NOT NULL,
  category VARCHAR(80) NULL,
  consent_granted TINYINT(1) NOT NULL DEFAULT 0,
  viewed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_cbh_session (session_id, viewed_at DESC),
  INDEX idx_cbh_product (product_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS product_recommendations (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  source_product_id VARCHAR(64) NOT NULL,
  recommended_product_id VARCHAR(64) NOT NULL,
  relation_type ENUM('related','frequently_bought','similar','trending') NOT NULL,
  score DECIMAL(6,3) NOT NULL DEFAULT 0.000,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_pr (source_product_id, recommended_product_id, relation_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS whatsapp_notification_logs (
  id VARCHAR(64) PRIMARY KEY,
  order_code VARCHAR(64) NOT NULL,
  phone VARCHAR(40) NOT NULL,
  event_type VARCHAR(60) NOT NULL,
  template_name VARCHAR(80) NOT NULL,
  consent_verified TINYINT(1) NOT NULL DEFAULT 0,
  delivery_status ENUM('queued','sent','delivered','failed','queued_not_configured','skipped_no_consent') NOT NULL,
  retry_count INT UNSIGNED NOT NULL DEFAULT 0,
  error_message TEXT NULL,
  payload_json JSON NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_wnl_order (order_code, created_at DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS chat_conversations (
  id VARCHAR(64) PRIMARY KEY,
  customer_name VARCHAR(150) NOT NULL,
  customer_email VARCHAR(190) NULL,
  customer_phone VARCHAR(40) NULL,
  assigned_admin_email VARCHAR(190) NULL,
  status ENUM('open','pending','resolved','closed') NOT NULL DEFAULT 'open',
  unread_admin_count INT UNSIGNED NOT NULL DEFAULT 0,
  unread_customer_count INT UNSIGNED NOT NULL DEFAULT 0,
  last_message_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS chat_messages (
  id VARCHAR(64) PRIMARY KEY,
  conversation_id VARCHAR(64) NOT NULL,
  sender_role ENUM('customer','admin','system') NOT NULL,
  sender_name VARCHAR(150) NOT NULL,
  body TEXT NOT NULL,
  attachment_name VARCHAR(190) NULL,
  attachment_mime VARCHAR(100) NULL,
  attachment_url TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_cm_conv (conversation_id, created_at ASC),
  CONSTRAINT fk_cm_conv FOREIGN KEY (conversation_id) REFERENCES chat_conversations(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS vendors (
  id VARCHAR(64) PRIMARY KEY,
  user_id VARCHAR(64) NULL,
  store_name VARCHAR(160) NOT NULL UNIQUE,
  owner_name VARCHAR(150) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  phone VARCHAR(40) NOT NULL DEFAULT '',
  logo_url TEXT NULL,
  banner_url TEXT NULL,
  description TEXT NOT NULL,
  commission_rate_percent DECIMAL(5,2) NOT NULL DEFAULT 12.00,
  status ENUM('pending','approved','rejected','suspended') NOT NULL DEFAULT 'pending',
  balance_pkr DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS vendor_commissions (
  id VARCHAR(64) PRIMARY KEY,
  vendor_id VARCHAR(64) NOT NULL,
  order_code VARCHAR(64) NOT NULL,
  gross_amount_pkr DECIMAL(12,2) NOT NULL,
  commission_rate_percent DECIMAL(5,2) NOT NULL,
  commission_amount_pkr DECIMAL(12,2) NOT NULL,
  vendor_earning_pkr DECIMAL(12,2) NOT NULL,
  status ENUM('pending','available','paid','reversed') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_vc_vendor FOREIGN KEY (vendor_id) REFERENCES vendors(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS vendor_payouts (
  id VARCHAR(64) PRIMARY KEY,
  vendor_id VARCHAR(64) NOT NULL,
  amount_pkr DECIMAL(12,2) NOT NULL,
  payout_method VARCHAR(80) NOT NULL DEFAULT 'Bank Transfer',
  account_reference VARCHAR(160) NOT NULL DEFAULT '',
  status ENUM('requested','approved','paid','rejected') NOT NULL DEFAULT 'requested',
  admin_note TEXT NULL,
  requested_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  processed_at TIMESTAMP NULL,
  CONSTRAINT fk_vp_vendor FOREIGN KEY (vendor_id) REFERENCES vendors(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS currency_rates (
  currency_code ENUM('PKR','USD','EUR','GBP','AED') PRIMARY KEY,
  symbol VARCHAR(12) NOT NULL,
  rate_from_pkr DECIMAL(14,8) NOT NULL,
  is_manual_override TINYINT(1) NOT NULL DEFAULT 1,
  gateway_supported TINYINT(1) NOT NULL DEFAULT 1,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO currency_rates (currency_code, symbol, rate_from_pkr, is_manual_override, gateway_supported) VALUES
  ('PKR', 'Rs.', 1.00000000, 1, 1),
  ('USD', '$',   0.00360000, 1, 1),
  ('EUR', '€',   0.00330000, 1, 1),
  ('GBP', '£',   0.00285000, 1, 1),
  ('AED', 'AED', 0.01320000, 1, 1)
ON DUPLICATE KEY UPDATE updated_at = CURRENT_TIMESTAMP;

CREATE TABLE IF NOT EXISTS product_translations (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  product_id VARCHAR(64) NOT NULL,
  language_code VARCHAR(10) NOT NULL,
  title VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  category_label VARCHAR(120) NOT NULL DEFAULT '',
  reviewed_by_admin TINYINT(1) NOT NULL DEFAULT 0,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_pt (product_id, language_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS subscription_plans (
  id VARCHAR(64) PRIMARY KEY,
  product_id VARCHAR(64) NULL,
  name VARCHAR(160) NOT NULL,
  billing_interval ENUM('weekly','monthly','yearly') NOT NULL,
  price_pkr DECIMAL(12,2) NOT NULL,
  discount_percent DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS customer_subscriptions (
  id VARCHAR(64) PRIMARY KEY,
  plan_id VARCHAR(64) NOT NULL,
  user_id VARCHAR(64) NULL,
  customer_email VARCHAR(190) NOT NULL,
  status ENUM('active','paused','past_due','cancelled') NOT NULL DEFAULT 'active',
  next_billing_at TIMESTAMP NOT NULL,
  retry_count INT UNSIGNED NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_cs_plan FOREIGN KEY (plan_id) REFERENCES subscription_plans(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS membership_plans (
  id VARCHAR(64) PRIMARY KEY,
  tier ENUM('Free','Basic','Premium','VIP') NOT NULL UNIQUE,
  price_monthly_pkr DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  discount_percent DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  free_shipping TINYINT(1) NOT NULL DEFAULT 0,
  exclusive_access TINYINT(1) NOT NULL DEFAULT 0,
  benefits_json JSON NOT NULL,
  active TINYINT(1) NOT NULL DEFAULT 1,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS customer_memberships (
  id VARCHAR(64) PRIMARY KEY,
  plan_id VARCHAR(64) NOT NULL,
  user_id VARCHAR(64) NULL,
  customer_email VARCHAR(190) NOT NULL UNIQUE,
  status ENUM('active','expired','cancelled') NOT NULL DEFAULT 'active',
  started_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMP NOT NULL,
  auto_renew TINYINT(1) NOT NULL DEFAULT 1,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_cm_plan FOREIGN KEY (plan_id) REFERENCES membership_plans(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS inventory_movements (
  id VARCHAR(64) PRIMARY KEY,
  product_id VARCHAR(64) NOT NULL,
  vendor_id VARCHAR(64) NULL,
  order_code VARCHAR(64) NULL,
  previous_stock INT NOT NULL,
  delta INT NOT NULL,
  new_stock INT UNSIGNED NOT NULL,
  reason ENUM('order_confirmed','order_cancelled','manual_adjust','bulk_adjust','restock','return_restock') NOT NULL,
  actor_email VARCHAR(190) NOT NULL DEFAULT 'system',
  note VARCHAR(400) NOT NULL DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_im_product (product_id, created_at DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS product_personalization_fields (
  id VARCHAR(64) PRIMARY KEY,
  product_id VARCHAR(64) NOT NULL,
  label VARCHAR(140) NOT NULL,
  field_type ENUM('text','textarea','color','size','select','image') NOT NULL,
  required TINYINT(1) NOT NULL DEFAULT 0,
  max_length INT UNSIGNED NOT NULL DEFAULT 60,
  extra_charge_pkr DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  options_json JSON NOT NULL,
  enabled TINYINT(1) NOT NULL DEFAULT 1,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_ppf_product (product_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS order_item_personalizations (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_code VARCHAR(64) NOT NULL,
  product_id VARCHAR(64) NOT NULL,
  field_values_json JSON NOT NULL,
  uploaded_image_url TEXT NULL,
  total_surcharge_pkr DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_oip_order (order_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
