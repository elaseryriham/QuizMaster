export type Role='professor'|'student';
/**
 * Utilisateur de la plateforme.
 * - professor : compte créé avec mot de passe + vérification OTP (code OTP envoyé par e-mail).
 * - student   : accès simplifié (nom, prénom, e-mail, ID) — aucun mot de passe, aucun OTP.
 * `apogee` est l'identifiant (ID) affiché dans la barre de navigation, pour les deux rôles.
 */
export interface User{id:string;role:Role;firstName:string;lastName:string;username?:string;apogee:string;email:string;dob?:string;gender?:'F'|'M';password?:string;avatar?:string;xp:number;streak:number;lastActive?:string;lastAccess?:string;badges:string[];createdAt:string;emailVerified?:boolean}
