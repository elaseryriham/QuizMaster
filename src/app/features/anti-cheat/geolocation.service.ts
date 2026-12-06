import{Injectable}from'@angular/core';
export type GeoStatus='ok'|'checking'|'denied'|'unavailable'|'outside';
@Injectable({providedIn:'root'})
export class GeolocationService{
 private km(a:number,b:number,c:number,d:number){const r=(x:number)=>x*Math.PI/180;const h=Math.sin(r(c-a)/2)**2+Math.cos(r(a))*Math.cos(r(c))*Math.sin(r(d-b)/2)**2;return 12742*Math.asin(Math.sqrt(h))}
 check(area:{lat:number;lng:number;radiusKm:number}):Promise<GeoStatus>{
  return new Promise(res=>{if(!navigator.geolocation)return res('unavailable');
   navigator.geolocation.getCurrentPosition(p=>res(this.km(p.coords.latitude,p.coords.longitude,area.lat,area.lng)<=area.radiusKm?'ok':'outside'),
    e=>res(e.code===e.PERMISSION_DENIED?'denied':'unavailable'),{timeout:8000})})}
}
