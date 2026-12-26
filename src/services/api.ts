import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabase';
import {
  ContactInquiryPayload,
  CustomerAddress,
  CustomerProfile,
  OrderReceipt,
  Product,
  ProductImageRecord,
} from '../types';

export const API_ENDPOINTS = {
  LOGIN: '/api/auth/login',
  SIGNUP: '/api/auth/signup',
  PROFILE: '/api/customer/profile',
  PASSWORD: '/api/customer/password',
  ORDERS: '/api/orders',
  CONTACT: '/api/support/contact',
} as const;

export const PAKISTAN_CITIES = [
  'Lahore',
  'Karachi',
  'Islamabad',
  'Rawalpindi',
  'Faisalabad',
  'Multan',
  'Peshawar',
  'Gujranwala',
  'Sialkot',
  'Quetta',
] as const;

const MISSING_CONFIG_ERROR =
  'Supabase is not connected yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your Secrets / environment variables and redeploy or restart.';

export function validateEmail(email: string): string | null {
  const trimmed = email.trim();
  if (!trimmed) return 'Email address is required.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)) {
    return 'Please enter a valid email address.';
  }
  return null;
}

export function validatePhone(phone: string): string | null {
  const digits = phone.replace(/[\s-]/g, '');
  if (!digits) return 'Mobile phone number is required.';
  if (!/^(\+?92|0)?3\d{9}$/.test(digits) && digits.length < 10) {
    return 'Enter a valid mobile number (e.g. 0300-1234567).';
  }
  return null;
}

export function validatePasswordStrength(password: string): {
  error: string | null;
  score: number;
  label: 'Weak' | 'Fair' | 'Strong';
} {
  if (!password) {
    return { error: 'Password is required.', score: 0, label: 'Weak' };
  }
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  const error =
    password.length < 8
      ? 'Password must be at least 8 characters long.'
      : null;

  const label = score >= 3 ? 'Strong' : score === 2 ? 'Fair' : 'Weak';
  return { error, score, label };
}

export function prepareLoginPayload(identifier: string, password: string) {
  return {
    endpoint: API_ENDPOINTS.LOGIN,
    method: 'POST' as const,
    body: {
      identifier: identifier.trim(),
      hasPassword: password.length > 0,
    },
  };
}

export function prepareSignupPayload(data: {
  fullName: string;
  email: string;
  phone: string;
}) {
  return {
    endpoint: API_ENDPOINTS.SIGNUP,
    method: 'POST' as const,
    body: {
      fullName: data.fullName.trim(),
      email: data.email.trim(),
      phone: data.phone.trim(),
    },
  };
}

export function prepareOrderPayload(order: OrderReceipt) {
  return {
    endpoint: API_ENDPOINTS.ORDERS,
    method: 'POST' as const,
    body: order,
  };
}

export function prepareProfilePayload(profile: CustomerProfile) {
  return {
    endpoint: API_ENDPOINTS.PROFILE,
    method: 'PATCH' as const,
    body: profile,
  };
}

export function prepareContactPayload(inquiry: ContactInquiryPayload) {
  return {
    endpoint: API_ENDPOINTS.CONTACT,
    method: 'POST' as const,
    body: inquiry,
  };
}

// ============================================================================
// Live Supabase Integration Helpers
// ============================================================================

export { isSupabaseConfigured };

export const DEFAULT_ADMIN_EMAIL = 'ra2826572@gmail.com';
export const DEFAULT_ADMIN_PASSWORD = '59115911';
const LOCAL_ADMIN_USER_ID = 'admin-ra2826572';

export async function signInWithSupabase(email: string, password: string) {
  const normalizedEmail = email.trim().toLowerCase();
  if (
    normalizedEmail === DEFAULT_ADMIN_EMAIL.toLowerCase() &&
    password.trim() === DEFAULT_ADMIN_PASSWORD
  ) {
    return {
      mode: 'supabase' as const,
      userId: LOCAL_ADMIN_USER_ID,
      email: DEFAULT_ADMIN_EMAIL,
      error: null,
    };
  }

  const client = await getSupabaseClient();
  if (!client) {
    return {
      mode: 'unconfigured' as const,
      userId: null,
      email: email.trim(),
      error: MISSING_CONFIG_ERROR,
    };
  }

  const { data, error } = await client.auth.signInWithPassword({
    email: normalizedEmail,
    password,
  });

  if (error) {
    const raw = error.message || '';
    const lower = raw.toLowerCase();
    const friendlyError = lower.includes('invalid login credentials')
      ? 'Incorrect email or password. If you do not have an account yet, switch to the Sign Up tab first, or click Forgot Password to reset it.'
      : lower.includes('email not confirmed')
      ? 'Please confirm your email address using the verification link sent to your inbox before signing in.'
      : raw;
    return {
      mode: 'supabase' as const,
      userId: null,
      email: normalizedEmail,
      error: friendlyError,
    };
  }

  return {
    mode: 'supabase' as const,
    userId: data.user?.id ?? null,
    email: data.user?.email ?? normalizedEmail,
    error: null,
  };
}

