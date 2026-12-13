import{Component,inject,signal,OnInit}from'@angular/core';import{FormBuilder,ReactiveFormsModule,Validators}from'@angular/forms';import{Router,RouterLink}from'@angular/router';
import{AuthService}from'../../../core/services/auth.service';import{NotificationService}from'../../../core/services/notification.service';
import{OtpService,sendErrorMessage}from'../../../core/services/otp.service';
import{OtpCodeComponent}from'../../../shared/components/otp-code/otp-code.component';
import{PasswordFieldComponent}from'../../../shared/components/password-field/password-field.component';import{NoPasteDirective}from'../../../shared/directives/no-paste.directive';import{TPipe}from'../../../shared/pipes/t.pipe';
import{fullNameRule,lowercaseEmail,matchFields,splitName,strongPassword,unique}from'../../../shared/utils/validators';
/**
 * Inscription PROFESSEUR en 2 étapes :
 *  1) formulaire (nom complet, e-mail, mot de passe) → un code OTP est envoyé par e-mail
 *  2) saisie du code OTP reçu : le compte n'est créé qu'une fois le code validé par le backend.
 */
@Component({selector:'qm-inscription',imports:[ReactiveFormsModule,RouterLink,TPipe,NoPasteDirective,PasswordFieldComponent,OtpCodeComponent],templateUrl:'./inscription.component.html',styleUrl:'./inscription.component.scss'})
export class InscriptionComponent implements OnInit{
 private fb=inject(FormBuilder);private a=inject(AuthService);private r=inject(Router);private n=inject(NotificationService);otp=inject(OtpService);
 step=signal<1|2>(1);busy=signal(false);
 sendError=signal<{k:string;p?:Record<string,string|number>}|null>(null);
 f=this.fb.nonNullable.group({
  fullName:['',[Validators.required,fullNameRule]],
  email:['',[Validators.required,Validators.email,lowercaseEmail,unique(this.a.emailTaken,'taken')]],
  password:['',[Validators.required,strongPassword]],confirm:['',Validators.required]},{validators:matchFields('password','confirm')});
 ngOnInit(){this.otp.loadStatus()}
 bad(k:string){const c=this.f.get(k);return !!c&&c.touched&&c.invalid}
 has(k:string,e:string){return !!this.f.get(k)?.hasError(e)}
 async submit(){
  if(this.f.invalid){this.f.markAllAsTouched();return}
  this.busy.set(true);this.sendError.set(null);
  const r=await this.otp.send('signup',this.f.getRawValue().email.trim().toLowerCase());
  this.busy.set(false);
  if(r.ok)this.step.set(2);else this.sendError.set(sendErrorMessage(r)) }
 /** Code validé : création du compte (la preuve est « brûlée » côté serveur) puis accès au Dashboard. */
 async onVerified(){
  const v=this.f.getRawValue();
  const ok=await this.a.register({...splitName(v.fullName),email:v.email,password:v.password});
  if(ok){this.n.push('ok.register','success');this.r.navigate(['/dashboard'])}
  else{this.n.push('otp.err.consume','error');this.step.set(1)}}
 back(){this.otp.discard('signup');this.step.set(1)}
}
