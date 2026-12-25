/* 3D-прогулка по квартире, часть 3: показ (WebGL2, без сторонних библиотек).
   Свет стен, пола и потолка берётся из готовой карты света, солнце добавляется по карте теней,
   пол отражает комнату (сцена рисуется второй раз в зеркале пола), блестящие вещи отражают снимок комнаты.
   Кадр собирается в широком диапазоне яркости, затем свечение ярких мест и приведение к экрану. */
(function(root){
'use strict';
const W3 = root.W3 = root.W3 || {};

/* ---------- матрицы 4×4, по столбцам ---------- */
const M4={
  persp(fovy,asp,n,f){ const t=1/Math.tan(fovy/2), o=new Float32Array(16); o[0]=t/asp; o[5]=t; o[10]=(f+n)/(n-f); o[11]=-1; o[14]=2*f*n/(n-f); return o; },
  ortho(l,r,b,t,n,f){ const o=new Float32Array(16); o[0]=2/(r-l); o[5]=2/(t-b); o[10]=-2/(f-n); o[12]=-(r+l)/(r-l); o[13]=-(t+b)/(t-b); o[14]=-(f+n)/(f-n); o[15]=1; return o; },
  look(e,c,u){ let zx=e[0]-c[0], zy=e[1]-c[1], zz=e[2]-c[2], l=Math.hypot(zx,zy,zz); zx/=l; zy/=l; zz/=l;
    let xx=u[1]*zz-u[2]*zy, xy=u[2]*zx-u[0]*zz, xz=u[0]*zy-u[1]*zx; l=Math.hypot(xx,xy,xz); xx/=l; xy/=l; xz/=l;
    const yx=zy*xz-zz*xy, yy=zz*xx-zx*xz, yz=zx*xy-zy*xx, o=new Float32Array(16);
    o[0]=xx; o[1]=yx; o[2]=zx; o[4]=xy; o[5]=yy; o[6]=zy; o[8]=xz; o[9]=yz; o[10]=zz; o[12]=-(xx*e[0]+xy*e[1]+xz*e[2]); o[13]=-(yx*e[0]+yy*e[1]+yz*e[2]); o[14]=-(zx*e[0]+zy*e[1]+zz*e[2]); o[15]=1; return o; },
  mul(a,b){ const o=new Float32Array(16); for(let c=0;c<4;c++) for(let r=0;r<4;r++) o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3]; return o; },
  inv(m){ const o=new Float32Array(16), a=m, b00=a[0]*a[5]-a[1]*a[4], b01=a[0]*a[6]-a[2]*a[4], b02=a[0]*a[7]-a[3]*a[4], b03=a[1]*a[6]-a[2]*a[5], b04=a[1]*a[7]-a[3]*a[5], b05=a[2]*a[7]-a[3]*a[6],
      b06=a[8]*a[13]-a[9]*a[12], b07=a[8]*a[14]-a[10]*a[12], b08=a[8]*a[15]-a[11]*a[12], b09=a[9]*a[14]-a[10]*a[13], b10=a[9]*a[15]-a[11]*a[13], b11=a[10]*a[15]-a[11]*a[14];
    let d=b00*b11-b01*b10+b02*b09+b03*b08-b04*b07+b05*b06; d=1/d;
    o[0]=(a[5]*b11-a[6]*b10+a[7]*b09)*d; o[1]=(a[2]*b10-a[1]*b11-a[3]*b09)*d; o[2]=(a[13]*b05-a[14]*b04+a[15]*b03)*d; o[3]=(a[10]*b04-a[9]*b05-a[11]*b03)*d;
    o[4]=(a[6]*b08-a[4]*b11-a[7]*b07)*d; o[5]=(a[0]*b11-a[2]*b08+a[3]*b07)*d; o[6]=(a[14]*b02-a[12]*b05-a[15]*b01)*d; o[7]=(a[8]*b05-a[10]*b02+a[11]*b01)*d;
    o[8]=(a[4]*b10-a[5]*b08+a[7]*b06)*d; o[9]=(a[1]*b08-a[0]*b10-a[3]*b06)*d; o[10]=(a[12]*b04-a[13]*b02+a[15]*b00)*d; o[11]=(a[9]*b02-a[8]*b04-a[11]*b00)*d;
    o[12]=(a[5]*b07-a[4]*b09-a[6]*b06)*d; o[13]=(a[0]*b09-a[1]*b07+a[2]*b06)*d; o[14]=(a[13]*b01-a[12]*b03-a[14]*b00)*d; o[15]=(a[8]*b03-a[9]*b01+a[10]*b00)*d; return o; }
};
W3.M4=M4;

/* ---------- рисунки материалов: рисуются при открытии, без файлов ---------- */
function rng(seed){ let a=seed>>>0; return ()=>{ a=(a+0x6D2B79F5)|0; let t=Math.imul(a^(a>>>15),1|a); t=(t+Math.imul(t^(t>>>7),61|t))^t; return ((t^(t>>>14))>>>0)/4294967296; }; }
function noise2(seed){ const r=rng(seed), T=new Float32Array(65536); for(let i=0;i<65536;i++) T[i]=r();
  const n=(x,y,P,Q)=>{ if(!Q) Q=P; const xi=Math.floor(x), yi=Math.floor(y), fx=x-xi, fy=y-yi, u=fx*fx*(3-2*fx), v=fy*fy*(3-2*fy), x0=((xi%P)+P)%P, x1=(x0+1)%P, y0=((yi%Q)+Q)%Q, y1=(y0+1)%Q;
    const a=T[(y0<<8)+x0], b=T[(y0<<8)+x1], c=T[(y1<<8)+x0], d=T[(y1<<8)+x1]; return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v; };
  n.fbm=(x,y,P,oct,Q)=>{ let s=0, a=.5, f=1; for(let i=0;i<oct;i++){ s+=a*n(x*f,y*f,Math.min(256,P*f),Q?Math.min(256,Q*f):0); a*=.5; f*=2; } return s; };
  return n; }
function pix(w,h,fn){ const c=document.createElement('canvas'); c.width=w; c.height=h; const g=c.getContext('2d'), im=g.createImageData(w,h), d=im.data, o=[0,0,0,255];
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){ o[3]=255; fn(x,y,o); const i=(y*w+x)*4; d[i]=o[0]; d[i+1]=o[1]; d[i+2]=o[2]; d[i+3]=o[3]; }
  g.putImageData(im,0,0); return c; }
const cl=v=>v<0?0:v>255?255:v;
// плавные слои рисунка считаем по редкой сетке и берём между узлами: вдвое быстрее, на вид то же
function coarse(S,st,nf,fn){ const n=S/st, w=n+1, g=new Float32Array(w*w*nf), t=new Float32Array(nf); for(let j=0;j<=n;j++) for(let i=0;i<=n;i++){ fn(i*st/S,j*st/S,t); g.set(t,(j*w+i)*nf); }
  return (x,y,o)=>{ const i=(x/st)|0, j=(y/st)|0, a=x/st-i, b=y/st-j, q=(j*w+i)*nf, r=q+w*nf, A=(1-a)*(1-b), B=a*(1-b), C=(1-a)*b, D=a*b; for(let c=0;c<nf;c++) o[c]=g[q+c]*A+g[q+nf+c]*B+g[r+c]*C+g[r+nf+c]*D; }; }
// картины: 0 горы в дымке, 1 арки, 2 листья золотой линией, 6 вырезанные формы, 7 дюны; 3, 4 и 5 — по картинам альбомов 88а, 121 и 88б
function artN(k){ const W=384, H=512, c=document.createElement('canvas'); c.width=W; c.height=H; const g=c.getContext('2d'), R=rng(320+k);
  const lg=(y0,y1,a,b)=>{ const q=g.createLinearGradient(0,y0,0,y1); q.addColorStop(0,a); q.addColorStop(1,b); return q; }, ell=(x,y,rx,ry,a)=>{ g.beginPath(); g.ellipse(x,y,rx,ry,a||0,0,7); };
  const ridge=(y,amp,seed,col,mist)=>{ const r=rng(seed), n=5, A=[], P=[]; for(let i=0;i<n;i++){ A.push(1/(i*1.4+1)); P.push(r()*6.28); } g.beginPath(); g.moveTo(0,H); for(let x=0;x<=W;x+=4){ let v=0; for(let i=0;i<n;i++) v+=A[i]*(1-Math.abs(Math.sin(x/W*(1.7+i*2.1)*1.6+P[i]))*2); g.lineTo(x,y-v*amp); } g.lineTo(W,H); g.closePath(); g.fillStyle=lg(y-amp,Math.min(H,y+170),col,mist); g.fill(); };
  if(k===0){ g.fillStyle=lg(0,H,'#e6ded0','#cfd3cf'); g.fillRect(0,0,W,H); g.fillStyle='rgba(214,160,96,.9)'; ell(W*.68,H*.24,40,40); g.fill(); [[212,46,3,'#b8c1c0','#dcdcd4'],[268,54,11,'#8fa1a5','#cdd2ce'],[330,48,23,'#647d84','#b3bfbf'],[392,42,31,'#42595f','#8b9c9f'],[452,30,47,'#27383e','#3f5359']].forEach(q=>ridge(...q)); }
  else if(k===1){ g.fillStyle='#ece0cd'; g.fillRect(0,0,W,H); const arch=(x,y,L)=>L.forEach(q=>{ g.fillStyle=q[1]; g.beginPath(); g.arc(x,y,q[0],Math.PI,0); g.lineTo(x+q[0],H); g.lineTo(x-q[0],H); g.closePath(); g.fill(); }); arch(250,250,[[150,'#b4583c'],[122,'#ece0cd'],[104,'#d9a679'],[76,'#ece0cd'],[58,'#39322d'],[34,'#ece0cd']]); arch(96,372,[[104,'#7f8a7a'],[80,'#ece0cd'],[62,'#b4583c'],[36,'#ece0cd']]); g.fillStyle='#d08a3f'; ell(86,96,38,38); g.fill(); }
  else if(k===2){ g.fillStyle=lg(0,H,'#5d6d61','#48574d'); g.fillRect(0,0,W,H); const leaf=(x,y,a,l,w,f)=>{ g.save(); g.translate(x,y); g.rotate(a); g.fillStyle=f; g.strokeStyle='#cbaa6c'; g.lineWidth=2; g.beginPath(); g.moveTo(0,0); g.bezierCurveTo(w,-l*.25,w*.8,-l*.8,0,-l); g.bezierCurveTo(-w*.8,-l*.8,-w,-l*.25,0,0); g.fill(); g.stroke(); g.lineWidth=1.2; g.beginPath(); g.moveTo(0,0); g.lineTo(0,-l); for(let i=1;i<8;i++) for(const e of [-1,1]){ const t=i/8.6, m=Math.sin(Math.PI*Math.pow(t,.8))*w*.7; g.moveTo(0,-l*t); g.lineTo(e*m,-l*(t+.09)); } g.stroke(); g.restore(); };
    [[190,540,-.62,430,92,'#6f7f70'],[210,540,.58,440,96,'#3f4d45'],[200,560,-.05,500,96,'#7f8c78'],[120,560,-1.05,330,72,'#495a50'],[290,560,1.02,330,72,'#66776a']].forEach(q=>leaf(...q)); }
  else if(k===6){ g.fillStyle='#d8ccbb'; g.fillRect(0,0,W,H); const f=(col,fn)=>{ g.fillStyle=col; g.beginPath(); fn(); g.closePath(); g.fill(); };
    f('#33291f',()=>{ g.moveTo(0,0); g.lineTo(196,0); g.bezierCurveTo(214,70,150,120,92,128); g.bezierCurveTo(50,134,30,176,0,186); }); f('#8c6a4c',()=>{ g.moveTo(224,0); g.lineTo(W,0); g.lineTo(W,170); g.bezierCurveTo(330,196,262,170,246,112); g.bezierCurveTo(240,74,214,50,224,0); });
    f('#f0e8dc',()=>{ g.moveTo(40,226); g.bezierCurveTo(90,150,214,150,226,226); g.bezierCurveTo(232,300,150,330,96,316); g.bezierCurveTo(46,304,16,272,40,226); }); f('#33291f',()=>{ g.moveTo(262,214); g.bezierCurveTo(330,196,W,226,W,226); g.lineTo(W,372); g.bezierCurveTo(338,392,262,360,252,300); }); f('#a98662',()=>{ g.moveTo(0,330); g.bezierCurveTo(60,336,128,352,150,410); g.bezierCurveTo(166,462,120,H,120,H); g.lineTo(0,H); }); f('#6b5240',()=>{ g.moveTo(196,392); g.bezierCurveTo(250,360,W,410,W,410); g.lineTo(W,H); g.lineTo(178,H); g.bezierCurveTo(160,470,166,416,196,392); });
    g.fillStyle='#f0e8dc'; ell(318,452,30,30); g.fill(); g.fillStyle='#c79a62'; ell(330,300,34,46,.4); g.fill(); g.strokeStyle='#f0e8dc'; g.lineWidth=3; g.beginPath(); g.moveTo(24,470); g.bezierCurveTo(70,440,96,480,142,440); g.stroke(); }
  else { g.fillStyle=lg(0,H*.6,'#efe6d6','#e9d3b2'); g.fillRect(0,0,W,H); g.fillStyle='#cf7f33'; ell(W*.34,H*.27,44,44); g.fill(); const dune=(y,a,b,c1,c2)=>{ g.beginPath(); g.moveTo(0,H); g.lineTo(0,y+a); g.bezierCurveTo(W*.28,y-b,W*.52,y+b*1.1,W,y-a*.6); g.lineTo(W,H); g.closePath(); g.fillStyle=lg(y-b,H,c1,c2); g.fill(); }; dune(268,30,54,'#e2b77d','#c98e4b'); dune(338,-26,60,'#c4823d','#9c5f27'); dune(424,34,44,'#7b471f','#4c2b14'); }
  // зерно бумаги: еле заметная неровность тона
  const im=g.getImageData(0,0,W,H), d=im.data; for(let i=0;i<d.length;i+=4){ const n=(R()-.5)*9; d[i]+=n; d[i+1]+=n; d[i+2]+=n; } g.putImageData(im,0,0); return c; }
