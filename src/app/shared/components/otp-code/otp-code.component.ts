import{Component,DestroyRef,OnInit,inject,input,output,signal,computed}from'@angular/core';
import{FormControl,FormGroup,ReactiveFormsModule,Validators}from'@angular/forms';
import{OtpPurpose,OtpService,sendErrorMessage}from'../../../core/services/otp.service';import{TPipe}from'../../pipes/t.pipe';
/** Saisie du code OTP : validation par le backend, expiration, essais limités, renvoi avec compte à rebours. */
@Component({selector:'qm-otp-code',imports:[ReactiveFormsModule,TPipe],templateUrl:'./otp-code.component.html',styleUrl:'./otp-code.component.scss'})
export class OtpCodeComponent implements OnInit{
 purpose=input.required<OtpPurpose>();
 /** Faux : « mot de passe oublié » sans compte correspondant (même écran, aucun envoi réel). */
 deliver=input(true);
 verified=output<void>();back=output<void>();
 private otp=inject(OtpService);private destroyRef=inject(DestroyRef);
 code=new FormControl('',{nonNullable:true,validators:[Validators.required,Validators.pattern(/^\d{6}$/)]});
 form=new FormGroup({code:this.code});
 busy=signal(false);touched=signal(false);info=signal(false);
 error=signal<{k:string;p?:Record<string,string|number>}|null>(null);
 wait=computed(()=>this.otp.cooldownLeft(this.purpose()));
 now=signal(0);
 st=computed(()=>this.otp.state(this.purpose()));
 hintKey=computed(()=>`otp.hint.${this.purpose()}`);
 ngOnInit(){const t=setInterval(()=>this.now.update(x=>x+1),1000);this.destroyRef.onDestroy(()=>clearInterval(t))}
 secs=computed(()=>{this.now();return this.otp.cooldownLeft(this.purpose())});
 clean(){const v=this.code.value.replace(/\D/g,'').slice(0,6);if(v!==this.code.value)this.code.setValue(v)}
 async verify(){this.info.set(false);
  if(this.code.invalid){this.touched.set(true);this.error.set({k:'otp.err.format'});return}
  this.busy.set(true);const r=await this.otp.verify(this.purpose(),this.code.value);this.busy.set(false);
  if(r==='ok'){this.error.set(null);this.verified.emit()}else this.error.set({k:'forgot.err.'+(r==='none'?'bad':r)})}
 async resend(){if(this.busy()||this.secs()>0)return;
  this.busy.set(true);this.info.set(false);const r=await this.otp.resend(this.purpose(),this.deliver());this.busy.set(false);
  if(r.ok){this.error.set(null);this.info.set(true);this.code.reset('');this.touched.set(false)}else this.error.set(sendErrorMessage(r))}
}
