import{Component,inject,signal}from'@angular/core';import{FormsModule}from'@angular/forms';import{ActivatedRoute,RouterLink}from'@angular/router';import{DatePipe}from'@angular/common';
import{AiAssistantService}from'./ai-assistant.service';import{StorageService}from'../../core/services/storage.service';import{AuthService}from'../../core/services/auth.service';import{QuizService}from'../../core/services/quiz.service';import{TPipe}from'../../shared/pipes/t.pipe';
import{LanguageService}from'../../core/services/language.service';import{ChatMessage}from'../../shared/models/chat-message.model';
/**
 * Tuteur IA : explique en détail un quiz que l'utilisateur a déjà terminé et répond aux questions de suivi, uniquement sur ce quiz.
 * Le quiz à expliquer vient du bouton « Expliquer avec l'IA » de la page résultats (?result=…), sinon c'est le dernier quiz terminé ; un sélecteur permet de changer.
 */
@Component({selector:'qm-ai-assistant',imports:[FormsModule,RouterLink,TPipe,DatePipe],templateUrl:'./ai-assistant.component.html',styleUrl:'./ai-assistant.component.scss'})
export class AiAssistantComponent{
 private ai=inject(AiAssistantService);private s=inject(StorageService);qs=inject(QuizService);private uid=inject(AuthService).user()?.id;private lang=inject(LanguageService);
 history=this.ai.history;
 selected=signal<string|null>(null);msgs=signal<ChatMessage[]>([]);typing=signal(false);text=signal('');
 chips=['ai.c0','ai.c1','ai.c2','ai.c3','ai.c4'];
 private key=(rid:string)=>`qm_chat_${this.uid}_${rid}`;
 constructor(){const want=inject(ActivatedRoute).snapshot.queryParamMap.get('result');
  const first=this.history().find(r=>r.id===want)?.id??this.history()[0]?.id;if(first)this.select(first)}
 select(rid:string){this.selected.set(rid);this.typing.set(false);this.text.set('');
  this.msgs.set(this.s.get<ChatMessage[]>(this.key(rid),[]));
  /* Premier affichage de ce quiz : accueil + explication détaillée automatique (générée par l'IA). */
  if(!this.msgs().length){this.push(this.ai.welcome(rid));this.run('initial')}}
 private push(m:ChatMessage,persist=true){this.msgs.update(l=>[...l,m]);const rid=this.selected();if(persist&&rid)this.s.set(this.key(rid),this.msgs());setTimeout(()=>document.getElementById('end')?.scrollIntoView({behavior:'smooth'}))}
 private async run(mode:'initial'|'followup'){const rid=this.selected();if(!rid)return;this.typing.set(true);
  const r=await this.ai.ask(rid,mode,this.msgs());if(this.selected()!==rid)return;this.typing.set(false);
  if(r.ok)this.push(this.ai.msg('bot',r.text));
  else this.push(this.ai.msg('bot',this.lang.t(r.reason==='limit'?'ai.err.limit':'ai.err')),false)} /* message d'erreur non mémorisé */
 ask(k:string){this.send(this.lang.t(k))}
 send(t:string){t=t.trim().slice(0,500);if(!t||this.typing()||!this.selected())return;this.text.set('');
  this.push(this.ai.msg('user',t));this.run('followup')}
 clear(){const rid=this.selected();if(!rid)return;this.s.remove(this.key(rid));this.select(rid)}
}
