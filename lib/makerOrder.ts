import { publicPhone } from './makerContacts';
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
export function orderMessage(name:string, lines:ReturnType<typeof orderLines>, url:string){
  const total=orderTotal(lines);
  return ['Hi '+name+'! I found your business on FreshPick and would like to order:',
    ...lines.map(line=>line.quantity+' × '+line.name),
    ...(total===null?[]:['Estimated total: LKR '+total.toFixed(2)]),
    'Please confirm availability, final price and collection/delivery options.',
    'Catalogue: '+url].join('\n');
}
export function orderWhatsAppHref(phone:string|null|undefined,message:string){
  const valid=publicPhone(phone);
  return valid?'https://wa.me/'+valid.slice(1)+'?text='+encodeURIComponent(message):undefined;
}
