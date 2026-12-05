import{Component,inject,effect}from'@angular/core';import{FormBuilder,ReactiveFormsModule,Validators,ValidatorFn}from'@angular/forms';
import{AuthService}from'../../core/services/auth.service';import{ResultService}from'../../core/services/result.service';import{NotificationService}from'../../core/services/notification.service';
import{GamificationService}from'../../core/services/gamification.service';import{TPipe}from'../../shared/pipes/t.pipe';import{lowercaseEmail}from'../../shared/utils/validators';
@Component({selector:'qm-profil',imports:[ReactiveFormsModule,TPipe],templateUrl:'./profil.component.html',styleUrl:'./profil.component.scss'})
export class ProfilComponent{
 a=inject(AuthService);rs=inject(ResultService);g=inject(GamificationService);private n=inject(NotificationService);private fb=inject(FormBuilder);
 private other:ValidatorFn=c=>this.a.users().some(u=>u.id!==this.a.user()?.id&&u.email===String(c.value).toLowerCase())?{taken:true}:null;
 f=this.fb.nonNullable.group({firstName:['',Validators.required],lastName:['',Validators.required],email:['',[Validators.required,Validators.email,lowercaseEmail,this.other]],dob:['',Validators.required],gender:['F' as 'F'|'M']});
 constructor(){const u=this.a.user();if(u)this.f.patchValue({firstName:u.firstName,lastName:u.lastName,email:u.email,dob:u.dob,gender:u.gender})}
 save(){if(this.f.invalid){this.f.markAllAsTouched();return}this.a.update(this.f.getRawValue());this.n.push('profile.saved','success')}
 upload(e:Event){const file=(e.target as HTMLInputElement).files?.[0];if(!file)return;
  if(!file.type.startsWith('image/')||file.size>500_000){this.n.push('profile.img.big','error');return}
  const r=new FileReader();r.onload=()=>{this.a.update({avatar:String(r.result)});this.n.push('profile.photo.ok','success')};r.readAsDataURL(file)}
 remove(){this.a.update({avatar:undefined});this.n.push('profile.photo.removed','info')}
 best=()=>Math.max(0,...this.rs.mine().map(r=>r.percent));
}