function artG(k){ const W=256, H=320, c=document.createElement('canvas'); c.width=W; c.height=H; const g=c.getContext('2d'), R=rng(220+k);
  if(k===3){ g.fillStyle='#efece2'; g.fillRect(0,0,W,H); const q=64; for(let j=0;j<5;j++) for(let i=0;i<4;i++){ g.fillStyle=['#4f7a3c','#efece2','#3c5f30','#7a9a5c'][(R()*4)|0]; g.fillRect(i*q,j*q,q,q); g.fillStyle=['#efece2','#4f7a3c','#dfe3cf','#2f4a27'][(R()*4)|0]; const a=((R()*4)|0)*Math.PI/2; g.beginPath(); g.arc(i*q+q/2-Math.cos(a)*q/2,j*q+q/2-Math.sin(a)*q/2,q/2,a-Math.PI/2,a+Math.PI/2); g.fill(); } }
  else if(k===4){ g.fillStyle='#e8dcc8'; g.fillRect(0,0,W,H); const blob=(x,y,rx,ry,f)=>{ g.fillStyle=f; g.beginPath(); for(let i=0;i<=24;i++){ const a=i/24*Math.PI*2, r=1+.18*Math.sin(a*2+x)+.1*Math.cos(a*3+y); g.lineTo(x+Math.cos(a)*rx*r,y+Math.sin(a)*ry*r); } g.fill(); };
    blob(120,110,86,78,'#c98a3e'); blob(150,206,74,82,'#2c2621'); blob(96,196,58,64,'#e0b777'); blob(132,150,44,50,'#f1e6d4'); blob(178,120,34,42,'#8d5a2b'); blob(110,262,52,30,'#a9713a'); }
  else { g.fillStyle='#6d1f22'; g.fillRect(0,0,W,H); g.fillStyle='rgba(40,12,14,.5)'; for(let i=0;i<14;i++){ g.beginPath(); g.ellipse(R()*W,R()*H,40+R()*50,16+R()*20,R()*3,0,7); g.fill(); }
    for(const f of [[70,92,.7],[176,150,-2.2],[92,232,.3]]){ g.save(); g.translate(f[0],f[1]); g.rotate(f[2]); g.fillStyle='#efe7da'; g.beginPath(); g.moveTo(-58,0); g.bezierCurveTo(-26,-30,28,-22,50,0); g.bezierCurveTo(28,22,-26,24,-58,0); g.fill(); g.beginPath(); g.moveTo(44,0); g.quadraticCurveTo(76,-34,84,-24); g.quadraticCurveTo(66,0,84,26); g.quadraticCurveTo(72,30,44,0); g.fill(); g.fillStyle='#b6402f'; g.beginPath(); g.ellipse(-22,-4,16,9,.3,0,7); g.fill(); g.beginPath(); g.ellipse(14,5,12,7,-.3,0,7); g.fill(); g.restore(); } }
  return c; }
