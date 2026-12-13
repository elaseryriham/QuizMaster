import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { OtpStore } from './otp-store.mjs';
import { createProviders, ProviderError } from './providers.mjs';
import { parseSend, parseVerify, parseConsume, maskEmail } from './validation.mjs';

const log = (...a) => console.log(new Date().toISOString(), ...a);

/** Construit l'application Express. `fetchImpl` / `now` sont injectables pour les tests. */
export function createApp(config, { fetchImpl = fetch, now = Date.now } = {}) {
  const app = express();
  const store = new OtpStore(config, now);
  const providers = createProviders(config, fetchImpl);
  app.locals.store = store;

  if (config.trustProxy) app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({
    origin: (origin, cb) => cb(null, !origin || config.allowedOrigins.includes(origin)),
    methods: ['GET', 'POST', 'OPTIONS'], allowedHeaders: ['Content-Type'], maxAge: 600,
  }));
  // Origine navigateur non autorisée → refus explicite (les appels sans Origin, ex. curl, restent possibles : ils sont limités par IP).
  app.use((req, res, next) => (req.headers.origin && !config.allowedOrigins.includes(req.headers.origin) ? res.status(403).json({ error: 'origin_not_allowed' }) : next()));
  app.use(express.json({ limit: '2kb', strict: true }));

  const limiter = (max) => rateLimit({
    windowMs: config.ipLimits.windowMs, limit: max, standardHeaders: true, legacyHeaders: false,
    handler: (req, res) => res.status(429).json({ error: 'rate_limit', retryAfterSec: Math.ceil(config.ipLimits.windowMs / 1000) }),
  });
  app.use('/api', (req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
  app.use('/api', limiter(config.ipLimits.other));

  app.get('/api/health', (_req, res) => res.json({ ok: true }));

  /** L'envoi d'e-mails est-il configuré ? Le frontend bloque l'inscription / la récupération sinon. */
  app.get('/api/otp/status', (_req, res) => res.json({
    email: config.emailEnabled,
    ttlSec: config.otp.ttlSec, resendAfterSec: config.otp.cooldownSec, maxAttempts: config.otp.maxAttempts,
  }));

  app.post('/api/otp/send', limiter(config.ipLimits.send), async (req, res) => {
    const parsed = parseSend(req.body, config.emailEnabled);
    if (parsed.error) return res.status(parsed.error === 'email_unavailable' ? 503 : 400).json({ error: parsed.error });
    const { purpose, email, lang, tz } = parsed.value;

    const blocked = store.checkSend(purpose, email);
    if (blocked) return res.status(429).json(blocked);

    const code = OtpStore.generateCode();
    const release = store.reserve(purpose, email);
    const ch = store.create({ purpose, email, code });
    try {
      await providers.email({ to: email, code, ttlSec: config.otp.ttlSec, lang, tz });
    } catch (e) {
      store.drop(ch.id); release();                           // l'envoi a échoué : rien n'est compté, l'utilisateur peut réessayer
      const pe = e instanceof ProviderError ? e : null;
      log(`send failed provider=${pe?.provider ?? 'unknown'} status=${pe?.status ?? '-'} ${pe?.detail ?? ''}`);
      return res.status(502).json({ error: 'delivery_failed' });
    }
    log(`otp sent purpose=${purpose} to=${maskEmail(email)}`);
    res.json({ challengeId: ch.id, expiresInSec: ch.expiresInSec, resendAfterSec: config.otp.cooldownSec, maskedTarget: maskEmail(email) });
  });

  app.post('/api/otp/verify', limiter(config.ipLimits.verify), (req, res) => {
    const parsed = parseVerify(req.body);
    if (parsed.error) return res.status(400).json({ error: parsed.error });
    res.json(store.verify(parsed.value.challengeId, parsed.value.code));
  });

  /** Utilisation unique de la preuve de vérification, au moment de créer le compte / changer le mot de passe. */
  app.post('/api/otp/consume', limiter(config.ipLimits.verify), (req, res) => {
    const parsed = parseConsume(req.body);
    if (parsed.error) return res.status(400).json({ error: parsed.error });
    res.json({ ok: store.consume(parsed.value) });
  });

  app.use('/api', (_req, res) => res.status(404).json({ error: 'not_found' }));
  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => res.status(err.status === 413 ? 413 : 400).json({ error: err.status === 413 ? 'too_large' : 'bad_request' }));
  return app;
}