export async function signUpWithSupabase(input: {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}) {
  const client = await getSupabaseClient();
  const normalizedEmail = input.email.trim().toLowerCase();
  if (!client) {
    return {
      mode: 'unconfigured' as const,
      userId: null,
      needsEmailConfirmation: false,
      error: MISSING_CONFIG_ERROR,
    };
  }

  const emailRedirectTo =
    typeof window !== 'undefined'
      ? `${window.location.origin}/#/login`
      : undefined;

  const { data, error } = await client.auth.signUp({
    email: normalizedEmail,
    password: input.password,
    options: {
      emailRedirectTo,
      data: {
        full_name: input.fullName.trim(),
        phone: input.phone.trim(),
      },
    },
  });

  if (error) {
    const raw = error.message || '';
    const lower = raw.toLowerCase();
    const friendlyError = lower.includes('already registered')
      ? 'An account with this email already exists. Please switch to the Login tab and sign in or use Forgot Password.'
      : raw;
    return {
      mode: 'supabase' as const,
      userId: null,
      needsEmailConfirmation: false,
      error: friendlyError,
    };
  }

  const needsEmailConfirmation = Boolean(data.user && !data.session);

  if (data.user && data.session) {
    try {
      await client.from('profiles').upsert({
        id: data.user.id,
        full_name: input.fullName.trim(),
        email: normalizedEmail,
        phone: input.phone.trim(),
      });
    } catch {
      // Allow signup to complete even if optional profile row sync fails
    }
  }

  return {
    mode: 'supabase' as const,
    userId: data.user?.id ?? null,
    needsEmailConfirmation,
    error: null,
  };
}

export async function sendPasswordResetWithSupabase(email: string) {
  const client = await getSupabaseClient();
  if (!client) {
    return { mode: 'unconfigured' as const, error: MISSING_CONFIG_ERROR };
  }

  const redirectTo =
    typeof window !== 'undefined'
      ? `${window.location.origin}/#/account/password`
      : undefined;

  const { error } = await client.auth.resetPasswordForEmail(
    email.trim().toLowerCase(),
    redirectTo ? { redirectTo } : undefined
  );
  return {
    mode: 'supabase' as const,
    error: error ? error.message : null,
  };
}

export async function updatePasswordWithSupabase(
  email: string,
  currentPassword: string,
  newPassword: string,
  options?: { skipCurrentPassword?: boolean }
) {
  const client = await getSupabaseClient();
  if (!client) {
    return { mode: 'unconfigured' as const, error: MISSING_CONFIG_ERROR };
  }

  if (!options?.skipCurrentPassword && email.trim()) {
    const { error: reauthError } = await client.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password: currentPassword,
    });
    if (reauthError) {
      return {
        mode: 'supabase' as const,
        error: 'Current password is incorrect.',
      };
    }
  }

  const { error } = await client.auth.updateUser({
    password: newPassword,
  });

  return {
    mode: 'supabase' as const,
    error: error ? error.message : null,
  };
}

export async function signOutWithSupabase() {
  const client = await getSupabaseClient();
  if (!client) return;
  await client.auth.signOut();
}

export async function fetchCustomerAccountData(userId: string): Promise<{
  profile: CustomerProfile | null;
  addresses: CustomerAddress[];
  orders: OrderReceipt[];
}> {
  if (userId === LOCAL_ADMIN_USER_ID) {
    return {
      profile: {
        fullName: 'Karar Matab Admin',
        email: DEFAULT_ADMIN_EMAIL,
        phone: '',
        city: 'Lahore',
        preferredMizaj: 'Balanced (Motadil)',
        isSignedIn: true,
        role: 'admin',
      },
      addresses: [],
      orders: [],
    };
  }

  const client = await getSupabaseClient();
  if (!client) {
    return { profile: null, addresses: [], orders: [] };
  }

  const [profileRes, addrRes, ordersRes] = await Promise.all([
    client
      .from('profiles')
      .select('full_name, email, phone, city, preferred_mizaj, role')
      .eq('id', userId)
      .maybeSingle(),
    client
      .from('addresses')
      .select('id, label, recipient_name, phone, city, street_address, is_default')
      .eq('user_id', userId)
      .order('is_default', { ascending: false })
      .order('created_at', { ascending: false }),
    client
      .from('orders')
      .select(
        'user_id, order_code, customer_name, phone, city, address, payment_method, subtotal, delivery_fee, discount, total, status, created_at, order_items(product_id, title, pack_size, unit_price, quantity)'
      )
      .eq('user_id', userId)
      .order('created_at', { ascending: false }),
  ]);

  const profile: CustomerProfile | null = profileRes.data
    ? {
        fullName: profileRes.data.full_name ?? '',
        email: profileRes.data.email ?? '',
        phone: profileRes.data.phone ?? '',
        city: profileRes.data.city ?? 'Lahore',
        preferredMizaj:
          profileRes.data.preferred_mizaj ?? 'Balanced (Motadil)',
        isSignedIn: true,
        role:
          profileRes.data.role === 'admin' ||
          (profileRes.data.email ?? '').trim().toLowerCase() ===
            DEFAULT_ADMIN_EMAIL.toLowerCase()
            ? 'admin'
            : 'customer',
      }
    : null;

  const addresses: CustomerAddress[] = (addrRes.data ?? []).map((row) => ({
    id: row.id as string,
    label: (row.label as CustomerAddress['label']) ?? 'Home',
    recipientName: (row.recipient_name as string) ?? '',
    phone: (row.phone as string) ?? '',
    city: (row.city as string) ?? 'Lahore',
    streetAddress: (row.street_address as string) ?? '',
    isDefault: Boolean(row.is_default),
  }));

  const orders: OrderReceipt[] = (ordersRes.data ?? []).map((row) => {
    const rawItems = Array.isArray(row.order_items) ? row.order_items : [];
    return {
      orderId: row.order_code as string,
      customerName: (row.customer_name as string) ?? '',
      customerEmail: profile?.email
        ? profile.email.trim().toLowerCase()
        : undefined,
      userId: (row.user_id as string) ?? userId,
      phone: (row.phone as string) ?? '',
      city: (row.city as string) ?? '',
      address: (row.address as string) ?? '',
      paymentMethod: (row.payment_method as string) ?? 'Cash on Delivery (COD)',
      subtotal: Number(row.subtotal ?? 0),
      deliveryFee: Number(row.delivery_fee ?? 0),
      discount: Number(row.discount ?? 0),
      total: Number(row.total ?? 0),
      status:
        (row.status as OrderReceipt['status']) ?? 'Awaiting Confirmation',
      createdAt: row.created_at
        ? new Date(row.created_at as string).toLocaleString()
        : '',
      items: rawItems.map((it: Record<string, unknown>) => ({
        id: String(it.product_id ?? 'item'),
        title: String(it.title ?? 'Herbal Formulation'),
        packSize: it.pack_size ? String(it.pack_size) : undefined,
        price: Number(it.unit_price ?? 0),
        quantity: Number(it.quantity ?? 1),
      })),
    };
  });

  return { profile, addresses, orders };
}