const TEX={
  // паркет ёлочкой: 12×12 клеток по 8 см, доска 6 клеток; рисунок повторяется без шва
  oak(){ const S=1024, n=6, cw=S/(2*n), N=noise2(11), R=rng(5), tone=new Float32Array(4096); for(let i=0;i<4096;i++) tone[i]=R();
    return pix(S,S,(x,y,o)=>{ const i=Math.floor(x/cw), j=Math.floor(y/cw), d=(((i-j)%(2*n))+2*n)%(2*n); let id, al, ac, edge;
      if(d<n){ const i0=i-d; id=((i0*31+j*17)%4096+4096)%4096; al=x-i0*cw; ac=y-j*cw; edge=Math.min(ac,cw-ac,al,n*cw-al); al=x; ac=y; }
      else { const dd=d-n, j0=j+dd-(n-1); id=((i*13+j0*29+777)%4096+4096)%4096; const a2=y-j0*cw, c2=x-i*cw; edge=Math.min(c2,cw-c2,a2,n*cw-a2); al=y; ac=x; }
      const t=tone[id], g=N.fbm(al/90+t*40,ac/7+t*90,64,4), g2=N(al/300+t*9,ac/2.2,256), v=.86+.11*(t-.5)+.16*(g-.5)+.06*(g2-.5)-(edge<1.2?.12:0);
      o[0]=cl(184*v+10*(t-.5)); o[1]=cl(157*v+3*(t-.5)); o[2]=cl(127*v-6*(t-.5)); }); },
  // мрамор: светлая основа, прожилки; dark — тёмная основа со светлыми прожилками
  marble(dark){ const S=1024, N=noise2(dark?31:23);
    return pix(S,S,(x,y,o)=>{ const u=x/S*8, v=y/S*8, wx=N.fbm(u+3.1,v+1.7,8,4)*2.2, wy=N.fbm(u+9.2,v+5.4,8,4)*2.2;
      const a=N.fbm(u+wx,v*.55+wy,8,5), r1=Math.pow(1-Math.abs(2*a-1),10), b=N.fbm(u*2+wy*1.4+20,v*2+wx*1.4,16,4), r2=Math.pow(1-Math.abs(2*b-1),14)*(dark?.3:.32), cld=N.fbm(u*.5+40,v*.5,4,3);
      const vn=Math.min(1,r1*(dark?.7:.82)+r2);
      if(dark){ const k=.5+.5*cld; o[0]=cl(44*k+92*vn); o[1]=cl(60*k+92*vn); o[2]=cl(50*k+80*vn); }
      else { const k=.93+.07*cld; o[0]=cl(240*k-66*vn); o[1]=cl(237*k-67*vn); o[2]=cl(231*k-66*vn); } }); },
  // мраморный пол: плиты 120 × 120 см, мягкие серые облака и редкие прожилки (рисунок покрывает 2,4 × 2,4 м)
  slab(){ const S=1024, N=noise2(29);
    return pix(S,S,(x,y,o)=>{ const u=x/S*6, v=y/S*6, wx=N.fbm(u+3.1,v+1.7,6,4)*2, wy=N.fbm(u+9.2,v+5.4,6,4)*2, a=N.fbm(u*.8+wx,v*.5+wy+7,6,5), b=N.fbm(u*1.6+wy*1.3+20,v*1.7+wx,12,4), vn=Math.min(1,Math.pow(1-Math.abs(2*a-1),16)*.75+Math.pow(1-Math.abs(2*b-1),22)*.25), cld=N.fbm(u*.5+40,v*.5,3,4), k=(.915+.11*cld)*((x&511)<1.5||(y&511)<1.5?.86:1);
      o[0]=cl(238*k-44*vn); o[1]=cl(234*k-46*vn); o[2]=cl(227*k-46*vn); }); },
  // спокойный светлый камень для стен санузла: слабые прожилки и швы плит 120 × 240 см (рисунок покрывает 2,4 × 2,4 м)
  calm(){ const S=1024, N=noise2(67);
    return pix(S,S,(x,y,o)=>{ const u=x/S*6, v=y/S*6, wx=N.fbm(u+3.1,v+1.7,6,4)*1.8, wy=N.fbm(u+9.2,v+5.4,6,4)*1.8;
      const a=N.fbm(u+wx,v*.6+wy,6,5), vn=Math.pow(1-Math.abs(2*a-1),12)*.3, cld=N.fbm(u*.5+40,v*.5,3,3), k=(.95+.05*cld)*((x%512)<2||y<2?.9:1);
      o[0]=cl(238*k-62*vn); o[1]=cl(233*k-60*vn); o[2]=cl(224*k-54*vn); }); },
  // плитка из светлого камня со швами: 2×2 плитки на рисунок
  stone(){ const S=512, N=noise2(41); return pix(S,S,(x,y,o)=>{ const g=N.fbm(x/S*6,y/S*24,6,4), c=N.fbm(x/S*3+9,y/S*3,3,3), v=.9+.1*(g-.5)+.08*(c-.5), sx=x%256, sy=y%256, gr=(sx<2||sy<2)?.82:1;
      o[0]=cl(226*v*gr); o[1]=cl(216*v*gr); o[2]=cl(200*v*gr); }); },
  fabric(){ const S=256, N=noise2(51); return pix(S,S,(x,y,o)=>{ const w=((x&3)<2?1:0)^((y&3)<2?1:0), v=.86+.07*w+.12*(N.fbm(x/16,y/16,16,3)-.5)+.05*(N(x/1.3,y/1.3,196)-.5); o[0]=o[1]=o[2]=cl(235*v); }); },
  velvet(){ const S=256, N=noise2(57); return pix(S,S,(x,y,o)=>{ const v=.82+.3*(N.fbm(x/40,y/40,6,4)-.5)+.05*(N(x/1.5,y/1.5,170)-.5); o[0]=o[1]=o[2]=cl(235*v); }); },
  // шпон: прямые волокна вдоль высоты
  // шпон: рисунок сходится сам с собой по высоте и по ширине, поэтому на высоких панелях нет поперечных швов
  wood(){ const S=512, N=noise2(61), f=(x,y)=>{ const wv=N.fbm(x/S*3,y/S*1.5,3,3)*40, g=N.fbm((x+wv)/8,y/160,64,4), r=Math.sin((x+wv)/S*43.98+N(x/64,y/300,8)*6)*.5+.5; return .8+.26*(g-.5)+.08*(r-.5); };
    return pix(S,S,(x,y,o)=>{ let v=f(x,y); if(y>352){ const t=(y-352)/160, q=t*t*(3-2*t); v+=(f(x,y-S)-v)*q; } o[0]=cl(212*v); o[1]=cl(196*v); o[2]=cl(176*v); }); },
  plaster(){ const S=256, N=noise2(71); return pix(S,S,(x,y,o)=>{ const v=.965+.05*(N.fbm(x/32,y/32,8,4)-.5)+.02*(N(x/2,y/2,128)-.5); o[0]=o[1]=o[2]=cl(250*v); }); },
  // фасадный камень с горизонтальными швами
  facade(){ const S=512, N=noise2(81); return pix(S,S,(x,y,o)=>{ const g=N.fbm(x/S*8,y/S*30,8,4), v=.9+.12*(g-.5), gr=(y%128<2||(x+((y>>7)&1)*128)%256<2)?.8:1; o[0]=cl(232*v*gr); o[1]=cl(222*v*gr); o[2]=cl(206*v*gr); }); },
  // дверное полотно: шпон с тонкими вставками
  door(){ const S=256, H=512, N=noise2(91); return pix(S,H,(x,y,o)=>{ const g=N.fbm(x/5,y/140,48,4), v=.78+.26*(g-.5), ins=(Math.abs(y-128)<1.5||Math.abs(y-384)<1.5||Math.abs(x-40)<1.2||Math.abs(x-216)<1.2)&&x>38&&x<218&&y>60&&y<452;
      if(ins){ o[0]=176; o[1]=140; o[2]=86; } else { o[0]=cl(206*v); o[1]=cl(170*v); o[2]=cl(132*v); } }); },
  // крашеное полотно с тремя филёнками, как двери в альбомах застройщика: ровная краска, вокруг филёнки тонкий валик
  doorp(){ const S=256, H=512, N=noise2(93), P=[[36,30,220,126],[36,156,220,356],[36,386,220,482]]; return pix(S,H,(x,y,o)=>{ let v=.975+.03*(N.fbm(x/S*6,y/H*12,6,3)-.5);
      for(const p of P){ const d=Math.min(x-p[0],p[2]-x,y-p[1],p[3]-y); if(d<0||d>8) continue; v*=d<2.5?.87:d<5.5?1.035:.95; }
      o[0]=o[1]=o[2]=cl(244*v); }); },
  // ковёр: поле с мягкими пятнами и кайма
  rug(){ const S=512, N=noise2(101); return pix(S,S,(x,y,o)=>{ const u=x/S, v=y/S, e=Math.min(u,v,1-u,1-v), a=N.fbm(u*5,v*5,5,4), b=N.fbm(u*14+7,v*14,14,3), lines=Math.abs(Math.sin((u+v+a*.5)*26))<.06?.86:1;
      let k=.78+.34*(a-.5)+.12*(b-.5); k*=lines; if(e<.035) k*=.72; else if(e<.05) k*=1.08; o[0]=o[1]=o[2]=cl(232*k); }); },
  // туманный лес для детской и спальни
  forest(){ const W=1024, H=512, c=document.createElement('canvas'); c.width=W; c.height=H; const g=c.getContext('2d'), R=rng(7), gr=g.createLinearGradient(0,0,0,H);
    gr.addColorStop(0,'#dfe6e4'); gr.addColorStop(.6,'#c3d0cc'); gr.addColorStop(1,'#93a7a0'); g.fillStyle=gr; g.fillRect(0,0,W,H);
    for(let L=0;L<5;L++){ const tone=[196-L*30,208-L*29,202-L*30], n=26+L*6; g.fillStyle=`rgb(${tone})`;
      for(let i=0;i<n;i++){ const x=R()*W, base=H*(.52+L*.11)+R()*30, hh=(90+R()*150)*(.6+L*.16), w=hh*.2;
        for(const dx of [0,W,-W]){ g.beginPath(); for(let s=0;s<7;s++){ const yy=base-hh+s*hh/7, ww=w*(s+1)/7; g.moveTo(x+dx,yy-hh/9); g.lineTo(x+dx+ww,yy+hh/7); g.lineTo(x+dx-ww,yy+hh/7); } g.fill(); g.fillRect(x+dx-1.5,base-hh*.2,3,hh*.3); } }
      g.fillStyle=`rgba(222,231,228,${.34-L*.04})`; g.fillRect(0,0,W,H); }
    return c; },
  // картины: спокойные цветовые поля
  art(k){ return k>2&&k<6?artG(k):artN(k); },
  /* камень для стен и панелей: 0 белый с тёмными прожилками, 1 медовый оникс, 2 белый с бордовыми прожилками, 3 бежевый с коричневыми,
     4 кремовый с золотистыми, 5 серый со светлыми (рисунок покрывает квадрат, у материала задан его размер) */
  vein(k){ const S=768, N=noise2(140+k), C=[[[242,241,239],[231,230,229],[58,58,64],1],[[186,156,124],[158,128,98],[98,74,54],.62],[[242,235,229],[230,219,211],[122,70,62],.82],[[229,216,200],[212,196,177],[144,112,88],.70],[[242,235,223],[234,224,208],[176,134,84],.85],[[124,122,120],[100,98,97],[212,209,205],.9]][k%6];
    const F=new Float32Array(4), L=coarse(S,4,4,(u,v,t)=>{ const w1=N.fbm(u*4+3.1,v*4+1.7,4,4)-.48, w2=N.fbm(u*4+9.2,v*4+5.4,4,4)-.48; t[0]=w1; t[1]=w2; t[2]=Math.max(0,Math.min(1,(N.fbm(u*3+7,v*3+19,3,3)-.36)*4)); t[3]=Math.max(0,Math.min(1,(N.fbm(u*4+w1*2+40,v*4+w2*2,4,4)-.3)*2.4)); });
    return pix(S,S,(x,y,o)=>{ L(x,y,F); const u=x/S, v=y/S, p=u+v, q=v-u, w1=F[0], w2=F[1], m=F[2], t=F[3], a=1-Math.abs(2*N.fbm(p*2+w1*2.2+11,q*4+w2*3.4,2,5,4)-.98), b=1-Math.abs(2*N.fbm(p*3+w2*2.4+4,q*8+w1*4.2+2,3,4,8)-.98);
      const vn=Math.min(1,(Math.pow(Math.max(0,a),26)*(.3+.7*m)+Math.pow(Math.max(0,a),7)*.2*m+Math.pow(Math.max(0,b),34)*.38)*C[3]); for(let c=0;c<3;c++){ const g=C[0][c]+(C[1][c]-C[0][c])*t; o[c]=cl(g+(C[2][c]-g)*vn); } }); },
  // тёмный камень со слоями наискосок: 0 чёрно-коричневый с золотом, 1 шоколадный со светлыми полосами
  wave(k){ const S=768, N=noise2(150+k), C=k?[[78,62,51],[130,108,90],[206,188,165]]:[[46,42,38],[96,87,74],[176,158,120]];
    const F=new Float32Array(2), L=coarse(S,4,2,(u,v,t)=>{ t[0]=N.fbm(u*3+2.1,v*3+4.7,3,4)-.48; t[1]=N.fbm(u*3+7.2,v*3+1.4,3,4)-.48; });
    return pix(S,S,(x,y,o)=>{ L(x,y,F); const u=x/S, v=y/S, p=u+v, q=v-u, w1=F[0], w2=F[1], f=N.fbm(p*2+w1*2.6,q*5+w2*4.6,2,5,5), st=.5+.5*Math.sin(f*30+w1*7), r=1-Math.abs(2*N.fbm(p*2+w2*2.4+5,q*6+w1*4.4+9,2,5,6)-.98), g=N.fbm(u*24,v*24,24,2), t=Math.max(0,Math.min(1,st*.75+g*.58-.12)), z=Math.pow(Math.max(0,r),22)*.8+Math.pow(Math.max(0,r),6)*.14;
      for(let c=0;c<3;c++){ const e=C[0][c]+(C[1][c]-C[0][c])*t; o[c]=cl(e+(C[2][c]-e)*z); } }); },
  // брекчия: угловатые обломки белого, серо-зелёного и угольного камня с тонкими тёмными швами
  brec(){ const S=768, G=11, N=noise2(161), R=rng(162), P=new Float32Array(G*G*4); for(let i=0;i<G*G;i++){ P[i*4]=R(); P[i*4+1]=R(); P[i*4+2]=R(); P[i*4+3]=R(); }
    const F=new Float32Array(3), L=coarse(S,4,3,(u,v,t)=>{ t[0]=N.fbm(u*6+3,v*6+1,6,4)-.48; t[1]=N.fbm(u*6+8,v*6+5,6,4)-.48; t[2]=N.fbm(u*3+t[0],v*3+t[1]+9,3,4); });
    return pix(S,S,(x,y,o)=>{ L(x,y,F); const u=(x/S+F[0]*.16)*G, v=(y/S+F[1]*.16)*G, iu=Math.floor(u), iv=Math.floor(v); let d1=9, d2=9, id=0; for(let b=-1;b<=1;b++) for(let a=-1;a<=1;a++){ const q=((((iv+b)%G)+G)%G)*G+((((iu+a)%G)+G)%G), dx=iu+a+P[q*4]-u, dy=(iv+b+P[q*4+1]-v)*.8, d=dx*dx+dy*dy; if(d<d1){ d2=d1; d1=d; id=q; } else if(d<d2) d2=d; }
      const e=Math.sqrt(d2)-Math.sqrt(d1), h=P[id*4+2], z=P[id*4+3], q=h<.66?[238+z*6,235+z*5,228+z*4]:h<.86?[150+z*26,154+z*24,144+z*22]:[74+z*22,77+z*20,74+z*18], r=Math.pow(Math.max(0,1-Math.abs(2*N.fbm(u*.7+F[1]*4,v*.7+F[0]*4,64,4)-.98)),22)*.45, w=Math.max(0,1-e*13), n=.94+.14*(F[2]-.45); for(let c=0;c<3;c++) o[c]=cl((q[c]*n)*(1-w*.72)*(1-r)+[92,88,80][c]*(w*.5+r*.8)); }); },
  // узкая вертикальная плитка 7,5 × 30 см со швами, у каждой плитки свой тон (рисунок 60 × 60 см)
  vtile(){ const S=512, R=rng(171), T=[]; for(let i=0;i<16;i++) T.push(R()); const N=noise2(172); return pix(S,S,(x,y,o)=>{ const i=x>>6, y2=(y+(i&1)*0)%S, j=y2>>8, fx=x&63, fy=y2&255, d=Math.min(fx,63-fx,fy,255-fy), v=(.9+.13*(T[i*2+j]-.5)+.05*(N.fbm(x/70,y/150,8,3)-.5))*(d<1.3?.72:d<4?1.06:1); o[0]=o[1]=o[2]=cl(238*v); }); },
  // плитка с рисунком 25 × 25 см: 0 круги, 1 чёрно-белые треугольники, 2 кресты
  pat(k){ const S=256; return pix(S,S,(x,y,o)=>{ const u=(x+.5)/S, v=(y+.5)/S, g=Math.min(x%S,S-1-x%S,y%S,S-1-y%S)<1.2?.86:1; let q;
      if(k===1){ const a=u>v, b=u+v>1, c=(a?1:0)^(b?1:0), z=Math.abs(u-v)<.05||Math.abs(u+v-1)<.05; q=z?[236,234,230]:c?[44,43,43]:[230,228,224]; if(Math.hypot(u-.5,v-.5)<.13) q=[236,234,230]; }
      else if(k===2){ const du=Math.abs(u-.5), dv=Math.abs(v-.5), m=Math.max(du,dv), n=Math.min(du,dv); q=(m<.34&&n<.085)||Math.hypot(du-.3,dv)<.1||Math.hypot(du,dv-.3)<.1?[112,92,78]:(du>.36&&dv>.36&&du+dv>.86)?[150,130,112]:[234,228,218]; }
      else { let c=0; for(const p of [[0,0],[1,0],[0,1],[1,1]]) if(Math.hypot(u-p[0],v-p[1])<.707) c++; q=c>1?[238,238,236]:[158,163,166]; }
      for(let c=0;c<3;c++) o[c]=q[c]*g; }); },
  // настенная роспись: 0 светлый лес с тонкими стволами (детская 120), 1 саванна в сепии (спальня 88а), 2 дерево как на старой гравюре (спальня 121)
  mural(k){ const W=1024, H=k===2?1024:640, c=document.createElement('canvas'); c.width=W; c.height=H; const g=c.getContext('2d'), R=rng(180+k), gr=g.createLinearGradient(0,0,0,H), st=[['#f7f4ee','#f2eee7','#e8e2d8'],['#ecc79c','#d9a673','#9a6238'],['#efebe4','#e9e4dc','#dfd9cf']][k];
    gr.addColorStop(0,st[0]); gr.addColorStop(.6,st[1]); gr.addColorStop(1,st[2]); g.fillStyle=gr; g.fillRect(0,0,W,H); g.lineCap='round';
    const tree=(x,y,len,a,w,n,col,sp)=>{ g.strokeStyle=col; const go=(x0,y0,l,an,w0,d)=>{ const x1=x0+Math.cos(an)*l, y1=y0+Math.sin(an)*l; g.lineWidth=w0; g.beginPath(); g.moveTo(x0,y0); g.quadraticCurveTo((x0+x1)/2+(R()-.5)*l*.16,(y0+y1)/2,x1,y1); g.stroke(); if(d>0) for(let i=0;i<2+(R()<.4?1:0);i++) go(x1,y1,l*(.62+R()*.2),an+(R()-.5)*sp,w0*.62,d-1); else ends.push([x1,y1]); }, ends=[]; go(x,y,len,a,w,n); return ends; };
    if(k===0){ for(let L=0;L<4;L++){ const t=[[231,226,217],[219,210,198],[204,193,178],[184,170,152]][L]; for(let i=0;i<8+L;i++){ const x=(i+.2+R()*.6)*W/(8+L), b=H*(.8+L*.06); tree(x,b,H*(.34+R()*.1),-Math.PI/2+(R()-.5)*.12,3+L*2.2,4,`rgba(${t},.9)`,1.1); g.fillStyle=`rgba(${t},.16)`; for(let q=0;q<5;q++){ g.beginPath(); g.ellipse(x+(R()-.5)*170,b-H*(.55+R()*.22),40+R()*46,14+R()*16,0,0,7); g.fill(); } }
        const m=g.createLinearGradient(0,H*.45,0,H); m.addColorStop(0,'rgba(246,243,237,0)'); m.addColorStop(1,`rgba(246,243,237,${.62-L*.12})`); g.fillStyle=m; g.fillRect(0,0,W,H); } }
    else if(k===1){ for(let L=0;L<3;L++){ const t=[[196,140,92],[142,86,48],[74,40,22]][L]; for(const x0 of [[.16,.56,.9],[.02,.42,.74],[.24,.66,1.0]][L]){ const x=(x0+(R()-.5)*.05)*W, b=H*(.74+L*.1), s=(.52+L*.27)*H, ends=tree(x,b,s*.27,-Math.PI/2+(R()-.5)*.22,5+L*5,3,`rgb(${t})`,1.5); g.fillStyle=`rgba(${t},.8)`;
          for(const e of ends) for(let q=0;q<9;q++){ g.beginPath(); g.ellipse(e[0]+(R()-.5)*s*.16,e[1]-R()*s*.035,s*(.03+R()*.035),s*(.008+R()*.009),(R()-.5)*.3,0,7); g.fill(); } }
        g.fillStyle=`rgba(${t},.75)`; g.beginPath(); g.moveTo(0,H); for(let x=0;x<=W;x+=16) g.lineTo(x,H*(.76+L*.09)+Math.sin(x/90+L*2)*7+R()*5); g.lineTo(W,H); g.fill(); g.fillStyle=`rgba(236,190,142,${.2-L*.07})`; g.fillRect(0,0,W,H); } }
    else { const ends=tree(W*.5,H*.97,H*.27,-Math.PI/2,26,6,'rgba(168,160,149,.95)',1.25); for(const e of ends) for(let q=0;q<7;q++){ const t=164+R()*44; g.fillStyle=`rgba(${t},${t-6},${t-16},.55)`; g.beginPath(); g.ellipse(e[0]+(R()-.5)*90,e[1]+(R()-.5)*70,9+R()*20,6+R()*13,R()*3,0,7); g.fill(); }
      for(let i=0;i<260;i++){ const x=R()*W, y=H*(.93+R()*.07); g.strokeStyle='rgba(170,162,151,.5)'; g.lineWidth=2; g.beginPath(); g.moveTo(x,y); g.lineTo(x+(R()-.5)*10,y-10-R()*24); g.stroke(); } }
    return c; },
  // панно с крупными листьями: гостиная альбома 120
  flora(){ const W=768, H=1024, c=document.createElement('canvas'); c.width=W; c.height=H; const g=c.getContext('2d'), R=rng(191), ink='#2a2521'; g.fillStyle='#e2d9c8'; g.fillRect(0,0,W,H);
    const col=[['#e9e2d3',ink],['#d8cdb9',ink],['#f0eadd',ink],['#2f2a25','#e2d9c8'],['#dcd2c0',ink],['#c9bca5',ink],['#ece5d7',ink],['#7a3528','#ecdcc8'],['#efe8da',ink],['#39332d','#d8cdb9'],['#e4dbca',ink]];
    for(let i=0;i<60;i++){ const x=((i*.382)%1)*W+(R()-.5)*90, y=H-(i/60)*H*1.1+90, a=-Math.PI/2+(R()-.5)*2.1, L=230+R()*250, w=L*(.15+R()*.12), q=col[i%col.length]; g.save(); g.translate(x,y); g.rotate(a); g.fillStyle=q[0]; g.beginPath(); g.moveTo(0,0); g.bezierCurveTo(L*.3,-w*1.3,L*.75,-w,L,0); g.bezierCurveTo(L*.75,w,L*.3,w*1.3,0,0); g.fill(); g.strokeStyle=ink; g.lineWidth=3; g.stroke();
      g.strokeStyle=q[1]; g.lineWidth=2.2; g.beginPath(); g.moveTo(0,0); g.lineTo(L*.96,0); for(let t=.1;t<.93;t+=.055){ const h=w*Math.sin(Math.PI*Math.min(1,t*1.05))*.9; g.moveTo(L*t,0); g.lineTo(L*(t+.1),-h); g.moveTo(L*t,0); g.lineTo(L*(t+.1),h); } g.stroke(); g.restore(); }
    return c; },
  // тиснёный завиток: 0 кофе с молоком (панели спальни 120), 1 терракота тон в тон (спальня 74а)
  swirl(k){ const S=512, N=noise2(200+k), A=k?[[126,60,42],[92,42,30]]:[[216,207,196],[112,95,86]]; return pix(S,S,(x,y,o)=>{ const u=x/S*4, v=y/S*4, f=N.fbm(u+N.fbm(u+5,v+2,4,3)*1.6,v+N.fbm(u+1,v+7,4,3)*1.6,4,3), w=k?Math.pow(Math.abs(Math.sin(f*34)),.5):Math.max(0,Math.min(1,Math.sin(u*15.708+(f-.5)*46)*1.9+.35)), n=.95+.1*(N(x/2,y/2,256)-.5); for(let c=0;c<3;c++) o[c]=cl((A[1][c]+(A[0][c]-A[1][c])*w)*n); }); },
  // лист металла с мягким переливом (бронзовая панель 74а)
  sheen(){ const S=256, N=noise2(211); return pix(S,S,(x,y,o)=>{ const v=.78+.44*(N.fbm(x/S*2,y/S*2,2,3)-.4)+.02*(N(x/1.4,y/60,182)-.5); o[0]=o[1]=o[2]=cl(236*v); }); },
  // тюль: вертикальные складки, прозрачность в альфе
  sheer(){ const N=noise2(131); return pix(256,8,(x,y,o)=>{ const f=Math.sin(x/256*Math.PI*18+Math.sin(x/256*Math.PI*4)*1.5)*.5+.5, v=.82+.18*f; o[0]=o[1]=o[2]=cl(250*v); o[3]=cl(120+110*(1-f)+20*N(x/3,0,80)); }); },
  // корешки книг и коробки на полках
  books(){ const W=256, H=64, c=document.createElement('canvas'); c.width=W; c.height=H; const g=c.getContext('2d'), R=rng(17); g.fillStyle='#2a2623'; g.fillRect(0,0,W,H); let x=0;
    const cols=['#c9b79c','#8a9a8f','#b4674a','#e6dfd2','#55606a','#a88f5f','#d8cdbb','#6f7f73','#3d4750','#c49a6c'];
    while(x<W){ const w=5+R()*11, h=H*(.62+R()*.34); g.fillStyle=cols[(R()*cols.length)|0]; g.fillRect(x,H-h,w-1,h); if(R()<.4){ g.fillStyle='rgba(255,240,200,.5)'; g.fillRect(x+1,H-h*.8,w-3,2); } x+=w; if(R()<.12) x+=10+R()*18; }
    return c; },
  // витрина кухни: полки с посудой и тёплым светом; k=0 рифлёное стекло, k=1 прозрачное
  vitr(k){ const W=256, H=672, c=document.createElement('canvas'); c.width=W; c.height=H; const g=c.getContext('2d'), R=rng(301+k), n=4, bh=H/n, tones=['#f4e6d2','#e7d3b9','#d9c0a0','#fbf3e6','#c9ab88'];
    for(let s=0;s<n;s++){ const y=s*bh, base=y+bh-12; let q=g.createLinearGradient(0,y,0,y+bh); q.addColorStop(0,'#ffe9c6'); q.addColorStop(.12,'#efc48e'); q.addColorStop(.55,'#b98553'); q.addColorStop(1,'#8a6040'); g.fillStyle=q; g.fillRect(0,y,W,bh);
      q=g.createRadialGradient(W/2,y,4,W/2,y,W*.62); q.addColorStop(0,'rgba(255,240,208,.55)'); q.addColorStop(1,'rgba(255,240,208,0)'); g.fillStyle=q; g.fillRect(0,y,W,bh);
      let x=16+R()*12; while(x<W-44){ const t=R(), col=tones[(R()*tones.length)|0], w=26+R()*26, m=x+w/2; g.fillStyle='rgba(70,42,22,.28)'; g.beginPath(); g.ellipse(m+4,base,w*.62,5,0,0,7); g.fill(); g.fillStyle=col;
        if(t<.34){ const h=16+R()*12; g.beginPath(); g.moveTo(x,base-h); g.quadraticCurveTo(m,base+h*.75,x+w,base-h); g.fill(); g.fillRect(m-7,base-5,14,5); g.fillStyle='rgba(110,72,42,.35)'; g.beginPath(); g.ellipse(m,base-h,w/2,3.5,0,0,7); g.fill(); }      // чаша
        else if(t<.6){ const p=4+(R()*4|0); for(let i=0;i<p;i++){ g.fillStyle=i&1?col:'#fbf3e6'; g.beginPath(); g.ellipse(m,base-3-i*4.2,w*.56,3.6,0,0,7); g.fill(); } }      // стопка тарелок
        else if(t<.82){ const h=40+R()*42; g.beginPath(); g.moveTo(m-5,base-h); g.lineTo(m+5,base-h); g.bezierCurveTo(m+5,base-h*.7,m+w*.42,base-h*.62,m+w*.34,base); g.lineTo(m-w*.34,base); g.bezierCurveTo(m-w*.42,base-h*.62,m-5,base-h*.7,m-5,base-h); g.fill(); }      // ваза
        else for(let i=0;i<2;i++){ const gx=x+6+i*(w*.55), h=38; g.globalAlpha=.62; g.fillRect(gx-1,base-h*.5,2,h*.5); g.fillRect(gx-7,base-2,14,2); g.beginPath(); g.moveTo(gx-8,base-h); g.quadraticCurveTo(gx-9,base-h*.45,gx,base-h*.45); g.quadraticCurveTo(gx+9,base-h*.45,gx+8,base-h); g.fill(); g.globalAlpha=1; }      // бокалы
        x+=w+10+R()*22; }
      g.fillStyle='#5f4129'; g.fillRect(0,y+bh-12,W,12); g.fillStyle='#ffefd0'; g.fillRect(0,y+bh-12,W,2); }
    if(k) return c;      // рифлёное стекло: каждая полоска показывает свой сжатый кусочек картинки
    const s0=g.getImageData(0,0,W,H).data, o=g.createImageData(W,H), d=o.data, rw=16; for(let x=0;x<W;x++){ const t=(x%rw+.5)/rw-.5, mid=x-x%rw+rw/2, sh=.80+.34*Math.cos(t*3.14159)+(t<-.36?.10:t>.40?-.12:0); for(let y=0;y<H;y++){ let r=0, gg=0, b=0; for(let a=-2;a<=2;a++){ const u=Math.min(W-1,Math.max(0,Math.round(mid+t*rw*3.1+a*3))), v=Math.min(H-1,Math.max(0,y+a*3)), i=(v*W+u)*4; r+=s0[i]; gg+=s0[i+1]; b+=s0[i+2]; }
      const i=(y*W+x)*4; d[i]=cl(r/5*sh); d[i+1]=cl(gg/5*sh); d[i+2]=cl(b/5*sh); d[i+3]=255; } }
    g.putImageData(o,0,0); return c; },
  // передняя стенка стиральной машины: круглая дверца, лоток, ручка и экран
  washer(){ const W=256, H=360, c=document.createElement('canvas'); c.width=W; c.height=H; const g=c.getContext('2d'); let q=g.createLinearGradient(0,0,0,H); q.addColorStop(0,'#f4f4f2'); q.addColorStop(1,'#e4e4e1'); g.fillStyle=q; g.fillRect(0,0,W,H);
    const cir=(r,f)=>{ g.beginPath(); g.arc(128,206,r,0,7); g.fillStyle=f; g.fill(); };
    g.fillStyle='#d9d9d6'; g.fillRect(0,58,W,2); g.fillStyle='#cfcfcc'; g.fillRect(14,14,74,30); g.fillStyle='#f0f0ee'; g.fillRect(16,16,70,26);                // лоток
    g.beginPath(); g.arc(124,29,14,0,7); g.fillStyle='#bdbdba'; g.fill(); g.beginPath(); g.arc(123,28,11,0,7); g.fillStyle='#f3f3f1'; g.fill(); g.fillStyle='#8d8d8a'; g.fillRect(122,18,2,8);
    g.fillStyle='#17191b'; g.fillRect(158,16,82,26); g.fillStyle='#dfe7ea'; g.fillRect(166,24,20,3); g.fillRect(166,31,30,3); g.fillStyle='#9fb6bf'; g.fillRect(222,24,10,10);
    q=g.createLinearGradient(40,110,216,300); q.addColorStop(0,'#fbfbfa'); q.addColorStop(.5,'#b9babb'); q.addColorStop(1,'#e9e9e8'); cir(96,'#c9c9c6'); cir(94,q); cir(80,'#6f7274');
    q=g.createRadialGradient(118,190,8,128,206,78); q.addColorStop(0,'#3a4046'); q.addColorStop(.6,'#1d2023'); q.addColorStop(1,'#0d0f10'); cir(77,q);
    g.strokeStyle='rgba(190,200,206,.16)'; g.lineWidth=2; for(let i=0;i<9;i++){ const a=i*.698; g.beginPath(); g.moveTo(128+22*Math.cos(a),206+22*Math.sin(a)); g.lineTo(128+58*Math.cos(a),206+58*Math.sin(a)); g.stroke(); }
    g.save(); g.beginPath(); g.arc(128,206,76,0,7); g.clip(); g.fillStyle='rgba(255,255,255,.10)'; g.beginPath(); g.moveTo(66,250); g.lineTo(150,122); g.lineTo(178,130); g.lineTo(92,268); g.fill(); g.restore();
    g.fillStyle='#d2d2cf'; g.fillRect(196,328,44,20); g.fillStyle='#e9e9e7'; g.fillRect(198,330,40,16); return c; },
  white(){ return pix(4,4,(x,y,o)=>{ o[0]=o[1]=o[2]=255; }); }
};
W3.TEX=TEX;

