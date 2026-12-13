import crypto from 'node:crypto';

const b64 = (n) => crypto.randomBytes(n).toString('base64url');

/**
 * Stockage en mémoire des défis OTP, des preuves de vérification et des compteurs d'envoi.
 * Les codes ne sont JAMAIS conservés en clair : seul un HMAC-SHA256 (clé secrète du serveur) est gardé.
 * Pour plusieurs instances du serveur, remplacer cette classe par un store partagé (Redis) en gardant la même interface.
 */
export class OtpStore {
  constructor(config, now = Date.now) {
    this.cfg = config; this.now = now;
    this.challenges = new Map();  // id -> défi
    this.latest = new Map();      // `${purpose}:${e-mail}` -> id du dernier défi
    this.proofs = new Map();      // jeton -> preuve (usage unique)
    this.sends = new Map();       // clé -> horodatages (ms)
    this.day = { key: '', count: 0 };
  }

  static generateCode() { return String(crypto.randomInt(100000, 1000000)); }
  mac(id, code) { return crypto.createHmac('sha256', this.cfg.hmacSecret).update(`${id}:${code}`).digest(); }

  /* ---------- limites d'envoi ---------- */
  rateKey(purpose, target) { return `${purpose}:${target}`; }
  recent(key) {
    const w = this.cfg.otp.windowSec * 1000, now = this.now();
    const list = (this.sends.get(key) ?? []).filter((t) => now - t < w);
    list.length ? this.sends.set(key, list) : this.sends.delete(key);
    return list;
  }
  /** Vérifie les limites SANS les consommer. → null | { error, retryAfterSec } */
  checkSend(purpose, target) {
    const o = this.cfg.otp, now = this.now(), list = this.recent(this.rateKey(purpose, target));
    const last = list.length ? Math.max(...list) : 0;
    if (last && now - last < o.cooldownSec * 1000) return { error: 'cooldown', retryAfterSec: Math.ceil((last + o.cooldownSec * 1000 - now) / 1000) };
    if (list.length >= o.maxSendsPerWindow) return { error: 'limit', retryAfterSec: Math.ceil((Math.min(...list) + o.windowSec * 1000 - now) / 1000) };
    const dk = new Date(now).toISOString().slice(0, 10);
    if (this.day.key !== dk) this.day = { key: dk, count: 0 };
    if (this.day.count >= o.maxSendsPerDay) return { error: 'daily', retryAfterSec: 3600 };
    return null;
  }
  /** Réserve un envoi (compteurs) ; renvoie une fonction pour l'annuler si le fournisseur échoue. */
  reserve(purpose, target) {
    const key = this.rateKey(purpose, target), t = this.now();
    this.sends.set(key, [...this.recent(key), t]); this.day.count++;
    return () => {
      const l = this.sends.get(key) ?? []; const i = l.lastIndexOf(t); if (i >= 0) l.splice(i, 1);
      this.day.count = Math.max(0, this.day.count - 1);
    };
  }

  /* ---------- défis ---------- */
  create({ purpose, email, code }) {
    const id = b64(24), now = this.now();
    const lk = this.rateKey(purpose, email), prev = this.latest.get(lk);
    if (prev) this.challenges.delete(prev);                 // un nouvel envoi invalide l'ancien code
    this.challenges.set(id, { id, purpose, email, hash: this.mac(id, code), exp: now + this.cfg.otp.ttlSec * 1000, attempts: 0 });
    this.latest.set(lk, id);
    return { id, expiresInSec: this.cfg.otp.ttlSec };
  }
  drop(id) { const c = this.challenges.get(id); if (c) { this.challenges.delete(id); for (const [k, v] of this.latest) if (v === id) this.latest.delete(k); } }

  /** → { result: 'ok'|'bad'|'expired'|'locked'|'none', proof?, attemptsLeft? } */
  verify(id, code) {
    const c = this.challenges.get(id);
    if (!c) return { result: 'none' };
    if (this.now() > c.exp) { this.drop(id); return { result: 'expired' }; }
    if (c.attempts >= this.cfg.otp.maxAttempts) { this.drop(id); return { result: 'locked' }; }
    const good = code !== null && crypto.timingSafeEqual(this.mac(id, code), c.hash);
    if (!good) {
      c.attempts++;
      if (c.attempts >= this.cfg.otp.maxAttempts) { this.drop(id); return { result: 'locked' }; }
      return { result: 'bad', attemptsLeft: this.cfg.otp.maxAttempts - c.attempts };
    }
    this.drop(id);                                           // un code ne sert qu'une fois
    const proof = b64(32);
    this.proofs.set(proof, { purpose: c.purpose, email: c.email, exp: this.now() + this.cfg.otp.proofTtlSec * 1000 });
    return { result: 'ok', proof };
  }

  /** Utilise une preuve (une seule fois). Elle doit correspondre à l'usage et à l'adresse e-mail vérifiée. */
  consume({ proof, purpose, email }) {
    const p = this.proofs.get(proof);
    if (!p) return false;
    this.proofs.delete(proof);
    return this.now() <= p.exp && p.purpose === purpose && p.email === email;
  }

  sweep() {
    const now = this.now();
    for (const [id, c] of this.challenges) if (now > c.exp) this.drop(id);
    for (const [k, p] of this.proofs) if (now > p.exp) this.proofs.delete(k);
    for (const k of [...this.sends.keys()]) this.recent(k);
  }
}
