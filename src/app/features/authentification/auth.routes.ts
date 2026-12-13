import{Routes}from'@angular/router';
export const AUTH_ROUTES:Routes=[
 {path:'acces-etudiant',loadComponent:()=>import('./acces-etudiant/acces-etudiant.component').then(m=>m.AccesEtudiantComponent)},
 {path:'connexion',loadComponent:()=>import('./connexion/connexion.component').then(m=>m.ConnexionComponent)},
 {path:'inscription',loadComponent:()=>import('./inscription/inscription.component').then(m=>m.InscriptionComponent)},
 {path:'mot-de-passe-oublie',loadComponent:()=>import('./mot-de-passe-oublie/mot-de-passe-oublie.component').then(m=>m.MotDePasseOublieComponent)}];
