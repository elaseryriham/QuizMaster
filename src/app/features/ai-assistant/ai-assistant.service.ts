import{Injectable,computed,inject}from'@angular/core';
import{ResultService}from'../../core/services/result.service';import{QuizService}from'../../core/services/quiz.service';import{AuthService}from'../../core/services/auth.service';import{LanguageService}from'../../core/services/language.service';
import{AI_TUTOR_URL}from'../../core/config/ai.config';
import{ChatMessage}from'../../shared/models/chat-message.model';
/** Contexte envoyé à l'IA : UNIQUEMENT le quiz terminé (questions, choix, réponses de l'utilisateur, bonnes réponses, corrections). Aucune autre donnée du compte. */
export interface TutorContext{lang:string;quiz:{title:string;category:string;difficulty:string};score:{percent:number;correct:number;total:number};
 questions:{n:number;text:string;options:{letter:string;text:string}[];user:{letter:string|null;text:string|null;leftTab:boolean};correct:{letter:string;text:string};isCorrect:boolean;explanation:string}[]}
export type TutorReply={ok:true;text:string;outOfScope:boolean}|{ok:false;reason:'limit'|'error'};
/**
 * Tuteur pédagogique : aide à comprendre les quiz DÉJÀ terminés. Les explications sont générées par OpenAI via le backend (/server),
 * qui reçoit uniquement le contexte du quiz concerné et refuse les questions hors sujet.
 */
@Injectable({providedIn:'root'})
export class AiAssistantService{
 private rs=inject(ResultService);private qs=inject(QuizService);private a=inject(AuthService);private lang=inject(LanguageService);
 /** Quiz terminés (les plus récents d'abord) dont le quiz existe encore. */
 history=computed(()=>this.rs.mine().filter(r=>!!this.qs.get(r.quizId)));
 context(resultId:string):TutorContext|null{
  const r=this.rs.byId(resultId);const q=r&&r.userId===this.a.user()?.id?this.qs.get(r.quizId):undefined;if(!r||!q)return null;
  const questions=q.questions.map((x,i)=>{const ra=r.answers.find(y=>y.questionId===x.id);const L=(k:number)=>'ABCDEFGH'[k]??String(k+1);
   const ui=x.answers.findIndex(y=>y.id===ra?.answerId),ci=x.answers.findIndex(y=>y.correct);
   return{n:i+1,text:x.text,options:x.answers.map((y,k)=>({letter:L(k),text:y.text})),
    user:{letter:ui>=0?L(ui):null,text:ui>=0?x.answers[ui].text:null,leftTab:!!ra?.cheated},
    correct:{letter:ci>=0?L(ci):'',text:ci>=0?x.answers[ci].text:''},isCorrect:!!ra?.correct,explanation:x.explanation??''}});
  return{lang:this.lang.lang(),quiz:{title:q.title,category:q.category,difficulty:q.difficulty},score:{percent:r.percent,correct:r.answers.filter(x=>x.correct).length,total:r.answers.length},questions}}
 /** Demande une explication. `mode:'initial'` = explication détaillée de tout le quiz ; sinon question de suivi (historique récent inclus). */
 async ask(resultId:string,mode:'initial'|'followup',history:ChatMessage[]):Promise<TutorReply>{
  const context=this.context(resultId);if(!context)return{ok:false,reason:'error'};
  const messages=mode==='initial'?[]:history.slice(-10).map(m=>({role:m.role==='user'?'user':'assistant',content:m.text}));
  try{const r=await fetch(AI_TUTOR_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode,lang:context.lang,context,messages})});
   if(r.status===429)return{ok:false,reason:'limit'};if(!r.ok)throw new Error(String(r.status));
   const d=await r.json() as{answer?:string;outOfScope?:boolean};if(typeof d.answer!=='string'||!d.answer.trim())throw new Error('empty');
   return{ok:true,text:d.answer,outOfScope:!!d.outOfScope}}catch{return{ok:false,reason:'error'}}}
 welcome(resultId:string):ChatMessage{const c=this.context(resultId)!;return this.msg('bot',this.lang.t('ai.welcome.q',{name:this.a.user()!.firstName,title:c.quiz.title,percent:c.score.percent}))}
 msg(role:'user'|'bot',text:string,recs?:string[]):ChatMessage{return{id:crypto.randomUUID(),role,text,date:new Date().toISOString(),recs}}
}