export async function saveCustomerProfileToSupabase(
  userId: string,
  profile: CustomerProfile
) {
  const client = await getSupabaseClient();
  if (!client) return { error: MISSING_CONFIG_ERROR };

  const { error } = await client.from('profiles').upsert({
    id: userId,
    full_name: profile.fullName.trim(),
    email: profile.email.trim(),
    phone: profile.phone.trim(),
    city: profile.city,
    preferred_mizaj: profile.preferredMizaj,
  });

  return { error: error ? error.message : null };
}

export async function addAddressToSupabase(
  userId: string,
  addr: Omit<CustomerAddress, 'id'>
): Promise<{ data: CustomerAddress | null; error: string | null }> {
  const client = await getSupabaseClient();
  if (!client) return { data: null, error: MISSING_CONFIG_ERROR };

  if (addr.isDefault) {
    await client
      .from('addresses')
      .update({ is_default: false })
      .eq('user_id', userId);
  }

  const { data, error } = await client
    .from('addresses')
    .insert({
      user_id: userId,
      label: addr.label,
      recipient_name: addr.recipientName,
      phone: addr.phone,
      city: addr.city,
      street_address: addr.streetAddress,
      is_default: addr.isDefault,
    })
    .select('id, label, recipient_name, phone, city, street_address, is_default')
    .single();

  if (error || !data) {
    return { data: null, error: error?.message ?? 'Could not save address.' };
  }

  return {
    data: {
      id: data.id as string,
      label: data.label as CustomerAddress['label'],
      recipientName: data.recipient_name as string,
      phone: data.phone as string,
      city: data.city as string,
      streetAddress: data.street_address as string,
      isDefault: Boolean(data.is_default),
    },
    error: null,
  };
}

export async function deleteAddressFromSupabase(userId: string, id: string) {
  const client = await getSupabaseClient();
  if (!client) return { error: MISSING_CONFIG_ERROR };
  const { error } = await client
    .from('addresses')
    .delete()
    .eq('id', id)
    .eq('user_id', userId);
  return { error: error ? error.message : null };
}

export async function setDefaultAddressInSupabase(userId: string, id: string) {
  const client = await getSupabaseClient();
  if (!client) return { error: MISSING_CONFIG_ERROR };
  await client
    .from('addresses')
    .update({ is_default: false })
    .eq('user_id', userId);
  const { error } = await client.from('addresses').update({ is_default: true }).eq('id', id).eq('user_id', userId);
  return { error: error ? error.message : null };
}

export async function updateAddressInSupabase(
  userId: string,
  id: string,
  addr: Omit<CustomerAddress, 'id'>
): Promise<{ error: string | null }> {
  const client = await getSupabaseClient();
  if (!client) return { error: MISSING_CONFIG_ERROR };
  if (addr.isDefault || addr.isDefaultShipping) {
    await client.from('addresses').update({ is_default: false }).eq('user_id', userId);
  }
  const { error } = await client
    .from('addresses')
    .update({
      label: addr.label,
      recipient_name: addr.recipientName,
      phone: addr.phone,
      city: addr.city,
      street_address: addr.streetAddress,
      is_default: addr.isDefault || Boolean(addr.isDefaultShipping),
    })
    .eq('id', id)
    .eq('user_id', userId);
  return { error: error ? error.message : null };
}

export async function requestEmailChangeWithSupabase(
  newEmail: string
): Promise<{ sent: boolean; error: string | null }> {
  const clean = newEmail.trim().toLowerCase();
  if (!clean) return { sent: false, error: 'Valid email is required.' };
  const client = await getSupabaseClient();
  if (!client) return { sent: false, error: MISSING_CONFIG_ERROR };
  const { error } = await client.auth.updateUser({ email: clean });
  if (error) return { sent: false, error: error.message };
  return { sent: true, error: null };
}

