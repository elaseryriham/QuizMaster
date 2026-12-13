import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boot, SIGNUP } from './helpers.mjs';

test('GET /status : l\'envoi d\'e-mails n\'est disponible que si EmailJS est entièrement configuré', async () => {
  let s = await boot();
  assert.equal((await s.get('/api/otp/status')).json.email, true);
  await s.close();
  s = await boot({ EMAILJS_PRIVATE_KEY: '' });
  assert.equal((await s.get('/api/otp/status')).json.email, false);
  await s.close();
});

test('EmailJS non configuré → 503, aucun envoi', async () => {
  const s = await boot({ EMAILJS_PRIVATE_KEY: '' });
  const r = await s.post('/api/otp/send', SIGNUP);
  assert.equal(r.status, 503); assert.equal(r.json.error, 'email_unavailable'); assert.equal(s.outbound.length, 0);
  await s.close();
});

test('e-mail : appel EmailJS avec clé privée, code dans le template, jamais renvoyé au client', async () => {
  const s = await boot();
  const r = await s.post('/api/otp/send', SIGNUP);
  assert.equal(r.status, 200);
  const o = s.outbound[0]; const body = JSON.parse(o.body);
  assert.equal(o.url, 'https://api.emailjs.com/api/v1.0/email/send');
  assert.equal(body.accessToken, 'priv'); assert.equal(body.service_id, 'svc'); assert.equal(body.template_id, 'tpl'); assert.equal(body.user_id, 'pub');
  assert.equal(body.template_params.email, 'prof@univ.ma');
  assert.match(body.template_params.passcode, /^\d{6}$/); assert.ok(body.template_params.time);
  assert.ok(!JSON.stringify(r.json).includes(body.template_params.passcode), 'le code ne doit pas être dans la réponse');
  assert.ok(r.json.challengeId && r.json.expiresInSec === 600 && r.json.resendAfterSec === 60);
  await s.close();
});

test('vérification : code juste → preuve ; la preuve ne sert qu\'une fois et seulement pour le même e-mail', async () => {
  const s = await boot();
  const { json: ch } = await s.post('/api/otp/send', SIGNUP);
  const v = await s.post('/api/otp/verify', { challengeId: ch.challengeId, code: s.lastCode() });
  assert.equal(v.json.result, 'ok'); assert.ok(v.json.proof);
  assert.equal((await s.post('/api/otp/verify', { challengeId: ch.challengeId, code: s.lastCode() })).json.result, 'none', 'un code ne sert qu\'une fois');
  assert.equal((await s.post('/api/otp/consume', { proof: v.json.proof, purpose: 'signup', email: 'autre@univ.ma' })).json.ok, false, 'une preuve non conforme est refusée (et brûlée)');
  const { json: ch2 } = await s.post('/api/otp/send', { ...SIGNUP, email: 'b@univ.ma' });
  const v2 = await s.post('/api/otp/verify', { challengeId: ch2.challengeId, code: s.lastCode() });
  assert.equal((await s.post('/api/otp/consume', { proof: v2.json.proof, purpose: 'signup', email: 'b@univ.ma' })).json.ok, true);
  assert.equal((await s.post('/api/otp/consume', { proof: v2.json.proof, purpose: 'signup', email: 'b@univ.ma' })).json.ok, false);
  await s.close();
});

test('mauvais code : compte les essais puis verrouille au 5e ; le bon code ne marche plus ensuite', async () => {
  const s = await boot();
  const { json: ch } = await s.post('/api/otp/send', SIGNUP);
  const good = s.lastCode(); const bad = good === '000000' ? '111111' : '000000';
  for (let i = 1; i <= 4; i++) { const r = await s.post('/api/otp/verify', { challengeId: ch.challengeId, code: bad }); assert.equal(r.json.result, 'bad'); assert.equal(r.json.attemptsLeft, 5 - i); }
  assert.equal((await s.post('/api/otp/verify', { challengeId: ch.challengeId, code: bad })).json.result, 'locked');
  assert.equal((await s.post('/api/otp/verify', { challengeId: ch.challengeId, code: good })).json.result, 'none');
  await s.close();
});

test('expiration : code refusé après la durée de validité', async () => {
  const s = await boot();
  const { json: ch } = await s.post('/api/otp/send', SIGNUP);
  const code = s.lastCode(); s.clock.t += 601_000;
  assert.equal((await s.post('/api/otp/verify', { challengeId: ch.challengeId, code })).json.result, 'expired');
  await s.close();
});

