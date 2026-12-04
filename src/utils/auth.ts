import type { User } from '@supabase/supabase-js';
import {
  createSupabaseServerClient,
  getServerEnv,
  type SupabaseRequestContext,
} from './supabase';

export type SupabaseServerClient = ReturnType<typeof createSupabaseServerClient>;

export type AuthCheckResult =
  | { status: 'authorized'; user: User; supabase: SupabaseServerClient }
  | { status: 'unauthenticated' }
  | { status: 'forbidden' }
  | { status: 'error' };

export function normalizeEmail(email: string | null | undefined): string {
  return (email ?? '').trim().toLowerCase();
}

export function getAllowedUserEmail(): string {
  return normalizeEmail(getServerEnv('ALLOWED_USER_EMAIL'));
}

export function isAllowedEmail(email: string | null | undefined): boolean {
  const allowed = getAllowedUserEmail();
  if (!allowed) return false;
  return normalizeEmail(email) === allowed;
}

export function isValidOrigin(request: Request): boolean {
  const requestOrigin = request.headers.get('Origin');
  if (!requestOrigin) {
    return false;
  }

  let parsedRequestOrigin: string;
  try {
    parsedRequestOrigin = new URL(requestOrigin).origin;
  } catch {
    return false;
  }

  const allowedOrigins = new Set<string>();
  const configuredOrigin = getServerEnv('APP_ORIGIN');
  if (configuredOrigin) {
    try {
      allowedOrigins.add(new URL(configuredOrigin).origin);
    } catch {
      // Ignorar APP_ORIGIN malformado
    }
  }

  try {
    allowedOrigins.add(new URL(request.url).origin);
  } catch {
    // Ignorar URL inválida
  }

  return allowedOrigins.has(parsedRequestOrigin);
}

export async function getAuthorizedUser(
  context: SupabaseRequestContext,
): Promise<AuthCheckResult> {
  const allowedEmail = getAllowedUserEmail();
  if (!allowedEmail) {
    return { status: 'error' };
  }

  let supabase: SupabaseServerClient;
  try {
    supabase = createSupabaseServerClient(context);
  } catch {
    return { status: 'error' };
  }

  try {
    const { data, error } = await supabase.auth.getUser();

    if (error) {
      const isAuthFailure =
        error.name === 'AuthSessionMissingError' ||
        (typeof error.status === 'number' && error.status >= 400 && error.status < 500);

      if (isAuthFailure) {
        return { status: 'unauthenticated' };
      }
      return { status: 'error' };
    }

    if (!data.user) {
      return { status: 'unauthenticated' };
    }

    if (!isAllowedEmail(data.user.email)) {
      try {
        await supabase.auth.signOut({ scope: 'local' });
      } catch {
        // Ignorar error de limpieza local al rechazar cuenta no autorizada
      }
      return { status: 'forbidden' };
    }

    return { status: 'authorized', user: data.user, supabase };
  } catch {
    return { status: 'error' };
  }
}

export function jsonNoStore(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}