export type WordReview={matched:number;referenceCount:number;missing:string[];changed:string[];extra:string[]};
const words=(s:string)=>s.toLowerCase().replace(/\u2019/g,"'").match(/[a-z0-9]+(?:'[a-z0-9]+)*/g)??[];
export function compareReference(reference:string,transcript:string):WordReview|null {
 const a=words(reference),b=words(transcript);if(!a.length||a.length>500||b.length>1000)return null;
 const d=Array.from({length:a.length+1},()=>Array<number>(b.length+1).fill(0));
 for(let i=0;i<=a.length;i++)d[i][0]=i;for(let j=0;j<=b.length;j++)d[0][j]=j;
 for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));
 let i=a.length,j=b.length,matched=0;const missing:string[]=[],changed:string[]=[],extra:string[]=[];
 while(i||j){if(i&&j&&a[i-1]===b[j-1]){matched++;i--;j--;}else if(i&&j&&d[i][j]===d[i-1][j-1]+1){changed.unshift(a[i-1]+" → "+b[j-1]);i--;j--;}else if(i&&d[i][j]===d[i-1][j]+1){missing.unshift(a[--i]);}else{extra.unshift(b[--j]);}}
 return {matched,referenceCount:a.length,missing,changed,extra};
}
