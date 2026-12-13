import{Injectable,inject,signal,computed}from'@angular/core';
import{QuizService}from'./quiz.service';import{AuthService}from'./auth.service';
import{fullName}from'../../shared/utils/user-name';import{LiveRoom,LiveParticipant}from'../../shared/models/live-session.model';
export type LiveStep='home'|'lobby'|'countdown'|'question'|'reveal'|'final';
export type JoinResult='ok'|'invalid'|'notfound'|'started';
const R='qm_live_room_',P='qm_live_p_',CD=3000,QT=15000,RV=4000,MAX_Q=5,TTL=6*3600e3;
/**
 * Live Quiz protégé par un code de jeu.
 * Seuls les joueurs qui saisissent le code de la salle apparaissent dans la salle : plus aucun faux joueur.
 * Synchronisation via localStorage → fonctionne entre onglets/fenêtres du MÊME navigateur (application sans serveur).
 * Pour jouer entre appareils, remplacer rd()/wr()/scan() par un backend temps réel (WebSocket, Firebase…).
 */
@Injectable({providedIn:'root'})
export class LiveQuizService{
 private qs=inject(QuizService);private a=inject(AuthService);
 readonly tabId=crypto.randomUUID();
 room=signal<LiveRoom|null>(null);parts=signal<LiveParticipant[]>([]);isHost=signal(false);now=signal(Date.now());
 step=computed<LiveStep>(()=>this.room()?.phase??'home');
 code=computed(()=>this.room()?.code??'');
 qIdx=computed(()=>this.room()?.qIdx??0);
 quiz=computed(()=>this.qs.get(this.room()?.quizId??''));
 questions=computed(()=>this.quiz()?.questions.slice(0,MAX_Q)??[]);
 q=computed(()=>this.questions()[this.qIdx()]);
 board=computed(()=>[...this.parts()].sort((x,y)=>y.score-x.score));
 me=computed(()=>this.parts().find(p=>p.id===this.tabId));
 picked=computed(()=>this.me()?.answers[this.qIdx()]??null);
 private el=()=>this.now()-(this.room()?.t0??0);
 count=computed(()=>Math.max(0,Math.ceil((CD-this.el())/1000)));
 left=computed(()=>{const r=this.room();return Math.max(0,Math.ceil(((r?.phase==='reveal'?RV:QT)-this.el())/1000))});
 private timer?:ReturnType<typeof setInterval>;private err:(k:string)=>void=()=>{};
 private rd<T>(k:string):T|null{try{const v=localStorage.getItem(k);return v?JSON.parse(v):null}catch{return null}}
 private wr(k:string,v:unknown){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}
 private scan(code:string){const out:LiveParticipant[]=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i)!;if(k.startsWith(P+code+'_')){const p=this.rd<LiveParticipant>(k);if(p)out.push(p)}}return out}
 private purge(){for(let i=localStorage.length-1;i>=0;i--){const k=localStorage.key(i);if(k?.startsWith(R)){const r=this.rd<LiveRoom>(k);if(!r||Date.now()-r.createdAt>TTL){localStorage.removeItem(k);if(r)this.scan(r.code).forEach(p=>localStorage.removeItem(P+r.code+'_'+p.id))}}}}
 private myName=()=>fullName(this.a.user())||'?';
 private saveMe(p:LiveParticipant){this.wr(P+this.room()!.code+'_'+p.id,p)}
 /** Crée une salle et renvoie son code à partager. */
 create(quizId:string){
  this.reset();this.purge();let code='';do{code=String(Math.floor(100000+Math.random()*900000))}while(localStorage.getItem(R+code));
  const r:LiveRoom={code,host:this.tabId,quizId,phase:'lobby',qIdx:0,t0:Date.now(),createdAt:Date.now()};
  this.wr(R+code,r);this.room.set(r);this.isHost.set(true);
  this.saveMe({id:this.tabId,name:this.myName(),score:0,answers:{}});this.parts.set(this.scan(code));this.run()}
 /** Rejoint une salle avec son code. */
 join(code:string):JoinResult{
  if(!/^\d{6}$/.test(code))return'invalid';this.reset();this.purge();
  const r=this.rd<LiveRoom>(R+code);if(!r||!this.qs.get(r.quizId))return'notfound';if(r.phase!=='lobby')return'started';
  this.room.set(r);this.isHost.set(false);this.saveMe({id:this.tabId,name:this.myName(),score:0,answers:{}});this.parts.set(this.scan(code));this.run();return'ok'}
 onRoomClosed(fn:()=>void){this.err=k=>fn()}
 start(){const r=this.room();if(!r||!this.isHost()||r.phase!=='lobby')return;this.setRoom({...r,phase:'countdown',t0:Date.now()})}
 private setRoom(r:LiveRoom){this.wr(R+r.code,r);this.room.set(r)}
 private run(){clearInterval(this.timer);this.timer=setInterval(()=>this.tick(),250)}
 private tick(){
  const c=this.room()?.code;if(!c)return;this.now.set(Date.now());
  const stored=this.rd<LiveRoom>(R+c);
  if(!stored){if(!this.isHost()){this.reset();this.err('closed')}return}
  if(!this.isHost())this.room.update(r=>JSON.stringify(r)===JSON.stringify(stored)?r:stored);
  const ps=this.scan(c);if(JSON.stringify(ps)!==JSON.stringify(this.parts()))this.parts.set(ps);
  if(this.isHost())this.hostStep(stored)}
 private hostStep(r:LiveRoom){
  const e=Date.now()-r.t0,last=this.questions().length-1;
  if(r.phase==='countdown'&&e>=CD)this.setRoom({...r,phase:'question',qIdx:0,t0:Date.now()});
  else if(r.phase==='question'){const all=this.parts().length>0&&this.parts().every(p=>p.answers[r.qIdx]!==undefined);
   if(e>=QT||(all&&e>=1000))this.setRoom({...r,phase:'reveal',t0:Date.now()})}
  else if(r.phase==='reveal'&&e>=RV)this.setRoom(r.qIdx<last?{...r,phase:'question',qIdx:r.qIdx+1,t0:Date.now()}:{...r,phase:'final',t0:Date.now()})}
 pick(id:string){
  const m=this.me(),q=this.q();if(this.step()!=='question'||!m||!q||m.answers[this.qIdx()]!==undefined)return;
  const ok=q.answers.find(x=>x.id===id)?.correct;
  const np:LiveParticipant={...m,answers:{...m.answers,[this.qIdx()]:id},score:m.score+(ok?100+this.left()*5:0)};
  this.saveMe(np);this.parts.update(l=>l.map(p=>p.id===np.id?np:p))}
 /** Quitte la salle (l'hôte ferme la salle pour tous). */
 reset(){
  clearInterval(this.timer);const r=this.room();
  if(r){if(this.isHost()){this.scan(r.code).forEach(p=>localStorage.removeItem(P+r.code+'_'+p.id));localStorage.removeItem(R+r.code)}else localStorage.removeItem(P+r.code+'_'+this.tabId)}
  this.room.set(null);this.parts.set([]);this.isHost.set(false)}
}
