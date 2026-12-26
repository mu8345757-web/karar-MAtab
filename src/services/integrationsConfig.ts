import { useEffect, useState } from 'react';

export const INTEGRATION_UNAVAILABLE_MESSAGE =
  'This integration is currently unavailable.';

export interface OptionalIntegrationsStatus {
  whatsapp: boolean;
  stripe: boolean;
  paypal: boolean;
}

export const DEFAULT_INTEGRATIONS_STATUS: OptionalIntegrationsStatus = {
  whatsapp: false,
  stripe: false,
  paypal: false,
};

let cachedStatus: OptionalIntegrationsStatus | null = null;
let inflightPromise: Promise<OptionalIntegrationsStatus> | null = null;

function sanitizeBoolean(val: unknown): boolean {
  return val === true;
}

export async function fetchOptionalIntegrationsStatus(
  forceRefresh = false
): Promise<OptionalIntegrationsStatus> {
  if (typeof window === 'undefined') return DEFAULT_INTEGRATIONS_STATUS;
  if (cachedStatus && !forceRefresh) return cachedStatus;
  if (inflightPromise && !forceRefresh) return inflightPromise;

  inflightPromise = fetch('/api/integrations/status', { cache: 'no-store' })
    .then(async (res) => {
      if (!res.ok) return DEFAULT_INTEGRATIONS_STATUS;
      const json = (await res.json()) as Partial<OptionalIntegrationsStatus>;
      const normalized: OptionalIntegrationsStatus = {
        whatsapp: sanitizeBoolean(json.whatsapp),
        stripe: sanitizeBoolean(json.stripe),
        paypal: sanitizeBoolean(json.paypal),
      };
      cachedStatus = normalized;
      return normalized;
    })
    .catch(() => DEFAULT_INTEGRATIONS_STATUS)
    .finally(() => {
      inflightPromise = null;
    });

  return inflightPromise;
}

export function useOptionalIntegrations(): {
  status: OptionalIntegrationsStatus;
  loaded: boolean;
} {
  const [status, setStatus] = useState<OptionalIntegrationsStatus>(
    cachedStatus ?? DEFAULT_INTEGRATIONS_STATUS
  );
  const [loaded, setLoaded] = useState<boolean>(cachedStatus !== null);

  useEffect(() => {
    let active = true;
    void fetchOptionalIntegrationsStatus().then((next) => {
      if (!active) return;
      setStatus(next);
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, []);

  return { status, loaded };
}
