import { loadConfig } from '../src/config.mjs';
import { createApp } from '../src/app.mjs';

export const FULL_ENV = {
  EMAILJS_SERVICE_ID: 'svc', EMAILJS_TEMPLATE_ID: 'tpl', EMAILJS_PUBLIC_KEY: 'pub', EMAILJS_PRIVATE_KEY: 'priv',
  OTP_HMAC_SECRET: 'x'.repeat(32), ALLOWED_ORIGINS: 'http://localhost:4200',
};

/** Démarre le vrai serveur Express sur un port libre ; seul l'appel SORTANT vers EmailJS est intercepté. */
export async function boot(env = {}, { failProvider = false } = {}) {
  const outbound = [];
  const clock = { t: Date.now() };
  const fetchImpl = async (url, init) => {
    outbound.push({ url: String(url), init, body: init?.body });
    if (failProvider) return new Response('{"error":"service unavailable"}', { status: 400 });
    return new Response('OK', { status: 200 });
  };
  const config = loadConfig({ ...FULL_ENV, ...env });
  const app = createApp(config, { fetchImpl, now: () => clock.t });
  const server = await new Promise((r) => { const s = app.listen(0, () => { s.unref(); r(s); }); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = async (path, body, headers = {}) => {
    const r = await fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
    return { status: r.status, json: await r.json().catch(() => ({})) };
  };
  const get = async (path) => { const r = await fetch(base + path); return { status: r.status, json: await r.json() }; };
  /** Code OTP du dernier e-mail envoyé (c'est ce que le destinataire reçoit). */
  const lastCode = () => JSON.parse(outbound.at(-1).body).template_params.passcode;
  return { base, post, get, outbound, clock, lastCode, store: app.locals.store, close: () => new Promise((r) => server.close(r)) };
}

export const SIGNUP = { purpose: 'signup', email: 'prof@univ.ma', lang: 'fr', tz: 'Africa/Casablanca' };
