import{Injectable,inject,signal,computed}from'@angular/core';
import{StorageService}from'./storage.service';import{AuthService}from'./auth.service';import{KEYS}from'../config/app.constants';
import{QuizResult}from'../../shared/models/result.model';
@Injectable({providedIn:'root'})
export class ResultService{
 private s=inject(StorageService);private a=inject(AuthService);
 all=signal<QuizResult[]>(this.s.get<QuizResult[]>(KEYS.results,[]));
 mine=computed(()=>this.all().filter(r=>r.userId===this.a.user()?.id).sort((x,y)=>y.date.localeCompare(x.date)));
 average=computed(()=>this.mine().length?Math.round(this.mine().reduce((t,r)=>t+r.percent,0)/this.mine().length):0);
 /** Classement : uniquement les ÉTUDIANTS qui ont déjà joué au moins un quiz. Vide tant que personne n'a joué. */
 ranking=computed(()=>{const played=new Set(this.all().map(r=>r.userId));return this.a.students().filter(u=>played.has(u.id)).sort((x,y)=>y.xp-x.xp)});
 /** Résultats d'un utilisateur donné (espace professeur), du plus récent au plus ancien. */
 forUser=(id:string)=>this.all().filter(r=>r.userId===id).sort((x,y)=>y.date.localeCompare(x.date));
 rank=computed(()=>this.ranking().findIndex(u=>u.id===this.a.user()?.id)+1);
 private save(){this.s.set(KEYS.results,this.all())}
 add(r:QuizResult){this.all.update(l=>[...l,r]);this.save()}
 byId=(id:string)=>this.all().find(r=>r.id===id);
 best=(quizId:string)=>Math.max(0,...this.mine().filter(r=>r.quizId===quizId).map(r=>r.percent));
 /** Supprime un résultat de l'historique de l'utilisateur connecté. */
 remove(id:string){const me=this.a.user()?.id;this.all.update(l=>l.filter(r=>!(r.id===id&&r.userId===me)));this.save()}
 /** Supprime tous les résultats d'un utilisateur (suppression de compte). */
 removeUser(id:string){this.all.update(l=>l.filter(r=>r.userId!==id));this.save()}
 /** Supprime tout l'historique de l'utilisateur connecté. */
 clearMine(){const me=this.a.user()?.id;this.all.update(l=>l.filter(r=>r.userId!==me));this.save()}
}
