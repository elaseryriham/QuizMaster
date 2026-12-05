import{Component,inject,signal}from'@angular/core';import{FormBuilder,ReactiveFormsModule,Validators}from'@angular/forms';import{Router,RouterLink}from'@angular/router';
import{AuthService}from'../../../core/services/auth.service';import{NotificationService}from'../../../core/services/notification.service';import{OtpService}from'../../../core/services/otp.service';import{NoPasteDirective}from'../../../shared/directives/no-paste.directive';import{PasswordFieldComponent}from'../../../shared/components/password-field/password-field.component';import{OtpCodeComponent}from'../../../shared/components/otp-code/otp-code.component';import{TPipe}from'../../../shared/pipes/t.pipe';
import{lowercaseEmail,matchFields,strongPassword,unique}from'../../../shared/utils/validators';
/** Inscription en 2 étapes : 1) formulaire → code OTP envoyé par e-mail  2) saisie du code → le compte n'est créé (et vérifié) qu'à ce moment. */
@Component({selector:'qm-inscription',imports:[ReactiveFormsModule,RouterLink,TPipe,PasswordFieldComponent,NoPasteDirective,OtpCodeComponent],templateUrl:'./inscription.component.html',styleUrl:'./inscription.component.scss'})
export class InscriptionComponent{
 private fb=inject(FormBuilder);private a=inject(AuthService);private r=inject(Router);private n=inject(NotificationService);private otp=inject(OtpService);
 step=signal<1|2>(1);busy=signal(false);email=signal('');sendError=signal<{k:string;p?:Record<string,string|number>}|null>(null);
 f=this.fb.nonNullable.group({
  firstName:['',Validators.required],lastName:['',Validators.required],
  username:['',[Validators.required,Validators.minLength(3),unique(this.a.usernameTaken,'taken')]],
  apogee:['',[Validators.required,Validators.pattern(/^\d{6,10}$/),unique(this.a.apogeeTaken,'taken')]],
  email:['',[Validators.required,Validators.email,lowercaseEmail,unique(this.a.emailTaken,'taken')]],
  dob:['',Validators.required],gender:['F' as 'F'|'M',Validators.required],
  password:['',[Validators.required,strongPassword]],confirm:['',Validators.required]},{validators:matchFields('password','confirm')});
 bad(k:string){const c=this.f.get(k);return !!c&&c.touched&&c.invalid}
 has(k:string,e:string){return !!this.f.get(k)?.hasError(e)}
 /** « S'inscrire » : aucun compte n'est créé ici, on envoie seulement le code de vérification. */
 async submit(){if(this.f.invalid){this.f.markAllAsTouched();return}
  this.busy.set(true);this.sendError.set(null);const e=this.f.getRawValue().email.trim().toLowerCase();
  const r=await this.otp.send('signup',e);this.busy.set(false);
  if(r.ok){this.email.set(e);this.step.set(2)}
  else if(r.reason==='cooldown')this.sendError.set({k:'otp.err.cooldown',p:{s:r.waitSec}})
  else if(r.reason==='limit')this.sendError.set({k:'otp.err.limit',p:{m:Math.max(1,Math.ceil(r.waitSec/60))}})}
 /** Code validé : seulement maintenant, création du compte (marqué e-mail vérifié) puis accès au Dashboard. */
 onVerified(){const{confirm,...d}=this.f.getRawValue();
  if(this.a.register({...d,email:this.email()})){this.n.push('ok.register','success');this.r.navigate(['/dashboard'])}
  else{this.sendError.set({k:'forgot.err.expired'});this.step.set(1)}}
}
