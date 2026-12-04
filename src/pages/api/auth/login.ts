import type { APIRoute } from 'astro';
import { isAllowedEmail, isValidOrigin, jsonNoStore, normalizeEmail } from '../../../utils/auth';
import { createSupabaseServerClient } from '../../../utils/supabase';

export const prerender = false;

export const POST: APIRoute = async (context) => {
  if (!isValidOrigin(context.request)) {
    return jsonNoStore({ error: 'Origen no permitido.' }, 403);
  }

  let email = '';
  let password = '';

  try {
    const body = await context.request.json();
    email = typeof body?.email === 'string' ? normalizeEmail(body.email) : '';
    password = typeof body?.password === 'string' ? body.password : '';
  } catch {
    return jsonNoStore({ error: 'Solicitud inválida.' }, 400);
  }

  if (!email || !password) {
    return jsonNoStore({ error: 'Credenciales inválidas.' }, 400);
  }

  if (!isAllowedEmail(email)) {
    return jsonNoStore({ error: 'Credenciales inválidas.' }, 401);
  }

  let supabase;
  try {
    supabase = createSupabaseServerClient(context);
  } catch {
    return jsonNoStore({ error: 'Servicio de autenticación no disponible.' }, 503);
  }

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error || !data.user) {
      const isServiceError =
        error && (typeof error.status !== 'number' || error.status >= 500);
      if (isServiceError) {
        return jsonNoStore({ error: 'No se pudo validar la sesión.' }, 503);
      }
      return jsonNoStore({ error: 'Credenciales inválidas.' }, 401);
    }

    if (!isAllowedEmail(data.user.email)) {
      await supabase.auth.signOut({ scope: 'local' });
      return jsonNoStore({ error: 'Acceso denegado.' }, 403);
    }

    return jsonNoStore({
      authenticated: true,
      email: data.user.email,
    });
  } catch {
    return jsonNoStore({ error: 'No se pudo conectar con el servicio de autenticación.' }, 503);
  }
};