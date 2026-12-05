import{AbstractControl,ValidationErrors,ValidatorFn}from'@angular/forms';
import{PASSWORD_RULE}from'../../core/config/app.constants';
export const strongPassword:ValidatorFn=c=>PASSWORD_RULE.test(c.value||'')?null:{weak:true};
export const lowercaseEmail:ValidatorFn=c=>c.value&&c.value!==String(c.value).toLowerCase()?{uppercase:true}:null;
export const unique=(taken:(v:string)=>boolean,key:string):ValidatorFn=>c=>c.value&&taken(c.value)?{[key]:true}:null;
export const matchFields=(a:string,b:string):ValidatorFn=>(g:AbstractControl):ValidationErrors|null=>g.get(a)?.value===g.get(b)?.value?null:{mismatch:true};
