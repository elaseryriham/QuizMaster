import{Component,inject}from'@angular/core';import{AuthService}from'../../core/services/auth.service';import{GamificationService}from'../../core/services/gamification.service';import{TPipe}from'../../shared/pipes/t.pipe';
@Component({selector:'qm-recompenses',imports:[TPipe],templateUrl:'./recompenses.component.html',styleUrl:'./recompenses.component.scss'})
export class RecompensesComponent{a=inject(AuthService);g=inject(GamificationService);has=(id:string)=>!!this.a.user()?.badges.includes(id)}
