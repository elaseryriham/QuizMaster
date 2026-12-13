import{Component,inject,computed}from'@angular/core';import{RouterLink}from'@angular/router';
import{ResultService}from'../../core/services/result.service';import{QuizService}from'../../core/services/quiz.service';import{AuthService}from'../../core/services/auth.service';import{TPipe}from'../../shared/pipes/t.pipe';
@Component({selector:'qm-statistiques',imports:[TPipe,RouterLink],templateUrl:'./statistiques.component.html',styleUrl:'./statistiques.component.scss'})
export class StatistiquesComponent{
 rs=inject(ResultService);qs=inject(QuizService);a=inject(AuthService);
 mine=this.rs.mine;
 best=computed(()=>Math.max(0,...this.mine().map(r=>r.percent)));
 time=computed(()=>Math.round(this.mine().reduce((t,r)=>t+r.timeSec,0)/60));
 ok=computed(()=>this.mine().reduce((t,r)=>t+r.answers.filter(x=>x.correct).length,0));
 ko=computed(()=>this.mine().reduce((t,r)=>t+r.answers.filter(x=>!x.correct).length,0));
 dash=computed(()=>{const t=this.ok()+this.ko();return t?(this.ok()/t)*251.3:0});
 series=computed(()=>[...this.mine()].reverse().slice(-10).map(r=>r.percent));
 line=computed(()=>{const s=this.series();return s.map((p,i)=>`${s.length>1?i*(300/(s.length-1)):150},${100-p}`).join(' ')});
 byCat=computed(()=>{const m=new Map<string,number[]>();this.mine().forEach(r=>{const c=this.qs.get(r.quizId)?.category;if(c)m.set(c,[...(m.get(c)??[]),r.percent])});
  return[...m].map(([name,v])=>({name,avg:Math.round(v.reduce((a,b)=>a+b,0)/v.length)}))});
 attempts=computed(()=>this.rs.all().length);
 platformAvg=computed(()=>this.attempts()?Math.round(this.rs.all().reduce((t,r)=>t+r.percent,0)/this.attempts()):0);
 popular=computed(()=>{const m=new Map<string,number>();this.rs.all().forEach(r=>m.set(r.quizId,(m.get(r.quizId)??0)+1));
  return[...m].sort((a,b)=>b[1]-a[1]).slice(0,5).map(([id,n])=>({id,n,title:this.qs.get(id)?.title??'—'}))});
}
