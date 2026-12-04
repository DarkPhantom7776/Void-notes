import { createServerClient, parseCookieHeader } from '@supabase/ssr';
import type { AstroCookies } from 'astro';

export interface SupabaseRequestContext {
  request: Request;
  cookies: AstroCookies;
}

export function getServerEnv(name: string): string {
  const runtimeVal = typeof process !== 'undefined' ? process.env?.[name] : undefined;
  const buildVal = (import.meta.env as Record<string, string | undefined>)[name];
  return (runtimeVal ?? buildVal ?? '').trim();
}

export function createSupabaseServerClient(context: SupabaseRequestContext) {
  const supabaseUrl = getServerEnv('SUPABASE_URL');
  const supabaseKey = getServerEnv('SUPABASE_PUBLISHABLE_KEY');

  if (!supabaseUrl || !supabaseKey) {
    throw new Error('Configuración de Supabase incompleta en el servidor.');
  }

  return createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        const parsed = parseCookieHeader(context.request.headers.get('Cookie') ?? '');
        return parsed.map(({ name, value }) => ({
          name,
          value: value ?? '',
        }));
      },
      setAll(cookiesToSet) {
        for (const { name, value, options } of cookiesToSet) {
          context.cookies.set(name, value, {
            ...options,
            path: options.path ?? '/',
            httpOnly: true,
            sameSite: options.sameSite ?? 'lax',
            secure: import.meta.env.PROD,
          });
        }
      },
    },
  });
}