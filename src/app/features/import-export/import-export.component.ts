import{Component,inject,signal,computed}from'@angular/core';import{FormsModule}from'@angular/forms';
import{QuizService}from'../../core/services/quiz.service';import{ResultService}from'../../core/services/result.service';import{JsonIoService,ExportFormat,ImportProblem}from'../../core/services/json-io.service';
import{NotificationService}from'../../core/services/notification.service';import{TPipe}from'../../shared/pipes/t.pipe';import{Quiz}from'../../shared/models/quiz.model';
type Scope='all'|'played'|'mine';
@Component({selector:'qm-import-export',imports:[FormsModule,TPipe],templateUrl:'./import-export.component.html',styleUrl:'./import-export.component.scss'})
export class ImportExportComponent{
 qs=inject(QuizService);private rs=inject(ResultService);io=inject(JsonIoService);private n=inject(NotificationService);
 /* ---------- Export ---------- */
 format=signal<ExportFormat>('json');scope=signal<Scope>('all');selected=signal<Set<string>>(new Set());
 list=computed<Quiz[]>(()=>{const s=this.scope();const all=this.qs.quizzes();
  if(s==='played'){const ids=new Set(this.rs.mine().map(r=>r.quizId));return all.filter(q=>ids.has(q.id))}
  if(s==='mine'){const ids=new Set(this.qs.mine().map(q=>q.id));return all.filter(q=>ids.has(q.id))}
  return all});
 chosen=computed(()=>this.list().filter(q=>this.selected().has(q.id)));
 setScope(s:Scope){this.scope.set(s);this.selected.set(new Set())}
 toggle(id:string){this.selected.update(v=>{const c=new Set(v);c.has(id)?c.delete(id):c.add(id);return c})}
 allSelected=computed(()=>this.list().length>0&&this.chosen().length===this.list().length);
 toggleAll(){this.selected.set(this.allSelected()?new Set():new Set(this.list().map(q=>q.id)))}
 export(){const c=this.chosen();if(!c.length){this.n.push('exp.none','warning');return}
  const ok=this.io.export(c,this.format());
  if(ok===false)this.n.push('exp.popup','error');else this.n.push(this.format()==='pdf'?'exp.pdf.hint':'exp.done','success',{n:c.length})}
 /* ---------- Import ---------- */
 busy=signal(false);found=signal<Quiz[]>([]);skipped=signal(0);problems=signal<ImportProblem[]>([]);pick=signal<Set<string>>(new Set());fileName=signal('');
 async onFile(e:Event){const input=e.target as HTMLInputElement;const f=input.files?.[0];if(!f)return;
  this.busy.set(true);this.found.set([]);this.problems.set([]);this.skipped.set(0);this.pick.set(new Set());this.fileName.set(f.name);
  try{const r=await this.io.scan(f);this.found.set(r.quizzes);this.skipped.set(r.skipped);this.problems.set(r.problems);this.pick.set(new Set(r.quizzes.map(q=>q.id)));
   if(!r.quizzes.length)this.n.push('imp.none','error');}
  catch(err:any){const m=err?.message;this.n.push(['format','size','json','structure'].includes(m)?'imp.err.'+m:'imp.err.read','error')}
  finally{this.busy.set(false);input.value=''}}
 togglePick(id:string){this.pick.update(v=>{const c=new Set(v);c.has(id)?c.delete(id):c.add(id);return c})}
 allPicked=computed(()=>this.found().length>0&&this.pick().size===this.found().length);
 toggleAllPick(){this.pick.set(this.allPicked()?new Set():new Set(this.found().map(q=>q.id)))}
 doImport(){const sel=this.found().filter(q=>this.pick().has(q.id));if(!sel.length){this.n.push('imp.pick','warning');return}
  const k=this.io.save(sel);this.n.push('imp.done','success',{n:k});this.found.set([]);this.pick.set(new Set());this.skipped.set(0);this.problems.set([]);this.fileName.set('')}
}
