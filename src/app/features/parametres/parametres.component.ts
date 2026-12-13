import{Component,inject,signal}from'@angular/core';import{FormBuilder,ReactiveFormsModule,Validators}from'@angular/forms';import{Router}from'@angular/router';
import{ThemeService}from'../../core/services/theme.service';import{LanguageService}from'../../core/services/language.service';import{AuthService}from'../../core/services/auth.service';
import{StorageService}from'../../core/services/storage.service';import{NotificationService}from'../../core/services/notification.service';import{ResultService}from'../../core/services/result.service';
import{PasswordFieldComponent}from'../../shared/components/password-field/password-field.component';import{TPipe}from'../../shared/pipes/t.pipe';import{matchFields,strongPassword}from'../../shared/utils/validators';
import{ProfilComponent}from'../profil/profil.component';
type Tab='profil'|'compte'|'logout'|'delete';
/** Rubrique unique « Paramètres » : Profil, Paramètres du compte, Déconnexion, Suppression du compte. */
@Component({selector:'qm-parametres',imports:[ReactiveFormsModule,TPipe,PasswordFieldComponent,ProfilComponent],templateUrl:'./parametres.component.html',styleUrl:'./parametres.component.scss'})
export class ParametresComponent{
 theme=inject(ThemeService);lang=inject(LanguageService);a=inject(AuthService);private s=inject(StorageService);private n=inject(NotificationService);private r=inject(Router);private fb=inject(FormBuilder);private rs=inject(ResultService);
 tabs:{k:Tab;icon:string;label:string}[]=[{k:'profil',icon:'👤',label:'settings.tab.profile'},{k:'compte',icon:'⚙',label:'settings.tab.account'},{k:'logout',icon:'⎋',label:'nav.logout'},{k:'delete',icon:'🗑',label:'delacc'}];
 tab=signal<Tab>('profil');
 prefs=signal(this.s.get('qm_prefs',{toasts:true,sounds:false,reminders:true}));confirmDel=signal(false);
 toggle(k:'toasts'|'sounds'|'reminders'){this.prefs.update(p=>({...p,[k]:!p[k]}));this.s.set('qm_prefs',this.prefs())}
 f=this.fb.nonNullable.group({cur:['',Validators.required],pw:['',[Validators.required,strongPassword]],confirm:['',Validators.required]},{validators:matchFields('pw','confirm')});
 change(){if(this.f.invalid){this.f.markAllAsTouched();return}const v=this.f.getRawValue();
  if(this.a.changePassword(v.cur,v.pw)){this.n.push('settings.pw.ok','success');this.f.reset()}else this.n.push('settings.pw.wrong','error')}
 logout(){this.a.logout();this.r.navigate(['/'])}
 /** Supprime le compte ET les résultats associés (un étudiant supprimé disparaît aussi de l'espace professeur et du classement). */
 del(){const id=this.a.user()?.id;if(id)this.rs.removeUser(id);this.a.deleteAccount();this.r.navigate(['/'])}
}
