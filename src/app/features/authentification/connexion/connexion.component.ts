import{Component,inject,signal}from'@angular/core';import{FormBuilder,ReactiveFormsModule,Validators}from'@angular/forms';import{Router,RouterLink}from'@angular/router';
import{AuthService}from'../../../core/services/auth.service';import{NotificationService}from'../../../core/services/notification.service';import{NoPasteDirective}from'../../../shared/directives/no-paste.directive';import{PasswordFieldComponent}from'../../../shared/components/password-field/password-field.component';import{TPipe}from'../../../shared/pipes/t.pipe';
@Component({selector:'qm-connexion',imports:[ReactiveFormsModule,RouterLink,TPipe,PasswordFieldComponent,NoPasteDirective],templateUrl:'./connexion.component.html',styleUrl:'./connexion.component.scss'})
export class ConnexionComponent{
 private fb=inject(FormBuilder);private a=inject(AuthService);private r=inject(Router);private n=inject(NotificationService);
 show=signal(false);error=signal(false);
 f=this.fb.nonNullable.group({id:['',Validators.required],pw:['',Validators.required]});
 submit(){if(this.f.invalid){this.f.markAllAsTouched();return}
  const{id,pw}=this.f.getRawValue();
  if(this.a.login(id,pw)){this.n.push('ok.login','success');this.r.navigate(['/dashboard'])}else this.error.set(true)}
}
