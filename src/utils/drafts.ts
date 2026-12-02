import { getAuthorizedUser, jsonNoStore } from './auth';
import type { SupabaseRequestContext } from './supabase';

export type DraftKind = 'blog' | 'rima';
export type DraftStatus = 'draft' | 'ready' | 'published';

export interface DraftRecord {
  id: string;
  user_id: string;
  kind: DraftKind;
  title: string;
  slug: string;
  description: string;
  tags: string[];
  content: string;
  status: DraftStatus;
  created_at: string;
  updated_at: string;
}

const VALID_KINDS = new Set<DraftKind>(['blog', 'rima']);
const VALID_STATUSES = new Set<DraftStatus>(['draft', 'ready', 'published']);
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(value: string | undefined): value is string {
  return typeof value === 'string' && UUID_RE.test(value);
}

export function slugify(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 96);
}

export function normalizeTags(raw: unknown): string[] {
  const list = Array.isArray(raw)
    ? raw.map((item) => String(item))
    : typeof raw === 'string'
      ? raw.split(',')
      : [];

  const seen = new Set<string>();
  const result: string[] = [];

  for (const item of list) {
    const clean = item.trim().toLowerCase();
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      result.push(clean.slice(0, 40));
    }
    if (result.length >= 12) break;
  }

  return result;
}

export interface DraftMutationFields {
  kind?: DraftKind;
  title?: string;
  slug?: string;
  description?: string;
  tags?: string[];
  content?: string;
  status?: DraftStatus;
}

export function parseDraftPayload(
  body: unknown,
  mode: 'create' | 'update',
): { ok: true; data: DraftMutationFields } | { ok: false; error: string } {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, error: 'Cuerpo JSON inválido.' };
  }

  const input = body as Record<string, unknown>;
  const data: DraftMutationFields = {};

  if (input.kind !== undefined || mode === 'create') {
    const kind = input.kind === undefined ? 'blog' : String(input.kind);
    if (!VALID_KINDS.has(kind as DraftKind)) {
      return { ok: false, error: 'Tipo de borrador inválido (usa blog o rima).' };
    }
    data.kind = kind as DraftKind;
  }

  if (input.status !== undefined || mode === 'create') {
    const status = input.status === undefined ? 'draft' : String(input.status);
    if (!VALID_STATUSES.has(status as DraftStatus)) {
      return { ok: false, error: 'Estado inválido (usa draft, ready o published).' };
    }
    data.status = status as DraftStatus;
  }

  if (input.title !== undefined || mode === 'create') {
    data.title = typeof input.title === 'string' ? input.title.trim().slice(0, 180) : '';
  }

  if (input.description !== undefined || mode === 'create') {
    data.description =
      typeof input.description === 'string' ? input.description.trim().slice(0, 320) : '';
  }

  if (input.content !== undefined || mode === 'create') {
    data.content = typeof input.content === 'string' ? input.content : '';
  }

  if (input.tags !== undefined || mode === 'create') {
    data.tags = normalizeTags(input.tags);
  }

  if (input.slug !== undefined || mode === 'create') {
    const rawSlug = typeof input.slug === 'string' ? input.slug.trim() : '';
    if (rawSlug) {
      data.slug = slugify(rawSlug);
    } else if (mode === 'create' && data.kind === 'blog' && data.title) {
      data.slug = slugify(data.title);
    } else if (input.slug !== undefined || mode === 'create') {
      data.slug = '';
    }
  }

  return { ok: true, data };
}

export async function requireApiUser(context: SupabaseRequestContext) {
  const result = await getAuthorizedUser(context);

  if (result.status === 'authorized') {
    return { ok: true as const, user: result.user, supabase: result.supabase };
  }
  if (result.status === 'forbidden') {
    return { ok: false as const, response: jsonNoStore({ error: 'Acceso denegado.' }, 403) };
  }
  if (result.status === 'error') {
    return {
      ok: false as const,
      response: jsonNoStore({ error: 'Error al validar la sesión.' }, 503),
    };
  }
  return { ok: false as const, response: jsonNoStore({ error: 'No autenticado.' }, 401) };
}