import{User}from'../models/user.model';
/** Nom affiché partout (classement, en-tête, espace professeur) : prénom + nom, tels que saisis à l'accès. */
export const fullName=(u:Pick<User,'firstName'|'lastName'>|null|undefined)=>u?`${u.firstName} ${u.lastName}`.trim():'';
export const initials=(u:Pick<User,'firstName'|'lastName'>|null|undefined)=>u?`${u.firstName?.[0]??''}${u.lastName?.[0]??''}`.toUpperCase():'';
