import{Pipe,PipeTransform,inject}from'@angular/core';
import{LanguageService}from'../../core/services/language.service';
@Pipe({name:'t',pure:false})
export class TPipe implements PipeTransform{private l=inject(LanguageService);transform(k:string,params?:Record<string,string|number>){return this.l.t(k,params)}}
