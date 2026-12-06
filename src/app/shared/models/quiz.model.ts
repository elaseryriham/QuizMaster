import{Question}from'./question.model';
export type Difficulty='Easy'|'Medium'|'Hard'|'Mixed';
export interface QuizTranslation{title?:string;description?:string;questions?:{text?:string;answers?:string[];explanation?:string}[]}
export interface Quiz{id:string;title:string;description:string;category:string;difficulty:Difficulty;durationMin:number;questions:Question[];authorId?:string;requiresLocation?:boolean;area?:{lat:number;lng:number;radiusKm:number};i18n?:Partial<Record<'fr'|'en'|'ar',QuizTranslation>>}
