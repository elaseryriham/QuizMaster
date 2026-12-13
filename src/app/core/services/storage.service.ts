import{Injectable}from'@angular/core';
@Injectable({providedIn:'root'})
export class StorageService{
 get<T>(k:string,fb:T):T{try{const v=localStorage.getItem(k);return v?JSON.parse(v) as T:fb}catch{return fb}}
 set(k:string,v:unknown){localStorage.setItem(k,JSON.stringify(v))}
 remove(k:string){localStorage.removeItem(k)}
}
