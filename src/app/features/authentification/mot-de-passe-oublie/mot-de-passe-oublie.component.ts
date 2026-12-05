import{Component,inject,signal}from'@angular/core';import{FormBuilder,ReactiveFormsModule,Validators}from'@angular/forms';import{Router,RouterLink}from'@angular/router';
import{AuthService}from'../../../core/services/auth.service';import{NotificationService}from'../../../core/services/notification.service';import{OtpService}from'../../../core/services/otp.service';
import{NoPasteDirective}from'../../../shared/directives/no-paste.directive';import{PasswordFieldComponent}from'../../../shared/components/password-field/password-field.component';import{OtpCodeComponent}from'../../../shared/components/otp-code/otp-code.component';import{TPipe}from'../../../shared/pipes/t.pipe';
import{matchFields,strongPassword}from'../../../shared/utils/validators';
/** 3 étapes : 1) e-mail → code envoyé (EmailJS)  2) saisie du code à 6 chiffres (15 min)  3) nouveau mot de passe — possible seulement après validation du code → connexion automatique → Dashboard. */
@Component({selector:'qm-mot-de-passe-oublie',imports:[ReactiveFormsModule,RouterLink,TPipe,PasswordFieldComponent,NoPasteDirective,OtpCodeComponent],templateUrl:'./mot-de-passe-oublie.component.html',styleUrl:'./mot-de-passe-oublie.component.scss'})
export class MotDePasseOublieComponent{
 private fb=inject(FormBuilder);private a=inject(AuthService);private r=inject(Router);private n=inject(NotificationService);private otp=inject(OtpService);
 step=signal<1|2|3>(1);busy=signal(false);error=signal<{k:string;p?:Record<string,string|number>}|null>(null);email=signal('');
 /** Faux s'il n'existe aucun compte avec cette adresse : on n'envoie alors aucun e-mail, mais l'écran reste identique. */
 exists=signal(true);
 f1=this.fb.nonNullable.group({email:['',[Validators.required,Validators.email]]});
 f3=this.fb.nonNullable.group({password:['',[Validators.required,strongPassword]],confirm:['',Validators.required]},{validators:matchFields('password','confirm')});
 async sendCode(){if(this.f1.invalid){this.f1.markAllAsTouched();return}
  this.busy.set(true);this.error.set(null);const e=this.f1.getRawValue().email.trim().toLowerCase();
  const exists=this.a.emailTaken(e);const r=await this.otp.send('reset',e,exists);this.busy.set(false);
  if(!r.ok){if(r.reason==='cooldown')this.error.set({k:'otp.err.cooldown',p:{s:r.waitSec}});else if(r.reason==='limit')this.error.set({k:'otp.err.limit',p:{m:Math.max(1,Math.ceil(r.waitSec/60))}});return}
  // Même message si l'e-mail n'existe pas : on ne révèle pas quels comptes existent.
  this.email.set(e);this.exists.set(exists);this.n.push('forgot.sent','info',{email:e});this.step.set(2)}
 /** Appelé seulement quand le code est correct et non expiré. */
 onVerified(){this.error.set(null);this.step.set(3)}
 save(){if(this.f3.invalid){this.f3.markAllAsTouched();return}
  if(this.a.completeReset(this.email(),this.f3.getRawValue().password)){this.n.push('forgot.done','success');this.r.navigate(['/dashboard'])}
  else{this.error.set({k:'forgot.err.expired'});this.step.set(1)}}
}
