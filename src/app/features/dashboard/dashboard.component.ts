import{Component,inject}from'@angular/core';import{AuthService}from'../../core/services/auth.service';import{RouterLink}from'@angular/router';import{ResultService}from'../../core/services/result.service';import{TPipe}from'../../shared/pipes/t.pipe';
@Component({selector:'qm-dashboard',imports:[TPipe,RouterLink],templateUrl:'./dashboard.component.html',styleUrl:'./dashboard.component.scss'})
export class DashboardComponent{a=inject(AuthService);rs=inject(ResultService)}
