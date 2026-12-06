export type LivePhase='lobby'|'countdown'|'question'|'reveal'|'final';
/** État partagé de la salle (écrit uniquement par l'hôte). */
export interface LiveRoom{code:string;host:string;quizId:string;phase:LivePhase;qIdx:number;t0:number;createdAt:number}
/** Un participant (chacun n'écrit que sa propre fiche). */
export interface LiveParticipant{id:string;name:string;score:number;answers:Record<number,string>}
