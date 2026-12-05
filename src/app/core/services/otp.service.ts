import{Injectable,inject}from'@angular/core';
import{StorageService}from'./storage.service';import{EmailService}from'./email.service';
import{KEYS}from'../config/app.constants';import{OTP}from'../config/email.config';
export type OtpPurpose='signup'|'reset';
export type SendResult={ok:true}|{ok:false;reason:'cooldown'|'limit'|'mail';waitSec:number};
export type VerifyResult='ok'|'bad'|'expired'|'locked'|'none';
interface Pending{email:string;hash:string;salt:string;exp:number;tries:number;ok:boolean}
const norm=(e:string)=>e.trim().toLowerCase();
/**
 * Codes OTP à 6 chiffres générés dans le navigateur et envoyés par EmailJS (sans backend).
 * - un seul code actif par usage (inscription / mot de passe oublié) ; un nouvel envoi invalide l'ancien ;
 * - validité 15 min, 5 essais max, délai de 60 s entre deux envois, 5 envois / 15 min par adresse ;
 * - le code n'est jamais gardé en clair (empreinte SHA-256 salée en mémoire uniquement).
 * Limite assumée : sans serveur, la vérification reste côté navigateur (suffisant pour un projet de formation).
 */
@Injectable({providedIn:'root'})
export class OtpService{
 private s=inject(StorageService);private mail=inject(EmailService);
 private pending=new Map<OtpPurpose,Pending>();
 private gen(){const a=new Uint32Array(1),lim=Math.floor(2**32/900000)*900000;do{crypto.getRandomValues(a)}while(a[0]>=lim);return String(100000+a[0]%900000)}
 private async hash(v:string){if(!globalThis.crypto?.subtle)return v;
  const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
 /* ---- limitation des envois (persistée : recharger la page ne contourne pas la limite) ---- */
 private rate(){const now=Date.now();const r=this.s.get<Record<string,number[]>>(KEYS.otpRate,{});
  for(const k of Object.keys(r)){r[k]=r[k].filter(t=>now-t<OTP.windowMs);if(!r[k].length)delete r[k]}return r}
 private key=(p:OtpPurpose,e:string)=>p+':'+e;
 /** Secondes à attendre avant de pouvoir renvoyer un code (0 = possible). */
 cooldownLeft(p:OtpPurpose,email:string){const l=this.rate()[this.key(p,norm(email))];if(!l?.length)return 0;
  return Math.max(0,Math.ceil((Math.max(...l)+OTP.cooldownMs-Date.now())/1000))}
 private blocked(p:OtpPurpose,e:string):SendResult|null{const r=this.rate(),now=Date.now();const mine=r[this.key(p,e)]??[];
  const cd=this.cooldownLeft(p,e);if(cd>0)return{ok:false,reason:'cooldown',waitSec:cd};
  if(mine.length>=OTP.maxPerEmail)return{ok:false,reason:'limit',waitSec:Math.ceil((Math.min(...mine)+OTP.windowMs-now)/1000)};
  const all=Object.values(r).flat();if(all.length>=OTP.maxGlobal)return{ok:false,reason:'limit',waitSec:Math.ceil((Math.min(...all)+OTP.windowMs-now)/1000)};
  return null}
 private record(p:OtpPurpose,e:string){const r=this.rate();const k=this.key(p,e);r[k]=[...(r[k]??[]),Date.now()];this.s.set(KEYS.otpRate,r)}
 /**
  * Génère un code, l'envoie à `email` et le mémorise. `deliver=false` : aucun e-mail réel (adresse sans compte lors d'un
  * « mot de passe oublié ») mais même comportement visible, pour ne pas révéler quels comptes existent.
  */
 async send(p:OtpPurpose,email:string,deliver=true):Promise<SendResult>{
  const e=norm(email);const b=this.blocked(p,e);if(b)return b;
  const code=this.gen(),salt=this.gen(),exp=Date.now()+OTP.ttlMs;
  if(deliver&&!(await this.mail.send(e,code,exp)))return{ok:false,reason:'mail',waitSec:0};
  this.pending.set(p,{email:e,hash:await this.hash(salt+code),salt,exp,tries:0,ok:false});
  this.record(p,e);return{ok:true}}
 /** Vérifie le code saisi. 'none' = aucun code demandé pour cette adresse (à présenter comme 'bad'). */
 async verify(p:OtpPurpose,email:string,code:string):Promise<VerifyResult>{
  const x=this.pending.get(p);if(!x||x.email!==norm(email))return'none';
  if(Date.now()>x.exp){this.pending.delete(p);return'expired'}
  if(x.tries>=OTP.maxTries){this.pending.delete(p);return'locked'}
  if(x.ok)return'ok';
  if(!/^\d{6}$/.test(code.trim())||await this.hash(x.salt+code.trim())!==x.hash){x.tries++;
   if(x.tries>=OTP.maxTries){this.pending.delete(p);return'locked'}return'bad'}
  x.ok=true;return'ok'}
 /** Vrai seulement si le code de cette adresse a été validé ET n'a pas expiré. */
 isVerified(p:OtpPurpose,email:string){const x=this.pending.get(p);return !!x&&x.ok&&x.email===norm(email)&&Date.now()<=x.exp}
 /** Utilise la vérification une seule fois : renvoie true et efface le code si l'adresse est bien vérifiée. */
 consume(p:OtpPurpose,email:string){const ok=this.isVerified(p,email);if(ok)this.pending.delete(p);return ok}
}
