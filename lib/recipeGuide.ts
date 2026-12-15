export type RecipeDetails={prep:number;cook:number;serves:number;ingredients:string[];steps:string[]};
export function recipeDetails(variations:readonly string[],body:string):RecipeDetails|null{
 const read=(key:string,allowZero=false)=>{const row=variations.find(v=>v.startsWith(key+':'));const raw=row?.slice(key.length+1).trim();const n=Number(raw);return raw&&Number.isInteger(n)&&n>=(allowZero?0:1)&&n<=600?n:null;};
 const prep=read('Prep'),cook=read('Cook',true),serves=read('Serves');
 const ingredients=variations.filter(v=>v.startsWith('Ingredient:')).map(v=>v.slice(11).trim()).filter(Boolean);
 const steps=body.split(/\n\s*\n/).map(v=>v.trim()).filter(Boolean);
 return prep!==null&&cook!==null&&serves!==null&&ingredients.length&&steps.length?{prep,cook,serves,ingredients,steps}:null;
}
