import{Component,input,signal}from'@angular/core';import{FormControl,ReactiveFormsModule}from'@angular/forms';
/**
 * Champ mot de passe réutilisable : bouton "œil" propre à CHAQUE champ + copier / couper / coller / glisser-déposer
 * / menu contextuel désactivés (sauf coller si allowPaste, ex. page de connexion avec gestionnaire de mots de passe).
 */
@Component({selector:'qm-password-field',imports:[ReactiveFormsModule],templateUrl:'./password-field.component.html',styleUrl:'./password-field.component.scss'})
export class PasswordFieldComponent{
 control=input.required<FormControl<string>>();
 invalid=input(false);allowPaste=input(false);autocomplete=input('new-password');
 show=signal(false);
 block(e:Event,isPaste=false){if(isPaste&&this.allowPaste())return;e.preventDefault()}
}
