import{Component,ElementRef,computed,effect,inject,viewChild}from'@angular/core';
import{GamificationService}from'../../../core/services/gamification.service';import{TPipe}from'../../pipes/t.pipe';
/** Fenêtre de félicitations affichée au centre de l'écran quand un nouveau badge est débloqué (un badge à la fois, dans l'ordre d'obtention). */
@Component({selector:'qm-badge-celebration',imports:[TPipe],templateUrl:'./badge-celebration.component.html',styleUrl:'./badge-celebration.component.scss'})
export class BadgeCelebrationComponent{
 g=inject(GamificationService);
 /** Tableau à 0 ou 1 élément : le `track` change à chaque badge, donc l'animation redémarre pour chacun. */
 current=computed(()=>this.g.celebrate().slice(0,1));
 more=computed(()=>Math.max(0,this.g.celebrate().length-1));
 icon=(id:string)=>this.g.badges.find(b=>b.id===id)?.icon??'🏅';
 btn=viewChild<ElementRef<HTMLButtonElement>>('ok');
 confetti=Array.from({length:44},(_,i)=>({l:Math.random()*100,d:Math.random()*1.2,t:2.6+Math.random()*2,w:6+Math.random()*7,c:['#2563eb','#38bdf8','#f59e0b','#10b981','#ef4444','#a855f7'][i%6],r:Math.random()>.5}));
 stars=[{x:8,y:14,s:1.3,d:0},{x:88,y:10,s:1,d:.4},{x:4,y:52,s:.9,d:.8},{x:94,y:48,s:1.4,d:.2},{x:14,y:86,s:1,d:.6},{x:84,y:88,s:1.2,d:1}];
 constructor(){effect(()=>{const b=this.btn();if(b)queueMicrotask(()=>b.nativeElement.focus())})}
 close(){this.g.dismissCelebration()}
}
