import type { APIRoute } from 'astro';
import { isValidOrigin, jsonNoStore } from '../../../utils/auth';
import { createSupabaseServerClient } from '../../../utils/supabase';

export const prerender = false;

export const POST: APIRoute = async (context) => {
if (!isValidOrigin(context.request)) {
return jsonNoStore({ error: 'Origen no permitido.' }, 403);
}

let supabase;
try {
supabase = createSupabaseServerClient(context);
} catch {
return jsonNoStore({ error: 'Servicio de autenticación no disponible.' }, 503);
}

try {
await supabase.auth.signOut({ scope: 'local' });
return jsonNoStore({ authenticated: false });
} catch {
return jsonNoStore({ error: 'No se pudo cerrar la sesión.' }, 503);
}
};
