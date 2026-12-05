import{Component,inject,signal}from'@angular/core';import{FormBuilder,ReactiveFormsModule,Validators}from'@angular/forms';import{Router}from'@angular/router';
import{ThemeService}from'../../core/services/theme.service';import{LanguageService}from'../../core/services/language.service';import{AuthService}from'../../core/services/auth.service';
import{StorageService}from'../../core/services/storage.service';import{NotificationService}from'../../core/services/notification.service';import{PasswordFieldComponent}from'../../shared/components/password-field/password-field.component';import{TPipe}from'../../shared/pipes/t.pipe';import{matchFields,strongPassword}from'../../shared/utils/validators';
@Component({selector:'qm-parametres',imports:[ReactiveFormsModule,TPipe,PasswordFieldComponent],templateUrl:'./parametres.component.html',styleUrl:'./parametres.component.scss'})
export class ParametresComponent{
 theme=inject(ThemeService);lang=inject(LanguageService);a=inject(AuthService);private s=inject(StorageService);private n=inject(NotificationService);private r=inject(Router);private fb=inject(FormBuilder);
 prefs=signal(this.s.get('qm_prefs',{toasts:true,sounds:false,reminders:true}));confirmDel=signal(false);
 toggle(k:'toasts'|'sounds'|'reminders'){this.prefs.update(p=>({...p,[k]:!p[k]}));this.s.set('qm_prefs',this.prefs())}
 f=this.fb.nonNullable.group({cur:['',Validators.required],pw:['',[Validators.required,strongPassword]],confirm:['',Validators.required]},{validators:matchFields('pw','confirm')});
 change(){if(this.f.invalid){this.f.markAllAsTouched();return}const v=this.f.getRawValue();
  if(this.a.changePassword(v.cur,v.pw)){this.n.push('settings.pw.ok','success');this.f.reset()}else this.n.push('settings.pw.wrong','error')}
 del(){this.a.deleteAccount();this.r.navigate(['/'])}
}
