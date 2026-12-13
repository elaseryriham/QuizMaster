import{Injectable,inject}from'@angular/core';
import{QuizService}from'./quiz.service';import{AuthService}from'./auth.service';import{LanguageService}from'./language.service';
import{Quiz}from'../../shared/models/quiz.model';
export type ExportFormat='json'|'pdf'|'word';
export interface ImportProblem{code:ProblemCode;quiz:string;q?:number}
export type ProblemCode='notquiz'|'title'|'category'|'difficulty'|'duration'|'questions'|'qtext'|'points'|'answers4'|'atext'|'dup'|'onecorrect';
export interface ImportScan{quizzes:Quiz[];skipped:number;problems:ImportProblem[]}
/** Taille maximale d'un fichier JSON importé. */
const MAX_IMPORT_BYTES=5*1024*1024;
const esc=(s:string)=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
@Injectable({providedIn:'root'})
export class JsonIoService{
 private qs=inject(QuizService);private a=inject(AuthService);private l=inject(LanguageService);

 /* ------------------------------ EXPORT ------------------------------ */
 export(quizzes:Quiz[],format:ExportFormat){
  const base='quizmaster-'+(quizzes.length===1?quizzes[0].title.replace(/[^\p{L}\p{N}]+/gu,'-').slice(0,40):quizzes.length+'-quiz');
  if(format==='json'){
   const clean=quizzes.map(({i18n,...q})=>q);
   return this.download(new Blob([JSON.stringify(clean,null,2)],{type:'application/json'}),base+'.json')}
  const html=this.html(quizzes,format==='pdf');
  if(format==='word')return this.download(new Blob(['\ufeff',html],{type:'application/msword'}),base+'.doc');
  // PDF : fenêtre d'impression → "Enregistrer au format PDF" (gère l'arabe et les accents sans bibliothèque)
  const w=window.open('','_blank');if(!w)return false;
  w.document.open();w.document.write(html);w.document.close();w.focus();setTimeout(()=>w.print(),400);return true}
 private download(b:Blob,name:string){const u=URL.createObjectURL(b);const a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);return true}
 /** Document lisible ET réimportable : "Titre:", "1. Question", "A) choix", "Réponse: B", "Explication:". */
 private html(quizzes:Quiz[],print:boolean){
  const t=(k:string)=>this.l.t(k),rtl=this.l.lang()==='ar';
  const body=quizzes.map(q=>`<h1>${esc(t('exp.title'))}: ${esc(q.title)}</h1>
<p>${esc(t('exp.category'))}: ${esc(t('cat.'+q.category))}<br>${esc(t('exp.difficulty'))}: ${esc(t('diff.'+q.difficulty))}<br>${esc(t('exp.duration'))}: ${q.durationMin}<br>${esc(t('exp.description'))}: ${esc(q.description||'')}</p>
${q.questions.map((x,i)=>`<div class="q"><p><b>${i+1}. ${esc(x.text)}</b></p>${x.answers.map((a,j)=>`<p class="o">${'ABCD'[j]}) ${esc(a.text)}</p>`).join('')}
<p class="r">${esc(t('exp.answer'))}: ${'ABCD'[Math.max(0,x.answers.findIndex(a=>a.correct))]}</p>${x.explanation?`<p class="e">${esc(t('exp.explanation'))}: ${esc(x.explanation)}</p>`:''}</div>`).join('')}`).join('<br style="page-break-after:always">');
  return`<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>QuizMaster</title>
<style>body{font-family:Calibri,Arial,sans-serif;font-size:12pt;color:#111;margin:24px}h1{font-size:20pt;color:#4f46e5}.q{margin:14px 0;page-break-inside:avoid}.o{margin:2px 18px}.r{color:#15803d;font-weight:bold;margin:6px 0 0}.e{color:#555;font-style:italic;margin:2px 0}@media print{body{margin:0}}</style></head><body dir="${rtl?'rtl':'ltr'}">${body}</body></html>`}

 /* ------------------------------ IMPORT ------------------------------ */
 /**
  * Lit un fichier JSON (.json UNIQUEMENT), contrôle sa validité puis sa structure, et renvoie les quiz valides SANS les enregistrer.
  * Erreurs : 'format' (extension/type), 'size' (trop gros), 'json' (JSON mal formé), 'structure' (aucun quiz exploitable).
  */
 async scan(file:File):Promise<ImportScan>{
  const ext=file.name.split('.').pop()?.toLowerCase()??'';
  if(ext!=='json')throw new Error('format');
  if(file.size>MAX_IMPORT_BYTES)throw new Error('size');
  let data:unknown;
  try{data=JSON.parse((await file.text()).replace(/^\uFEFF/,''))}catch{throw new Error('json')}
  const arr=Array.isArray(data)?data:[data];
  if(!arr.length)throw new Error('structure');
  const problems:ImportProblem[]=[];const ok:Quiz[]=[];
  arr.forEach((q,i)=>{const p=this.check(q,i);if(p.length)problems.push(...p);else ok.push(q as Quiz)});
  if(!ok.length&&problems.every(p=>p.code==='notquiz'))throw new Error('structure');
  return{quizzes:ok.map((q,i)=>this.normalize(q,i)),skipped:arr.length-ok.length,problems:problems.slice(0,6)}}
 /** Règles de la plateforme : titre, catégorie, ≥ 1 question, et pour chaque question exactement 4 choix distincts dont une seule bonne réponse. Renvoie la liste des problèmes (vide = valide). */
 check(q:any,i=0):ImportProblem[]{
  const name=typeof q?.title==='string'&&q.title.trim()?q.title.trim():'#'+(i+1);const out:ImportProblem[]=[];const add=(code:ProblemCode,n?:number)=>out.push({code,quiz:name,q:n});
  if(!q||typeof q!=='object'||Array.isArray(q)){add('notquiz');return out}
  if(typeof q.title!=='string'||!q.title.trim())add('title');
  if(typeof q.category!=='string'||!q.category.trim())add('category');
  if(q.difficulty!==undefined&&!['Easy','Medium','Hard','Mixed'].includes(q.difficulty))add('difficulty');
  if(q.durationMin!==undefined&&!(typeof q.durationMin==='number'&&q.durationMin>0&&q.durationMin<=600))add('duration');
  if(!Array.isArray(q.questions)||!q.questions.length){add('questions');return out}
  q.questions.forEach((x:any,k:number)=>{const n=k+1;
   if(!x||typeof x.text!=='string'||!x.text.trim()){add('qtext',n);return}
   if(x.points!==undefined&&!(typeof x.points==='number'&&x.points>0))add('points',n);
   if(!Array.isArray(x.answers)||x.answers.length!==4){add('answers4',n);return}
   if(!x.answers.every((a:any)=>a&&typeof a.text==='string'&&a.text.trim())){add('atext',n);return}
   if(new Set(x.answers.map((a:any)=>a.text.trim().toLowerCase())).size!==4)add('dup',n);
   if(x.answers.filter((a:any)=>a.correct===true).length!==1)add('onecorrect',n)});
  return out}
 /** Ne garde que les champs connus (le fichier n'est jamais copié tel quel) et génère de nouveaux identifiants. */
 private normalize(q:Quiz,i:number):Quiz{const id='i'+Date.now()+'-'+i+'-'+Math.floor(Math.random()*1e4);
  const z=q.area,zone=q.requiresLocation===true&&z&&[z.lat,z.lng,z.radiusKm].every(Number.isFinite)?{requiresLocation:true,area:{lat:z.lat,lng:z.lng,radiusKm:z.radiusKm}}:{};
  return{...zone,id,title:q.title.trim(),description:typeof q.description==='string'?q.description:'',category:q.category.trim(),difficulty:q.difficulty??'Mixed',durationMin:q.durationMin??10,
   questions:q.questions.map((x,k)=>({id:`${id}-${k}`,text:x.text.trim(),points:x.points??10,explanation:typeof x.explanation==='string'?x.explanation:undefined,
    answers:x.answers.map((a,j)=>({id:'a'+j,text:a.text.trim(),correct:a.correct===true}))}))}}
 /** Enregistre les quiz choisis, au nom de l'utilisateur connecté (ils apparaissent dans "Mes quiz"). */
 save(quizzes:Quiz[]){const me=this.a.user()?.id;quizzes.forEach(q=>this.qs.add({...q,authorId:me}));return quizzes.length}
}
