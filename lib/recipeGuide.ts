export type RecipeDetails={prep:number;cook:number;serves:number;ingredients:string[];steps:string[]};
export function recipeDetails(variations:readonly string[],body:string):RecipeDetails|null{
 const read=(key:string)=>{const row=variations.find(v=>v.startsWith(key+':'));const n=Number(row?.slice(key.length+1).trim());return Number.isInteger(n)&&n>0&&n<=600?n:0;};
 const prep=read('Prep'),cook=read('Cook'),serves=read('Serves');
 const ingredients=variations.filter(v=>v.startsWith('Ingredient:')).map(v=>v.slice(11).trim()).filter(Boolean);
 const steps=body.split(/\n\s*\n/).map(v=>v.trim()).filter(Boolean);
 return prep&&cook&&serves&&ingredients.length&&steps.length?{prep,cook,serves,ingredients,steps}:null;
}
