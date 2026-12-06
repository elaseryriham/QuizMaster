import{Component,inject,signal,OnDestroy}from'@angular/core';import{NgTemplateOutlet}from'@angular/common';import{FormsModule}from'@angular/forms';
import{LiveQuizService}from'../../core/services/live-quiz.service';import{QuizService}from'../../core/services/quiz.service';import{NotificationService}from'../../core/services/notification.service';
import{TPipe}from'../../shared/pipes/t.pipe';
@Component({selector:'qm-live-quiz',imports:[FormsModule,TPipe,NgTemplateOutlet],templateUrl:'./live-quiz.component.html',styleUrl:'./live-quiz.component.scss'})
export class LiveQuizComponent implements OnDestroy{
 l=inject(LiveQuizService);qs=inject(QuizService);private n=inject(NotificationService);
 quizId=signal(this.qs.quizzes()[0].id);code=signal('');
 constructor(){this.l.onRoomClosed(()=>this.n.push('live.closed','warning'))}
 join(){const r=this.l.join(this.code().trim());if(r!=='ok')this.n.push('live.err.'+r,'error')}
 async copy(){try{await navigator.clipboard.writeText(this.l.code());this.n.push('live.copied','success')}catch{}}
 async share(){const text=this.l.code();if(navigator.share){try{await navigator.share({title:'QuizMaster Live',text:'QuizMaster Live — code: '+text})}catch{}}else this.copy()}
 ngOnDestroy(){this.l.reset()}
}