/* ---------- программы ---------- */
// приведение широкой яркости к экрану; насыщенность чуть снижена: иначе тёмное дерево и бархат кричат
const ACES='vec3 aces(vec3 x){ vec3 c=clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.); return mix(vec3(dot(c,vec3(.23,.67,.1))),c,.9); }';
const VS=`#version 300 es
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNrm; layout(location=2) in vec2 aUv; layout(location=3) in vec2 aLm; layout(location=4) in vec3 aLight;
uniform mat4 uVP, uSunVP; out vec3 vPos, vNrm, vLight; out vec2 vUv, vLm; out vec4 vSun;
void main(){ vPos=aPos; vNrm=aNrm; vUv=aUv; vLm=aLm; vLight=aLight; vSun=uSunVP*vec4(aPos+aNrm*.035,1.); gl_Position=uVP*vec4(aPos,1.); }`;
const FS=`#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vPos, vNrm, vLight; in vec2 vUv, vLm; in vec4 vSun;
uniform sampler2D uTex, uLm, uPlanar, uMir; uniform sampler2DShadow uShadow; uniform samplerCube uEnv; uniform vec4 uClip, uMirP;
uniform vec4 uTint, uMat, uMat2, uUvM, uMode; uniform vec3 uEye, uSunDir, uSunCol, uEnvMin, uEnvMax, uEnvPos; uniform vec2 uInvRes;
out vec4 oCol;
float shadow(){ vec3 p=vSun.xyz/vSun.w*.5+.5; if(p.x<0.||p.x>1.||p.y<0.||p.y>1.||p.z>1.) return 1.; float b=p.z-.0006, r=uMode.w, s=texture(uShadow,vec3(p.xy,b));
  s+=texture(uShadow,vec3(p.xy+vec2(r,r),b)); s+=texture(uShadow,vec3(p.xy+vec2(-r,r),b)); s+=texture(uShadow,vec3(p.xy+vec2(r,-r),b)); s+=texture(uShadow,vec3(p.xy+vec2(-r,-r),b)); return s*.2; }
${ACES}
void main(){
  if(uMode.x>.5&&dot(uClip.xyz,vPos)<uClip.w) discard;
  vec3 n=normalize(vNrm); if(!gl_FrontFacing) n=-n;
  vec4 tx=uMat2.z>.5?texture(uTex,vec2(dot(vUv,uUvM.xy),dot(vUv,uUvM.zw))):vec4(1.);
  vec3 alb=uTint.rgb*tx.rgb, E=vLm.x>=0.?texture(uLm,vLm).rgb:vLight;
  float nl=dot(n,uSunDir); if(nl>0.) E+=uSunCol*nl*shadow();
  vec3 col=alb*E+alb*uMat2.x, V=normalize(uEye-vPos);
  float nv=max(dot(n,V),0.), F=uMat.z+(1.-uMat.z)*pow(1.-nv,5.), a=uTint.a*tx.a;
  if(uMat.w>0.&&uMode.y<.5){ vec3 env;
    if(uMat2.y>.5) env=textureLod(uPlanar,gl_FragCoord.xy*uInvRes+(tx.rg-.5)*.008,uMat.y*6.).rgb;
    else if(uMat.y<.001&&abs(dot(uMirP.xyz,vPos)-uMirP.w)<.01&&dot(uMirP.xyz,n)>.99) env=texture(uMir,gl_FragCoord.xy*uInvRes).rgb;
    else { vec3 R=reflect(-V,n)+1e-5, k1=(uEnvMax-vPos)/R, k2=(uEnvMin-vPos)/R, km=max(k1,k2); float d=min(min(km.x,km.y),km.z); env=textureLod(uEnv,vPos+R*d-uEnvPos,uMat.y*6.+.8).rgb; }
    if(uMat2.w>.5) col=mix(col,alb*env*1.15,uMat.w);
    else if(a<.99){ col=env*F*uMat.w+alb*E*a; a=min(1.,a+F*uMat.w*.8); }
    else col=mix(col,env,F*uMat.w);
  } else if(uMat2.w>.5) col=alb*(max(E,vec3(.3))+.25);
  else if(a<.99) col=alb*E*a;
  if(uMode.z>0.) col=pow(aces(col*uMode.z),vec3(1./2.2));
  oCol=vec4(col,a); }`;
