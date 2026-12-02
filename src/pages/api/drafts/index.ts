import type { APIRoute } from 'astro';
import { isValidOrigin, jsonNoStore } from '../../../utils/auth';
import { parseDraftPayload, requireApiUser } from '../../../utils/drafts';

export const prerender = false;

export const GET: APIRoute = async (context) => {
  const auth = await requireApiUser(context);
  if (!auth.ok) return auth.response;

  const kind = context.url.searchParams.get('kind');
  const status = context.url.searchParams.get('status');

  let query = auth.supabase
    .from('drafts')
    .select('*')
    .eq('user_id', auth.user.id)
    .order('updated_at', { ascending: false });

  if (kind === 'blog' || kind === 'rima') {
    query = query.eq('kind', kind);
  }
  if (status === 'draft' || status === 'ready' || status === 'published') {
    query = query.eq('status', status);
  }

  const { data, error } = await query;

  if (error) {
    console.error('[api/drafts GET]', error);
    const detail = import.meta.env.DEV ? ` (${error.code ?? 'err'}: ${error.message})` : '';
    return jsonNoStore({ error: `No se pudieron cargar los borradores.${detail}` }, 500);
  }

  return jsonNoStore({ drafts: data ?? [] });
};

export const POST: APIRoute = async (context) => {
  if (!isValidOrigin(context.request)) {
    return jsonNoStore({ error: 'Origen no permitido.' }, 403);
  }

  const auth = await requireApiUser(context);
  if (!auth.ok) return auth.response;

  let rawBody: unknown;
  try {
    rawBody = await context.request.json();
  } catch {
    return jsonNoStore({ error: 'Solicitud JSON inválida.' }, 400);
  }

  const parsed = parseDraftPayload(rawBody, 'create');
  if (!parsed.ok) {
    return jsonNoStore({ error: parsed.error }, 400);
  }

  const { data, error } = await auth.supabase
    .from('drafts')
    .insert({
      user_id: auth.user.id,
      ...parsed.data,
    })
    .select('*')
    .single();

  if (error || !data) {
    console.error('[api/drafts POST]', error);
    const detail = import.meta.env.DEV && error ? ` (${error.code ?? 'err'}: ${error.message})` : '';
    return jsonNoStore({ error: `No se pudo crear el borrador.${detail}` }, 500);
  }

  return jsonNoStore({ draft: data }, 201);
};