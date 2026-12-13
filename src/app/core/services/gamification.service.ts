import{Injectable,inject,signal}from'@angular/core';
import{AuthService}from'./auth.service';import{ResultService}from'./result.service';import{NotificationService}from'./notification.service';
import{QuizService}from'./quiz.service';import{LanguageService}from'./language.service';
import{Badge}from'../../shared/models/badge.model';import{QuizResult}from'../../shared/models/result.model';
import badgesData from'../../../assets/data/badges.json';
@Injectable({providedIn:'root'})
export class GamificationService{
 private a=inject(AuthService);private r=inject(ResultService);private n=inject(NotificationService);private qs=inject(QuizService);private l=inject(LanguageService);
 badges:Badge[]=badgesData;
 /** Badges à célébrer (en mémoire seulement) : alimentée uniquement quand un badge est réellement débloqué, donc jamais rejouée à l'ouverture de la plateforme. */
 celebrate=signal<string[]>([]);
 private cele(ids:string[]){if(ids.length)this.celebrate.update(q=>[...q,...ids])}
 dismissCelebration(){this.celebrate.update(q=>q.slice(1))}
 /** Nom / description traduits d'un badge. */
 name=(id:string)=>this.l.t('badge.'+id);desc=(id:string)=>this.l.t('badged.'+id);
 xpFor(correct:number,percent:number){return correct*10+(percent>=80?50:0)+(percent===100?100:0)}
 /** Call BEFORE adding the result to ResultService. Returns new badge ids. */
 award(res:QuizResult,cheated:boolean){
  const u=this.a.user()!;const day=(d:Date)=>d.toISOString().slice(0,10);
  const today=day(new Date()),yest=day(new Date(Date.now()-864e5));
  const streak=u.lastActive===today?u.streak:u.lastActive===yest?u.streak+1:1;
  const xp=u.xp+res.xpEarned;const past=this.r.mine();const count=past.length+1;
  const cats=new Set(past.map(p=>this.qs.get(p.quizId)?.category).filter(Boolean));const cur=this.qs.get(res.quizId);if(cur)cats.add(cur.category);
  const perfects=past.filter(p=>p.percent===100).length+(res.percent===100?1:0);
  const speed=!!cur&&res.percent>=80&&res.timeSec<=cur.durationMin*30;
  const cond:Record<string,boolean>={first:count>=1,five:count>=5,ten:count>=10,twentyfive:count>=25,perfect:res.percent===100,perfect3:perfects>=3,speed,explorer:cats.size>=3,
   streak3:streak>=3,streak7:streak>=7,streak30:streak>=30,xp1000:xp>=1000,xp2500:xp>=2500,xp5000:xp>=5000,honest:!cheated};
  const fresh=this.badges.filter(b=>cond[b.id]&&!u.badges.includes(b.id)).map(b=>b.id);
  this.a.update({xp,streak,lastActive:today,badges:[...u.badges,...fresh]});
  this.n.push('notif.xp','success',{xp:res.xpEarned});
  fresh.forEach(id=>this.n.push('notif.badge','success',{name:this.name(id)}));this.cele(fresh);
  return fresh}
 /** Badge hors quiz (ex. "creator"). */
 grant(id:string){const u=this.a.user();if(!u||u.badges.includes(id))return;
  this.a.update({badges:[...u.badges,id]});this.n.push('notif.badge','success',{name:this.name(id)});this.cele([id])}
}
