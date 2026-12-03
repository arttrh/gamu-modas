import type { APIRoute } from 'astro';
import { json } from '../../../server/http';
import { COOKIE_ADMIN, opcoesCookie } from '../../../server/seguranca';

export const prerender = false;

export const POST: APIRoute = async ({ cookies }) => {
  cookies.set(COOKIE_ADMIN, '', opcoesCookie(0));
  return json({ ok: true });
};