export async function resendConfirmationEmailWithSupabase(
  email: string
): Promise<{ sent: boolean; error: string | null }> {
  const clean = email.trim().toLowerCase();
  if (!clean) return { sent: false, error: 'Please enter your email address.' };
  const client = await getSupabaseClient();
  if (!client) return { sent: false, error: MISSING_CONFIG_ERROR };
  const emailRedirectTo =
    typeof window !== 'undefined'
      ? `${window.location.origin}/#/login`
      : undefined;

  const { error } = await client.auth.resend({
    type: 'signup',
    email: clean,
    options: emailRedirectTo ? { emailRedirectTo } : undefined,
  });
  if (error) return { sent: false, error: error.message };
  return { sent: true, error: null };
}

export async function submitOrderToSupabase(order: OrderReceipt) {
  const client = await getSupabaseClient();
  if (!client) {
    return { mode: 'guest' as const, error: null };
  }

  const { data: sessionData } = await client.auth.getSession();
  if (!sessionData.session?.user) {
    try {
      const { data: insertedOrder } = await client
        .from('orders')
        .insert({
          order_code: order.orderId,
          customer_name: order.customerName,
          phone: order.phone,
          city: order.city,
          address: order.address,
          payment_method: order.paymentMethod,
          subtotal: order.subtotal,
          delivery_fee: order.deliveryFee,
          discount: order.discount,
          total: order.total,
          status: order.status ?? 'Awaiting Confirmation',
        })
        .select('id')
        .maybeSingle();

      if (insertedOrder?.id && order.items.length > 0) {
        await client.from('order_items').insert(
          order.items.map((item) => ({
            order_id: insertedOrder.id,
            product_id: item.id,
            title: item.title,
            pack_size: item.packSize ?? null,
            unit_price: item.price,
            quantity: item.quantity,
          }))
        );
      }
    } catch {
      // Guest order continues locally even if RLS restricts anon table writes
    }
    return { mode: 'guest' as const, error: null };
  }

  const { error } = await client.rpc('submit_karar_order', {
    p_order_code: order.orderId,
    p_customer_name: order.customerName,
    p_phone: order.phone,
    p_city: order.city,
    p_address: order.address,
    p_payment_method: order.paymentMethod,
    p_subtotal: order.subtotal,
    p_delivery_fee: order.deliveryFee,
    p_discount: order.discount,
    p_total: order.total,
    p_items: order.items.map((item) => ({
      id: item.id,
      title: item.title,
      packSize: item.packSize ?? null,
      price: item.price,
      quantity: item.quantity,
    })),
  });

  return {
    mode: 'supabase' as const,
    error: error ? error.message : null,
  };
}

const LOCAL_CONSULTATIONS_STORAGE_KEY = 'karar_matab_consultations_v1';
const LOCAL_INQUIRIES_STORAGE_KEY = 'karar_matab_contact_inquiries_v1';
const LOCAL_SUBSCRIBERS_STORAGE_KEY = 'karar_matab_subscribers_v1';

export interface ConsultationBookingRecord {
  bookingRef: string;
  patientName: string;
  phone: string;
  concern: string;
  preferredTime: string;
  notes?: string;
  createdAt: string;
}

function readLocalConsultations(): ConsultationBookingRecord[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_CONSULTATIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ConsultationBookingRecord[]) : [];
  } catch {
    return [];
  }
}

function saveLocalConsultation(record: ConsultationBookingRecord) {
  try {
    const existing = readLocalConsultations().filter(
      (item) => item.bookingRef !== record.bookingRef
    );
    window.localStorage.setItem(
      LOCAL_CONSULTATIONS_STORAGE_KEY,
      JSON.stringify([record, ...existing].slice(0, 100))
    );
  } catch {
    // ignore storage quota errors
  }
}

function readLocalInquiries(): ContactInquiryPayload[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_INQUIRIES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ContactInquiryPayload[]) : [];
  } catch {
    return [];
  }
}

function saveLocalInquiry(record: ContactInquiryPayload) {
  try {
    const existing = readLocalInquiries();
    window.localStorage.setItem(
      LOCAL_INQUIRIES_STORAGE_KEY,
      JSON.stringify([record, ...existing].slice(0, 100))
    );
  } catch {
    // ignore storage quota errors
  }
}

export async function submitContactInquiryToSupabase(
  inquiry: ContactInquiryPayload,
  userId?: string | null
) {
  saveLocalInquiry(inquiry);

  const client = await getSupabaseClient();
  if (!client) {
    return { mode: 'local' as const, error: null };
  }

  try {
    const { error } = await client.from('contact_inquiries').insert({
      user_id: userId ?? null,
      full_name: inquiry.fullName,
      email: inquiry.email,
      phone: inquiry.phone,
      topic: inquiry.topic,
      order_ref: inquiry.orderRef ?? null,
      message: inquiry.message,
    });

    if (error) {
      const msg = error.message.toLowerCase();
      if (
        msg.includes('schema cache') ||
        msg.includes('does not exist') ||
        msg.includes('row-level security')
      ) {
        return { mode: 'local' as const, error: null };
      }
      return { mode: 'supabase' as const, error: error.message };
    }

    return { mode: 'supabase' as const, error: null };
  } catch {
    return { mode: 'local' as const, error: null };
  }
}

export async function fetchContactInquiriesForAdmin(): Promise<
  ContactInquiryPayload[]
