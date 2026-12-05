import{Injectable,inject,signal,effect}from'@angular/core';
import{StorageService}from'./storage.service';import{KEYS}from'../config/app.constants';
import fr from'../../../assets/i18n/fr.json';import en from'../../../assets/i18n/en.json';import ar from'../../../assets/i18n/ar.json';
export type Lang='fr'|'en'|'ar';
const DICT:Record<Lang,Record<string,string>>={fr,en,ar};
@Injectable({providedIn:'root'})
export class LanguageService{
 private s=inject(StorageService);
 lang=signal<Lang>(this.s.get<Lang>(KEYS.lang,'fr'));
 constructor(){effect(()=>{const l=this.lang();document.documentElement.lang=l;document.documentElement.dir=l==='ar'?'rtl':'ltr';this.s.set(KEYS.lang,l)})}
 /** Traduit une clé ; {nom} est remplacé par params.nom. Une clé inconnue "cat.X" renvoie X (catégories créées par l'utilisateur). */
 t(k:string,params?:Record<string,string|number>){
  let v=DICT[this.lang()][k]??DICT.en[k]??(k.startsWith('cat.')?k.slice(4):k);
  if(params)for(const[x,y]of Object.entries(params))v=v.replaceAll(`{${x}}`,String(y));
  return v}
 set(l:Lang){this.lang.set(l)}
}
