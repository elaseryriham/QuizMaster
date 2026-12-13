export const PURPOSES = ['signup', 'reset'];
export const LANGS = ['fr', 'en', 'ar'];

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const isEmail = (v) => typeof v === 'string' && v.length <= 254 && EMAIL.test(v);
export const normEmail = (v) => String(v ?? '').trim().toLowerCase();

export function safeTimeZone(tz) {
  if (typeof tz !== 'string' || tz.length > 64) return 'UTC';
  try { new Intl.DateTimeFormat('en', { timeZone: tz }); return tz; } catch { return 'UTC'; }
}

/** Valide le corps de POST /api/otp/send. Renvoie { value } ou { error }. */
export function parseSend(body, emailEnabled) {
  const b = body && typeof body === 'object' ? body : {};
  if (!PURPOSES.includes(b.purpose)) return { error: 'invalid_purpose' };
  const email = normEmail(b.email);
  if (!isEmail(email)) return { error: 'invalid_email' };
  if (!emailEnabled) return { error: 'email_unavailable' };
  return { value: { purpose: b.purpose, email, lang: LANGS.includes(b.lang) ? b.lang : 'fr', tz: safeTimeZone(b.tz) } };
}

export const parseVerify = (b) => {
  const o = b && typeof b === 'object' ? b : {};
  if (typeof o.challengeId !== 'string' || !/^[A-Za-z0-9_-]{16,64}$/.test(o.challengeId)) return { error: 'invalid_challenge' };
  if (typeof o.code !== 'string' || !/^\d{6}$/.test(o.code.trim())) return { value: { challengeId: o.challengeId, code: null } };
  return { value: { challengeId: o.challengeId, code: o.code.trim() } };
};

export const parseConsume = (b) => {
  const o = b && typeof b === 'object' ? b : {};
  if (typeof o.proof !== 'string' || !/^[A-Za-z0-9_-]{32,128}$/.test(o.proof)) return { error: 'invalid_proof' };
  if (!PURPOSES.includes(o.purpose)) return { error: 'invalid_purpose' };
  const email = normEmail(o.email);
  if (!isEmail(email)) return { error: 'invalid_email' };
  return { value: { proof: o.proof, purpose: o.purpose, email } };
};

export const maskEmail = (e) => { const [u, d] = e.split('@'); return `${u.slice(0, 1)}${'•'.repeat(Math.max(2, Math.min(5, u.length - 1)))}@${d}`; };
