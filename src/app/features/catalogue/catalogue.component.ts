import{Component,inject,signal,computed}from'@angular/core';import{ActivatedRoute,RouterLink}from'@angular/router';import{FormsModule}from'@angular/forms';
import{QuizService}from'../../core/services/quiz.service';import{ResultService}from'../../core/services/result.service';import{TPipe}from'../../shared/pipes/t.pipe';
@Component({selector:'qm-catalogue',imports:[RouterLink,FormsModule,TPipe],templateUrl:'./catalogue.component.html',styleUrl:'./catalogue.component.scss'})
export class CatalogueComponent{
 qs=inject(QuizService);rs=inject(ResultService);
 search=signal('');cat=signal(inject(ActivatedRoute).snapshot.queryParamMap.get('cat')??'');diff=signal('');sort=signal('title');
 list=computed(()=>{const s=this.search().toLowerCase();const order:Record<string,number>={Easy:1,Medium:2,Mixed:3,Hard:4};
  return this.qs.quizzes().filter(q=>(!s||(q.title+q.description).toLowerCase().includes(s))&&(!this.cat()||q.category===this.cat())&&(!this.diff()||q.difficulty===this.diff()))
  .sort((a,b)=>this.sort()==='duration'?a.durationMin-b.durationMin:this.sort()==='diff'?order[a.difficulty]-order[b.difficulty]:a.title.localeCompare(b.title))});
 icon=(c:string)=>this.qs.categories().find(x=>x.name===c)?.icon??'📘';
 reset(){this.search.set('');this.cat.set('');this.diff.set('')}
}