const VQ=`#version 300 es
layout(location=0) in vec2 aP; out vec2 vT; void main(){ vT=aP*.5+.5; gl_Position=vec4(aP,1.,1.); }`;
/* Что видно за окном: небо с облаками, горы, город с домами и деревьями, двор. Рисуется формулой, без снимков; вид условный.
   uH — высота глаз над землёй в метрах: с 3-го этажа дома напротив выше горизонта, с 24-го видны крыши. */
const FSKY=`#version 300 es
precision highp float; in vec2 vT; uniform mat4 uInv; uniform vec3 uSunDir; uniform vec4 uMode; uniform float uGain, uH; out vec4 oCol;
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5, s=0.; for(int i=0;i<5;i++){ s+=a*vn(p); p=p*2.03+7.1; a*=.5; } return s; }
float ridge(float x){ float a=.5, s=0.; for(int i=0;i<5;i++){ s+=a*(1.-abs(2.*vn(vec2(x,float(i)*17.3+2.))-1.)); x=x*2.07+3.1; a*=.5; } return s; }
float box(float v,float a,float b){ return step(a,v)*step(v,b); }
${ACES}
const vec3 SHADE=vec3(1.05,1.18,1.42), LIT=vec3(3.,2.62,2.1);
// земля: двор с газоном, прямыми дорожками и круглыми клумбами, за ним улица, дальше кварталы
vec3 ground(vec2 g,float gd,float px,vec3 haze){
  vec3 lawn=mix(vec3(.115,.165,.07),vec3(.155,.205,.09),vn(g*.17)), pav=vec3(.50,.47,.42);
  vec2 q=mat2(.96,-.28,.28,.96)*g, m=abs(mod(q+vec2(20.,13.),44.)-22.); float w=max(.5*px,.05), rr=length(m);
  float walk=1.-smoothstep(1.3-w,1.3+w,min(m.x,m.y)), ring=1.-smoothstep(7.5-w,7.5+w,rr), bed=1.-smoothstep(3.6-w,3.6+w,rr);
  vec3 yard=mix(lawn,pav,max(walk,ring)); yard=mix(yard,mix(vec3(.13,.17,.075),vec3(.42,.22,.24),step(.62,vn(g*2.3))*clamp(1.4-px,0.,1.)),bed);
  vec2 e=abs(fract(mat2(.92,-.39,.39,.92)*g/92.)-.5)*92.; float rd=step(40.5,max(e.x,e.y)); vec3 road=vec3(.17,.17,.18);
  vec3 quarter=mix(mix(vec3(.15,.19,.095),vec3(.34,.315,.27),smoothstep(.45,.62,vn(g*.05+7.))),road,rd);
  vec3 c=mix(yard,quarter,smoothstep(150.,152.,gd)); c=mix(c,road,smoothstep(126.-w,126.+w,gd)*(1.-smoothstep(137.-w,137.+w,gd))); c=mix(c,vec3(.6),step(abs(gd-131.5),.12)*step(.5,fract(atan(g.y,g.x)*34.))*clamp(1.3-px,0.,1.));
  return mix(c*(LIT*.62+SHADE*.35),haze,1.-exp(-gd/2600.)); }
// деревья двора: четыре ряда отдельных крон; сверху крона видна кругом, сбоку со стволом
vec3 trees(vec3 c,vec3 haze,float az,float te,float right){
  float ce=1./sqrt(1.+te*te);
  for(int i=0;i<4;i++){ float D=i==0?146.:i==1?104.:i==2?74.:50., y=uH+te*D; if(y>12.||(te<0.&&uH/(-te)<D-4.)) continue;
    float s=float(i)*3.+50., x=az*D+float(i)*53.7, id=floor(x/8.), r=h21(vec2(id,s)); if(r<.4) continue;
    float R=2.2+1.3*h21(vec2(id,s+1.)), cy=R+1.9+1.4*r; vec2 p=vec2(x-(id+.5)*8.-(h21(vec2(id,s+2.))-.5)*(8.-2.4*R),(y-cy)*ce);
    if(te<0.) c*=mix(.58,1.,smoothstep(R*.5,R*1.3,length(vec2(p.x+(right-.5)*2.,uH/(-te)-D))));
    if(abs(p.x)<.17&&y<cy&&y>0.) c=vec3(.16,.13,.10)*SHADE;
    float e=length(p)+.9*(vn(p*.95+id*7.)-.5)+.4*(vn(p*3.1+id)-.5);
    if(e<R){ float up=clamp(.5+.55*p.y/R+(right-.5)*.7*p.x/R,0.,1.), k=vn(p*2.7+id*3.); vec3 L=mix(vec3(.045,.08,.033),mix(vec3(.16,.21,.08),vec3(.21,.22,.09),h21(vec2(id,s+4.))),clamp(up*(.55+.7*k),0.,1.))*(LIT*.55+SHADE*.45); c=mix(L,haze,1.-exp(-D/2600.)); } }
  return c; }
// пять рядов застройки, от дальнего к ближнему: фасады с окнами, плоские крыши, деревья у подножия
vec3 town(vec3 c,vec3 haze,float az,float te,float pa){
  float right=sin(atan(uSunDir.z,uSunDir.x)-az)>0.?1.:0.;
  for(int i=0;i<5;i++){ float D=i==0?1750.:i==1?960.:i==2?560.:i==3?330.:205., y=uH+te*D; if(y>66.) continue;
    float s=float(i)*7., x=az*D+float(i)*371.3, wc=i<2?36.:28., id=floor(x/wc), f=x-id*wc, r=h21(vec2(id,s+1.)), r2=h21(vec2(id,s+2.)), r3=h21(vec2(id,s+3.)), a0=1.2+r2*4.5, a1=wc-1.2-r3*4.5, mp=pa*D;
    float hb=3.2*floor(3.+5.*r*r+(r3>.84?7.+4.*r2:0.))+1.1; if(r2<.16) hb=-9.;
    vec3 L=c; float hit=0., fog=1.-exp(-D/2500.), in1=step(a0,f)*step(f,a1);
    if(in1>.5&&y<hb&&y>-1.){ float u=(f-a0)/(a1-a0), side=right>.5?step(.74,u):step(u,.26), det=clamp(1.5-mp/1.1,0.,1.), wx=fract((f-a0)/3.05), wy=fract(y/3.2), win=box(wx,.2,.8)*box(wy,.26,.8);
      vec3 wall=mix(mix(vec3(.72,.66,.57),vec3(.58,.47,.39),r2),vec3(.74,.73,.71),step(.6,r)); wall*=1.-.12*step(wy,.07)*det;
      vec3 gls=mix(vec3(.09,.12,.17),vec3(.34,.42,.52),h21(vec2(floor((f-a0)/3.05)+id*13.,floor(y/3.2)+s))); vec3 alb=mix(wall*.84,mix(wall,gls,win),det);
      L=alb*mix(SHADE,LIT*.78,side); L*=.86+.14*smoothstep(0.,12.,y); hit=1.; }
    else if(in1>.5&&te<0.){ float dr=(uH-hb)/(-te); if(hb>0.&&dr>D&&dr<D+15.){ float ed=step(dr-D,.7); L=mix(vec3(.46,.43,.40),vec3(.66,.63,.58),ed)*(LIT*.66+SHADE*.3); hit=1.; } }
    float th=3.2+5.5*vn(vec2(x/7.,s))+2.2*vn(vec2(x/1.9,s+4.)); if(y<th&&y>-1.5){ float k=vn(vec2(x/1.5,y/1.3)); L=mix(vec3(.05,.09,.035),vec3(.15,.2,.075),clamp(k*.7+.45*(y/th),0.,1.))*(LIT*.5+SHADE*.45); hit=1.; }
    c=mix(c,mix(L,haze,fog),hit); }
  return c; }
void main(){ vec4 q=uInv*vec4(vT*2.-1.,1.,1.); vec3 d=normalize(q.xyz/q.w); float h=d.y, az=atan(d.z,d.x), sd=max(dot(d,uSunDir),0.), pa=length(fwidth(d));
  vec3 zen=vec3(.17,.37,.78)*2.3, hor=vec3(.80,.87,.98)*2.25, warm=vec3(1.,.87,.70)*2.55, c=mix(hor,zen,pow(clamp(h,0.,1.),.6));
  c=mix(c,warm,pow(sd,5.)*.5*(1.-clamp(h*1.6,0.,1.)));
  c+=vec3(1.,.76,.48)*(pow(sd,8.)*.4+pow(sd,60.)*2.); c+=vec3(1.,.92,.8)*smoothstep(.9993,.9998,sd)*50.;
  if(h>.02){ vec2 cp=d.xz/(h+.2)*1.15; float cld=smoothstep(.5,.82,fbm(cp+vec2(3.,1.)))*smoothstep(.05,.3,h); c=mix(c,vec3(1.,.97,.94)*(2.4+2.6*pow(sd,6.)),cld*.55); }
  vec3 haze=mix(hor,warm,.3)*.88;
  if(h<.12){ float rg=ridge(az*2.55+1.3), m1=.016+.105*rg*rg, m2=.012+.034*fbm(vec2(az*3.4+40.,2.));
    if(h<m1){ float rk=fbm(vec2(az*34.,h*52.-az*9.)), lit=smoothstep(.40,.60,fbm(vec2(az*46.+rk*2.2+h*70.,h*64.))), snow=smoothstep(.030,.058,h+.034*(rk-.5));
      vec3 rock=mix(vec3(.46,.56,.76),vec3(1.05,.98,.92),lit), sn=mix(vec3(1.18,1.42,1.86),vec3(2.35,2.24,2.12),lit); c=mix(mix(rock,sn,snow),haze,mix(.80,.40,clamp(h/m1,0.,1.))); }
    if(h<m2) c=mix(vec3(.40,.50,.44)*(.8+.5*fbm(vec2(az*70.,h*260.))),haze,mix(.97,.62,clamp(h/m2,0.,1.))); }
  float te=h/max(length(d.xz),1e-4);
  if(te<0.){ float gd=uH/(-te); c=ground(d.xz/max(length(d.xz),1e-4)*gd,gd,pa*gd*gd/uH,haze); }
  if(te<.36) c=town(c,haze,az,te,pa);
  if(te<.2) c=trees(c,haze,az,te,sin(atan(uSunDir.z,uSunDir.x)-az)>0.?1.:0.);
  c*=uGain;
  if(uMode.z>0.) c=pow(aces(c*uMode.z),vec3(1./2.2));
  oCol=vec4(c,1.); }`;
