import{Component,inject,signal,computed}from'@angular/core';import{RouterLink}from'@angular/router';import{FormsModule}from'@angular/forms';import{DatePipe}from'@angular/common';
import{AuthService}from'../../core/services/auth.service';import{ResultService}from'../../core/services/result.service';import{TPipe}from'../../shared/pipes/t.pipe';
import{fullName,initials}from'../../shared/utils/user-name';
/** Espace professeur : liste des étudiants (inscrits / ayant accédé à la plateforme) avec leurs performances. */
@Component({selector:'qm-espace-professeur',imports:[RouterLink,FormsModule,DatePipe,TPipe],templateUrl:'./espace-professeur.component.html',styleUrl:'./espace-professeur.component.scss'})
export class EspaceProfesseurComponent{
 a=inject(AuthService);private rs=inject(ResultService);fullName=fullName;initials=initials;
 search=signal('');sort=signal<'name'|'avg'|'quizzes'|'recent'>('name');
 rows=computed(()=>{const all=this.rs.all();
  return this.a.students().map(u=>{const r=all.filter(x=>x.userId===u.id);
   return{u,count:r.length,avg:r.length?Math.round(r.reduce((t,x)=>t+x.percent,0)/r.length):null,last:r[0]?r.map(x=>x.date).sort().at(-1)!:null}})});
 list=computed(()=>{const q=this.search().trim().toLowerCase();
  const f=this.rows().filter(x=>!q||(fullName(x.u)+' '+x.u.email+' '+x.u.apogee).toLowerCase().includes(q));
  const by=this.sort();
  return[...f].sort((x,y)=>by==='avg'?(y.avg??-1)-(x.avg??-1):by==='quizzes'?y.count-x.count:by==='recent'?(y.u.lastAccess??'').localeCompare(x.u.lastAccess??''):fullName(x.u).localeCompare(fullName(y.u)))});
 total=computed(()=>this.rows().length);
 active=computed(()=>this.rows().filter(r=>r.count>0).length);
 globalAvg=computed(()=>{const v=this.rows().filter(r=>r.avg!==null);return v.length?Math.round(v.reduce((t,r)=>t+r.avg!,0)/v.length):0});
 attempts=computed(()=>this.rows().reduce((t,r)=>t+r.count,0));
}
