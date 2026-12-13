import{LogoMarkComponent}from'../../shared/components/logo-mark/logo-mark.component';
import{Component,inject}from'@angular/core';import{RouterOutlet,RouterLink}from'@angular/router';
import{TPipe}from'../../shared/pipes/t.pipe';import{LanguageSelectorComponent}from'../../shared/components/language-selector/language-selector.component';
import{ThemeService}from'../../core/services/theme.service';
@Component({selector:'qm-auth-layout',imports:[LogoMarkComponent,RouterOutlet,RouterLink,TPipe,LanguageSelectorComponent],templateUrl:'./auth-layout.component.html',styleUrl:'./auth-layout.component.scss'})
export class AuthLayoutComponent{theme=inject(ThemeService)}
