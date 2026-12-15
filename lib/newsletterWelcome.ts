export const WELCOME_STORAGE_KEY='freshpick:newsletter-welcome:v1';
export const WELCOME_DELAY_MS=12000;
export const DISMISS_DAYS=14;
export const REQUEST_DAYS=180;
export function welcomeSuppressed(value:string|null,now=Date.now()){
 if(!value)return false;
 const until=Number(value);
 return Number.isFinite(until)&&until>now;
}
export function welcomeUntil(days:number,now=Date.now()){return String(now+days*86400000);}