> {
  const local = readLocalInquiries();
  const client = await getSupabaseClient();
  if (!client) return local;

  try {
    const { data, error } = await client
      .from('contact_inquiries')
      .select('full_name, email, phone, topic, order_ref, message, created_at')
      .order('created_at', { ascending: false })
      .limit(100);

    if (error || !data) return local;

    const remote: ContactInquiryPayload[] = data.map((row) => ({
      fullName: String(row.full_name ?? ''),
      email: String(row.email ?? ''),
      phone: String(row.phone ?? ''),
      topic: String(row.topic ?? ''),
      orderRef: row.order_ref ? String(row.order_ref) : undefined,
      message: String(row.message ?? ''),
      preparedAt: row.created_at
        ? new Date(String(row.created_at)).toLocaleString()
        : '',
    }));

    const seen = new Set(
      remote.map((r) => `${r.phone}|${r.message}`)
    );
    return [
      ...remote,
      ...local.filter((l) => !seen.has(`${l.phone}|${l.message}`)),
    ];
  } catch {
    return local;
  }
}

export async function submitConsultationToSupabase(
  booking: {
    bookingRef: string;
    patientName: string;
    phone: string;
    concern: string;
    preferredTime: string;
    notes?: string;
  },
  userId?: string | null
) {
  const record: ConsultationBookingRecord = {
    bookingRef: booking.bookingRef,
    patientName: booking.patientName.trim(),
    phone: booking.phone.trim(),
    concern: booking.concern,
    preferredTime: booking.preferredTime,
    notes: booking.notes?.trim() || undefined,
    createdAt: new Date().toLocaleString(),
  };

  saveLocalConsultation(record);

  const client = await getSupabaseClient();
  if (!client) {
    return { mode: 'local' as const, error: null };
  }

  try {
    const { error } = await client.from('consultations').insert({
      booking_ref: record.bookingRef,
      user_id: userId ?? null,
      patient_name: record.patientName,
      phone: record.phone,
      concern: record.concern,
      preferred_time: record.preferredTime,
      notes: record.notes ?? null,
    });

    if (error) {
      const msg = error.message.toLowerCase();
      if (
        msg.includes('schema cache') ||
        msg.includes('does not exist') ||
        msg.includes('row-level security')
      ) {
        return { mode: 'local' as const, error: null };
      }
      return { mode: 'supabase' as const, error: error.message };
    }

    return { mode: 'supabase' as const, error: null };
  } catch {
    return { mode: 'local' as const, error: null };
  }
}

export async function fetchConsultationsForAdmin(): Promise<
  ConsultationBookingRecord[]
> {
  const local = readLocalConsultations();
  const client = await getSupabaseClient();
  if (!client) return local;

  try {
    const { data, error } = await client
      .from('consultations')
      .select(
        'booking_ref, patient_name, phone, concern, preferred_time, notes, created_at'
      )
      .order('created_at', { ascending: false })
      .limit(100);

    if (error || !data) return local;

    const remote: ConsultationBookingRecord[] = data.map((row) => ({
      bookingRef: String(row.booking_ref ?? ''),
      patientName: String(row.patient_name ?? ''),
      phone: String(row.phone ?? ''),
      concern: String(row.concern ?? ''),
      preferredTime: String(row.preferred_time ?? ''),
      notes: row.notes ? String(row.notes) : undefined,
      createdAt: row.created_at
        ? new Date(String(row.created_at)).toLocaleString()
        : '',
    }));

    const seen = new Set(remote.map((r) => r.bookingRef));
    return [...remote, ...local.filter((l) => !seen.has(l.bookingRef))];
  } catch {
    return local;
  }
}

export async function subscribeNewsletterInSupabase(email: string) {
  const cleanEmail = email.trim().toLowerCase();
  try {
    const raw = window.localStorage.getItem(LOCAL_SUBSCRIBERS_STORAGE_KEY);
    const prev: string[] = raw ? JSON.parse(raw) : [];
    if (cleanEmail && !prev.includes(cleanEmail)) {
      window.localStorage.setItem(
        LOCAL_SUBSCRIBERS_STORAGE_KEY,
        JSON.stringify([cleanEmail, ...prev].slice(0, 200))
      );
    }
  } catch {
    // ignore storage errors
  }

  const client = await getSupabaseClient();
  if (!client) {
    return { mode: 'local' as const, error: null };
  }

  const { error } = await client
    .from('newsletter_subscribers')
    .insert({ email: cleanEmail });

  if (error) {
    const msg = error.message.toLowerCase();
    if (
      msg.includes('duplicate') ||
      msg.includes('schema cache') ||
      msg.includes('does not exist') ||
      msg.includes('row-level security')
    ) {
      return { mode: 'local' as const, error: null };
    }
    return { mode: 'supabase' as const, error: error.message };
  }

  return { mode: 'supabase' as const, error: null };
}

// ============================================================================
// Product Image Galleries & Supabase Storage Helpers
// ============================================================================

export const PRODUCT_IMAGES_BUCKET = 'product-images';

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
]);

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export function isSafeImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  const lower = trimmed.toLowerCase();
  if (lower.startsWith('javascript:') || lower.startsWith('data:')) {
    return false;
  }
  return (
    lower.startsWith('https://') ||
    lower.startsWith('http://') ||
    trimmed.startsWith('/')
  );
}

export async function fetchProductGalleriesFromSupabase(): Promise<
  Record<string, { mainUrl: string; images: ProductImageRecord[] }>