const FDEP=`#version 300 es
precision mediump float; void main(){}`;
const VDEP=`#version 300 es
layout(location=0) in vec3 aPos; uniform mat4 uVP; void main(){ gl_Position=uVP*vec4(aPos,1.); }`;
const FBRIGHT=`#version 300 es
precision highp float; in vec2 vT; uniform sampler2D uT; uniform vec4 uP; out vec4 o;
void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec2 d=vec2(float(i&1)-.5,float(i>>1)-.5)*uP.xy*2.; c+=min(texture(uT,vT+d).rgb*uP.z,vec3(24.)); } c*=.25; float l=max(c.r,max(c.g,c.b)); o=vec4(c*max(l-1.,0.)/max(l,1e-4),1.); }`;
const FBLUR=`#version 300 es
precision highp float; in vec2 vT; uniform sampler2D uT; uniform vec4 uP; out vec4 o;
void main(){ vec3 c=texture(uT,vT).rgb*.196; vec2 d=uP.xy; c+=(texture(uT,vT+d*1.41).rgb+texture(uT,vT-d*1.41).rgb)*.297; c+=(texture(uT,vT+d*3.29).rgb+texture(uT,vT-d*3.29).rgb)*.0945; c+=(texture(uT,vT+d*5.18).rgb+texture(uT,vT-d*5.18).rgb)*.0104; o=vec4(c,1.); }`;
const FFIN=`#version 300 es
precision highp float; in vec2 vT; uniform sampler2D uT, uB; uniform vec4 uP; out vec4 o;
${ACES}
void main(){ vec3 c=texture(uT,vT).rgb*uP.z+texture(uB,vT).rgb*uP.w; vec2 q=vT-.5; c*=1.-dot(q,q)*.38; c=pow(aces(c),vec3(1./2.2)); float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453); o=vec4(c+(n-.5)/255.,1.); }`;

