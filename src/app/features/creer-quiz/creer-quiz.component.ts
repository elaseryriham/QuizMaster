import{Component,inject,signal}from'@angular/core';import{FormArray,FormBuilder,ReactiveFormsModule,Validators,AbstractControl,ValidationErrors}from'@angular/forms';import{Router}from'@angular/router';
import{QuizService}from'../../core/services/quiz.service';import{AuthService}from'../../core/services/auth.service';import{NotificationService}from'../../core/services/notification.service';import{TPipe}from'../../shared/pipes/t.pipe';
import{GamificationService}from'../../core/services/gamification.service';import{Quiz}from'../../shared/models/quiz.model';
@Component({selector:'qm-creer-quiz',imports:[ReactiveFormsModule,TPipe],templateUrl:'./creer-quiz.component.html',styleUrl:'./creer-quiz.component.scss'})
export class CreerQuizComponent{
 private fb=inject(FormBuilder);qs=inject(QuizService);private a=inject(AuthService);private n=inject(NotificationService);private r=inject(Router);private g=inject(GamificationService);
 readonly CHOICES=4;
 preview=signal(false);
 f=this.fb.nonNullable.group({title:['',[Validators.required,Validators.minLength(3)]],description:['',Validators.required],category:['',Validators.required],difficulty:['Easy'],durationMin:[10,[Validators.required,Validators.min(1)]],questions:this.fb.array([this.newQ()])});
 get questions(){return this.f.controls.questions}
 answers(q:AbstractControl){return q.get('answers') as FormArray}
 /** Règle de la plateforme : chaque question a EXACTEMENT 4 choix (tous remplis, tous différents) et une seule bonne réponse. */
 private distinct(c:AbstractControl):ValidationErrors|null{const t=(c as FormArray).controls.map(x=>String(x.get('text')?.value??'').trim().toLowerCase()).filter(Boolean);return new Set(t).size===t.length?null:{duplicate:true}};
 newQ(){return this.fb.nonNullable.group({text:['',Validators.required],points:[10,[Validators.required,Validators.min(1)]],correct:[0],explanation:[''],answers:this.fb.array(Array.from({length:this.CHOICES},()=>this.newA()),c=>this.distinct(c))})}
 newA(){return this.fb.nonNullable.group({text:['',Validators.required]})}
 addQ(){this.questions.push(this.newQ())}
 delQ(i:number){if(this.questions.length>1)this.questions.removeAt(i)}
 dup(q:AbstractControl){return this.answers(q).hasError('duplicate')}
 value(){return this.f.getRawValue()}
 save(){if(this.f.invalid){this.f.markAllAsTouched();this.n.push(this.f.controls.questions.controls.some(q=>this.dup(q))?'create.err.dup':'create.err.fix','error');return}
  const v=this.f.getRawValue();const id='u'+Date.now();
  const quiz:Quiz={id,title:v.title,description:v.description,category:v.category,difficulty:v.difficulty as Quiz['difficulty'],durationMin:v.durationMin,authorId:this.a.user()?.id,
   questions:v.questions.map((q,i)=>({id:`${id}-${i}`,text:q.text,points:q.points,explanation:q.explanation,answers:q.answers.map((x,j)=>({id:'a'+j,text:x.text,correct:j===q.correct}))}))};
  this.qs.add(quiz);this.g.grant('creator');this.n.push('create.saved','success');this.r.navigate(['/catalogue'])}
}
