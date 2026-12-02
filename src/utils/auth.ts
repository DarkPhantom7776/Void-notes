import type { User } from '@supabase/supabase-js';
import { createSupabaseServerClient, type SupabaseRequestContext } from './supabase';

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
  return normalizeEmail(import.meta.env.ALLOWED_USER_EMAIL);
}

export function isAllowedEmail(email: string | null | undefined): boolean {
  const allowed = getAllowedUserEmail();
  if (!allowed) return false;
  return normalizeEmail(email) === allowed;
}

export function isValidOrigin(request: Request): boolean {
  const configuredOrigin = (import.meta.env.APP_ORIGIN ?? '').trim();
  const requestOrigin = request.headers.get('Origin');

  if (!configuredOrigin || !requestOrigin) {
    return false;
  }

  try {
    return new URL(requestOrigin).origin === new URL(configuredOrigin).origin;
  } catch {
    return false;
  }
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