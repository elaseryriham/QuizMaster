import{Injectable,inject,signal}from'@angular/core';
import{OTP_API_URL}from'../config/app.constants';import{LanguageService}from'./language.service';
export type OtpPurpose='signup'|'reset';
export type VerifyResult='ok'|'bad'|'expired'|'locked'|'none'|'error';
export interface OtpStatus{email:boolean;ttlSec:number;resendAfterSec:number;maxAttempts:number}
export type SendResult={ok:true}|{ok:false;reason:'cooldown'|'limit'|'daily'|'unavailable'|'delivery'|'network'|'invalid';waitSec:number};
interface Pending{email:string;remote:boolean;challengeId:string;masked:string;expiresAt:number;resendAt:number;tries:number;proof:string}
/**
 * Client du backend OTP (/server). Le navigateur ne génère, ne connaît et ne vérifie JAMAIS un code : il envoie des demandes
 * et transmet ce que l'utilisateur saisit. Le code part par e-mail (EmailJS, appelé depuis le serveur) ; aucune clé n'existe dans le frontend.
 * `deliver=false` : « mot de passe oublié » pour un compte inexistant → aucune demande réelle, mais le même écran
 * (pour ne pas révéler quels comptes existent) ; ce code-là ne sera jamais valide.
 */
@Injectable({providedIn:'root'})
export class OtpService{
 private lang=inject(LanguageService);
 /** null = pas encore chargé · 'down' = backend injoignable · sinon l'état du service d'envoi d'e-mails. */
 status=signal<OtpStatus|'down'|null>(null);
 private pending=new Map<OtpPurpose,Pending>();
 private tick=signal(0);
 private async call(path:string,init?:RequestInit){
  try{const r=await fetch(OTP_API_URL+path,{...init,headers:{'Content-Type':'application/json'}});
   return{status:r.status,data:await r.json().catch(()=>({}))as any}}catch{return null}}
 /** Interroge le backend : le service d'envoi d'e-mails est-il joignable et configuré ? */
 async loadStatus(){
  const r=await this.call('/status');
  this.status.set(r?.status===200&&typeof r.data?.email==='boolean'?{email:r.data.email,ttlSec:r.data.ttlSec,resendAfterSec:r.data.resendAfterSec,maxAttempts:r.data.maxAttempts}:'down')}
 /** Le service peut-il envoyer des codes ? */
 ready=()=>{const s=this.status();return !!s&&s!=='down'&&s.email};
 /** Envoie un code par e-mail (EmailJS, via le backend). */
 async send(p:OtpPurpose,email:string,deliver=true):Promise<SendResult>{
  const ttl=this.ttlSec(),cd=this.cooldownSec();
  if(!deliver){this.pending.set(p,{email,remote:false,challengeId:'',masked:'',expiresAt:Date.now()+ttl*1000,resendAt:Date.now()+cd*1000,tries:0,proof:''});this.tick.update(x=>x+1);return{ok:true}}
  const r=await this.call('/send',{method:'POST',body:JSON.stringify({purpose:p,email,lang:this.lang.lang(),tz:Intl.DateTimeFormat().resolvedOptions().timeZone})});
  if(!r)return{ok:false,reason:'network',waitSec:0};
  if(r.status===200){const d=r.data;this.pending.set(p,{email,remote:true,challengeId:d.challengeId,masked:d.maskedTarget??'',expiresAt:Date.now()+d.expiresInSec*1000,resendAt:Date.now()+d.resendAfterSec*1000,tries:0,proof:''});this.tick.update(x=>x+1);return{ok:true}}
  const e=r.data?.error,w=Number(r.data?.retryAfterSec)||0;
  if(e==='cooldown'){const x=this.pending.get(p);if(x)x.resendAt=Date.now()+w*1000;this.tick.update(x=>x+1);return{ok:false,reason:'cooldown',waitSec:w}}
  if(r.status===429)return{ok:false,reason:e==='daily'?'daily':'limit',waitSec:w};
  if(e==='email_unavailable')return{ok:false,reason:'unavailable',waitSec:0};
  if(e==='delivery_failed'||r.status>=500)return{ok:false,reason:'delivery',waitSec:0};
  return{ok:false,reason:'invalid',waitSec:0}}
 /** Renvoie un code à la même adresse (le serveur invalide l'ancien code et applique délai + limites). */
 resend(p:OtpPurpose,deliver=true){const x=this.pending.get(p);return x?this.send(p,x.email,deliver):Promise.resolve<SendResult>({ok:false,reason:'invalid',waitSec:0})}
 /** Vérifie le code saisi (contrôle fait par le serveur : expiration, nombre d'essais). */
 async verify(p:OtpPurpose,code:string):Promise<VerifyResult>{
  const x=this.pending.get(p);if(!x)return'none';
  if(Date.now()>x.expiresAt){this.pending.delete(p);return'expired'}
  if(!x.remote){x.tries++;if(x.tries>=5){this.pending.delete(p);return'locked'}return'bad'}
  const r=await this.call('/verify',{method:'POST',body:JSON.stringify({challengeId:x.challengeId,code:code.trim()})});
  const v=r?.data?.result;
  if(!r||r.status!==200||!['ok','bad','expired','locked','none'].includes(v))return'error';
  if(v==='ok'){x.proof=r.data.proof;return'ok'}
  if(v!=='bad')this.pending.delete(p);
  return v}
 /** Code validé et encore utilisable ? */
 isVerified=(p:OtpPurpose)=>!!this.pending.get(p)?.proof;
 /**
  * Dernière étape (création du compte / nouveau mot de passe) : fait « brûler » la preuve par le serveur — usage unique, liée
  * à l'adresse e-mail vérifiée. Renvoie false si elle est absente, expirée, déjà utilisée ou ne correspond pas.
  */
 async consume(p:OtpPurpose,expectEmail?:string):Promise<boolean>{
  const x=this.pending.get(p);this.pending.delete(p);this.tick.update(v=>v+1);
  if(!x?.proof)return false;
  if(expectEmail!==undefined&&expectEmail!==x.email)return false;
  const r=await this.call('/consume',{method:'POST',body:JSON.stringify({proof:x.proof,purpose:p,email:x.email})});
  return r?.status===200&&r.data?.ok===true}
 /** Informations d'affichage de l'écran de saisie du code. */
 state(p:OtpPurpose){this.tick();const x=this.pending.get(p);return x?{masked:x.masked,email:x.email,minutes:Math.max(1,Math.round((x.expiresAt-Date.now())/60000)),remote:x.remote}:null}
 cooldownLeft(p:OtpPurpose){this.tick();const x=this.pending.get(p);return x?Math.max(0,Math.ceil((x.resendAt-Date.now())/1000)):0}
 discard(p:OtpPurpose){this.pending.delete(p);this.tick.update(x=>x+1)}
 private ttlSec(){const i=this.status();return i&&i!=='down'?i.ttlSec:600}
 private cooldownSec(){const i=this.status();return i&&i!=='down'?i.resendAfterSec:60}
}
/** Message d'erreur (clé i18n + paramètres) correspondant à un envoi refusé. */
export function sendErrorMessage(r:Extract<SendResult,{ok:false}>):{k:string;p?:Record<string,string|number>}{
 switch(r.reason){
  case'cooldown':return{k:'otp.err.cooldown',p:{s:r.waitSec}};
  case'limit':return{k:'otp.err.limit',p:{m:Math.max(1,Math.ceil(r.waitSec/60))}};
  case'daily':return{k:'otp.err.daily'};
  case'unavailable':return{k:'otp.err.unavailable'};
  case'delivery':return{k:'otp.err.delivery'};
  case'network':return{k:'otp.err.network'};
  default:return{k:'otp.err.invalid'}}}
