import type { APIRoute } from 'astro';
import { getAuthorizedUser, jsonNoStore } from '../../../utils/auth';

export const prerender = false;

export const GET: APIRoute = async (context) => {
const result = await getAuthorizedUser(context);

if (result.status === 'authorized') {
return jsonNoStore({
authenticated: true,
email: result.user.email,
});
}

if (result.status === 'forbidden') {
return jsonNoStore({ authenticated: false, error: 'Acceso denegado.' }, 403);
}

if (result.status === 'error') {
return jsonNoStore({ authenticated: false, error: 'Error de validación.' }, 503);
}

return jsonNoStore({ authenticated: false }, 401);
};
