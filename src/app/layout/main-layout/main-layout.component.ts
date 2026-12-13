import{LogoMarkComponent}from'../../shared/components/logo-mark/logo-mark.component';
import{Component,DestroyRef,computed,inject,signal}from'@angular/core';import{DatePipe}from'@angular/common';import{RouterOutlet,RouterLink,RouterLinkActive}from'@angular/router';
import{AuthService}from'../../core/services/auth.service';import{ThemeService}from'../../core/services/theme.service';
import{StorageService}from'../../core/services/storage.service';import{KEYS}from'../../core/config/app.constants';import{LanguageService}from'../../core/services/language.service';import{NotificationService}from'../../core/services/notification.service';
import{TPipe}from'../../shared/pipes/t.pipe';import{LanguageSelectorComponent}from'../../shared/components/language-selector/language-selector.component';
@Component({selector:'qm-main-layout',imports:[LogoMarkComponent,DatePipe,RouterOutlet,RouterLink,RouterLinkActive,TPipe,LanguageSelectorComponent],templateUrl:'./main-layout.component.html',styleUrl:'./main-layout.component.scss'})
export class MainLayoutComponent{
 auth=inject(AuthService);theme=inject(ThemeService);notif=inject(NotificationService);
 private st=inject(StorageService);lang=inject(LanguageService);
 open=signal(false);panel=signal(false);
 /** Le panneau de notifications se ferme dès qu'on appuie ailleurs (souris ou tactile) ; un appui dans le panneau ou sur la cloche ne le ferme pas. */
 constructor(){const h=(e:Event)=>{if(!this.panel())return;const t=e.target as Element|null;if(t?.closest?.('.panel,.bell'))return;this.panel.set(false)};
  /* pointerdown en phase de capture : fonctionne aussi sur iOS et avant que le clic ne modifie le DOM (ex. bouton supprimer une notification) */
  document.addEventListener('pointerdown',h,true);inject(DestroyRef).onDestroy(()=>document.removeEventListener('pointerdown',h,true))}
 /** Sidebar rétractable (ordinateur) : l'état est mémorisé. */
 collapsed=signal(this.st.get<boolean>(KEYS.sidebar,false));
 toggleSidebar(){this.collapsed.update(v=>!v);this.st.set(KEYS.sidebar,this.collapsed())}
 icon(t:string){return t==='success'?'✅':t==='error'?'⛔':t==='warning'?'⚠️':'ℹ️'} 
 /** Une seule rubrique « Paramètres » regroupe profil, compte, déconnexion et suppression du compte. */
 private base=[{to:'/dashboard',icon:'▦',label:'nav.dashboard'},{to:'/catalogue',icon:'📚',label:'nav.catalogue'},{to:'/proximite',icon:'📍',label:'nav.nearby'},{to:'/categories',icon:'🗂',label:'nav.categories'},{to:'/creer-quiz',icon:'➕',label:'nav.create'},{to:'/mes-quiz',icon:'🗃',label:'nav.myquizzes'},{to:'/live-quiz',icon:'⚡',label:'nav.live'},{to:'/classement',icon:'🏆',label:'nav.leaderboard'},{to:'/statistiques',icon:'📊',label:'nav.stats'},{to:'/historique',icon:'🕘',label:'nav.history'},{to:'/recompenses',icon:'🎖',label:'nav.rewards'},{to:'/import-export',icon:'📦',label:'nav.import'}];
 nav=computed(()=>this.auth.isProfessor()?[...this.base.slice(0,1),{to:'/espace-professeur',icon:'🧑‍🏫',label:'nav.prof'},...this.base.slice(1)]:this.base);
 settings={to:'/parametres',icon:'⚙',label:'nav.settings'};
 uid=computed(()=>this.auth.user()?.apogee??'');
 togglePanel(){this.panel.update(v=>!v);if(this.panel())this.notif.markAllRead()}
}
