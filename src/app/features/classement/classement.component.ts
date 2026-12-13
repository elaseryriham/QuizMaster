import{Component,inject,computed}from'@angular/core';
import{AuthService}from'../../core/services/auth.service';import{ResultService}from'../../core/services/result.service';import{TPipe}from'../../shared/pipes/t.pipe';import{fullName,initials}from'../../shared/utils/user-name';
/** Classement des ÉTUDIANTS ayant joué au moins un quiz, affichés par prénom + nom (tels que saisis à l'accès). Vide si personne n'a joué. */
@Component({selector:'qm-classement',imports:[TPipe],templateUrl:'./classement.component.html',styleUrl:'./classement.component.scss'})
export class ClassementComponent{
 a=inject(AuthService);rs=inject(ResultService);fullName=fullName;initials=initials;
 podium=computed(()=>{const r=this.rs.ranking();return[r[1],r[0],r[2]].map((u,i)=>u?{u,pos:[2,1,3][i]}:null).filter(x=>!!x)});
 top=computed(()=>this.rs.ranking()[0]?.xp||1);
}
