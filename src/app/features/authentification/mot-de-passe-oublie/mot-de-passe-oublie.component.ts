import{Component,inject,signal,OnInit}from'@angular/core';import{FormBuilder,ReactiveFormsModule,Validators}from'@angular/forms';import{Router,RouterLink}from'@angular/router';
import{AuthService}from'../../../core/services/auth.service';import{NotificationService}from'../../../core/services/notification.service';
import{OtpService,sendErrorMessage}from'../../../core/services/otp.service';
import{NoPasteDirective}from'../../../shared/directives/no-paste.directive';import{PasswordFieldComponent}from'../../../shared/components/password-field/password-field.component';
import{OtpCodeComponent}from'../../../shared/components/otp-code/otp-code.component';import{TPipe}from'../../../shared/pipes/t.pipe';
import{matchFields,strongPassword}from'../../../shared/utils/validators';
/**
 * Mot de passe oublié (professeurs), 3 étapes :
 *  1) e-mail du compte → un code OTP est envoyé par e-mail
 *  2) saisie du code OTP (validé par le backend)  3) nouveau mot de passe — possible seulement après validation du code → connexion → Dashboard.
 */
@Component({selector:'qm-mot-de-passe-oublie',imports:[ReactiveFormsModule,RouterLink,TPipe,PasswordFieldComponent,NoPasteDirective,OtpCodeComponent],templateUrl:'./mot-de-passe-oublie.component.html',styleUrl:'./mot-de-passe-oublie.component.scss'})
export class MotDePasseOublieComponent implements OnInit{
 private fb=inject(FormBuilder);private a=inject(AuthService);private r=inject(Router);private n=inject(NotificationService);otp=inject(OtpService);
 step=signal<1|2|3>(1);busy=signal(false);error=signal<{k:string;p?:Record<string,string|number>}|null>(null);email=signal('');
 /** Faux s'il n'y a aucun compte : aucun message n'est envoyé, mais l'écran reste identique — on ne révèle pas quels comptes existent. */
 deliver=signal(true);
 f1=this.fb.nonNullable.group({email:['',[Validators.required,Validators.email]]});
 f3=this.fb.nonNullable.group({password:['',[Validators.required,strongPassword]],confirm:['',Validators.required]},{validators:matchFields('password','confirm')});
 ngOnInit(){this.otp.loadStatus()}
 async sendCode(){
  if(this.f1.invalid){this.f1.markAllAsTouched();return}
  this.busy.set(true);this.error.set(null);
  const e=this.f1.getRawValue().email.trim().toLowerCase(),deliver=!!this.a.findProfessor(e);
  const r=await this.otp.send('reset',e,deliver);
  this.busy.set(false);
  if(!r.ok){this.error.set(sendErrorMessage(r));return}
  this.email.set(e);this.deliver.set(deliver);this.step.set(2)}
 /** Appelé seulement quand le code est correct et non expiré. */
 onVerified(){this.error.set(null);this.step.set(3)}
 async save(){if(this.f3.invalid){this.f3.markAllAsTouched();return}
  this.busy.set(true);const ok=await this.a.completeReset(this.email(),this.f3.getRawValue().password);this.busy.set(false);
  if(ok){this.n.push('forgot.done','success');this.r.navigate(['/dashboard'])}
  else{this.error.set({k:'forgot.err.expired'});this.step.set(1)}}
 back(){this.otp.discard('reset');this.step.set(1)}
}
