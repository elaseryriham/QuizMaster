import crypto from 'node:crypto';

const num = (v, d, { min = 1, max = Number.MAX_SAFE_INTEGER } = {}) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= min && n <= max ? Math.floor(n) : d;
};
const str = (v) => (typeof v === 'string' ? v.trim() : '');

/**
 * Lit la configuration depuis les variables d'environnement (voir .env.example).
 */
export function loadConfig(env = process.env) {
  const email = {
    serviceId: str(env.EMAILJS_SERVICE_ID),
    templateId: str(env.EMAILJS_TEMPLATE_ID),
    publicKey: str(env.EMAILJS_PUBLIC_KEY),
    privateKey: str(env.EMAILJS_PRIVATE_KEY),
    appName: str(env.APP_NAME) || 'QuizMaster',
    replyTo: str(env.EMAILJS_REPLY_TO),
  };
  // Le canal e-mail n'est disponible que si TOUTES les variables EmailJS sont renseignées : aucun envoi n'est simulé.
  const emailEnabled = !!(email.serviceId && email.templateId && email.publicKey && email.privateKey);
  const secretFromEnv = str(env.OTP_HMAC_SECRET);
  return {
    port: num(env.PORT, 3000, { max: 65535 }),
    allowedOrigins: str(env.ALLOWED_ORIGINS || 'http://localhost:4200').split(',').map((s) => s.trim()).filter(Boolean),
    trustProxy: str(env.TRUST_PROXY) === '1' || str(env.TRUST_PROXY).toLowerCase() === 'true',
    // Les codes sont gardés en mémoire : un secret aléatoire par processus suffit ; un secret fixe n'est utile qu'avec un store partagé.
    hmacSecret: secretFromEnv || crypto.randomBytes(32).toString('hex'),
    otp: {
      ttlSec: num(env.OTP_TTL_SECONDS, 600, { min: 60, max: 3600 }),
      maxAttempts: num(env.OTP_MAX_ATTEMPTS, 5, { max: 10 }),
      cooldownSec: num(env.OTP_RESEND_COOLDOWN_SECONDS, 60, { min: 10, max: 600 }),
      windowSec: num(env.OTP_WINDOW_MINUTES, 15, { max: 240 }) * 60,
      maxSendsPerWindow: num(env.OTP_MAX_SENDS_PER_WINDOW, 5, { max: 20 }),
      maxSendsPerDay: num(env.OTP_MAX_SENDS_PER_DAY, 500, { max: 100000 }),
      proofTtlSec: num(env.OTP_PROOF_TTL_SECONDS, 600, { min: 60, max: 3600 }),
    },
    ipLimits: {
      windowMs: 15 * 60_000,
      send: num(env.RATE_LIMIT_SEND_PER_IP, 20),
      verify: num(env.RATE_LIMIT_VERIFY_PER_IP, 60),
      other: num(env.RATE_LIMIT_OTHER_PER_IP, 300),
    },
    email, emailEnabled,
  };
}
