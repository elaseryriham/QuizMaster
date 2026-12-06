import{Injectable,inject}from'@angular/core';
import{QuizService}from'./quiz.service';import{AuthService}from'./auth.service';import{LanguageService}from'./language.service';
import{Quiz}from'../../shared/models/quiz.model';import{parseQuizText}from'../utils/quiz-text-parser';
export type ExportFormat='json'|'pdf'|'word';
export interface ImportScan{quizzes:Quiz[];skipped:number}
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
 /** Lit un fichier (JSON, PDF, Word .docx/.doc, TXT, MD) et renvoie les quiz détectés SANS les enregistrer. */
 async scan(file:File):Promise<ImportScan>{
  const ext=file.name.split('.').pop()?.toLowerCase()??'';
  if(ext==='json'){const data=JSON.parse(await file.text());const arr=Array.isArray(data)?data:[data];const ok=arr.filter(q=>this.valid(q));
   return{quizzes:ok.map((q:Quiz,i:number)=>this.normalize(q,i)),skipped:arr.length-ok.length}}
  let text='';
  if(ext==='docx')text=await this.docxText(await file.arrayBuffer());
  else if(ext==='pdf')text=await this.pdfText(await file.arrayBuffer());
  else if(ext==='doc'){const raw=await file.text();if(!/<html|<body|<p[ >]/i.test(raw))throw new Error('doc-binary');text=this.htmlText(raw)}
  else if(['txt','md','text'].includes(ext))text=await file.text();
  else throw new Error('format');
  const title=file.name.replace(/\.[^.]+$/,'');
  const parsed=parseQuizText(text,title);
  const quizzes=parsed.filter(p=>p.questions.length).map((p,i)=>this.normalize({id:'',title:p.title,description:p.description,category:p.category,difficulty:p.difficulty,durationMin:p.durationMin,
   questions:p.questions.map((x,k)=>({id:'',text:x.text,points:x.points,explanation:x.explanation,answers:x.answers}))} as Quiz,i));
  return{quizzes,skipped:parsed.reduce((t,p)=>t+p.skipped,0)+(parsed.length&&!quizzes.length?0:0)}}
 /** Règle de la plateforme : 4 choix exactement et une seule bonne réponse. */
 valid(q:any):q is Quiz{return !!q&&typeof q.title==='string'&&typeof q.category==='string'&&Array.isArray(q.questions)&&q.questions.length>0&&
  q.questions.every((x:any)=>typeof x.text==='string'&&Array.isArray(x.answers)&&x.answers.length===4&&x.answers.every((a:any)=>typeof a.text==='string')&&x.answers.filter((a:any)=>a.correct).length===1)}
 private normalize(q:Quiz,i:number):Quiz{const id='i'+Date.now()+'-'+i+'-'+Math.floor(Math.random()*1e4);
  return{...q,id,difficulty:q.difficulty??'Mixed',durationMin:q.durationMin??10,description:q.description??'',i18n:undefined,
   questions:q.questions.map((x,k)=>({...x,id:`${id}-${k}`,points:x.points??10,answers:x.answers.map((a,j)=>({...a,id:'a'+j}))}))}}
 /** Enregistre les quiz choisis, au nom de l'utilisateur connecté (ils apparaissent dans "Mes quiz"). */
 save(quizzes:Quiz[]){const me=this.a.user()?.id;quizzes.forEach(q=>this.qs.add({...q,authorId:me}));return quizzes.length}

 private htmlText(h:string){return h.replace(/<(style|script)[\s\S]*?<\/\1>/gi,'').replace(/<br\s*\/?>|<\/(p|div|h\d|li|tr)>/gi,'\n').replace(/<[^>]+>/g,'')
  .replace(/&nbsp;/g,' ').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&amp;/g,'&')}
 /** Extrait word/document.xml d'un .docx (archive ZIP) avec l'API native DecompressionStream — aucune dépendance. */
 private async docxText(buf:ArrayBuffer){
  const u=new Uint8Array(buf),dv=new DataView(buf);let e=u.length-22;while(e>=0&&dv.getUint32(e,true)!==0x06054b50)e--;
  if(e<0)throw new Error('docx');
  const n=dv.getUint16(e+10,true);let p=dv.getUint32(e+16,true);const td=new TextDecoder();
  for(let i=0;i<n;i++){
   const method=dv.getUint16(p+10,true),csize=dv.getUint32(p+20,true),nl=dv.getUint16(p+28,true),xl=dv.getUint16(p+30,true),cl=dv.getUint16(p+32,true),off=dv.getUint32(p+42,true);
   const name=td.decode(u.subarray(p+46,p+46+nl));
   if(name==='word/document.xml'){
    const start=off+30+dv.getUint16(off+26,true)+dv.getUint16(off+28,true);const raw=u.subarray(start,start+csize);
    const bytes=method===0?raw:new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
    return td.decode(bytes).replace(/<w:tab\/>/g,' ').replace(/<w:br\/>/g,'\n').replace(/<\/w:p>/g,'\n').replace(/<[^>]+>/g,'')
     .replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&amp;/g,'&')}
   p+=46+nl+xl+cl}
  throw new Error('docx')}
 /** Extrait le texte d'un PDF avec pdf.js (chargé à la demande). */
 private async pdfText(buf:ArrayBuffer){
  const pdfjs:any=await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc='assets/pdfjs/pdf.worker.min.mjs';
  const doc=await pdfjs.getDocument({data:new Uint8Array(buf)}).promise;let out='';
  for(let i=1;i<=doc.numPages;i++){const c=await(await doc.getPage(i)).getTextContent();
   for(const it of c.items as any[]){out+=it.str;out+=it.hasEOL?'\n':' '}out+='\n'}
  return out}
}
