import{Component,inject}from'@angular/core';import{RouterLink}from'@angular/router';
import{QuizService}from'../../core/services/quiz.service';import{ResultService}from'../../core/services/result.service';import{TPipe}from'../../shared/pipes/t.pipe';
@Component({selector:'qm-categories',imports:[RouterLink,TPipe],templateUrl:'./categories.component.html',styleUrl:'./categories.component.scss'})
export class CategoriesComponent{
 qs=inject(QuizService);rs=inject(ResultService);
 info(name:string){const qz=this.qs.quizzes().filter(q=>q.category===name);
  const done=qz.filter(q=>this.rs.mine().some(r=>r.quizId===q.id)).length;
  return{count:qz.length,questions:qz.reduce((t,q)=>t+q.questions.length,0),pct:qz.length?Math.round(done/qz.length*100):0}}
}