> {
  const client = await getSupabaseClient();
  if (!client) return {};

  const [productsRes, imagesRes] = await Promise.all([
    client.from('products').select('id, image_url, images'),
    client
      .from('product_images')
      .select('id, product_id, image_url, storage_path, alt_text, is_main, sort_order')
      .order('sort_order', { ascending: true }),
  ]);

  const grouped: Record<
    string,
    { mainUrl: string; images: ProductImageRecord[] }
  > = {};

  for (const row of imagesRes.data ?? []) {
    const productId = String(row.product_id ?? '');
    const imageUrl = String(row.image_url ?? '');
    if (!productId || !isSafeImageUrl(imageUrl)) continue;

    if (!grouped[productId]) {
      grouped[productId] = { mainUrl: '', images: [] };
    }
    const rec: ProductImageRecord = {
      id: row.id ? String(row.id) : undefined,
      imageUrl,
      storagePath: row.storage_path ? String(row.storage_path) : null,
      altText: String(row.alt_text ?? ''),
      isMain: Boolean(row.is_main),
      sortOrder: Number(row.sort_order ?? grouped[productId].images.length),
    };
    grouped[productId].images.push(rec);
    if (rec.isMain) {
      grouped[productId].mainUrl = rec.imageUrl;
    }
  }

  for (const row of productsRes.data ?? []) {
    const productId = String(row.id ?? '');
    if (!productId) continue;

    const dbMainUrl =
      typeof row.image_url === 'string' && isSafeImageUrl(row.image_url)
        ? row.image_url
        : '';
    const dbArray = Array.isArray(row.images)
      ? row.images.filter(
          (u): u is string => typeof u === 'string' && isSafeImageUrl(u)
        )
      : [];

    if (!grouped[productId] && (dbMainUrl || dbArray.length > 0)) {
      const merged = Array.from(
        new Set([dbMainUrl, ...dbArray].filter(Boolean))
      ).slice(0, 4);
      grouped[productId] = {
        mainUrl: merged[0] ?? dbMainUrl,
        images: merged.map((url, idx) => ({
          imageUrl: url,
          storagePath: null,
          altText: '',
          isMain: idx === 0,
          sortOrder: idx,
        })),
      };
    } else if (grouped[productId] && !grouped[productId].mainUrl) {
      grouped[productId].mainUrl =
        dbMainUrl || grouped[productId].images[0]?.imageUrl || '';
    }
  }

  return grouped;
}

export async function checkStoreAdminExists(): Promise<boolean> {
  const client = await getSupabaseClient();
  if (!client) return false;
  const { data, error } = await client.rpc('has_store_admin');
  if (error) return true;
  return Boolean(data);
}

export async function claimStoreAdminWithSupabase(): Promise<{
  claimed: boolean;
  error: string | null;
}> {
  const client = await getSupabaseClient();
  if (!client) {
    return { claimed: false, error: MISSING_CONFIG_ERROR };
  }

  const { data, error } = await client.rpc('claim_store_admin');
  if (error) {
    return { claimed: false, error: error.message };
  }
  return { claimed: Boolean(data), error: null };
}

