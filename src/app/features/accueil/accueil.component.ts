import{Component,inject,signal}from'@angular/core';import{RouterLink}from'@angular/router';
import{LogoMarkComponent}from'../../shared/components/logo-mark/logo-mark.component';import{TPipe}from'../../shared/pipes/t.pipe';import{LanguageSelectorComponent}from'../../shared/components/language-selector/language-selector.component';
import{ThemeService}from'../../core/services/theme.service';import{AuthService}from'../../core/services/auth.service';
import{QuizService}from'../../core/services/quiz.service';import{GamificationService}from'../../core/services/gamification.service';
@Component({selector:'qm-accueil',imports:[RouterLink,TPipe,LanguageSelectorComponent,LogoMarkComponent],templateUrl:'./accueil.component.html',styleUrl:'./accueil.component.scss'})
export class AccueilComponent{
 theme=inject(ThemeService);auth=inject(AuthService);qs=inject(QuizService);g=inject(GamificationService);
 /** Mini-quiz de présentation : simple effet visuel de sélection (aucune correction, aucun score, rien n'est enregistré). */
 picked=signal<number|null>(null);
 feats=[{i:'⏱️',k:'1'},{i:'🏆',k:'2'},{i:'📈',k:'3'},{i:'⚡',k:'4'},{i:'📦',k:'5'},{i:'🛠️',k:'6'}];
 steps=['1','2','3'];checks=['1','2','3'];year=new Date().getFullYear();
}
