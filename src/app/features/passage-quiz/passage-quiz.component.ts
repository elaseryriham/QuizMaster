import{Component,inject,signal,computed,OnDestroy}from'@angular/core';import{ActivatedRoute,Router,RouterLink}from'@angular/router';
import{QuizService}from'../../core/services/quiz.service';import{ResultService}from'../../core/services/result.service';
import{AuthService}from'../../core/services/auth.service';import{GamificationService}from'../../core/services/gamification.service';
import{NotificationService}from'../../core/services/notification.service';import{AntiCheatService}from'../anti-cheat/anti-cheat.service';
import{GeolocationService,GeoStatus}from'../anti-cheat/geolocation.service';import{TPipe}from'../../shared/pipes/t.pipe';import{QuizResult}from'../../shared/models/result.model';
/** Durée par question ; SELECT_MS = temps pendant lequel le choix reste visible ; LEAVE_MS = durée de la sortie en fondu avant la question suivante. */
const Q_TIME=30,SELECT_MS=320,LEAVE_MS=220;
@Component({selector:'qm-passage-quiz',imports:[RouterLink,TPipe],templateUrl:'./passage-quiz.component.html',styleUrl:'./passage-quiz.component.scss'})
export class PassageQuizComponent implements OnDestroy{
 private qs=inject(QuizService);private rs=inject(ResultService);private auth=inject(AuthService);private g=inject(GamificationService);
 private n=inject(NotificationService);private ac=inject(AntiCheatService);private r=inject(Router);private geoSvc=inject(GeolocationService);geo=signal<GeoStatus>('ok');
 quiz=this.qs.get(inject(ActivatedRoute).snapshot.paramMap.get('id')??'');
 idx=signal(0);picked=signal<Record<string,string>>({});cheated=signal<Set<string>>(new Set());
 globalLeft=signal((this.quiz?.durationMin??1)*60);qLeft=signal(Q_TIME);confirm=signal(false);
 started=Date.now();private t?:ReturnType<typeof setInterval>;private rt?:ReturnType<typeof setTimeout>;done=false;
 /** Aucune correction pendant le quiz : un clic enregistre le choix puis enchaîne seul sur la question suivante. `busy` bloque les doubles clics. */
 busy=signal(false);leaving=signal(false);
 q=computed(()=>this.quiz!.questions[this.idx()]);
 locked=computed(()=>this.cheated().has(this.q().id));
 progress=computed(()=>((this.idx()+1)/(this.quiz?.questions.length??1))*100);
 answered=computed(()=>Object.keys(this.picked()).length);
 constructor(){if(!this.quiz){this.r.navigate(['/catalogue']);return}
  const area=this.quiz.area;if(this.quiz.requiresLocation&&area){this.geo.set('checking');this.geoSvc.check(area).then(st=>{this.geo.set(st);if(st==='ok')this.begin()})}else this.begin()}
 begin(){this.t=setInterval(()=>{this.globalLeft.update(v=>v-1);this.qLeft.update(v=>v-1);
   if(this.globalLeft()<=0)this.submit();else if(this.qLeft()<=0)this.next(true)},1000);
  this.ac.start(()=>{if(this.done)return;const id=this.q().id;
   this.picked.update(p=>{const{[id]:_,...rest}=p;return rest});this.cheated.update(s=>new Set(s).add(id));
   this.n.push('warn.tab.notif','error');this.next(true)})}
 /**
  * Choix d'une réponse : (1) enregistrée et relue avant toute navigation, (2) verrouillage immédiat des clics suivants,
  * (3) courte pause où le choix reste visible (couleur neutre), (4) fondu de sortie, (5) question suivante — ou soumission à la dernière.
  */
 pick(aid:string){if(this.done||this.busy()||this.locked())return;
  const qid=this.q().id,at=this.idx();
  this.picked.update(p=>({...p,[qid]:aid}));
  if(this.picked()[qid]!==aid)return;
  this.busy.set(true);clearTimeout(this.rt);
  this.rt=setTimeout(()=>{if(this.done||this.idx()!==at)return;this.leaving.set(true);
   this.rt=setTimeout(()=>this.advance(at,qid,aid),LEAVE_MS)},SELECT_MS)}
 /** Dernier contrôle : la réponse est bien enregistrée pour CETTE question, puis on avance. */
 private advance(at:number,qid:string,aid:string){
  if(this.done||this.idx()!==at)return;
  if(this.picked()[qid]!==aid){this.busy.set(false);this.leaving.set(false);return}
  if(at<this.quiz!.questions.length-1)this.go(at+1);else this.submit()}
 /** Navigation à sens unique : on ne peut qu'avancer (pas de retour à une question précédente). */
 private go(i:number){if(i<=this.idx())return;clearTimeout(this.rt);this.busy.set(false);this.leaving.set(false);this.idx.set(i);this.qLeft.set(Q_TIME)}
 /** « Passer » : laisse la question sans réponse (facultatif — le passage est sinon automatique dès qu'une réponse est choisie). */
 skip(){if(this.busy()||this.done)return;if(this.idx()<this.quiz!.questions.length-1)this.go(this.idx()+1);else this.confirm.set(true)}
 /** Passe à la question suivante sans réponse. Automatique (temps écoulé / sortie de l'onglet) : à la dernière question, le quiz est soumis directement. */
 next(auto=false){if(this.idx()<this.quiz!.questions.length-1)this.go(this.idx()+1);else if(auto)this.submit();else this.confirm.set(true)}
 fmt=(s:number)=>`${Math.floor(Math.max(0,s)/60)}:${String(Math.max(0,s)%60).padStart(2,'0')}`;
 submit(){if(this.done)return;this.done=true;clearTimeout(this.rt);this.ac.stop();clearInterval(this.t);
  const q=this.quiz!;const ch=this.cheated();
  const answers=q.questions.map(x=>{const a=this.picked()[x.id]??null;return{questionId:x.id,answerId:a,correct:!!a&&!!x.answers.find(y=>y.id===a)?.correct,cheated:ch.has(x.id)}});
  const correct=answers.filter(a=>a.correct).length;const score=q.questions.reduce((t,x,i)=>t+(answers[i].correct?x.points:0),0);
  const total=q.questions.reduce((t,x)=>t+x.points,0);const percent=Math.round(score/total*100);
  const res:QuizResult={id:crypto.randomUUID(),userId:this.auth.user()!.id,quizId:q.id,score,total,percent,timeSec:Math.round((Date.now()-this.started)/1000),xpEarned:this.g.xpFor(correct,percent),date:new Date().toISOString(),answers};
  res.newBadges=this.g.award(res,ch.size>0);this.rs.add(res);this.r.navigate(['/resultats',res.id])}
 ngOnDestroy(){clearInterval(this.t);clearTimeout(this.rt);this.ac.stop()}
}
