import { cookies } from 'next/headers';
import { unseal } from './session';

const secure = process.env.NODE_ENV === 'production';
export const SESSION_COOKIE = secure ? '__Host-devscope-session' : 'devscope-session';
export const FLOW_COOKIE = secure ? '__Host-devscope-oauth' : 'devscope-oauth';
export const cookieOptions = { httpOnly: true, sameSite: 'lax', secure, path: '/' };

export function authConfigured() {
  return Boolean(
    process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET && (process.env.SESSION_SECRET || '').length >= 32
  );
}

export async function getSession() {
  if (!authConfigured()) return null;
  const value = (await cookies()).get(SESSION_COOKIE)?.value;
  return value ? unseal(value, 'session') : null;
}

export function appOrigin(request) {
  return process.env.APP_URL?.replace(/\/$/, '') || request.nextUrl.origin;
}
