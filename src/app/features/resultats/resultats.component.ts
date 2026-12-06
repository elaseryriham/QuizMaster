import{Component,inject}from'@angular/core';import{ActivatedRoute,Router,RouterLink}from'@angular/router';
import{ResultService}from'../../core/services/result.service';import{QuizService}from'../../core/services/quiz.service';import{GamificationService}from'../../core/services/gamification.service';
import{AuthService}from'../../core/services/auth.service';import{TPipe}from'../../shared/pipes/t.pipe';
@Component({selector:'qm-resultats',imports:[RouterLink,TPipe],templateUrl:'./resultats.component.html',styleUrl:'./resultats.component.scss'})
export class ResultatsComponent{
 private id=inject(ActivatedRoute).snapshot.paramMap.get('id')??'';
 rs=inject(ResultService);res=this.rs.byId(this.id);quiz=this.res?inject(QuizService).get(this.res.quizId):undefined;
 g=inject(GamificationService);a=inject(AuthService);
 correct=this.res?.answers.filter(x=>x.correct).length??0;wrong=(this.res?.answers.length??0)-this.correct;
 confetti=Array.from({length:40},(_,i)=>({l:Math.random()*100,d:Math.random()*2,c:['#2563eb','#38bdf8','#f59e0b','#10b981','#ef4444'][i%5]}));
 constructor(){if(!this.res)inject(Router).navigate(['/historique'])}
 badge=(id:string)=>this.g.badges.find(b=>b.id===id);
 ans=(qi:number,aid:string|null)=>this.quiz?.questions[qi].answers.find(x=>x.id===aid)?.text??'—';
 good=(qi:number)=>this.quiz?.questions[qi].answers.find(x=>x.correct)?.text;
 feedback(){const p=this.res?.percent??0;return p>=80?'fb.great':p>=50?'fb.ok':'fb.low'}
 fmt=(s:number)=>`${Math.floor(s/60)}m ${s%60}s`;
}
