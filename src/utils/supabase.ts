import { createServerClient, parseCookieHeader } from '@supabase/ssr';
import type { AstroCookies } from 'astro';

export interface SupabaseRequestContext {
request: Request;
cookies: AstroCookies;
}

export function createSupabaseServerClient(context: SupabaseRequestContext) {
const supabaseUrl = import.meta.env.SUPABASE_URL;
const supabaseKey = import.meta.env.SUPABASE_PUBLISHABLE_KEY;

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
