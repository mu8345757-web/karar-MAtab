import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  ContactInquiryPayload,
  CustomerAddress,
  CustomerProfile,
  OrderReceipt,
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

export async function signInWithSupabase(email: string, password: string) {
  if (!supabase) {
    return {
      mode: 'local' as const,
      userId: null,
      email: email.trim(),
      error: null,
    };
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error) {
    return {
      mode: 'supabase' as const,
      userId: null,
      email: email.trim(),
      error: error.message,
    };
  }

  return {
    mode: 'supabase' as const,
    userId: data.user?.id ?? null,
    email: data.user?.email ?? email.trim(),
    error: null,
  };
}

export async function signUpWithSupabase(input: {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}) {
  if (!supabase) {
    return {
      mode: 'local' as const,
      userId: null,
      needsEmailConfirmation: false,
      error: null,
    };
  }

  const { data, error } = await supabase.auth.signUp({
    email: input.email.trim(),
    password: input.password,
    options: {
      data: {
        full_name: input.fullName.trim(),
        phone: input.phone.trim(),
      },
    },
  });

  if (error) {
    return {
      mode: 'supabase' as const,
      userId: null,
      needsEmailConfirmation: false,
      error: error.message,
    };
  }

  const needsEmailConfirmation = Boolean(data.user && !data.session);

  if (data.user && data.session) {
    await supabase.from('profiles').upsert({
      id: data.user.id,
      full_name: input.fullName.trim(),
      email: input.email.trim(),
      phone: input.phone.trim(),
    });
  }

  return {
    mode: 'supabase' as const,
    userId: data.user?.id ?? null,
    needsEmailConfirmation,
    error: null,
  };
}

export async function sendPasswordResetWithSupabase(email: string) {
  if (!supabase) {
    return { mode: 'local' as const, error: null };
  }

  const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
  return {
    mode: 'supabase' as const,
    error: error ? error.message : null,
  };
}

export async function updatePasswordWithSupabase(
  email: string,
  currentPassword: string,
  newPassword: string
) {
  if (!supabase) {
    return { mode: 'local' as const, error: null };
  }

  if (email.trim()) {
    const { error: reauthError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password: currentPassword,
    });
    if (reauthError) {
      return {
        mode: 'supabase' as const,
        error: 'Current password is incorrect.',
      };
    }
  }

  const { error } = await supabase.auth.updateUser({
    password: newPassword,
  });

  return {
    mode: 'supabase' as const,
    error: error ? error.message : null,
  };
}

export async function signOutWithSupabase() {
  if (!supabase) return;
  await supabase.auth.signOut();
}

export async function fetchCustomerAccountData(userId: string): Promise<{
  profile: CustomerProfile | null;
  addresses: CustomerAddress[];
  orders: OrderReceipt[];
}> {
  if (!supabase) {
    return { profile: null, addresses: [], orders: [] };
  }

  const [profileRes, addrRes, ordersRes] = await Promise.all([
    supabase
      .from('profiles')
      .select('full_name, email, phone, city, preferred_mizaj')
      .eq('id', userId)
      .maybeSingle(),
    supabase
      .from('addresses')
      .select('id, label, recipient_name, phone, city, street_address, is_default')
      .eq('user_id', userId)
      .order('is_default', { ascending: false })
      .order('created_at', { ascending: false }),
    supabase
      .from('orders')
      .select(
        'order_code, customer_name, phone, city, address, payment_method, subtotal, delivery_fee, discount, total, status, created_at, order_items(product_id, title, pack_size, unit_price, quantity)'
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
  if (!supabase) return { error: null };

  const { error } = await supabase.from('profiles').upsert({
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
  if (!supabase) return { data: null, error: null };

  if (addr.isDefault) {
    await supabase
      .from('addresses')
      .update({ is_default: false })
      .eq('user_id', userId);
  }

  const { data, error } = await supabase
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
  if (!supabase) return { error: null };
  const { error } = await supabase
    .from('addresses')
    .delete()
    .eq('id', id)
    .eq('user_id', userId);
  return { error: error ? error.message : null };
}

export async function setDefaultAddressInSupabase(userId: string, id: string) {
  if (!supabase) return { error: null };
  await supabase
    .from('addresses')
    .update({ is_default: false })
    .eq('user_id', userId);
  const { error } = await supabase
    .from('addresses')
    .update({ is_default: true })
    .eq('id', id)
    .eq('user_id', userId);
  return { error: error ? error.message : null };
}

export async function submitOrderToSupabase(order: OrderReceipt) {
  if (!supabase) {
    return { mode: 'local' as const, error: null };
  }

  const { error } = await supabase.rpc('submit_karar_order', {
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

export async function submitContactInquiryToSupabase(
  inquiry: ContactInquiryPayload,
  userId?: string | null
) {
  if (!supabase) {
    return { mode: 'local' as const, error: null };
  }

  const { error } = await supabase.from('contact_inquiries').insert({
    user_id: userId ?? null,
    full_name: inquiry.fullName,
    email: inquiry.email,
    phone: inquiry.phone,
    topic: inquiry.topic,
    order_ref: inquiry.orderRef ?? null,
    message: inquiry.message,
  });

  return {
    mode: 'supabase' as const,
    error: error ? error.message : null,
  };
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
  if (!supabase) {
    return { mode: 'local' as const, error: null };
  }

  const { error } = await supabase.from('consultations').insert({
    booking_ref: booking.bookingRef,
    user_id: userId ?? null,
    patient_name: booking.patientName.trim(),
    phone: booking.phone.trim(),
    concern: booking.concern,
    preferred_time: booking.preferredTime,
    notes: booking.notes?.trim() || null,
  });

  return {
    mode: 'supabase' as const,
    error: error ? error.message : null,
  };
}

export async function subscribeNewsletterInSupabase(email: string) {
  if (!supabase) {
    return { mode: 'local' as const, error: null };
  }

  const { error } = await supabase
    .from('newsletter_subscribers')
    .insert({ email: email.trim().toLowerCase() });

  // Ignore duplicate-email error (23505) gracefully
  if (error && !error.message.toLowerCase().includes('duplicate')) {
    return { mode: 'supabase' as const, error: error.message };
  }

  return { mode: 'supabase' as const, error: null };
}
