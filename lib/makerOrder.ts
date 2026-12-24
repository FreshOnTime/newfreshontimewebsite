import { publicPhone } from './makerContacts';
import { productEnquiry, whatsAppHref } from './enquiry';
export type OrderItem = {id:string; name:string; price:string|null; contactWhatsApp?:string|null};
export function orderLines(items:OrderItem[], quantities:Record<string,number>, phone?:string|null){
  const destination=publicPhone(phone);
  return items.flatMap(item=>{
    const quantity=quantities[item.id];
    const override=publicPhone(item.contactWhatsApp);
    return Number.isInteger(quantity)&&quantity>0&&quantity<=999&&(!override||override===destination)
      ? [{...item,quantity}] : [];
  });
}
export function orderTotal(lines:ReturnType<typeof orderLines>){
  if(!lines.length||lines.some(line=>line.price===null))return null;
  return lines.reduce((total,line)=>total+Math.round(Number(line.price)*100)*line.quantity,0)/100;
}
export function orderMessage(lines:ReturnType<typeof orderLines>, url:string){
  return productEnquiry(lines.map(line=>({name:line.name,quantity:line.quantity,unitPrice:line.price})),url);
}
export function orderWhatsAppHref(phone:string|null|undefined,message:string){
  return whatsAppHref(publicPhone(phone),message);
}
