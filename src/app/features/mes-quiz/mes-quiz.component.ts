import{Component,inject,signal,computed}from'@angular/core';import{RouterLink}from'@angular/router';
import{QuizService}from'../../core/services/quiz.service';import{NotificationService}from'../../core/services/notification.service';import{TPipe}from'../../shared/pipes/t.pipe';
/** Onglet "Mes quiz" : quiz créés (ou importés) par l'utilisateur, avec suppression d'un, de plusieurs ou de tous les quiz. */
@Component({selector:'qm-mes-quiz',imports:[RouterLink,TPipe],templateUrl:'./mes-quiz.component.html',styleUrl:'./mes-quiz.component.scss'})
export class MesQuizComponent{
 qs=inject(QuizService);private n=inject(NotificationService);
 list=computed(()=>this.qs.mine());
 sel=signal<Set<string>>(new Set());
 /** ids à supprimer en attente de confirmation (null = pas de boîte de dialogue). */
 ask=signal<string[]|null>(null);
 all=computed(()=>this.list().length>0&&this.list().every(q=>this.sel().has(q.id)));
 toggle(id:string){this.sel.update(v=>{const c=new Set(v);c.has(id)?c.delete(id):c.add(id);return c})}
 toggleAll(){this.sel.set(this.all()?new Set():new Set(this.list().map(q=>q.id)))}
 askSelected(){this.ask.set([...this.sel()].filter(id=>this.list().some(q=>q.id===id)))}
 askAll(){this.ask.set(this.list().map(q=>q.id))}
 confirm(){const ids=this.ask();if(!ids?.length)return;this.qs.remove(ids);this.sel.set(new Set());this.n.push('my.deleted','success',{n:ids.length});this.ask.set(null)}
}
