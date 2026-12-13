import{AbstractControl,ValidationErrors,ValidatorFn}from'@angular/forms';
import{PASSWORD_RULE}from'../../core/config/app.constants';
export const strongPassword:ValidatorFn=c=>PASSWORD_RULE.test(c.value||'')?null:{weak:true};
export const lowercaseEmail:ValidatorFn=c=>c.value&&c.value!==String(c.value).toLowerCase()?{uppercase:true}:null;
export const unique=(taken:(v:string)=>boolean,key:string):ValidatorFn=>c=>c.value&&taken(c.value)?{[key]:true}:null;
export const matchFields=(a:string,b:string):ValidatorFn=>(g:AbstractControl):ValidationErrors|null=>g.get(a)?.value===g.get(b)?.value?null:{mismatch:true};
/** « Nom complet » : au moins deux mots (prénom + nom), 3 à 100 caractères. */
export const fullNameRule:ValidatorFn=c=>{const v=String(c.value??'').trim().replace(/\s+/g,' ');return v.length>=3&&v.length<=100&&v.includes(' ')?null:{fullname:true}};
/** Sépare « Mohamed El Idrissi » en prénom « Mohamed » et nom « El Idrissi ». */
export const splitName=(full:string)=>{const v=full.trim().replace(/\s+/g,' ');const i=v.indexOf(' ');return{firstName:i<0?v:v.slice(0,i),lastName:i<0?'':v.slice(i+1)}};
