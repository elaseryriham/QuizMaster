import{Component,ElementRef,OnDestroy,AfterViewInit,inject,signal,computed,effect,viewChild}from'@angular/core';
import{Router,RouterLink}from'@angular/router';
import*as L from'leaflet';
import{QuizService}from'../../core/services/quiz.service';
import{LanguageService}from'../../core/services/language.service';
import{GeolocationService}from'../anti-cheat/geolocation.service';
import{TPipe}from'../../shared/pipes/t.pipe';
import{CITIES,City}from'../../shared/utils/cities';
import{Quiz}from'../../shared/models/quiz.model';
type Point={lat:number;lng:number};
type Item={q:Quiz;pos:Point;city?:City;km:number|null};
const norm=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
@Component({selector:'app-proximite',imports:[RouterLink,TPipe],templateUrl:'./proximite.component.html',styleUrl:'./proximite.component.scss'})
export class ProximiteComponent implements AfterViewInit,OnDestroy{
 private quizzes=inject(QuizService);private geo=inject(GeolocationService);private router=inject(Router);lang=inject(LanguageService);
 private el=viewChild.required<ElementRef<HTMLElement>>('map');
 private map=signal<L.Map|null>(null);private layer=L.layerGroup();private alive=true;
 cities=CITIES;radii=[25,100,300];
 user=signal<Point|null>(null);city=signal<City|null>(null);radius=signal(0);loading=signal(false);error=signal('');
 origin=computed<Point|null>(()=>this.city()??this.user());
 items=computed<Item[]>(()=>{const o=this.origin(),r=this.radius();
  return this.quizzes.quizzes().flatMap(q=>{const city=CITIES.find(c=>c.id===q.city),pos=q.location??city??q.area;
   return pos?[{q,pos,city,km:o?this.geo.km(o.lat,o.lng,pos.lat,pos.lng):null}]:[]})
   .filter(i=>!r||i.km===null||i.km<=r).sort((a,b)=>(a.km??0)-(b.km??0))});
 constructor(){effect(()=>this.draw())}
 name(c:City){return c[this.lang.lang()]}
 ngAfterViewInit(){const m=L.map(this.el().nativeElement).setView([32.5,-6],5);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; OpenStreetMap contributors'}).addTo(m);
  this.layer.addTo(m);this.map.set(m)}
 ngOnDestroy(){this.alive=false;this.map()?.remove()}
 async locate(){this.error.set('');this.loading.set(true);
  try{const p=await this.geo.locate();if(!this.alive)return;this.city.set(null);this.user.set(p);this.map()?.setView([p.lat,p.lng],8)}
  catch(e){this.error.set('near.err.'+e)}finally{this.loading.set(false)}}
 search(value:string){this.error.set('');const v=norm(value);
  if(!v){this.city.set(null);return}
  const c=CITIES.find(c=>[c.fr,c.en,c.ar].some(n=>norm(n).startsWith(v)));
  if(!c){this.error.set('near.err.city');return}
  this.city.set(c);this.map()?.setView([c.lat,c.lng],9)}
 focus(i:Item){this.map()?.setView([i.pos.lat,i.pos.lng],11);this.el().nativeElement.scrollIntoView({behavior:'smooth',block:'center'})}
 /** Un marqueur par lieu ; DOM construit avec textContent (pas d'injection HTML). */
 private draw(){const map=this.map(),items=this.items(),u=this.user();this.lang.lang();if(!map)return;
  this.layer.clearLayers();const groups=new Map<string,Item[]>();
  for(const i of items){const k=i.pos.lat+','+i.pos.lng;groups.set(k,[...(groups.get(k)??[]),i])}
  const node=(tag:string,text:string,parent:HTMLElement)=>{const e=parent.appendChild(document.createElement(tag));e.textContent=text;return e};
  for(const g of groups.values()){const box=document.createElement('div');box.dir=this.lang.lang()==='ar'?'rtl':'ltr';box.style.cssText='max-height:220px;overflow:auto';
   for(const{q}of g){node('strong',q.title,box);node('div',this.lang.t(q.category)+' · '+this.lang.t(q.difficulty),box);
    const b=node('button',this.lang.t('start'),box);b.className='btn';b.style.margin='.4rem 0 .8rem';b.onclick=()=>this.router.navigate(['/quiz',q.id])}
   L.circleMarker([g[0].pos.lat,g[0].pos.lng],{radius:10,color:'#2563eb',fillOpacity:.8}).bindPopup(box).addTo(this.layer)}
  if(u)L.circleMarker([u.lat,u.lng],{radius:8,color:'#fff',fillColor:'#ef4444',fillOpacity:1}).bindTooltip(this.lang.t('near.you')).addTo(this.layer)}
}
