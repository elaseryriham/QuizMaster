import{Injectable,inject,signal,computed}from'@angular/core';
import{StorageService}from'./storage.service';import{KEYS}from'../config/app.constants';
import{AuthService}from'./auth.service';import{LanguageService,Lang}from'./language.service';
import{Quiz}from'../../shared/models/quiz.model';import data from'../../../assets/data/quizzes.json';
export interface Category{name:string;icon:string;description:string}
@Injectable({providedIn:'root'})
export class QuizService{
 private s=inject(StorageService);private a=inject(AuthService);private lang=inject(LanguageService);
 categories=signal<Category[]>(data.categories);
 custom=signal<Quiz[]>(this.s.get<Quiz[]>(KEYS.quizzes,[]));
 /** Quiz créés (ou importés) par l'utilisateur connecté. */
 mine=computed(()=>this.custom().filter(q=>q.authorId===this.a.user()?.id));
 /** Tous les quiz, traduits dans la langue active (titre, questions, réponses, explications). */
 quizzes=computed(()=>{const l=this.lang.lang();return[...(data.quizzes as unknown as Quiz[]),...this.custom()].map(q=>this.localize(q,l))});
 get=(id:string)=>this.quizzes().find(q=>q.id===id);
 private localize(q:Quiz,l:Lang):Quiz{
  const t=q.i18n?.[l];if(!t)return q;
  return{...q,title:t.title??q.title,description:t.description??q.description,
   questions:q.questions.map((x,i)=>{const y=t.questions?.[i];if(!y)return x;
    return{...x,text:y.text??x.text,explanation:y.explanation??x.explanation,answers:x.answers.map((a,j)=>({...a,text:y.answers?.[j]??a.text}))}})}}
 add(q:Quiz){this.custom.update(l=>[...l,q]);this.s.set(KEYS.quizzes,this.custom())}
 /** Supprime des quiz de l'utilisateur connecté (jamais ceux des autres ni les quiz intégrés). */
 remove(ids:string[]){const me=this.a.user()?.id;const del=new Set(ids);this.custom.update(l=>l.filter(q=>!(del.has(q.id)&&q.authorId===me)));this.s.set(KEYS.quizzes,this.custom())}
}
