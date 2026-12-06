import{Answer}from'./answer.model';
export interface Question{id:string;text:string;points:number;answers:Answer[];explanation?:string}
