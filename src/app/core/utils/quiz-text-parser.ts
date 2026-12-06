/**
 * Détection automatique des questions / réponses dans un texte (PDF, Word, TXT, MD).
 * Méthode : règles et expressions régulières (pas de modèle d'IA, aucun serveur) — voir README.
 * Formats reconnus :
 *   Titre: Mon quiz          (ou "Quiz:", "Title:", "عنوان:")   → débute un nouveau quiz
 *   Catégorie: Réseaux       Difficulté: Easy|Medium|Hard|Mixed   Durée: 10
 *   1. Question ?            (ou "Q1)", "Question 1 :", "1)")
 *   A) réponse  / a. réponse / - réponse
 *   Réponse: B               (ou "Answer:", "Bonne réponse:", "الإجابة:") — ou bonne réponse marquée ✔ ✓ * (correct)
 *   Explication: ...         (ou "Explanation:", "شرح:")
 * Règle de la plateforme : chaque question doit avoir exactement 4 choix et 1 seule bonne réponse.
 */
export interface ParsedQuestion{text:string;points:number;explanation?:string;answers:{id:string;text:string;correct:boolean}[]}
export interface ParsedQuiz{title:string;description:string;category:string;difficulty:'Easy'|'Medium'|'Hard'|'Mixed';durationMin:number;questions:ParsedQuestion[];skipped:number}
const RE_TITLE=/^(?:quiz|titre|title|عنوان|اختبار)\s*[:：]\s*(.+)$/i;
const RE_META=/^(cat[ée]gorie|category|difficult[ée]|difficulty|dur[ée]e|duration|description|الفئة|الصعوبة|المدة|الوصف)\s*[:：]\s*(.+)$/i;
const RE_Q=/^(?:(?:question|q|سؤال)\s*)?(\d{1,3})\s*[.):\-–—]\s*(.+)$/i;
const RE_Q2=/^(?:question|q|سؤال)\s*\d{1,3}\s*[:.)\-–—]?\s*(.*)$/i;
const RE_OPT=/^\(?([A-Da-d])\s*[.):\-]\s*(.+)$/;
const RE_BUL=/^[-•*▪◦●○□☐]\s+(.+)$/;
const RE_ANS=/^(?:r[ée]ponse(?:\s+correcte)?|bonne\s+r[ée]ponse|correct(?:e)?(?:\s+answer)?|answer|الإجابة(?:\s+الصحيحة)?|الجواب)\s*[:：\-]\s*\(?([A-Da-d1-4])\b/i;
const RE_EXP=/^(?:explication|explanation|justification|شرح|التفسير|تفسير)\s*[:：]\s*(.*)$/i;
const MARK=/(?:\s*(?:✔|✓|✅|\(\s*(?:correct|correcte|bonne r[ée]ponse|vrai|true)\s*\)|\[\s*[xX✓]\s*\]|\*{1,2}))+\s*$/i;
const LEAD=/^\*\s*|^\[\s*[xX✓]\s*\]\s*/;
const norm=(s:string)=>s.replace(/\u00a0/g,' ').replace(/[ \t]+/g,' ').trim();
const letterIdx=(c:string)=>/\d/.test(c)?parseInt(c,10)-1:c.toUpperCase().charCodeAt(0)-65;
const diffOf=(v:string):ParsedQuiz['difficulty']=>{const s=v.toLowerCase();return /hard|diff|صعب/.test(s)?'Hard':/med|moy|متوسط/.test(s)?'Medium':/mix|mixt|مختلط/.test(s)?'Mixed':'Easy'};

export function parseQuizText(text:string,fallbackTitle='Quiz importé'):ParsedQuiz[]{
 const lines=text.replace(/\r/g,'').split('\n').map(norm).filter(l=>l.length>0);
 const quizzes:ParsedQuiz[]=[];
 let quiz:ParsedQuiz|null=null;
 type Draft={text:string;opts:{text:string;mark:boolean}[];ans:number|null;exp:string;bullets:boolean};
 let q:Draft|null=null;let inExp=false;
 const newQuiz=(title:string)=>{flushQ();quiz={title,description:'',category:'Programming',difficulty:'Mixed',durationMin:10,questions:[],skipped:0};quizzes.push(quiz)};
 const flushQ=()=>{
  if(!q)return;const d=q;q=null;inExp=false;
  if(!quiz)newQuiz(fallbackTitle);
  const marked=d.opts.map((o,i)=>o.mark?i:-1).filter(i=>i>=0);
  const correct=d.ans!==null?d.ans:marked.length===1?marked[0]:-1;
  if(d.opts.length!==4||correct<0||correct>3||(marked.length>1&&d.ans===null)){quiz!.skipped++;return}
  quiz!.questions.push({text:d.text.trim(),points:10,explanation:d.exp.trim()||undefined,answers:d.opts.map((o,i)=>({id:'a'+i,text:o.text.trim(),correct:i===correct}))})};
 for(const raw of lines){
  const line=raw.replace(/^[#>\s]+/,'').replace(/\*\*(.+?)\*\*/g,'$1');
  let m:RegExpMatchArray|null;
  if((m=line.match(RE_TITLE))){newQuiz(m[1].trim());continue}
  if((m=line.match(RE_META))&&!q){if(!quiz)newQuiz(fallbackTitle);const k=m[1].toLowerCase(),v=m[2].trim();
   if(/cat|فئة/.test(k))quiz!.category=v;else if(/diff|صعوبة/.test(k))quiz!.difficulty=diffOf(v);else if(/dur|مدة/.test(k))quiz!.durationMin=Math.max(1,parseInt(v,10)||10);else quiz!.description=v;continue}
  if(q&&(m=line.match(RE_ANS))){q.ans=letterIdx(m[1]);inExp=false;continue}
  if(q&&(m=line.match(RE_EXP))){q.exp=m[1];inExp=true;continue}
  const qm=line.match(RE_Q)??line.match(RE_Q2);
  if(qm&&!(q&&q.opts.length<4&&line.match(RE_OPT))){const t=qm[qm.length-1];flushQ();q={text:t,opts:[],ans:null,exp:'',bullets:false};continue}
  if(!q){ if(!quiz&&!line.includes('?'))continue; if(line.endsWith('?')){q={text:line,opts:[],ans:null,exp:'',bullets:false}}; continue}
  const om=line.match(RE_OPT);
  if(om){inExp=false;let t=om[2];const mk=MARK.test(t)||LEAD.test(t);t=t.replace(MARK,'').replace(LEAD,'');q.opts.push({text:t,mark:mk});continue}
  const bm=q.opts.length||!line.endsWith('?')?line.match(RE_BUL):null;
  if(bm&&q.opts.length<4){let t=bm[1];const mk=MARK.test(t)||LEAD.test(t);t=t.replace(MARK,'').replace(LEAD,'');q.opts.push({text:t,mark:mk});continue}
  if(inExp){q.exp+=' '+line;continue}
  if(q.opts.length===0)q.text+=' '+line;else q.opts[q.opts.length-1].text+=' '+line;
 }
 flushQ();
 return quizzes.filter(z=>z.questions.length>0||z.skipped>0);
}
