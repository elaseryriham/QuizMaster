import{Injectable,inject,signal,computed}from'@angular/core';
import{StorageService}from'./storage.service';import{KEYS,XP_PER_LEVEL,DEMO_USER_IDS}from'../config/app.constants';
import{OtpService}from'./otp.service';import{User}from'../../shared/models/user.model';
export type StudentAccessInput={firstName:string;lastName:string;email:string;studentId:string};
export type StudentAccessResult={ok:true;created:boolean}|{ok:false;reason:'professor'|'conflict'};
const same=(a?:string,b?:string)=>(a??'').trim().toLowerCase()===(b??'').trim().toLowerCase();
@Injectable({providedIn:'root'})
export class AuthService{
 private s=inject(StorageService);private otp=inject(OtpService);
 /** Comptes existants : ceux d'avant la mise à jour n'avaient pas de rôle → ils étaient tous inscrits avec mot de passe + OTP, donc professeurs. */
 users=signal<User[]>(this.s.get<User[]>(KEYS.users,[]).filter(u=>!DEMO_USER_IDS.includes(u.id)).map(u=>({...u,role:u.role??'professor'})));
 private sid=signal<string|null>(this.s.get<string|null>(KEYS.session,null));
 user=computed(()=>this.users().find(u=>u.id===this.sid())??null);
 isLoggedIn=computed(()=>!!this.user());
 isProfessor=computed(()=>this.user()?.role==='professor');
 students=computed(()=>this.users().filter(u=>u.role==='student'));
 level=computed(()=>Math.floor((this.user()?.xp??0)/XP_PER_LEVEL)+1);
 levelProgress=computed(()=>(((this.user()?.xp??0)%XP_PER_LEVEL)/XP_PER_LEVEL)*100);
 constructor(){this.persist()}
 private persist(){this.s.set(KEYS.users,this.users())}
 private open(id:string){const now=new Date().toISOString();this.users.update(l=>l.map(u=>u.id===id?{...u,lastAccess:now}:u));this.persist();this.sid.set(id);this.s.set(KEYS.session,id)}
 usernameTaken=(v:string)=>this.users().some(u=>!!u.username&&u.username.toLowerCase()===v.toLowerCase());
 apogeeTaken=(v:string)=>this.users().some(u=>same(u.apogee,v));
 emailTaken=(v:string)=>this.users().some(u=>u.email===v.toLowerCase());
 /** Identifiant (ID) généré pour un nouveau professeur — affiché dans la barre de navigation. */
 private newProfessorId(){let id='';do{id='PRF-'+String(crypto.getRandomValues(new Uint32Array(1))[0]%1_000_000).padStart(6,'0')}while(this.apogeeTaken(id));return id}
 /**
  * Crée un compte PROFESSEUR uniquement si le code OTP envoyé par e-mail vient d'être vérifié par le backend (preuve à usage unique,
  * liée à l'adresse e-mail saisie). Sinon renvoie false et ne crée rien.
  */
 async register(d:{firstName:string;lastName:string;email:string;password:string}):Promise<boolean>{
  const email=d.email.trim().toLowerCase();
  if(!(await this.otp.consume('signup',email)))return false;
  if(this.emailTaken(email))return false;
  const u:User={id:crypto.randomUUID(),role:'professor',firstName:d.firstName,lastName:d.lastName,apogee:this.newProfessorId(),email,
   password:btoa(d.password),emailVerified:true,xp:0,streak:1,badges:[],createdAt:new Date().toISOString()};
  this.users.update(l=>[...l,u]);this.persist();this.open(u.id);return true}
 /** Connexion des professeurs (e-mail, nom d'utilisateur ou ID + mot de passe). Les étudiants n'ont pas de mot de passe. */
 login(identifier:string,password:string){
  const i=identifier.trim().toLowerCase();
  const u=this.users().find(x=>x.role==='professor'&&(x.email===i||x.username?.toLowerCase()===i||x.apogee.toLowerCase()===i));
  if(!u||!u.password||u.password!==btoa(password))return false;
  this.open(u.id);return true}
 /**
  * Accès étudiant : nom, prénom, e-mail et ID — ni mot de passe ni OTP.
  * Un étudiant déjà connu (même e-mail ET même ID) retrouve son compte ; un e-mail ou un ID déjà pris par quelqu'un d'autre est refusé.
  */
 studentAccess(d:StudentAccessInput):StudentAccessResult{
  const email=d.email.trim().toLowerCase(),sid=d.studentId.trim(),firstName=d.firstName.trim(),lastName=d.lastName.trim();
  const hit=this.users().filter(u=>u.email===email||same(u.apogee,sid));
  if(hit.some(u=>u.role==='professor'))return{ok:false,reason:'professor'};
  if(hit.length>1||(hit.length===1&&!(hit[0].email===email&&same(hit[0].apogee,sid))))return{ok:false,reason:'conflict'};
  if(hit.length===1){const id=hit[0].id;this.users.update(l=>l.map(u=>u.id===id?{...u,firstName,lastName}:u));this.open(id);return{ok:true,created:false}}
  const u:User={id:crypto.randomUUID(),role:'student',firstName,lastName,email,apogee:sid,xp:0,streak:1,badges:[],createdAt:new Date().toISOString()};
  this.users.update(l=>[...l,u]);this.persist();this.open(u.id);return{ok:true,created:true}}
 logout(){this.sid.set(null);this.s.remove(KEYS.session)}
 update(patch:Partial<User>){const id=this.sid();this.users.update(l=>l.map(u=>u.id===id?{...u,...patch}:u));this.persist()}
 changePassword(cur:string,pw:string){const u=this.user();if(!u||!u.password||u.password!==btoa(cur))return false;this.update({password:btoa(pw)});return true}
 deleteAccount(){const id=this.sid();this.users.update(l=>l.filter(u=>u.id!==id));this.persist();this.logout()}

 /* ---- Mot de passe oublié (professeurs) : le code OTP est géré par le backend via OtpService (e-mail ; expiration, essais et renvois limités) ---- */
 /** Compte professeur correspondant à une adresse e-mail. */
 findProfessor=(email:string)=>this.users().find(u=>u.role==='professor'&&u.email===email.trim().toLowerCase());
 /** Après un code valide : change le mot de passe ET connecte l'utilisateur (redirection directe vers le Dashboard). */
 async completeReset(email:string,pw:string):Promise<boolean>{
  const e=email.trim().toLowerCase();const u=this.findProfessor(e);
  if(!(await this.otp.consume('reset',e))||!u)return false;
  this.users.update(l=>l.map(x=>x.id===u.id?{...x,password:btoa(pw)}:x));this.persist();
  this.open(u.id);return true}
}
