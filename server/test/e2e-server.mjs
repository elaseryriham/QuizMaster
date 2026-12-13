// OUTIL DE TEST UNIQUEMENT (jamais utilisé en production) : lance le vrai backend avec l'appel sortant vers EmailJS
// remplacé par un enregistreur, et expose /__outbox pour que le test navigateur lise le message « reçu ».
import express from 'express';
import { loadConfig } from '../src/config.mjs';
import { createApp } from '../src/app.mjs';
import { FULL_ENV } from './helpers.mjs';

const outbox = [];
const fetchImpl = async (url, init) => {
  outbox.push({ provider: 'emailjs', code: JSON.parse(init.body).template_params.passcode, to: JSON.parse(init.body).template_params.email });
  return new Response('OK', { status: 200 });
};
const cfg = loadConfig({ ...FULL_ENV, ALLOWED_ORIGINS: 'http://localhost:4300,http://localhost:4200', OTP_RESEND_COOLDOWN_SECONDS: process.env.E2E_COOLDOWN ?? '10' });
const root = express();
root.get('/__outbox', (_q, r) => r.json(outbox));
root.use(createApp(cfg, { fetchImpl }));
root.listen(3000, () => console.log('e2e backend on 3000'));
