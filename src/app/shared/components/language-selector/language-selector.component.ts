import{Component,inject}from'@angular/core';
import{LanguageService,Lang}from'../../../core/services/language.service';
@Component({selector:'qm-language-selector',template:`<select [value]="l.lang()" (change)="l.set($any($event.target).value)" aria-label="Language"><option value="fr">🇫🇷 FR</option><option value="en">🇬🇧 EN</option><option value="ar">🇲🇦 AR</option></select>`,
styles:`select{padding:.45rem .7rem;border-radius:10px;border:1px solid var(--border);background:var(--card);color:var(--text);font:inherit;cursor:pointer}`})
export class LanguageSelectorComponent{l=inject(LanguageService)}
