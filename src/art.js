// Footwear illustrations (side view, toe right). Used until real photos are uploaded.
let uid = 0;
export const COLORS = {
  Ember:["#e84b2c","#111827","#f5f3ee"], Midnight:["#1c2436","#e84b2c","#f5f3ee"], Ivory:["#ece8df","#e84b2c","#ffffff"],
  Steel:["#8b929c","#111827","#f5f3ee"], Tan:["#b4793f","#f0d6a8","#35261a"], Black:["#16181d","#8b929c","#0c0d10"], Rose:["#d9a193","#111827","#f5f3ee"]
};
// views: side, pair, detail, sole
// Text placed inside SVG markup: product names come from the database, so escape them
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
export function view(kind, type, color, label){
  if(kind==="side") return shoe(type,color,label);
  const svg=shoe(type,color,label);
  if(kind==="detail") return svg.replace('viewBox="28 14 472 264"','viewBox="190 60 230 190"');
  if(kind==="pair"){const inner=svg.replace(/^<svg[^>]*>/,"").replace(/<\/svg>$/,"");
    return `<svg viewBox="0 -30 560 350" role="img" aria-label="${esc(label)} pair"><g transform="translate(70 -44) scale(.92)" opacity=".92">${inner}</g><g transform="translate(-6 46)">${inner}</g></svg>`;}
  const [u,a,s]=COLORS[color];let lug="";
  for(let y=66;y<400;y+=30){if(y>240&&y<290)continue;const w=y<240?104:74;lug+=`<path d="M${150-w/2} ${y}l${w/2} 13 ${w/2} -13v11l${-w/2} 13 ${-w/2} -13Z" fill="${a}" opacity=".85"/>`}
  return `<svg viewBox="0 0 300 440" role="img" aria-label="${esc(label)} sole"><path d="M150 14C218 14 248 76 240 150C234 205 212 232 214 280C232 330 232 426 150 428C68 426 68 330 86 280C88 232 66 205 60 150C52 76 82 14 150 14Z" fill="${s}" stroke="${u}" stroke-width="12"/>${lug}</svg>`;
}
export function shoe(type, color, label) {
  const [u,a,s] = COLORS[color]; const n = ++uid, g="g"+n, m="m"+n, sg="s"+n;
  const P=(d,f,x="")=>`<path d="${d}" fill="${f}" ${x}/>`;
  const L=(d,c,w=2,x="")=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" ${x}/>`;
  const st=d=>L(d,a,1.6,'stroke-dasharray="5 4" opacity=".85"');
  const up=(d,mesh)=>P(d,u)+(mesh?P(d,`url(#${m})`):"")+P(d,`url(#${g})`);
  const sole=d=>P(d,s)+P(d,`url(#${sg})`);
  const laces=pts=>pts.map(([x,y])=>L(`M${x+1} ${y+3}q18 -14 34 -4`,"#000",7,'opacity=".25"')+L(`M${x} ${y}q18 -14 34 -4`,a,6.5)+`<circle cx="${x}" cy="${y}" r="4.2" fill="#0b0d12"/><circle cx="${x}" cy="${y}" r="1.6" fill="#cfd3da"/>`).join("");
  const tread=(x0,x1,y)=>{let o="";for(let x=x0;x<x1;x+=21)o+=P(`M${x} ${y}h15l-4 8h-9z`,"#111318");return o};
  let b="";
  if(type==="runner"||type==="kids"){
    b=tread(70,450,252)+sole("M40 206Q56 192 92 210L418 214Q468 204 480 214Q482 250 436 257H80Q38 250 40 206Z")
     +L("M52 230Q150 252 250 232Q340 214 470 226",a,8)+L("M70 245Q160 256 260 244","#000",2,'opacity=".18"')
     +up("M46 208C36 158 52 110 86 94C112 128 158 126 186 90L234 88C264 134 306 152 376 164C440 176 482 188 476 214C380 228 160 228 46 208Z",1)
     +P("M46 208C40 168 48 130 68 110C94 140 108 180 112 215Z",a)+P("M50 130L66 108L82 118L62 142Z",s)
     +P("M476 214C472 190 440 176 396 172C382 190 388 208 404 219Z",a,'opacity=".9"')
     +P("M112 216C180 214 236 190 262 150C268 186 306 204 376 214L372 221C300 214 262 200 250 182C222 210 180 222 120 222Z",a)
     +st("M58 200C54 168 62 138 74 124M130 214C190 208 232 186 256 158M404 208C396 196 396 186 402 180")
     +L("M86 97C112 130 160 128 186 93",s,11)+L("M186 90C196 66 228 62 234 88",a,8)
     +(type==="kids"?P("M178 122Q236 104 300 152L286 172Q232 134 184 146Z",a)+st("M188 134Q236 120 288 160"):laces([[196,96],[218,117],[243,135],[270,149]]));
  }
  if(type==="court"){
    b=tread(68,450,253)+sole("M48 202H470Q488 246 444 257H78Q42 252 48 202Z")+L("M54 222H477","#000",1.5,'opacity=".22"')+st("M60 240H466")
     +up("M52 205C44 156 60 116 90 102C118 130 162 128 188 98L238 98C272 140 322 156 394 166C448 174 480 188 472 208Z")
     +P("M360 163C440 170 486 188 472 208H350C340 188 346 170 360 163Z",a,'opacity=".95"')+P("M52 205C44 164 56 130 74 112L128 205Z",a)
     +P("M138 188Q232 146 334 190L320 204Q232 168 146 204Z",a)+st("M64 196C60 166 66 142 76 132L116 196M150 206C190 184 220 148 230 106M340 200C338 186 344 176 356 170")
     +[0,1,2,3,4,5].map(i=>`<circle cx="${392+(i%3)*18+i*2}" cy="${180+Math.floor(i/3)*9+(i%3)*2}" r="2.2" fill="#000" opacity=".3"/>`).join("")
     +L("M90 104C118 132 162 130 188 100","#111",6,'opacity=".3"')+laces([[196,103],[220,121],[246,137],[274,148]]);
  }
  if(type==="boot"){
    b=tread(96,170,258)+tread(222,440,258)+sole("M88 220H484Q490 260 446 262H216L204 249H176V264H92Z")+st("M96 236H478")
     +up("M92 222C84 160 96 80 104 36Q150 24 212 36C208 92 222 128 254 148C300 170 366 174 424 186C474 196 496 208 482 224Z",1)
     +P("M104 36Q150 24 212 36L210 60Q152 48 101 60Z",a)+P("M92 222C86 182 90 156 96 138C130 160 144 192 148 224Z",a,'opacity=".85"')
     +st("M108 74Q150 64 204 74M200 78C198 120 218 156 260 172C320 188 380 186 420 198")+L("M112 30Q116 10 132 30",a,6)
     +laces([[180,66],[182,90],[188,114],[204,136],[230,154]]);
  }
  if(type==="flat"){
    b=sole("M66 220H470Q486 232 462 238H196L184 232H128L124 246H72Q62 232 66 220Z")
     +P("M84 160C130 182 190 196 262 188L270 196C190 208 120 190 88 170Z","#000",'opacity=".35"')
     +up("M70 222C58 190 62 162 82 148C118 182 190 196 276 178C300 170 318 166 338 168C398 176 462 192 482 212Q486 222 472 222Z")
     +L("M83 149C119 183 190 197 276 179C292 174 304 170 318 168",a,7)
     +P("M426 188C456 196 482 206 483 216Q482 222 472 222H430C416 210 416 197 426 188Z",a,'opacity=".9"')
     +P("M306 172C284 142 262 150 274 170C262 190 288 196 306 174C322 198 350 188 338 170C350 150 326 142 306 172Z",a)+`<ellipse cx="306" cy="172" rx="8" ry="10" fill="${s}" stroke="#000" stroke-opacity=".3"/>`
     +st("M92 214C78 196 76 178 86 164M110 212C200 218 320 212 420 206");
  }
  if(type==="sandal"){
    b=tread(80,440,250)+sole("M48 222Q50 204 92 206L446 214Q492 216 488 234Q484 256 440 256H90Q46 254 48 222Z")+L("M56 232Q260 242 482 232",a,6)
     +P("M64 208Q70 190 120 194Q180 214 250 204Q330 192 440 206Q468 210 466 216L90 214Z",s)+P("M64 208Q70 190 120 194Q180 214 250 204Q330 192 440 206Q468 210 466 216L90 214Z",`url(#${g})`)
     +up("M300 204C306 150 346 116 392 126C430 138 454 176 462 212L400 209C392 184 376 172 360 174C346 180 338 192 336 206Z",1)
     +up("M168 200C196 150 250 112 306 118L346 140C300 146 262 170 232 204Z",1)
     +up("M80 200C70 156 80 116 104 100L134 108C118 134 118 170 130 202Z")+up("M96 120C130 146 168 150 206 140L196 166C160 176 118 166 92 140Z")
     +P("M262 128l30 -6 8 22 -30 6Z","none",`stroke="${a}" stroke-width="5"`)+st("M184 196C210 160 252 130 302 130M316 196C324 158 354 136 390 138M108 130C140 154 170 156 200 148");
  }
  return `<svg viewBox="28 14 472 264" role="img" aria-label="${esc(label||type)}"><defs>
<linearGradient id="${g}" x1="0" y1="0" x2="0.35" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".38"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".36"/></linearGradient>
<linearGradient id="${sg}" x1="0" y1="0" x2="0" y2="1"><stop offset=".3" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></linearGradient>
<pattern id="${m}" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><circle cx="2" cy="2" r="1.3" fill="#000" opacity=".16"/></pattern></defs>${b}</svg>`;
}
