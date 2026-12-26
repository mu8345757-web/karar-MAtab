import { getSupabaseClient } from '../lib/supabase';
import type {
  AdminActivityLog,
  AdminManagedCustomer,
  AdminSettings,
} from '../types';
import { createDefaultAdminSettings } from './adminAnalytics';

const SETTINGS_KEY = 'karar_admin_settings_v1';
const THRESHOLDS_KEY = 'karar_admin_stock_thresholds_v1';
const CUSTOMERS_KEY = 'karar_admin_managed_customers_v1';
const LOGS_KEY = 'karar_admin_activity_logs_v1';
const DARK_MODE_KEY = 'karar_admin_dark_mode_v1';

export function loadAdminDarkMode(): boolean {
  try {
    return localStorage.getItem(DARK_MODE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveAdminDarkMode(enabled: boolean): void {
  try {
    localStorage.setItem(DARK_MODE_KEY, enabled ? 'true' : 'false');
  } catch {
    // ignore storage quota errors
  }
}

export function loadAdminSettings(): AdminSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AdminSettings>;
      return { ...createDefaultAdminSettings(), ...parsed };
    }
  } catch {
    // ignore
  }
  return createDefaultAdminSettings();
}

export async function saveAdminSettings(
  settings: AdminSettings,
  actorEmail = 'admin'
): Promise<AdminSettings> {
  const next: AdminSettings = {
    ...settings,
    updatedAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  try {
    const client = await getSupabaseClient();
    if (client) {
      await client.from('admin_settings').upsert({
        id: 'default',
        store_name: next.storeName,
        contact_email: next.contactEmail,
        contact_phone: next.contactPhone,
        currency: next.currency,
        default_low_stock_threshold: next.defaultLowStockThreshold,
        tax_rate_percent: next.taxRatePercent,
        enable_dark_mode_default: next.enableDarkModeDefault,
        updated_at: next.updatedAt,
      });
    }
  } catch {
    // graceful offline/table-missing fallback
  }
  await logAdminActivity({
    actorEmail,
    action: 'SETTINGS_UPDATED',
    entityType: 'settings',
    entityId: 'default',
    summary: `Updated store settings (Low-stock threshold: ${next.defaultLowStockThreshold}, Tax: ${next.taxRatePercent}%)`,
  });
  return next;
}

export function loadStockThresholds(): Record<string, number> {
  try {
    const raw = localStorage.getItem(THRESHOLDS_KEY);
    if (raw) return JSON.parse(raw) as Record<string, number>;
  } catch {
    // ignore
  }
  return {};
}

export function saveStockThreshold(productId: string, threshold: number): Record<string, number> {
  const current = loadStockThresholds();
  const next = { ...current, [productId]: Math.max(0, Math.floor(threshold)) };
  try {
    localStorage.setItem(THRESHOLDS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function loadManagedCustomers(): AdminManagedCustomer[] {
  try {
    const raw = localStorage.getItem(CUSTOMERS_KEY);
    if (raw) return JSON.parse(raw) as AdminManagedCustomer[];
  } catch {
    // ignore
  }
  return [];
}

export async function upsertManagedCustomer(
  input: Omit<AdminManagedCustomer, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
  actorEmail = 'admin'
): Promise<AdminManagedCustomer[]> {
  const list = loadManagedCustomers();
  const emailLower = input.email.trim().toLowerCase();
  const now = new Date().toISOString();
  const existingIdx = list.findIndex(
    (c) => (input.id && c.id === input.id) || (emailLower && c.email.trim().toLowerCase() === emailLower)
  );

  let record: AdminManagedCustomer;
  if (existingIdx >= 0) {
    record = {
      ...list[existingIdx],
      fullName: input.fullName.trim(),
      email: input.email.trim(),
      phone: input.phone.trim(),
      city: input.city.trim(),
      address: input.address.trim(),
      accountStatus: input.accountStatus,
      adminNotes: input.adminNotes.trim(),
      updatedAt: now,
    };
    list[existingIdx] = record;
  } else {
    record = {
      id: input.id || `cust-${Date.now()}`,
      fullName: input.fullName.trim(),
      email: input.email.trim(),
      phone: input.phone.trim(),
      city: input.city.trim(),
      address: input.address.trim(),
      accountStatus: input.accountStatus,
      adminNotes: input.adminNotes.trim(),
      createdAt: now,
      updatedAt: now,
    };
    list.unshift(record);
  }

  try {
    localStorage.setItem(CUSTOMERS_KEY, JSON.stringify(list));
  } catch {
    // ignore
  }

  try {
    const client = await getSupabaseClient();
    if (client && record.email) {
      await client.from('admin_managed_customers').upsert(
        {
          id: record.id,
          full_name: record.fullName,
          email: record.email,
          phone: record.phone,
          city: record.city,
          address: record.address,
          account_status: record.accountStatus,
          admin_notes: record.adminNotes,
          updated_at: now,
        },
        { onConflict: 'email' }
      );
    }
  } catch {
    // graceful fallback
  }

  await logAdminActivity({
    actorEmail,
    action: existingIdx >= 0 ? 'CUSTOMER_UPDATED' : 'CUSTOMER_CREATED',
    entityType: 'customer',
    entityId: record.id,
    summary: `${existingIdx >= 0 ? 'Updated' : 'Added'} customer ${record.fullName} (${record.accountStatus})`,
  });

  return [...list];
}

export function loadAdminLogs(): AdminActivityLog[] {
  try {
    const raw = localStorage.getItem(LOGS_KEY);
    if (raw) return JSON.parse(raw) as AdminActivityLog[];
  } catch {
    // ignore
  }
  return [];
}

export async function logAdminActivity(entry: {
  actorEmail: string;
  action: string;
  entityType: AdminActivityLog['entityType'];
  entityId: string;
  summary: string;
  metadata?: Record<string, unknown>;
}): Promise<AdminActivityLog> {
  const log: AdminActivityLog = {
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    actorEmail: entry.actorEmail || 'admin',
    action: entry.action,
    entityType: entry.entityType,
    entityId: entry.entityId,
    summary: entry.summary,
    metadata: entry.metadata,
    createdAt: new Date().toISOString(),
  };

  try {
    const list = loadAdminLogs();
    const next = [log, ...list].slice(0, 200);
    localStorage.setItem(LOGS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }

  try {
    const client = await getSupabaseClient();
    if (client) {
      await client.from('admin_activity_logs').insert({
        id: log.id,
        actor_email: log.actorEmail,
        action: log.action,
        entity_type: log.entityType,
        entity_id: log.entityId,
        summary: log.summary,
        metadata: log.metadata ?? {},
        created_at: log.createdAt,
      });
    }
  } catch {
    // graceful fallback
  }

  return log;
}
