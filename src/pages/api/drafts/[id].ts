import type { APIRoute } from 'astro';
import { isValidOrigin, jsonNoStore } from '../../../utils/auth';
import { isValidUuid, parseDraftPayload, requireApiUser } from '../../../utils/drafts';

export const prerender = false;

export const GET: APIRoute = async (context) => {
  const auth = await requireApiUser(context);
  if (!auth.ok) return auth.response;

  const { id } = context.params;
  if (!isValidUuid(id)) {
    return jsonNoStore({ error: 'ID de borrador inválido.' }, 400);
  }

  const { data, error } = await auth.supabase
    .from('drafts')
    .select('*')
    .eq('id', id)
    .eq('user_id', auth.user.id)
    .maybeSingle();

  if (error) {
    console.error('[api/drafts/:id GET]', error);
    const detail = import.meta.env.DEV ? ` (${error.code ?? 'err'}: ${error.message})` : '';
    return jsonNoStore({ error: `No se pudo leer el borrador.${detail}` }, 500);
  }
  if (!data) {
    return jsonNoStore({ error: 'Borrador no encontrado.' }, 404);
  }

  return jsonNoStore({ draft: data });
};

export const PATCH: APIRoute = async (context) => {
  if (!isValidOrigin(context.request)) {
    return jsonNoStore({ error: 'Origen no permitido.' }, 403);
  }

  const auth = await requireApiUser(context);
  if (!auth.ok) return auth.response;

  const { id } = context.params;
  if (!isValidUuid(id)) {
    return jsonNoStore({ error: 'ID de borrador inválido.' }, 400);
  }

  let rawBody: unknown;
  try {
    rawBody = await context.request.json();
  } catch {
    return jsonNoStore({ error: 'Solicitud JSON inválida.' }, 400);
  }

  const parsed = parseDraftPayload(rawBody, 'update');
  if (!parsed.ok) {
    return jsonNoStore({ error: parsed.error }, 400);
  }
  if (Object.keys(parsed.data).length === 0) {
    return jsonNoStore({ error: 'No hay campos para actualizar.' }, 400);
  }

  const { data, error } = await auth.supabase
    .from('drafts')
    .update(parsed.data)
    .eq('id', id)
    .eq('user_id', auth.user.id)
    .select('*')
    .maybeSingle();

  if (error) {
    console.error('[api/drafts/:id PATCH]', error);
    const detail = import.meta.env.DEV ? ` (${error.code ?? 'err'}: ${error.message})` : '';
    return jsonNoStore({ error: `No se pudo actualizar el borrador.${detail}` }, 500);
  }
  if (!data) {
    return jsonNoStore({ error: 'Borrador no encontrado.' }, 404);
  }

  return jsonNoStore({ draft: data });
};

export const DELETE: APIRoute = async (context) => {
  if (!isValidOrigin(context.request)) {
    return jsonNoStore({ error: 'Origen no permitido.' }, 403);
  }

  const auth = await requireApiUser(context);
  if (!auth.ok) return auth.response;

  const { id } = context.params;
  if (!isValidUuid(id)) {
    return jsonNoStore({ error: 'ID de borrador inválido.' }, 400);
  }

  const { data, error } = await auth.supabase
    .from('drafts')
    .delete()
    .eq('id', id)
    .eq('user_id', auth.user.id)
    .select('id')
    .maybeSingle();

  if (error) {
    console.error('[api/drafts/:id DELETE]', error);
    const detail = import.meta.env.DEV ? ` (${error.code ?? 'err'}: ${error.message})` : '';
    return jsonNoStore({ error: `No se pudo eliminar el borrador.${detail}` }, 500);
  }
  if (!data) {
    return jsonNoStore({ error: 'Borrador no encontrado.' }, 404);
  }

  return jsonNoStore({ deleted: true, id: data.id });
};