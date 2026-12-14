// Verify the approved token pairs; this is not a substitute for rendered WCAG review.
function luminance(hex:string){
 const [r,g,b]=hex.match(/../g)!.map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
 return .2126*r+.7152*g+.0722*b;
}
function contrast(a:string,b:string){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
it.each([['171B17','A8DF79'],['171B17','FFFFFF'],['255B2D','FFFFFF'],['525C52','F9FAF9']])('approved text pair %s / %s meets 4.5:1',(a,b)=>expect(contrast(a,b)).toBeGreaterThanOrEqual(4.5));
it.each([['778375','FFFFFF'],['778375','F9FAF9'],['255B2D','A8DF79']])('control or focus pair %s / %s meets 3:1',(a,b)=>expect(contrast(a,b)).toBeGreaterThanOrEqual(3));

it.each([['1E5629','E8F5EA'],['7A4F01','FDF4DE'],['9E2A2B','FCEBEB'],['1E4D6B','E8F2F8']])('semantic status text %s / %s meets AA',(a,b)=>expect(contrast(a,b)).toBeGreaterThanOrEqual(4.5));
