import{Injectable}from'@angular/core';
/**
 * Détecte que l'utilisateur quitte le quiz : changement d'onglet (visibilitychange) OU sortie de la fenêtre / de la plateforme (blur).
 * Un seul événement est compté par "absence" : il faut revenir sur la page avant qu'un nouveau puisse être déclenché.
 */
@Injectable({providedIn:'root'})
export class AntiCheatService{
 private onHide?:()=>void;private onBlur?:()=>void;private onBack?:()=>void;private away=false;violations=0;
 start(onViolation:()=>void){this.violations=0;this.stop();
  const left=()=>{if(this.away)return;this.away=true;this.violations++;onViolation()};
  this.onHide=()=>{if(document.hidden)left();else if(document.hasFocus())this.away=false};
  this.onBlur=()=>left();
  this.onBack=()=>{if(!document.hidden)this.away=false};
  document.addEventListener('visibilitychange',this.onHide);window.addEventListener('blur',this.onBlur);window.addEventListener('focus',this.onBack)}
 stop(){if(this.onHide)document.removeEventListener('visibilitychange',this.onHide);if(this.onBlur)window.removeEventListener('blur',this.onBlur);if(this.onBack)window.removeEventListener('focus',this.onBack);this.onHide=this.onBlur=this.onBack=undefined;this.away=false}
}
