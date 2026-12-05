import{Component,inject}from'@angular/core';import{RouterOutlet}from'@angular/router';
import{BadgeCelebrationComponent}from'./shared/components/badge-celebration/badge-celebration.component';import{ThemeService}from'./core/services/theme.service';import{NotificationService}from'./core/services/notification.service';
@Component({selector:'app-root',imports:[RouterOutlet,BadgeCelebrationComponent],templateUrl:'./app.component.html',styleUrl:'./app.component.scss'})
export class AppComponent{theme=inject(ThemeService);n=inject(NotificationService)}
