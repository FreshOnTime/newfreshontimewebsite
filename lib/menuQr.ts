import qrcode from './vendor/qrcode-generator/qrcode';
export function menuQr(url:string){
 const parsed=new URL(url);
 if(parsed.protocol!=='https:'&&parsed.protocol!=='http:')throw Error('Invalid menu address');
 const qr=qrcode(0,'M');qr.addData(parsed.href,'Byte');qr.make();
 const size=qr.getModuleCount(),quiet=4,dimension=size+quiet*2;
 let path='';
 for(let row=0;row<size;row++)for(let col=0;col<size;col++)if(qr.isDark(row,col))path+='M'+(col+quiet)+' '+(row+quiet)+'h1v1h-1z';
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+dimension+' '+dimension+'" width="512" height="512" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="white"/><path d="'+path+'" fill="black"/></svg>';
 return {dimension,path,svg};
}
