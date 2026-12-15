import {orderLines,orderTotal,orderMessage,orderWhatsAppHref} from '../../lib/makerOrder';
const items=[{id:'h',name:'String hoppers',price:'20.00'},{id:'d',name:'Dhal curry',price:null},{id:'s',name:'Pol sambol',price:'100.00'},{id:'other',name:'Separate contact',price:'10.00',contactWhatsApp:'+94771111111'}];
describe('vendor menu ordering',()=>{
  const phone='+94770000000';
  it('combines quantities and preserves unknown prices',()=>{
    const lines=orderLines(items,{h:10,d:2,s:1},phone);
    expect(lines.map(l=>l.quantity)).toEqual([10,2,1]);
    expect(orderTotal(lines)).toBeNull();
    const message=orderMessage('Meals on Vehicles',lines,'https://freshpick.lk/makers/meals-on-vehicles/menu');
    expect(message).toContain('10 × String hoppers');
    expect(message).toContain('2 × Dhal curry');
    expect(message).not.toContain('Estimated total');
    expect(decodeURIComponent(orderWhatsAppHref(phone,message)!)).toContain('1 × Pol sambol');
  });
  it('calculates priced items only when all selected prices are known',()=>{
    expect(orderTotal(orderLines(items,{h:10,s:2},phone))).toBe(400);
  });
  it('excludes invalid quantities and different contact numbers',()=>{
    expect(orderLines(items,{h:0,d:-1,s:1000,other:2},phone)).toEqual([]);
    expect(orderLines(items,{h:1.5},phone)).toEqual([]);
  });
  it('does not generate a link for a placeholder or missing number',()=>{
    expect(orderWhatsAppHref('+94 XX XXX XXXX','test')).toBeUndefined();
    expect(orderWhatsAppHref(null,'test')).toBeUndefined();
  });
});
