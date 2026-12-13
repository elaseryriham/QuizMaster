/** Erreur d'un fournisseur. `detail` ne contient jamais de secret ni de code OTP. */
export class ProviderError extends Error {
  constructor(provider, status, detail) { super(`${provider} error ${status}${detail ? ` (${detail})` : ''}`); this.provider = provider; this.status = status; this.detail = detail; }
}

const TIMEOUT_MS = 15_000;

async function call(provider, fetchImpl, url, init) {
  let res;
  try { res = await fetchImpl(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) }); }
  catch (e) { throw new ProviderError(provider, 0, e?.name === 'TimeoutError' ? 'timeout' : 'network'); }
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new ProviderError(provider, res.status, text.slice(0, 80).replace(/\d{4,}/g, '…'));
  }
  return res;
}

/**
 * Envoi des codes par e-mail via EmailJS (API REST serveur — nécessite la « Private Key » et l'option
 * « Allow EmailJS API for non-browser applications »). `fetchImpl` est injectable pour les tests.
 */
export function createProviders(config, fetchImpl = fetch) {
  const em = config.email;
  return {
    async email({ to, code, ttlSec, tz, lang }) {
      const exp = new Date(Date.now() + ttlSec * 1000);
      const time = new Intl.DateTimeFormat(lang === 'ar' ? 'ar' : lang, { hour: '2-digit', minute: '2-digit', timeZone: tz }).format(exp);
      await call('emailjs', fetchImpl, 'https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service_id: em.serviceId, template_id: em.templateId, user_id: em.publicKey, accessToken: em.privateKey,
          // Variables du template EmailJS « One-Time Password » : {{email}}, {{passcode}}, {{time}}
          template_params: { email: to, passcode: code, time, expires_in_minutes: Math.max(1, Math.round(ttlSec / 60)), app_name: em.appName, ...(em.replyTo ? { reply_to: em.replyTo } : {}) },
        }),
      });
    },
  };
}
