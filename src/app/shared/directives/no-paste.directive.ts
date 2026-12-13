import{Directive}from'@angular/core';
/** Bloque le collage (et le glisser-déposer de texte) dans un champ : <input qmNoPaste>. */
@Directive({selector:'[qmNoPaste]',host:{'(paste)':'$event.preventDefault()','(drop)':'$event.preventDefault()'}})
export class NoPasteDirective{}