/* показ: canvas, готовая сцена (W3.build + finish), материалы оформления */
W3.gl=(canvas,keep)=>canvas.getContext('webgl2',{antialias:false,alpha:false,depth:false,stencil:false,powerPreference:'high-performance',preserveDrawingBuffer:!!keep});
// рисунки материалов готовим заранее по одному, с паузами: окно при открытии не замирает, а свет в это время считает фоновый поток
const ready={}, paint=name=>{ if(!ready[name]){ const m=name.match(/^([a-z]+)(\d*)$/); ready[name]=(TEX[m?m[1]:name]||TEX.white)(m&&m[2]?+m[2]:0); } return ready[name]; };
W3.paint=async function(sc,mats,pause,on){ const L=[...new Set(sc.parts.map(p=>(mats[p.mat]||{}).tex).filter(Boolean))]; for(let i=0;i<L.length;i++){ paint(L[i]); on&&on((i+1)/L.length); await pause(); } };
W3.view=function(canvas, sc, mats, opt){
  opt=opt||{};
  const gl=W3.gl(canvas,opt.keep);
  if(!gl) return null;
  const hdr=!!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float')), aniso=gl.getExtension('EXT_texture_filter_anisotropic');
  gl.getExtension('OES_texture_float_linear');
  const CF=hdr?gl.RGBA16F:gl.RGBA8, CT=hdr?gl.HALF_FLOAT:gl.UNSIGNED_BYTE, maxS=gl.getParameter(gl.MAX_SAMPLES);
  const Q={planar:opt.planar!==false&&hdr, msaa:opt.msaa===0?0:Math.min(4,maxS), bloom:hdr&&opt.bloom!==false, scale:opt.scale||1, shadow:opt.shadow||2048};
  const sh=(t,s)=>{ const o=gl.createShader(t); gl.shaderSource(o,s); gl.compileShader(o); if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)) throw new Error('шейдер: '+gl.getShaderInfoLog(o)); return o; };
  const prog=(v,f)=>{ const p=gl.createProgram(); gl.attachShader(p,sh(gl.VERTEX_SHADER,v)); gl.attachShader(p,sh(gl.FRAGMENT_SHADER,f)); gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS)) throw new Error('программа: '+gl.getProgramInfoLog(p));
    const u={}, n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS); for(let i=0;i<n;i++){ const a=gl.getActiveUniform(p,i); u[a.name]=gl.getUniformLocation(p,a.name); } return {p,u}; };
  const PM=prog(VS,FS), PS=prog(VQ,FSKY), PD=prog(VDEP,FDEP), PB=prog(VQ,FBRIGHT), PL=prog(VQ,FBLUR), PF=prog(VQ,FFIN);
  gl.useProgram(PM.p); gl.uniform1i(PM.u.uTex,0); gl.uniform1i(PM.u.uLm,1); gl.uniform1i(PM.u.uShadow,2); gl.uniform1i(PM.u.uPlanar,3); gl.uniform1i(PM.u.uEnv,4); gl.uniform1i(PM.u.uMir,5);
  gl.useProgram(PF.p); gl.uniform1i(PF.u.uT,0); gl.uniform1i(PF.u.uB,1);
  const quad=gl.createVertexArray(); gl.bindVertexArray(quad); { const b=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,b); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0); }

  /* текстуры материалов */
  const texCache={}, lin=c=>Math.pow(c,2.2);
  const texOf=name=>{ if(texCache[name]) return texCache[name]; const cv=paint(name), t=gl.createTexture(); delete ready[name];
    gl.bindTexture(gl.TEXTURE_2D,t); gl.texImage2D(gl.TEXTURE_2D,0,gl.SRGB8_ALPHA8,gl.RGBA,gl.UNSIGNED_BYTE,cv); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    if(aniso) gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,8); return texCache[name]=t; };
  const tex1=(()=>{ const t=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,t); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([128,128,128,255])); return t; })();
  const cube1=(()=>{ const t=gl.createTexture(); gl.bindTexture(gl.TEXTURE_CUBE_MAP,t); for(let i=0;i<6;i++) gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X+i,0,gl.RGBA8,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([90,90,90,255])); gl.texParameteri(gl.TEXTURE_CUBE_MAP,gl.TEXTURE_MIN_FILTER,gl.LINEAR); return t; })();

  /* сетки: по одной на материал */
  const parts=[]; let E=null;
  const upload=()=>{ sc.parts.forEach(p=>{ const m=mats[p.mat]||{c:[.6,.6,.6]}, n=p.n, d=new Float32Array(n*13);
      for(let i=0;i<n;i++){ const o=i*13, s=p.sid[i]; d[o]=p.pos[i*3]; d[o+1]=p.pos[i*3+1]; d[o+2]=p.pos[i*3+2]; d[o+3]=p.nrm[i*3]; d[o+4]=p.nrm[i*3+1]; d[o+5]=p.nrm[i*3+2]; d[o+6]=p.uv[i*2]; d[o+7]=p.uv[i*2+1]; d[o+8]=p.lm[i*2]; d[o+9]=p.lm[i*2+1];
        if(s>=0&&E){ d[o+10]=E[s*3]; d[o+11]=E[s*3+1]; d[o+12]=E[s*3+2]; } else { d[o+10]=d[o+11]=d[o+12]=E?0:.6; } }
      let P=parts.find(q=>q.mat===p.mat);
      if(!P){ const vao=gl.createVertexArray(), vb=gl.createBuffer(), ib=gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER,vb);
        [[0,3,0],[1,3,12],[2,2,24],[3,2,32],[4,3,40]].forEach(a=>{ gl.enableVertexAttribArray(a[0]); gl.vertexAttribPointer(a[0],a[1],gl.FLOAT,false,52,a[2]); });
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,p.idx,gl.STATIC_DRAW);
        const c=m.c||[.6,.6,.6], rot=(m.rot||0)*Math.PI/180, s=m.s||1, a=m.a==null?1:m.a;
        P={mat:p.mat,vao,vb,count:p.idx.length,tint:[lin(c[0]),lin(c[1]),lin(c[2]),a],m1:[1,m.r==null?.6:m.r,m.f0==null?.04:m.f0,m.refl||0],m2:[m.e||0,m.planar?1:0,m.tex?1:0,m.metal?1:0],
          uvm:[Math.cos(rot)*s,-Math.sin(rot)*s,Math.sin(rot)*s,Math.cos(rot)*s],tex:m.tex?texOf(m.tex):tex1,blend:a<.99||!!m.blend,two:!!m.two||a<.99,planar:!!m.planar,flat:!!m.flat,noShadow:!!m.noShadow||a<.99,hide:!!m.hide};
        parts.push(P); }
      gl.bindBuffer(gl.ARRAY_BUFFER,P.vb); gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW); });
    gl.bindVertexArray(null); };
  upload();
  // карта света; до расчёта ровный серый свет
  const lmTex=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,lmTex); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,1,1,0,gl.RGBA,gl.FLOAT,new Float32Array([.6,.6,.6,1]));
  const lmPar=()=>{ gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE); };
  lmPar();

  /* солнце: карта теней рисуется один раз */
  const k=sc.k, G=sc.S.G, sx=G.gw*k, sz=G.gh*k, H=sc.H;
  let sun=[.5,.45,.74], sunCol=[9,7,5], sunVP=M4.ortho(-1,1,-1,1,0,1), shTex=null, shFbo=null, shDirty=true;
  const mkShadow=()=>{ const S=Q.shadow; if(!shTex){ shTex=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,shTex); gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,S,S,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
      shFbo=gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER,shFbo); gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,shTex,0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); }
    const c=[sx/2,H/2,sz/2], e=[c[0]+sun[0]*60,c[1]+sun[1]*60,c[2]+sun[2]*60], V=M4.look(e,c,[0,1,0]); let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,z0=1e9,z1=-1e9;
    for(let i=0;i<8;i++){ const px=i&1?sx+1:-1, py=i&2?H+.3:-.3, pz=i&4?sz+1:-1, X=V[0]*px+V[4]*py+V[8]*pz+V[12], Y=V[1]*px+V[5]*py+V[9]*pz+V[13], Z=V[2]*px+V[6]*py+V[10]*pz+V[14]; x0=Math.min(x0,X); x1=Math.max(x1,X); y0=Math.min(y0,Y); y1=Math.max(y1,Y); z0=Math.min(z0,Z); z1=Math.max(z1,Z); }
    sunVP=M4.mul(M4.ortho(x0,x1,y0,y1,-z1-1,-z0+1),V);
    gl.bindFramebuffer(gl.FRAMEBUFFER,shFbo); gl.viewport(0,0,S,S); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(PD.p); gl.uniformMatrix4fv(PD.u.uVP,false,sunVP); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5,2);
    parts.forEach(p=>{ if(p.noShadow||p.mat==='under') return; gl.bindVertexArray(p.vao); gl.drawElements(gl.TRIANGLES,p.count,gl.UNSIGNED_INT,0); });
    gl.disable(gl.POLYGON_OFFSET_FILL); shDirty=false; };

  /* зеркала. То, что на экране крупнее всех, отражает комнату по-настоящему: сцена рисуется ещё раз из точки за стеклом. Остальные берут снимок комнаты */
  const mirrors=(()=>{ const L=[], p=sc.parts.find(q=>q.mat==='mirror'); if(!p) return L; let g=null;
    // стекло разделено на части, но вершины одного зеркала идут подряд: новое начинается там, где треугольник не касается прежних вершин
    for(let i=0;i<p.idx.length;i+=3){ const lo=Math.min(p.idx[i],p.idx[i+1],p.idx[i+2]), hi=Math.max(p.idx[i],p.idx[i+1],p.idx[i+2]); if(!g||lo>g.b) L.push(g={a:lo,b:hi}); else g.b=Math.max(g.b,hi); }
    return L.map(g=>{ const n=[p.nrm[g.a*3],p.nrm[g.a*3+1],p.nrm[g.a*3+2]], d=n[0]*p.pos[g.a*3]+n[1]*p.pos[g.a*3+1]+n[2]*p.pos[g.a*3+2]; let s0=1e9, s1=-1e9, y0=1e9, y1=-1e9;
      for(let i=g.a;i<=g.b;i++){ const s=p.pos[i*3+2]*n[0]-p.pos[i*3]*n[2], y=p.pos[i*3+1]; s0=Math.min(s0,s); s1=Math.max(s1,s); y0=Math.min(y0,y); y1=Math.max(y1,y); }
      return {n,d,c:[[s0,y0],[s1,y0],[s1,y1],[s0,y1]].map(q=>[n[0]*d-n[2]*q[0],q[1],n[2]*d+n[0]*q[0]])}; }); })();
  const seen=(eye,x,z)=>{ const dx=x-eye[0], dz=z-eye[2], m=Math.ceil(Math.hypot(dx,dz)/.05)||1; for(let i=0;i<=m;i++){ const a=Math.floor((eye[0]+dx*i/m)/k), b=Math.floor((eye[2]+dz*i/m)/k); if(a<0||b<0||a>=G.gw||b>=G.gh||!sc.flr[b*G.gw+a]) return false; } return true; };
  const pickMirror=(VP,eye)=>{ let best=null, top=.0012;
    for(const m of mirrors){ if(m.n[0]*eye[0]+m.n[1]*eye[1]+m.n[2]*eye[2]-m.d<.04) continue;
      // углы в координатах экрана; часть стекла за спиной зрителя отрезаем
      const q=m.c.map(p=>[VP[0]*p[0]+VP[4]*p[1]+VP[8]*p[2]+VP[12],VP[1]*p[0]+VP[5]*p[1]+VP[9]*p[2]+VP[13],VP[3]*p[0]+VP[7]*p[1]+VP[11]*p[2]+VP[15]]); let x0=1,y0=1,x1=-1,y1=-1; const add=(x,y,w)=>{ x/=w; y/=w; x0=Math.min(x0,x); x1=Math.max(x1,x); y0=Math.min(y0,y); y1=Math.max(y1,y); }, e=.05;
      for(let i=0;i<4;i++) for(let j=i;j<4;j++){ const a=q[i], b=q[j]; if(i===j){ if(a[2]>=e) add(a[0],a[1],a[2]); } else if((a[2]<e)!==(b[2]<e)){ const t=(e-a[2])/(b[2]-a[2]); add(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,e); } }
      x0=Math.max(-1,x0); y0=Math.max(-1,y0); x1=Math.min(1,x1); y1=Math.min(1,y1); const s=(x1-x0)*(y1-y0)/4; if(x1<=x0||y1<=y0||s<=top) continue;
      if(![.12,.5,.88].some(t=>seen(eye,m.c[0][0]+(m.c[1][0]-m.c[0][0])*t+m.n[0]*.05,m.c[0][2]+(m.c[1][2]-m.c[0][2])*t+m.n[2]*.05))) continue; // за стеной
      top=s; best={n:m.n,d:m.d,x0,y0,x1,y1}; }
    return best; };

  /* цели рисования */
  let W=0, Hh=0, msFbo=null, msC=null, msD=null, resFbo=null, resTex=null, resD=null, plFbo=null, plTex=null, plD=null, mrFbo=null, mrTex=null, b1=null, b2=null, bw=0, bh=0;
  const mkTex=(w,h,mip)=>{ const t=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,t); gl.texImage2D(gl.TEXTURE_2D,0,CF,w,h,0,gl.RGBA,CT,null);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE); return t; };
  const mkFbo=(t,d)=>{ const f=gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER,f); gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0); if(d) gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,d); return f; };
  const mkRb=(w,h,fmt,s)=>{ const r=gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER,r); if(s) gl.renderbufferStorageMultisample(gl.RENDERBUFFER,s,fmt,w,h); else gl.renderbufferStorage(gl.RENDERBUFFER,fmt,w,h); return r; };
  const resize=()=>{ const dpr=Math.min(root.devicePixelRatio||1,opt.maxDpr||1.5)*Q.scale, w=Math.max(2,Math.round(canvas.clientWidth*dpr)), h=Math.max(2,Math.round(canvas.clientHeight*dpr)); if(w===W&&h===Hh) return;
    W=w; Hh=h; canvas.width=w; canvas.height=h;
    [msC,msD,resD,plD].forEach(r=>r&&gl.deleteRenderbuffer(r)); [resTex,plTex,mrTex,b1&&b1.t,b2&&b2.t].forEach(t=>t&&gl.deleteTexture(t)); [msFbo,resFbo,plFbo,mrFbo,b1&&b1.f,b2&&b2.f].forEach(f=>f&&gl.deleteFramebuffer(f));
    resTex=mkTex(w,h);
    if(Q.msaa){ msC=mkRb(w,h,CF,Q.msaa); msD=mkRb(w,h,gl.DEPTH_COMPONENT24,Q.msaa); msFbo=gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER,msFbo); gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,msC); gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,msD); resD=null; resFbo=mkFbo(resTex,null); }
    else { msFbo=null; msC=msD=null; resD=mkRb(w,h,gl.DEPTH_COMPONENT24,0); resFbo=mkFbo(resTex,resD); }
    if(Q.planar&&mirrors.length){ mrTex=mkTex(w,h); mrFbo=mkFbo(mrTex,null); } else { mrTex=null; mrFbo=null; }
    if(Q.planar){ const pw=w>>1, ph=h>>1; plTex=mkTex(pw,ph,true); plD=mkRb(pw,ph,gl.DEPTH_COMPONENT24,0); plFbo=mkFbo(plTex,plD); } else { plTex=null; plFbo=null; plD=null; }
    bw=Math.max(2,w>>2); bh=Math.max(2,h>>2); if(Q.bloom){ const t1=mkTex(bw,bh), t2=mkTex(bw,bh); b1={t:t1,f:mkFbo(t1)}; b2={t:t2,f:mkFbo(t2)}; } else b1=b2=null; };

  /* снимок комнаты для отражений: шесть сторон вокруг точки */
  const ES=opt.envSize||256, envTex=gl.createTexture(); gl.bindTexture(gl.TEXTURE_CUBE_MAP,envTex);
  for(let i=0;i<6;i++) gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X+i,0,CF,ES,ES,0,gl.RGBA,CT,null);
  gl.texParameteri(gl.TEXTURE_CUBE_MAP,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_CUBE_MAP,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  const envD=mkRb(ES,ES,gl.DEPTH_COMPONENT24,0), envFbo=gl.createFramebuffer(); let envRoom=-2, envPos=[0,1.5,0], envMin=[0,0,0], envMax=[1,3,1], envOK=false;
  const EDIR=[[1,0,0,0,-1,0],[-1,0,0,0,-1,0],[0,1,0,0,0,1],[0,-1,0,0,0,-1],[0,0,1,0,-1,0],[0,0,-1,0,-1,0]];

  let expo=1, expoT=1, lum=null;
  const setU=(P,VP,eye,mode)=>{ gl.useProgram(P.p); gl.uniformMatrix4fv(P.u.uVP,false,VP); gl.uniformMatrix4fv(P.u.uSunVP,false,sunVP); gl.uniform3fv(P.u.uEye,eye); gl.uniform3fv(P.u.uSunDir,sun); gl.uniform3fv(P.u.uSunCol,sunCol);
    gl.uniform3fv(P.u.uEnvMin,envMin); gl.uniform3fv(P.u.uEnvMax,envMax); gl.uniform3fv(P.u.uEnvPos,envPos); gl.uniform4fv(P.u.uMode,mode); };
  /* сцена одним проходом. o: w,h цели; clip — плоскость [nx,ny,nz,d], за ней ничего не рисуется; under — отражение в полу; noRefl; planarTex; mirror — зеркало, которое берёт готовое отражение; flip; tone — сразу приводить к экрану */
  const drawScene=(VP,eye,o)=>{ const mode=[o.clip?1:0,o.noRefl?1:0,o.tone||0,1.3/Q.shadow];
    gl.viewport(0,0,o.w,o.h); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND); gl.clearColor(0,0,0,1); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.frontFace(o.flip?gl.CW:gl.CCW); gl.cullFace(gl.BACK);
    setU(PM,VP,eye,mode); gl.uniform2f(PM.u.uInvRes,1/o.w,1/o.h); gl.uniform4fv(PM.u.uClip,o.clip||[0,0,0,0]); gl.uniform4fv(PM.u.uMirP,o.mirror?[...o.mirror.n,o.mirror.d]:[0,0,0,0]);
    gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D,o.mirror?mrTex:tex1);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D,lmTex); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D,shTex);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D,o.planarTex||tex1); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_CUBE_MAP,o.noRefl||!envOK?cube1:envTex); gl.activeTexture(gl.TEXTURE0);
    const one=p=>{ if(p.two) gl.disable(gl.CULL_FACE); else gl.enable(gl.CULL_FACE);
      gl.uniform4fv(PM.u.uTint,p.tint); gl.uniform4f(PM.u.uMat,p.m1[0],p.m1[1],p.m1[2],p.m1[3]); gl.uniform4f(PM.u.uMat2,p.m2[0],p.m2[1]&&o.planarTex?1:0,p.m2[2],p.m2[3]); gl.uniform4fv(PM.u.uUvM,p.uvm);
      gl.bindTexture(gl.TEXTURE_2D,p.tex); gl.bindVertexArray(p.vao); gl.drawElements(gl.TRIANGLES,p.count,gl.UNSIGNED_INT,0); };
    parts.forEach(p=>{ if(p.blend||p.hide) return; if(o.under&&(p.planar||p.flat||p.mat==='under')) return; one(p); });
    // небо там, где ничего не нарисовано
    gl.useProgram(PS.p); gl.uniformMatrix4fv(PS.u.uInv,false,M4.inv(VP)); gl.uniform3fv(PS.u.uSunDir,sun); gl.uniform4fv(PS.u.uMode,mode); gl.uniform1f(PS.u.uGain,.5*Math.max(.5,Math.min(2.6,.62/expoT))); gl.uniform1f(PS.u.uH,opt.eyeH||34); gl.disable(gl.CULL_FACE); gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLES,0,3);
    // прозрачное: стёкла и тюль
    gl.useProgram(PM.p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    parts.forEach(p=>{ if(!p.blend||p.hide) return; one(p); });
    gl.depthMask(true); gl.disable(gl.BLEND); gl.frontFace(gl.CCW); };
  const captureEnv=(room)=>{ const R=sc.S.rooms[room]; if(!R||!R.fb) return; const b=R.fb, ir=R.ir, G0=sc.S.G;
    envPos=[((ir[0]+ir[2])/2-G0.gx0)*k,1.45,((ir[1]+ir[3])/2-G0.gy0)*k]; envMin=[b[0]*k,0,b[1]*k]; envMax=[b[2]*k,H-(R.cap||0),b[3]*k];
    const P=M4.persp(Math.PI/2,1,.05,200); gl.bindFramebuffer(gl.FRAMEBUFFER,envFbo); gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,envD);
    for(let i=0;i<6;i++){ const d=EDIR[i]; gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_CUBE_MAP_POSITIVE_X+i,envTex,0);
      drawScene(M4.mul(P,M4.look(envPos,[envPos[0]+d[0],envPos[1]+d[1],envPos[2]+d[2]],[d[3],d[4],d[5]])),envPos,{w:ES,h:ES,noRefl:true}); }
    gl.bindTexture(gl.TEXTURE_CUBE_MAP,envTex); gl.generateMipmap(gl.TEXTURE_CUBE_MAP); envRoom=room; envOK=true; };
  const post=(P,src,dst,w,h,a,b,c,d,src2)=>{ gl.bindFramebuffer(gl.FRAMEBUFFER,dst); gl.viewport(0,0,w,h); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.useProgram(P.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D,src); if(src2){ gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D,src2); gl.activeTexture(gl.TEXTURE0); }
    gl.uniform4f(P.u.uP,a,b,c,d); gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLES,0,3); };

  const api={ gl, Q, hdr, parts,
    setSun(dir,col){ const l=Math.hypot(dir[0],dir[1],dir[2]); sun=[dir[0]/l,dir[1]/l,dir[2]/l]; sunCol=col; shDirty=true; envRoom=-2; },
    // результат расчёта света: карта и свет в вершинах
    setLight(R){ E=R.E; lum=R.lum; gl.bindTexture(gl.TEXTURE_2D,lmTex); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,R.AW,R.AH,0,gl.RGBA,gl.FLOAT,R.atlas); lmPar(); upload(); envRoom=-2; },
    quality(q){ Object.assign(Q,q); W=0; },
    /* кадр. cam: x,y,z, yaw (0 — взгляд вдоль +X, растёт к +Z), pitch, fov по вертикали (градусы), room — комната, где стоит зритель */
    frame(cam,dt){ resize(); if(shDirty) mkShadow();
      if(cam.room>=0&&cam.room!==envRoom) captureEnv(cam.room);
      if(lum&&cam.room>=0){ const L=lum[cam.room]||.3; expoT=Math.max(.3,Math.min(3.2,.41/(L*.62+.16)))*(opt.expo||1)*(sc.S.rooms[cam.room].out?.62:1); }      // на балконе солнце бьёт прямо: выдержка короче
      expo+=(expoT-expo)*(dt==null?1:Math.min(1,dt*2.2));
      // стены остаются вертикальными: небольшой наклон взгляда — это сдвиг кадра, как у объектива для съёмки интерьеров, настоящий наклон камеры начинается дальше
      const tl=W3.tilt(cam.pitch), cp=Math.cos(tl[0]), dir=[Math.cos(cam.yaw)*cp,Math.sin(tl[0]),Math.sin(cam.yaw)*cp], eye=[cam.x+.00013,cam.y,cam.z+.00017];      // доли миллиметра: иначе при взгляде точно вдоль шва пола видеокарта рисует ложный треугольник
      const P=M4.persp((cam.fov||60)*Math.PI/180,W/Hh,.06,300); P[9]=tl[1]*P[5]; const V=M4.look(eye,[eye[0]+dir[0],eye[1]+dir[1],eye[2]+dir[2]],[0,1,0]), VP=M4.mul(P,V);
      if(Q.planar&&plFbo){ const Sm=new Float32Array([1,0,0,0, 0,-1,0,0, 0,0,1,0, 0,0,0,1]); gl.bindFramebuffer(gl.FRAMEBUFFER,plFbo);
        drawScene(M4.mul(VP,Sm),[eye[0],-eye[1],eye[2]],{w:W>>1,h:Hh>>1,clip:[0,1,0,.004],under:true,flip:true}); gl.bindTexture(gl.TEXTURE_2D,plTex); gl.generateMipmap(gl.TEXTURE_2D); }
      const mir=mrFbo?pickMirror(VP,eye):null;
      if(mir){ const n=mir.n, d=mir.d, e=n[0]*eye[0]+n[1]*eye[1]+n[2]*eye[2]-d, R=new Float32Array(16); R[15]=1; for(let i=0;i<3;i++){ for(let j=0;j<3;j++) R[j*4+i]=(i===j?1:0)-2*n[i]*n[j]; R[12+i]=2*d*n[i]; }
        const sx0=Math.max(0,Math.floor((mir.x0*.5+.5)*W)-2), sy0=Math.max(0,Math.floor((mir.y0*.5+.5)*Hh)-2), sx1=Math.min(W,Math.ceil((mir.x1*.5+.5)*W)+2), sy1=Math.min(Hh,Math.ceil((mir.y1*.5+.5)*Hh)+2);
        gl.bindFramebuffer(gl.FRAMEBUFFER,Q.msaa?msFbo:resFbo); gl.enable(gl.SCISSOR_TEST); gl.scissor(sx0,sy0,sx1-sx0,sy1-sy0);
        drawScene(M4.mul(VP,R),[eye[0]-2*e*n[0],eye[1]-2*e*n[1],eye[2]-2*e*n[2]],{w:W,h:Hh,clip:[n[0],n[1],n[2],d+.004],flip:true}); gl.disable(gl.SCISSOR_TEST);
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER,Q.msaa?msFbo:resFbo); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,mrFbo); gl.blitFramebuffer(0,0,W,Hh,0,0,W,Hh,gl.COLOR_BUFFER_BIT,gl.NEAREST); }
      gl.bindFramebuffer(gl.FRAMEBUFFER,Q.msaa?msFbo:resFbo); drawScene(VP,eye,{w:W,h:Hh,planarTex:Q.planar?plTex:null,mirror:mir,tone:hdr?0:expo});
      if(Q.msaa){ gl.bindFramebuffer(gl.READ_FRAMEBUFFER,msFbo); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,resFbo); gl.blitFramebuffer(0,0,W,Hh,0,0,W,Hh,gl.COLOR_BUFFER_BIT,gl.NEAREST); }
      if(Q.bloom){ post(PB,resTex,b1.f,bw,bh,1/W,1/Hh,expo,0); for(let i=0;i<2;i++){ const s=i?2.2:1; post(PL,b1.t,b2.f,bw,bh,s/bw,0,0,0); post(PL,b2.t,b1.f,bw,bh,0,s/bh,0,0); } }
      if(hdr) post(PF,resTex,null,W,Hh,0,0,expo,Q.bloom?.42:0,Q.bloom?b1.t:tex1);
      else { gl.bindFramebuffer(gl.READ_FRAMEBUFFER,resFbo); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,null); gl.blitFramebuffer(0,0,W,Hh,0,0,W,Hh,gl.COLOR_BUFFER_BIT,gl.NEAREST); }
      gl.bindFramebuffer(gl.FRAMEBUFFER,null); },
    size(){ return [W,Hh]; },
    lost(){ return gl.isContextLost(); },
    destroy(){ const e=gl.getExtension('WEBGL_lose_context'); if(e) e.loseContext(); }
  };
  return api;
};
})(typeof self!=='undefined'?self:globalThis);