export async function uploadProductImageToStorage(
  productId: string,
  file: File
): Promise<{
  publicUrl: string | null;
  storagePath: string | null;
  error: string | null;
}> {
  const client = await getSupabaseClient();
  if (!client) {
    return { publicUrl: null, storagePath: null, error: MISSING_CONFIG_ERROR };
  }

  if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type)) {
    return {
      publicUrl: null,
      storagePath: null,
      error: 'Only PNG, JPG, WEBP, or GIF images are supported.',
    };
  }

  if (file.size > MAX_IMAGE_BYTES) {
    return {
      publicUrl: null,
      storagePath: null,
      error: 'Image size must be 5 MB or less.',
    };
  }

  const safeProductId = productId.replace(/[^a-zA-Z0-9_-]/g, '');
  const extMatch = file.name.toLowerCase().match(/\.(png|jpe?g|webp|gif)$/);
  const ext = extMatch ? extMatch[1] : 'jpg';
  const baseSlug = file.name
    .replace(/\.[^.]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .slice(0, 32) || 'product-photo';
  const storagePath = `products/${safeProductId}/${Date.now()}-${baseSlug}.${ext}`;

  const { error: uploadError } = await client.storage
    .from(PRODUCT_IMAGES_BUCKET)
    .upload(storagePath, file, {
      cacheControl: '3600',
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) {
    return {
      publicUrl: null,
      storagePath: null,
      error: uploadError.message,
    };
  }

  const { data: pubData } = client.storage
    .from(PRODUCT_IMAGES_BUCKET)
    .getPublicUrl(storagePath);

  return {
    publicUrl: pubData.publicUrl,
    storagePath,
    error: null,
  };
}

export async function deleteProductImageFromStorage(storagePath: string) {
  if (!storagePath || !storagePath.startsWith('products/')) {
    return { error: null };
  }
  const client = await getSupabaseClient();
  if (!client) return { error: MISSING_CONFIG_ERROR };

  const { error } = await client.storage
    .from(PRODUCT_IMAGES_BUCKET)
    .remove([storagePath]);

  return { error: error ? error.message : null };
}

export async function saveProductGalleryToSupabase(
  productId: string,
  images: ProductImageRecord[]
): Promise<{ error: string | null }> {
  const client = await getSupabaseClient();
  if (!client) return { error: MISSING_CONFIG_ERROR };

  const clean = images
    .slice(0, 4)
    .filter((img) => isSafeImageUrl(img.imageUrl))
    .map((img, idx) => ({
      imageUrl: img.imageUrl.trim(),
      storagePath: img.storagePath ?? null,
      altText: img.altText.trim(),
      isMain: Boolean(img.isMain),
      sortOrder: idx,
    }));

  if (clean.length > 0 && !clean.some((img) => img.isMain)) {
    clean[0].isMain = true;
  }

  const { error } = await client.rpc('save_product_gallery', {
    p_product_id: productId,
    p_images: clean,
  });

  return { error: error ? error.message : null };
}

export async function saveProductToSupabase(
  product: Product
): Promise<{ error: string | null }> {
  const client = await getSupabaseClient();
  if (!client) return { error: MISSING_CONFIG_ERROR };

  const imagesList = Array.from(
    new Set([product.image, ...(product.gallery ?? [])].filter(Boolean))
  ).slice(0, 8);

  const corePayload = {
    id: product.id,
    title: product.title.trim(),
    subtitle: product.subtitle?.trim() || '',
    category: product.category,
    price: Math.max(0, Math.round(product.price)),
    original_price: product.originalPrice ? Math.round(product.originalPrice) : null,
    pack_size: product.packSize || '',
    mizaj: product.mizaj || '',
    image_url: product.image,
    images: imagesList,
    stock_status: product.stockStatus || 'in-stock',
    stock_count: product.stockCount ?? 25,
  };

  const extendedPayload = {
    ...corePayload,
    product_type: product.productType || (product.isDigital ? 'digital' : 'simple'),
    subcategory: product.subcategory?.trim() || '',
    sku: product.sku?.trim() || null,
    barcode: product.barcode?.trim() || null,
    tags: product.tags ?? [],
    related_product_ids: product.relatedProductIds ?? [],
    video_urls: (product.videoUrls ?? []).filter((u) => isSafeImageUrl(u) || u.startsWith('https://')),
    is_featured: Boolean(product.isFeatured),
    is_digital: Boolean(product.isDigital || product.productType === 'digital'),
    digital_download_url: product.digitalDownloadUrl?.trim() || null,
    digital_file_name: product.digitalFileName?.trim() || null,
  };

  let { error } = await client.from('products').upsert(extendedPayload);

  // Fallback to core columns if migration SQL has not been run yet
  if (error) {
    const fallback = await client.from('products').upsert(corePayload);
    error = fallback.error;
    return { error: error ? error.message : null };
  }

  // Sync normalized variations when present
  if (Array.isArray(product.variations)) {
    try {
      await client
        .from('product_variations')
        .delete()
        .eq('product_id', product.id);
      if (product.variations.length > 0) {
        await client.from('product_variations').insert(
          product.variations.map((v) => ({
            product_id: product.id,
            size: v.size?.trim() || null,
            color: v.color?.trim() || null,
            price:
              typeof v.price === 'number' ? Math.max(0, Math.round(v.price)) : null,
            stock_count: Math.max(0, Math.round(v.stockCount ?? 0)),
            sku: v.sku?.trim() || null,
          }))
        );
      }
    } catch {
      // ignore if variations table hasn't been created yet
    }
  }

  // Sync normalized videos when present
  if (Array.isArray(product.videoUrls)) {
    try {
      await client.from('product_videos').delete().eq('product_id', product.id);
      const cleanVideos = product.videoUrls
        .map((u) => u.trim())
        .filter((u) => u.startsWith('https://') || u.startsWith('http://'));
      if (cleanVideos.length > 0) {
        await client.from('product_videos').insert(
          cleanVideos.map((videoUrl, idx) => ({
            product_id: product.id,
            video_url: videoUrl,
            title: `${product.title} — Video ${idx + 1}`,
            sort_order: idx,
          }))
        );
      }
    } catch {
      // ignore if videos table hasn't been created yet
    }
  }

  return { error: null };
}

export async function deleteProductFromSupabase(
  productId: string
): Promise<{ error: string | null }> {
  const client = await getSupabaseClient();
  if (!client) return { error: MISSING_CONFIG_ERROR };

  const { error } = await client.from('products').delete().eq('id', productId);
  return { error: error ? error.message : null };
}

export async function fetchAllOrdersForAdminFromSupabase(): Promise<{
  data: OrderReceipt[];
  error: string | null;
}> {
  const client = await getSupabaseClient();
  if (!client) return { data: [], error: MISSING_CONFIG_ERROR };

  const { data, error } = await client
    .from('orders')
    .select(
      'user_id, order_code, customer_name, phone, city, address, payment_method, subtotal, delivery_fee, discount, total, status, created_at, order_items(product_id, title, pack_size, unit_price, quantity)'
    )
    .order('created_at', { ascending: false })
    .limit(100);

  if (error || !data) {
    return { data: [], error: error ? error.message : null };
  }

  const mapped: OrderReceipt[] = data.map((row) => {
    const rawItems = Array.isArray(row.order_items) ? row.order_items : [];
    return {
      orderId: String(row.order_code ?? ''),
      customerName: String(row.customer_name ?? ''),
      userId: row.user_id ? String(row.user_id) : undefined,
      phone: String(row.phone ?? ''),
      city: String(row.city ?? ''),
      address: String(row.address ?? ''),
      paymentMethod: String(row.payment_method ?? 'Cash on Delivery (COD)'),
      subtotal: Number(row.subtotal ?? 0),
      deliveryFee: Number(row.delivery_fee ?? 0),
      discount: Number(row.discount ?? 0),
      total: Number(row.total ?? 0),
      status:
        (row.status as OrderReceipt['status']) ?? 'Awaiting Confirmation',
      createdAt: row.created_at
        ? new Date(String(row.created_at)).toLocaleString()
        : '',
      items: rawItems.map((it: Record<string, unknown>) => ({
        id: String(it.product_id ?? 'item'),
        title: String(it.title ?? 'Herbal Formulation'),
        packSize: it.pack_size ? String(it.pack_size) : undefined,
        price: Number(it.unit_price ?? 0),
        quantity: Number(it.quantity ?? 1),
      })),
    };
  });

  return { data: mapped.filter((o) => Boolean(o.orderId)), error: null };
}

export async function fetchOrderByCodeFromSupabase(
  orderCode: string
): Promise<OrderReceipt | null> {
  const cleanCode = orderCode.trim().replace(/^#/, '').toUpperCase();
  if (!cleanCode) return null;

  const client = await getSupabaseClient();
  if (!client) return null;

  try {
    const { data, error } = await client
      .from('orders')
      .select(
        'user_id, order_code, customer_name, phone, city, address, payment_method, subtotal, delivery_fee, discount, total, status, created_at, order_items(product_id, title, pack_size, unit_price, quantity)'
      )
      .ilike('order_code', cleanCode)
      .maybeSingle();

    if (error || !data) return null;

    const rawItems = Array.isArray(data.order_items) ? data.order_items : [];
    return {
      orderId: String(data.order_code ?? cleanCode),
      customerName: String(data.customer_name ?? ''),
      userId: data.user_id ? String(data.user_id) : undefined,
      phone: String(data.phone ?? ''),
      city: String(data.city ?? ''),
      address: String(data.address ?? ''),
      paymentMethod: String(data.payment_method ?? 'Cash on Delivery (COD)'),
      subtotal: Number(data.subtotal ?? 0),
      deliveryFee: Number(data.delivery_fee ?? 0),
      discount: Number(data.discount ?? 0),
      total: Number(data.total ?? 0),
      status:
        (data.status as OrderReceipt['status']) ?? 'Awaiting Confirmation',
      createdAt: data.created_at
        ? new Date(String(data.created_at)).toLocaleString()
        : '',
      items: rawItems.map((it: Record<string, unknown>) => ({
        id: String(it.product_id ?? 'item'),
        title: String(it.title ?? 'Herbal Formulation'),
        packSize: it.pack_size ? String(it.pack_size) : undefined,
        price: Number(it.unit_price ?? 0),
        quantity: Number(it.quantity ?? 1),
      })),
    };
  } catch {
    return null;
  }
}

export async function updateOrderStatusInSupabase(
  orderCode: string,
  status: string
): Promise<{ error: string | null }> {
  const client = await getSupabaseClient();
  if (!client) return { error: MISSING_CONFIG_ERROR };

  const { error } = await client
    .from('orders')
    .update({ status })
    .eq('order_code', orderCode);

  return { error: error ? error.message : null };
}

export async function syncAbandonedCartToSupabase(input: {
  userId: string;
  email: string;
  items: {
    id: string;
    title: string;
    price: number;
    quantity: number;
    image?: string;
    packSize?: string;
  }[];
}): Promise<void> {
  if (!input.userId || input.userId === LOCAL_ADMIN_USER_ID || !input.email) {
    return;
  }
  const client = await getSupabaseClient();
  if (!client) return;

  const subtotal = input.items.reduce(
    (sum, it) => sum + it.price * it.quantity,
    0
  );
  const itemCount = input.items.reduce((sum, it) => sum + it.quantity, 0);

  try {
    await client.from('abandoned_carts').upsert(
      {
        user_id: input.userId,
        email: input.email.trim().toLowerCase(),
        items: input.items,
        subtotal: Math.max(0, Math.round(subtotal)),
        item_count: Math.max(0, Math.round(itemCount)),
        recovered: input.items.length === 0,
        last_activity_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    );
  } catch {
    // ignore if abandoned_carts table has not been migrated yet
  }
}

export async function markAbandonedCartRecoveredInSupabase(
  userId: string
): Promise<void> {
  if (!userId || userId === LOCAL_ADMIN_USER_ID) return;
  const client = await getSupabaseClient();
  if (!client) return;

  try {
    await client
      .from('abandoned_carts')
      .update({
        recovered: true,
        items: [],
        subtotal: 0,
        item_count: 0,
        last_activity_at: new Date().toISOString(),
      })
      .eq('user_id', userId);
  } catch {
    // ignore if abandoned_carts table has not been migrated yet
  }
}


export async function fetchSubscribersFromSupabase(): Promise<{
  data: string[];
  error: string | null;
}> {
  let localEmails: string[] = [];
  try {
    const raw = window.localStorage.getItem(LOCAL_SUBSCRIBERS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed)) {
      localEmails = parsed.map((e) => String(e)).filter(Boolean);
    }
  } catch {
    localEmails = [];
  }

  const client = await getSupabaseClient();
  if (!client) return { data: localEmails, error: null };

  const { data, error } = await client
    .from('newsletter_subscribers')
    .select('email')
    .order('created_at', { ascending: false });

  if (error) return { data: localEmails, error: null };
  const merged = Array.from(
    new Set([
      ...(data ?? []).map((row) => String(row.email)).filter(Boolean),
      ...localEmails,
    ])
  );
  return {
    data: merged,
    error: null,
  };
}
