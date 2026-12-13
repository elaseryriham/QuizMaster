import{Injectable,inject,signal,computed}from'@angular/core';
import{StorageService}from'./storage.service';import{KEYS}from'../config/app.constants';
import{LanguageService}from'./language.service';
import{AppNotification}from'../../shared/models/notification.model';
@Injectable({providedIn:'root'})
export class NotificationService{
 private s=inject(StorageService);private l=inject(LanguageService);
 list=signal<AppNotification[]>(this.s.get<AppNotification[]>(KEYS.notifs,[]));
 unread=computed(()=>this.list().filter(n=>!n.read).length);
 toast=signal<AppNotification|null>(null);
 private save(){this.s.set(KEYS.notifs,this.list())}
 /** key = clé i18n (ou texte brut) ; params remplace {x}. Le message est toujours une phrase complète et lisible. */
 push(key:string,type:AppNotification['type']='info',params?:Record<string,string|number>,ms=5000){
  const n:AppNotification={id:crypto.randomUUID(),message:this.l.t(key,params),type,date:new Date().toISOString(),read:false};
  this.list.update(l=>[n,...l].slice(0,50));this.save();
  this.toast.set(n);setTimeout(()=>{if(this.toast()?.id===n.id)this.toast.set(null)},ms)}
 markAllRead(){this.list.update(l=>l.map(n=>({...n,read:true})));this.save()}
 remove(id:string){this.list.update(l=>l.filter(n=>n.id!==id));this.save()}
 clear(){this.list.set([]);this.save()}
 dismissToast(){this.toast.set(null)}
}
