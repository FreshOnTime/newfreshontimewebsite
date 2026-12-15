import fs from 'node:fs';
import path from 'node:path';
const read=(name:string)=>fs.readFileSync(path.join(process.cwd(),'public','brand',name));
it('keeps the canonical wordmark colors and preserves a transparent 2x email raster',()=>{
 const svg=read('freshpick-wordmark.svg').toString('utf8');
 expect([...new Set(svg.match(/#[0-9a-f]{6}/gi))]).toEqual(['#61B547','#F4971A']);
 const png=read('email-logo-light.png');
 expect(png.subarray(0,8)).toEqual(Buffer.from([137,80,78,71,13,10,26,10]));
 expect(png.readUInt32BE(16)).toBe(268);
 expect(png.readUInt32BE(20)).toBe(90);
 let palette:Buffer|undefined,alpha:Buffer|undefined;
 for(let offset=8;offset+12<=png.length;){
  const length=png.readUInt32BE(offset),name=png.toString('ascii',offset+4,offset+8);
  if(name==='PLTE')palette=png.subarray(offset+8,offset+8+length);
  if(name==='tRNS')alpha=png.subarray(offset+8,offset+8+length);
  offset+=length+12;
 }
 expect(palette).toBeDefined();expect(alpha).toBeDefined();
 const colors=new Set<string>();
 for(let i=0;i<alpha!.length;i++)if(alpha![i]===255)colors.add(palette!.subarray(i*3,i*3+3).toString('hex').toUpperCase());
 expect(colors).toEqual(new Set(['61B547','F4971A']));
 expect(alpha![0]).toBe(0);
});
