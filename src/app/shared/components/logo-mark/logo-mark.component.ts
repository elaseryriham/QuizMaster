import{Component,input}from'@angular/core';
/**
 * Emblème QuizMaster : une pastille bleue dont la lettre « Q » est un anneau dont la queue est une coche ✓ (réussite),
 * avec une étincelle dorée au centre (le déclic de la connaissance). SVG pur : net à toutes les tailles, aucun fichier image.
 */
@Component({selector:'qm-logo-mark',template:`<svg [attr.width]="size()" [attr.height]="size()" viewBox="0 0 64 64" role="img" aria-label="QuizMaster" focusable="false">
<defs><linearGradient id="qm-logo-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1d4ed8"/><stop offset=".55" stop-color="#2563eb"/><stop offset="1" stop-color="#38bdf8"/></linearGradient></defs>
<rect width="64" height="64" rx="18" fill="url(#qm-logo-g)"/>
<circle cx="30" cy="30" r="14" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-dasharray="70 18" transform="rotate(87 30 30)"/>
<path d="M31 34l7.5 7.5L53 23" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M30 21.5l1.9 4.6 4.6 1.9-4.6 1.9L30 34.5l-1.9-4.6-4.6-1.9 4.6-1.9z" fill="#fde68a"/>
</svg>`,styles:[':host{display:inline-flex;line-height:0;filter:drop-shadow(0 6px 14px rgba(37,99,235,.35))}']})
export class LogoMarkComponent{size=input<number|string>(40)}
