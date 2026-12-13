import{Component,inject,signal,computed}from'@angular/core';import{ActivatedRoute,RouterLink}from'@angular/router';import{DatePipe}from'@angular/common';
import{AuthService}from'../../core/services/auth.service';import{ResultService}from'../../core/services/result.service';import{QuizService}from'../../core/services/quiz.service';
import{XP_PER_LEVEL}from'../../core/config/app.constants';import{GamificationService}from'../../core/services/gamification.service';import{TPipe}from'../../shared/pipes/t.pipe';import{fullName,initials}from'../../shared/utils/user-name';
/** Détail d'un étudiant : profil, quiz passés, résultats, performances et travail réalisé (réponses question par question). */
@Component({selector:'qm-suivi-etudiant',imports:[RouterLink,DatePipe,TPipe],templateUrl:'./suivi-etudiant.component.html',styleUrl:'./suivi-etudiant.component.scss'})
export class SuiviEtudiantComponent{
 private a=inject(AuthService);private rs=inject(ResultService);private qs=inject(QuizService);g=inject(GamificationService);fullName=fullName;initials=initials;
 private id=inject(ActivatedRoute).snapshot.paramMap.get('id')??'';
 u=computed(()=>this.a.students().find(x=>x.id===this.id)??null);
 results=computed(()=>this.rs.forUser(this.id));
 open=signal<string|null>(null);
 count=computed(()=>this.results().length);
 avg=computed(()=>this.count()?Math.round(this.results().reduce((t,r)=>t+r.percent,0)/this.count()):0);
 best=computed(()=>Math.max(0,...this.results().map(r=>r.percent)));
 minutes=computed(()=>Math.round(this.results().reduce((t,r)=>t+r.timeSec,0)/60));
 rank=computed(()=>this.rs.ranking().findIndex(x=>x.id===this.id)+1);
 series=computed(()=>[...this.results()].reverse().slice(-10).map(r=>r.percent));
 line=computed(()=>{const s=this.series();return s.map((p,i)=>`${s.length>1?i*(300/(s.length-1)):150},${100-p}`).join(' ')});
 byCat=computed(()=>{const m=new Map<string,number[]>();this.results().forEach(r=>{const c=this.qs.get(r.quizId)?.category;if(c)m.set(c,[...(m.get(c)??[]),r.percent])});
  return[...m].map(([name,v])=>({name,avg:Math.round(v.reduce((a,b)=>a+b,0)/v.length)}))});
 title=(id:string)=>this.qs.get(id)?.title??'—';
 category=(id:string)=>this.qs.get(id)?.category??'';
 correct=(r:{answers:{correct:boolean}[]})=>r.answers.filter(x=>x.correct).length;
 toggle(id:string){this.open.update(v=>v===id?null:id)}
 /** Détail d'un résultat : question, réponse de l'étudiant, bonne réponse. */
 detail(r:{quizId:string;answers:{questionId:string;answerId:string|null;correct:boolean;cheated?:boolean}[]}){
  const q=this.qs.get(r.quizId);if(!q)return[];
  return r.answers.map((x,i)=>{const qu=q.questions[i];return{n:i+1,text:qu?.text??'—',given:x.cheated?null:qu?.answers.find(a=>a.id===x.answerId)?.text??null,good:qu?.answers.find(a=>a.correct)?.text??'',ok:x.correct,cheated:!!x.cheated}})}
 level=(xp:number)=>Math.floor(xp/XP_PER_LEVEL)+1;
 hasQuiz=(id:string)=>!!this.qs.get(id);
}
