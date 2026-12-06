import{Component,inject,signal,computed}from'@angular/core';import{RouterLink}from'@angular/router';import{FormsModule}from'@angular/forms';
import{ResultService}from'../../core/services/result.service';import{QuizService}from'../../core/services/quiz.service';import{NotificationService}from'../../core/services/notification.service';import{TPipe}from'../../shared/pipes/t.pipe';
@Component({selector:'qm-historique',imports:[RouterLink,FormsModule,TPipe],templateUrl:'./historique.component.html',styleUrl:'./historique.component.scss'})
export class HistoriqueComponent{
 rs=inject(ResultService);private qs=inject(QuizService);private n=inject(NotificationService);search=signal('');min=signal(0);
 /** null = pas de confirmation ; 'all' = tout l'historique ; sinon id du résultat à supprimer. */
 ask=signal<string|null>(null);
 title=(id:string)=>this.qs.get(id)?.title??'—';
 list=computed(()=>this.rs.mine().filter(r=>r.percent>=this.min()&&this.title(r.quizId).toLowerCase().includes(this.search().toLowerCase())));
 confirm(){const a=this.ask();if(!a)return;if(a==='all'){this.rs.clearMine();this.n.push('hist.cleared','success')}else{this.rs.remove(a);this.n.push('hist.removed','success')}this.ask.set(null)}
}
