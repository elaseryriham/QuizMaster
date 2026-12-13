import{Component,inject,signal}from'@angular/core';import{FormBuilder,ReactiveFormsModule,Validators}from'@angular/forms';import{Router,RouterLink}from'@angular/router';
import{AuthService}from'../../../core/services/auth.service';import{NotificationService}from'../../../core/services/notification.service';import{TPipe}from'../../../shared/pipes/t.pipe';
import{STUDENT_ID_RULE}from'../../../core/config/app.constants';import{lowercaseEmail}from'../../../shared/utils/validators';
/** Accès étudiant : nom, prénom, e-mail et ID. Aucun mot de passe, aucune vérification OTP. */
@Component({selector:'qm-acces-etudiant',imports:[ReactiveFormsModule,RouterLink,TPipe],templateUrl:'./acces-etudiant.component.html',styleUrl:'./acces-etudiant.component.scss'})
export class AccesEtudiantComponent{
 private fb=inject(FormBuilder);private a=inject(AuthService);private r=inject(Router);private n=inject(NotificationService);
 error=signal<string|null>(null);
 f=this.fb.nonNullable.group({
  lastName:['',[Validators.required,Validators.maxLength(60)]],firstName:['',[Validators.required,Validators.maxLength(60)]],
  email:['',[Validators.required,Validators.email,lowercaseEmail]],
  studentId:['',[Validators.required,Validators.pattern(STUDENT_ID_RULE)]]});
 bad(k:string){const c=this.f.get(k);return !!c&&c.touched&&c.invalid}
 submit(){if(this.f.invalid){this.f.markAllAsTouched();return}
  const res=this.a.studentAccess(this.f.getRawValue());
  if(!res.ok){this.error.set(res.reason==='professor'?'student.err.professor':'student.err.conflict');return}
  this.n.push(res.created?'student.ok.new':'student.ok.back','success');this.r.navigate(['/dashboard'])}
}
