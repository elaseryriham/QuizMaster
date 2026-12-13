import{Component,ElementRef,AfterViewInit,OnDestroy,inject,model,signal,viewChild}from'@angular/core';
import*as L from'leaflet';
import{GeolocationService}from'../anti-cheat/geolocation.service';
import{TPipe}from'../../shared/pipes/t.pipe';
export type Zone={lat:number;lng:number;radiusKm:number};
@Component({selector:'app-zone-picker',imports:[TPipe],template:`
 <p class="muted">{{'zone.help'|t}}</p>
 <div class="bar"><button type="button" class="btn" [disabled]="loading()" (click)="here()">📍 {{'zone.here'|t}}</button>
  <input #c dir="ltr" placeholder="35.5785, -5.3684" [attr.aria-label]="'zone.coords'|t" (change)="typed(c.value)" (keydown.enter)="$event.preventDefault();typed(c.value)">
  <label>{{'zone.radius'|t}} <select (change)="resize(+$any($event.target).value)">@for(r of radii;track r){<option [value]="r" [selected]="r===radius">{{r}} m</option>}</select></label></div>
 @if(error()){<p role="alert" style="color:#dc2626">{{error()|t}}</p>}
 <div #map class="map" dir="ltr"></div>
 @if(zone();as z){<p dir="ltr">✅ {{z.lat.toFixed(5)}}, {{z.lng.toFixed(5)}}</p>}`,
 styles:'.bar{display:flex;flex-wrap:wrap;gap:.6rem;align-items:center;margin-bottom:.6rem}.map{height:300px;border-radius:12px;z-index:0;isolation:isolate}'})
export class ZonePickerComponent implements AfterViewInit,OnDestroy{
 private geo=inject(GeolocationService);private el=viewChild.required<ElementRef<HTMLElement>>('map');
 zone=model<Zone>();loading=signal(false);error=signal('');radii=[50,100,200,500];radius=100;
 private map?:L.Map;private circle?:L.Circle;
 ngAfterViewInit(){this.map=L.map(this.el().nativeElement).setView([32.5,-6],5);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; OpenStreetMap contributors'}).addTo(this.map);
  this.map.on('click',(e:L.LeafletMouseEvent)=>this.set(e.latlng.lat,e.latlng.wrap().lng))}
 ngOnDestroy(){this.map?.remove();this.map=undefined}
 private set(lat:number,lng:number){this.error.set('');this.zone.set({lat,lng,radiusKm:this.radius/1000});
  this.circle?.remove();if(this.map)this.circle=L.circle([lat,lng],{radius:this.radius}).addTo(this.map)}
 resize(m:number){this.radius=m;const z=this.zone();if(z)this.set(z.lat,z.lng)}
 private go(lat:number,lng:number){this.set(lat,lng);this.map?.setView([lat,lng],17)}
 typed(v:string){const m=v.match(/^\s*(-?\d+(?:\.\d+)?)\s*[,; ]\s*(-?\d+(?:\.\d+)?)\s*$/);
  if(m&&Math.abs(+m[1])<=90&&Math.abs(+m[2])<=180)this.go(+m[1],+m[2]);else if(v.trim())this.error.set('zone.err.coords')}
 async here(){this.loading.set(true);this.error.set('');
  try{const p=await this.geo.locate();this.go(p.lat,p.lng)}catch(e){this.error.set('near.err.'+e)}finally{this.loading.set(false)}}
}
