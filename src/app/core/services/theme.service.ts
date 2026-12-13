import{Injectable,inject,signal,effect}from'@angular/core';
import{StorageService}from'./storage.service';import{KEYS}from'../config/app.constants';
@Injectable({providedIn:'root'})
export class ThemeService{
 private s=inject(StorageService);
 theme=signal<'light'|'dark'>(this.s.get<'light'|'dark'>(KEYS.theme,'light'));
 constructor(){effect(()=>{document.documentElement.setAttribute('data-theme',this.theme());this.s.set(KEYS.theme,this.theme())})}
 toggle(){this.theme.update(t=>t==='light'?'dark':'light')}
}
