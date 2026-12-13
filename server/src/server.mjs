import { loadConfig } from './config.mjs';
import { createApp } from './app.mjs';

const config = loadConfig();
const app = createApp(config);
setInterval(() => app.locals.store.sweep(), 60_000).unref();

console.log('QuizMaster OTP server — e-mail (EmailJS) : ' + (config.emailEnabled ? '✔ configuré' : '✘ NON CONFIGURÉ'));
if (!process.env.OTP_HMAC_SECRET) console.log('  (OTP_HMAC_SECRET absent : clé aléatoire générée pour ce processus)');
if (!config.emailEnabled) console.warn('⚠ EmailJS non configuré : copiez .env.example en .env et renseignez EMAILJS_* (dont EMAILJS_PRIVATE_KEY).');

app.listen(config.port, () => console.log(`Écoute sur http://localhost:${config.port}  (origines autorisées : ${config.allowedOrigins.join(', ')})`));
