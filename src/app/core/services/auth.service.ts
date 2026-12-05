import{Injectable,inject,signal,computed}from'@angular/core';
import{StorageService}from'./storage.service';import{KEYS,XP_PER_LEVEL,DEMO_USER_IDS}from'../config/app.constants';
import{OtpService}from'./otp.service';import{User}from'../../shared/models/user.model';
@Injectable({providedIn:'root'})
export class AuthService{
 private s=inject(StorageService);private otp=inject(OtpService);
 /** Uniquement de vrais comptes inscrits (les anciens comptes de démo sont purgés). */
 users=signal<User[]>(this.s.get<User[]>(KEYS.users,[]).filter(u=>!DEMO_USER_IDS.includes(u.id)));
 private sid=signal<string|null>(this.s.get<string|null>(KEYS.session,null));
 user=computed(()=>this.users().find(u=>u.id===this.sid())??null);
 isLoggedIn=computed(()=>!!this.user());
 level=computed(()=>Math.floor((this.user()?.xp??0)/XP_PER_LEVEL)+1);
 levelProgress=computed(()=>(((this.user()?.xp??0)%XP_PER_LEVEL)/XP_PER_LEVEL)*100);
 constructor(){this.persist()}
 private persist(){this.s.set(KEYS.users,this.users())}
 usernameTaken=(v:string)=>this.users().some(u=>u.username.toLowerCase()===v.toLowerCase());
 apogeeTaken=(v:string)=>this.users().some(u=>u.apogee===v);
 emailTaken=(v:string)=>this.users().some(u=>u.email===v.toLowerCase());
 /** Crée le compte UNIQUEMENT si l'adresse e-mail a été vérifiée par code OTP (sinon renvoie false et ne crée rien). */
 register(d:Omit<User,'id'|'xp'|'streak'|'badges'|'createdAt'|'emailVerified'>):boolean{
  if(!this.otp.consume('signup',d.email))return false;
  const u:User={...d,email:d.email.toLowerCase(),password:btoa(d.password),emailVerified:true,id:crypto.randomUUID(),xp:0,streak:1,badges:[],createdAt:new Date().toISOString()};
  this.users.update(l=>[...l,u]);this.persist();this.sid.set(u.id);this.s.set(KEYS.session,u.id);return true}
 login(identifier:string,password:string){
  const i=identifier.trim().toLowerCase();
  const u=this.users().find(x=>x.email===i||x.username.toLowerCase()===i||x.apogee===i);
  if(!u||u.password!==btoa(password))return false;
  this.sid.set(u.id);this.s.set(KEYS.session,u.id);return true}
 logout(){this.sid.set(null);this.s.remove(KEYS.session)}
 update(patch:Partial<User>){const id=this.sid();this.users.update(l=>l.map(u=>u.id===id?{...u,...patch}:u));this.persist()}
 changePassword(cur:string,pw:string){const u=this.user();if(!u||u.password!==btoa(cur))return false;this.update({password:btoa(pw)});return true}
 deleteAccount(){const id=this.sid();this.users.update(l=>l.filter(u=>u.id!==id));this.persist();this.logout()}

 /* ---- Mot de passe oublié : le code OTP est géré par OtpService (envoi EmailJS, expiration 15 min, limites de renvoi) ---- */
 /** Après un code valide : change le mot de passe ET connecte l'utilisateur (redirection directe vers le Dashboard). */
 completeReset(email:string,pw:string){
  const e=email.trim().toLowerCase();
  if(!this.otp.consume('reset',e))return false;
  const u=this.users().find(x=>x.email===e);if(!u)return false;
  this.users.update(l=>l.map(x=>x.id===u.id?{...x,password:btoa(pw)}:x));this.persist();
  this.sid.set(u.id);this.s.set(KEYS.session,u.id);return true}
}