test('renvoi : délai de 60 s, puis le nouveau code invalide l\'ancien', async () => {
  const s = await boot();
  const { json: a } = await s.post('/api/otp/send', SIGNUP); const c1 = s.lastCode();
  const early = await s.post('/api/otp/send', SIGNUP);
  assert.equal(early.status, 429); assert.equal(early.json.error, 'cooldown'); assert.ok(early.json.retryAfterSec > 0 && early.json.retryAfterSec <= 60);
  assert.equal(s.outbound.length, 1, 'aucun e-mail supplémentaire pendant le délai');
  s.clock.t += 61_000;
  const { json: b } = await s.post('/api/otp/send', SIGNUP);
  assert.equal((await s.post('/api/otp/verify', { challengeId: a.challengeId, code: c1 })).json.result, 'none');
  assert.equal((await s.post('/api/otp/verify', { challengeId: b.challengeId, code: s.lastCode() })).json.result, 'ok');
  await s.close();
});

test('limite par destinataire : 5 envois par fenêtre de 15 min', async () => {
  const s = await boot();
  for (let i = 0; i < 5; i++) { assert.equal((await s.post('/api/otp/send', SIGNUP)).status, 200); s.clock.t += 61_000; }
  const r = await s.post('/api/otp/send', SIGNUP);
  assert.equal(r.status, 429); assert.equal(r.json.error, 'limit');
  await s.close();
});

test('plafond quotidien global', async () => {
  const s = await boot({ OTP_MAX_SENDS_PER_DAY: '2' });
  await s.post('/api/otp/send', { ...SIGNUP, email: 'a@univ.ma' });
  await s.post('/api/otp/send', { ...SIGNUP, email: 'b@univ.ma' });
  const r = await s.post('/api/otp/send', { ...SIGNUP, email: 'c@univ.ma' });
  assert.equal(r.status, 429); assert.equal(r.json.error, 'daily');
  await s.close();
});

test('échec d\'EmailJS → 502, rien n\'est compté, réessai immédiat possible, aucun détail sensible renvoyé', async () => {
  const s = await boot({}, { failProvider: true });
  const r = await s.post('/api/otp/send', SIGNUP);
  assert.equal(r.status, 502); assert.deepEqual(r.json, { error: 'delivery_failed' });
  assert.equal((await s.post('/api/otp/send', SIGNUP)).status, 502, 'pas de 429 « cooldown » après un échec');
  await s.close();
});

test('validation : e-mail et usage stricts, aucun envoi si invalide', async () => {
  const s = await boot();
  assert.equal((await s.post('/api/otp/send', { ...SIGNUP, email: 'pas-un-email' })).json.error, 'invalid_email');
  assert.equal((await s.post('/api/otp/send', { purpose: 'signup' })).json.error, 'invalid_email');
  assert.equal((await s.post('/api/otp/send', { ...SIGNUP, purpose: 'hack' })).json.error, 'invalid_purpose');
  assert.equal((await s.post('/api/otp/verify', { challengeId: 'x', code: '123456' })).status, 400);
  assert.equal(s.outbound.length, 0);
  await s.close();
});

test('récupération du mot de passe : même mécanisme, usage « reset »', async () => {
  const s = await boot();
  const { json: ch } = await s.post('/api/otp/send', { purpose: 'reset', email: 'prof@univ.ma' });
  const v = await s.post('/api/otp/verify', { challengeId: ch.challengeId, code: s.lastCode() });
  assert.equal((await s.post('/api/otp/consume', { proof: v.json.proof, purpose: 'signup', email: 'prof@univ.ma' })).json.ok, false, 'une preuve « reset » ne sert pas à une inscription');
  await s.close();
});

test('CORS : origine non autorisée refusée', async () => {
  const s = await boot();
  const r = await s.post('/api/otp/send', SIGNUP, { Origin: 'https://evil.example' });
  assert.equal(r.status, 403); assert.equal(s.outbound.length, 0);
  assert.equal((await s.post('/api/otp/send', SIGNUP, { Origin: 'http://localhost:4200' })).status, 200);
  await s.close();
});

test('limitation par IP sur /send', async () => {
  const s = await boot({ RATE_LIMIT_SEND_PER_IP: '3' });
  const codes = [];
  for (let i = 0; i < 5; i++) codes.push((await s.post('/api/otp/send', { ...SIGNUP, email: `u${i}@univ.ma` })).status);
  assert.deepEqual(codes, [200, 200, 200, 429, 429]);
  await s.close();
});
