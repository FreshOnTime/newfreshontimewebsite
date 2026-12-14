// Verify the approved token pairs; this is not a substitute for rendered WCAG review.
function luminance(hex:string){
 const [r,g,b]=hex.match(/../g)!.map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
 return .2126*r+.7152*g+.0722*b;
}
function contrast(a:string,b:string){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
it.each([['202720','A8DF79'],['202720','F7F8F4'],['255B2D','FFFFFF'],['556055','F7F8F4']])('approved text pair %s / %s meets 4.5:1',(a,b)=>expect(contrast(a,b)).toBeGreaterThanOrEqual(4.5));
it.each([['778375','FFFFFF'],['778375','F7F8F4'],['255B2D','A8DF79']])('control or focus pair %s / %s meets 3:1',(a,b)=>expect(contrast(a,b)).toBeGreaterThanOrEqual(3));
