/* 3D-прогулка по квартире, часть 2: свет.
   Сцена неподвижна, поэтому свет считается один раз при открытии квартиры и хранится в карте света:
   небо через окна, светильники, подсветка потолка и свет, отражённый от пола, стен и мебели.
   Солнечные пятна сюда не входят: их рисует показ по карте теней, здесь солнце учитывается только как источник отражённого света.
   Файл работает и в фоновом потоке (Worker), и в основном потоке, и в node для проверок. */
(function(root){
'use strict';
const W3 = root.W3 = root.W3 || {};
const CS = 0.05;                                   // ячейка сетки препятствий, м
const YH = 1.3;                                    // выше этой отметки обычной мебели нет: только шкафы, двери и стены

/* сетка препятствий: в каждой ячейке список занятых отрезков по высоте; стена занимает ячейку целиком */
W3.occGrid = function(sc){
  const S=sc.S, {gw,gh}=S.G, wall=S.wall, w=(gw+1)>>1, h=(gh+1)>>1, n=w*h, full=new Uint8Array(n), lists=new Array(n), H=sc.H;
  for(let y=0;y<gh;y++) for(let x=0;x<gw;x++) if(wall[y*gw+x]) full[(y>>1)*w+(x>>1)]=1;
  for(const b of sc.geo.occ){ const cx=b[0], cz=b[1], hw=b[2]/2+CS*.5, hd=b[3]/2+CS*.5, c=Math.cos(b[4]), s=Math.sin(b[4]), r=Math.hypot(hw,hd);
    const i0=Math.max(0,Math.floor((cx-r)/CS)), i1=Math.min(w-1,Math.floor((cx+r)/CS)), j0=Math.max(0,Math.floor((cz-r)/CS)), j1=Math.min(h-1,Math.floor((cz+r)/CS));
    for(let j=j0;j<=j1;j++) for(let i=i0;i<=i1;i++){ const dx=(i+.5)*CS-cx, dz=(j+.5)*CS-cz, lx=dx*c+dz*s, lz=-dx*s+dz*c;
      if(lx>=-hw&&lx<=hw&&lz>=-hd&&lz<=hd){ const q=j*w+i; (lists[q]||(lists[q]=[])).push(b[5],b[6],b[7]||0); } } }
  let tot=0; for(let q=0;q<n;q++) if(lists[q]) tot+=lists[q].length/3;
  const colS=new Int32Array(n), colN=new Uint8Array(n), spans=new Float32Array(tot*2), low=new Uint8Array(n), tall=new Uint8Array(n); let p=0;
  for(let q=0;q<n;q++){ const l=lists[q]; colS[q]=p*2; if(!l) continue; colN[q]=Math.min(255,l.length/3);
    for(let a=0;a<l.length;a+=3){ spans[p*2]=l[a]; spans[p*2+1]=l[a+1]; p++; if(!l[a+2]&&l[a]<1.85&&l[a+1]>.2) low[q]=1; if(l[a+1]>YH) tall[q]=1; } }
  // расстояние до ближайшей занятой ячейки (в ячейках): лучи быстро проходят пустоту. Второе поле — только до высоких преград: луч над мебелью её не замечает
  const field=occ=>{ const dist=new Uint16Array(n), BIG=60000;
    for(let q=0;q<n;q++) dist[q]=occ(q)?0:BIG;
    for(let j=0;j<h;j++) for(let i=0;i<w;i++){ const q=j*w+i; let d=dist[q]; if(!d) continue;
      if(i>0) d=Math.min(d,dist[q-1]+3); if(j>0){ d=Math.min(d,dist[q-w]+3); if(i>0) d=Math.min(d,dist[q-w-1]+4); if(i<w-1) d=Math.min(d,dist[q-w+1]+4); } dist[q]=d; }
    for(let j=h-1;j>=0;j--) for(let i=w-1;i>=0;i--){ const q=j*w+i; let d=dist[q]; if(!d) continue;
      if(i<w-1) d=Math.min(d,dist[q+1]+3); if(j<h-1){ d=Math.min(d,dist[q+w]+3); if(i<w-1) d=Math.min(d,dist[q+w+1]+4); if(i>0) d=Math.min(d,dist[q+w-1]+4); } dist[q]=d; }
    const dc=new Uint8Array(n); for(let q=0;q<n;q++) dc[q]=Math.min(255,Math.floor(dist[q]/3)); return dc; };
  const dc=field(q=>full[q]||colN[q]), dcH=field(q=>full[q]||tall[q]);
  // где есть пол и потолок, и чья это ячейка
  const slabF=new Uint8Array(n), slabC=new Uint8Array(n), own=new Uint8Array(n), flr=sc.flr, rooms=S.rooms, owner=S.owner, inside=S.inside;
  for(let y=0;y<gh;y++) for(let x=0;x<gw;x++){ const j=y*gw+x, q=(y>>1)*w+(x>>1), f=flr[j];
    if(f){ own[q]=f; slabF[q]=1; if(rooms[f-1].type!==12) slabC[q]=1; } else if(wall[j]||inside[j]){ slabF[q]=1; const o=owner[j]; if(!o||rooms[o-1].type!==12) slabC[q]=1; } }
  return {w,h,full,colS,colN,spans,dist:dc,distH:dcH,slabF,slabC,own,low,H};
};

/* всё, что нужно расчёту, в плоских массивах (их можно передать в фоновый поток без копирования) */
W3.bakeInput = function(sc, env){
  const g=sc.geo, oc=sc.occ||(sc.occ=W3.occGrid(sc)), rooms=sc.S.rooms, nr=rooms.length;
  const sp=new Float32Array(g.sp), sr=new Uint8Array(g.sr), pt=new Int32Array(g.patches.length*6);
  const pa=new Float32Array(g.patches.length);
  g.patches.forEach((p,i)=>{ pt.set([p.ax,p.ay,p.nu,p.nv,p.s0,p===sc.LF?1:p===sc.LC?2:0],i*6); pa[i]=p.area||.01; });
  const pr=new Float32Array(sc.portals.length*16); sc.portals.forEach((p,i)=>{ pr.set([p.o[0],p.o[1],p.o[2],p.U[0],p.U[1],p.U[2],p.V[0],p.V[1],p.V[2],p.n[0],p.n[1],p.n[2],p.f,p.room,0,0],i*16); });
  const lamps=env.lamps||[], lp=new Float32Array(lamps.length*12);
  lamps.forEach((l,i)=>{ lp.set([l.p[0],l.p[1],l.p[2],l.c[0],l.c[1],l.c[2],l.d?l.d[0]:0,l.d?l.d[1]:0,l.d?l.d[2]:0,l.d?l.cos||.5:-2,l.room,l.soft||0],i*12); });
  const tr=new Float32Array(sc.trays.length*9); sc.trays.forEach((t,i)=>{ const c=env.cove||[1,.8,.55]; tr.set([t.x0,t.z0,t.x1,t.z1,t.y,t.room,c[0],c[1],c[2]],i*9); });
  // какие комнаты светят друг в друга: своя и соседние через открытый проём
  const link=new Uint8Array(nr*nr); for(let i=0;i<nr;i++) link[i*nr+i]=1;
  sc.S.ops.forEach(o=>{ if(o.b>=0&&o.type!=='tech'){ link[o.a*nr+o.b]=1; link[o.b*nr+o.a]=1; } });
  const alb=new Float32Array(nr*6), out=new Uint8Array(nr);
  rooms.forEach((R,i)=>{ const f=env.floorAlb?env.floorAlb(R):[.45,.36,.28], wl=env.wallAlb?env.wallAlb(R):[.72,.7,.66]; alb.set([f[0],f[1],f[2],wl[0],wl[1],wl[2]],i*6); out[i]=R.out?1:0; });
  return {w:oc.w,h:oc.h,H:oc.H,full:oc.full,colS:oc.colS,colN:oc.colN,spans:oc.spans,dist:oc.dist,distH:oc.distH,slabF:oc.slabF,slabC:oc.slabC,own:oc.own,
    sp,sr,pt,pa,AW:g.AW,AH:g.AH,pr,lp,tr,link,alb,out,nr,fb:sc.fb,
    sun:env.sun,sunCol:env.sunCol,sky:env.sky,ground:env.ground||[.5,.42,.34],rays:env.rays||28,boost:env.boost||1.45};
};

W3.bakeRun = function(I, progress){
  const {w,h,H,full,colS,colN,spans,dist,distH,slabF,slabC,own,sp,sr,pt,AW,AH,pr,lp,tr,link,alb,out,nr}=I, inv=1/CS, ns=sr.length;
  let hx=0,hy=0,hz=0,hk=0,hc=-1;
  /* луч: возвращает расстояние до преграды; -1 ушёл на улицу; -2 преград до tmax нет. hk: 0 стена или мебель, 1 пол, 2 потолок */
  function trace(ox,oy,oz,dx,dy,dz,tmax){
    const hl=Math.sqrt(dx*dx+dz*dz), tY=dy>1e-6?(H-oy)/dy:dy<-1e-6?-oy/dy:1e9, tEnd=tmax<tY?tmax:tY;
    let t=0, free=false, last=-1;
    if(hl>1e-5){ const sk=CS/hl, ax=dx>0?1/dx:dx<0?-1/dx:1e30, az=dz>0?1/dz:dz<0?-1/dz:1e30, dtx=CS*ax, dtz=CS*az, sx=dx>0?1:-1, sz=dz>0?1:-1;
      let ci=Math.floor(ox*inv), cj=Math.floor(oz*inv); if(ci<0||cj<0||ci>=w||cj>=h) return -1;
      let tx=dx>0?((ci+1)*CS-ox)*ax:dx<0?(ox-ci*CS)*ax:1e30, tz=dz>0?((cj+1)*CS-oz)*az:dz<0?(oz-cj*CS)*az:1e30;      // когда луч выйдет из ячейки по x и по z
      while(t<tEnd){ const j=cj*w+ci; let d=dist[j];
        if(d<=2){ const dh=distH[j]; if(dh>2){ const yy=oy+dy*t; if(yy>YH&&yy+dy*(dh*.9-1.5)*sk>YH) d=dh; } }                 // над мебелью: прыгаем по полю высоких преград
        if(d>2){ t+=(d*.9-1.5)*sk; free=true; last=j; const x=ox+dx*t, z=oz+dz*t; ci=Math.floor(x*inv); cj=Math.floor(z*inv); if(ci<0||cj<0||ci>=w||cj>=h) return t<tEnd?-1:-2;
          tx=dx>0?t+((ci+1)*CS-x)*ax:dx<0?t+(x-ci*CS)*ax:1e30; tz=dz>0?t+((cj+1)*CS-z)*az:dz<0?t+(z-cj*CS)*az:1e30; continue; }
        const tn=tx<tz?tx:tz; let hit=full[j]===1;
        if(!hit){ const n=colN[j]; if(n){ const te=tn<tEnd?tn:tEnd, ya=oy+dy*t, yb=oy+dy*te, lo=ya<yb?ya:yb, hi=ya<yb?yb:ya; let q0=colS[j]; for(let q=0;q<n;q++,q0+=2) if(hi>spans[q0]&&lo<spans[q0+1]){ hit=true; break; } } }
        if(hit){ if(free||t>.11){ hx=ox+dx*t; hy=oy+dy*t; hz=oz+dz*t; hk=0; hc=last; return t; } }
        else { free=true; last=j; }
        if(tx<tz){ t=tx; tx+=dtx; ci+=sx; if(ci<0||ci>=w) return t<tEnd?-1:-2; } else { t=tz; tz+=dtz; cj+=sz; if(cj<0||cj>=h) return t<tEnd?-1:-2; } } }
    if(tY<=tmax){ const x=ox+dx*tY, z=oz+dz*tY; if(x<0||z<0) return -1; const ci=(x*inv)|0, cj=(z*inv)|0; if(ci>=w||cj>=h) return -1; const j=cj*w+ci;
      if(dy>0){ if(!slabC[j]) return -1; hk=2; hy=H; } else { if(!slabF[j]) return -1; hk=1; hy=0; } hx=x; hz=z; hc=j; return tY; }
    return -2; }
  const vis=(ox,oy,oz,tx,ty,tz)=>{ const dx=tx-ox, dy=ty-oy, dz=tz-oz, r=Math.sqrt(dx*dx+dy*dy+dz*dz); if(r<1e-4) return true; return trace(ox,oy,oz,dx/r,dy/r,dz/r,r-.03)<0; };

  const Ed=new Float32Array(ns*3), Ei=new Float32Array(ns*3), emb=new Uint8Array(ns), isV=new Uint8Array(ns).fill(1);      // isV: точка вершины мебели, а не ячейка карты света
  for(let p=0, n=pt.length/6; p<n; p++){ const s0=pt[p*6+4], m=pt[p*6+2]*pt[p*6+3]; isV.fill(0,s0,s0+m); }
  const sky=I.sky, sun=I.sun, sc=I.sunCol, np=pr.length/16, nl=lp.length/12, nt=tr.length/9;
  // точка внутри мебели или перемычки: её свет не нужен, значение возьмём у соседей
  for(let i=0;i<ns;i++){ if(!sr[i]||sr[i]===255) continue; const x=sp[i*6]+sp[i*6+3]*.05, y=sp[i*6+1]+sp[i*6+4]*.05, z=sp[i*6+2]+sp[i*6+5]*.05, ci=(x*inv)|0, cj=(z*inv)|0; if(ci<0||cj<0||ci>=w||cj>=h) continue;
    const j=cj*w+ci, n=colN[j]; let s=colS[j]; for(let q=0;q<n;q++,s+=2) if(y>spans[s]+.004&&y<spans[s+1]-.004){ emb[i]=1; break; } }
  let seed=12345; const rnd=()=>{ seed=(seed*1664525+1013904223)|0; return (seed>>>8)/16777216; };

  /* солнечные пятна на полу и стенах светят в комнату отражённым светом: собираем их в небольшое число вторичных источников */
  const vp=[], vm=[]; { const pa=I.pa, map=new Map(), cell=.55, npt0=pt.length/6;
    for(let p=0;p<npt0;p++){ if(pt[p*6+5]===2) continue; const s0=pt[p*6+4], m=pt[p*6+2]*pt[p*6+3], ar=pa[p];
      for(let q=0;q<m;q++){ const i=s0+q; if(!sr[i]||emb[i]) continue; const nx=sp[i*6+3], ny=sp[i*6+4], nz=sp[i*6+5], cs=nx*sun[0]+ny*sun[1]+nz*sun[2]; if(cs<.04) continue;
        const x=sp[i*6], y=sp[i*6+1], z=sp[i*6+2]; if(trace(x,y,z,sun[0],sun[1],sun[2],60)!==-1) continue;
        const ax=Math.abs(nx)>.5?0:Math.abs(ny)>.5?1:2, key=(((x/cell)|0)*73856093)^(((y/cell)|0)*19349663)^(((z/cell)|0)*83492791)^(ax*7+(nx+ny+nz>0?3:0)); let v=map.get(key);
        if(!v){ v={x:0,y:0,z:0,w:0,n:[nx,ny,nz],r:sr[i]-1,fl:ny>.9,m:new Float32Array(24)}; map.set(key,v); } const wt=ar*cs; v.x+=x*wt; v.y+=y*wt; v.z+=z*wt; v.w+=wt;
        for(let e=0;e<8;e++) if(rnd()*v.w<=wt){ v.m[e*3]=x+nx*.05; v.m[e*3+1]=y+ny*.05; v.m[e*3+2]=z+nz*.05; } } }
    map.forEach(v=>{ if(v.w<.004) return; const a=v.fl?v.r*6:v.r*6+3, f=v.w/Math.PI; vp.push(v.x/v.w+v.n[0]*.06,v.y/v.w+v.n[1]*.06,v.z/v.w+v.n[2]*.06,v.n[0],v.n[1],v.n[2],sc[0]*alb[a]*f,sc[1]*alb[a+1]*f,sc[2]*alb[a+2]*f,v.r); vm.push(...v.m); }); }
  const VP=new Float32Array(vp), VM=new Float32Array(vm), nvp=VP.length/10, Ev=new Float32Array(ns*3), VPm=new Float32Array(nvp); for(let v=0;v<nvp;v++) VPm[v]=Math.max(VP[v*10+6],VP[v*10+7],VP[v*10+8]);

  /* проход 1: прямой свет неба из окон, светильников и подсветки потолка */
  const step1=(i)=>{ const r=sr[i]-1, vx=isV[i], x=sp[i*6], y=sp[i*6+1], z=sp[i*6+2], nx=sp[i*6+3], ny=sp[i*6+4], nz=sp[i*6+5]; let er=0, eg=0, eb=0;
    for(let p=0;p<np;p++){ const o=p*16, pm=pr[o+13]; if(!link[r*nr+pm]) continue;
      const pnx=pr[o+9], pny=pr[o+10], pnz=pr[o+11], d0=(x-pr[o])*pnx+(y-pr[o+1])*pny+(z-pr[o+2])*pnz; if(d0<.03) continue;
      const lu=Math.sqrt(pr[o+3]*pr[o+3]+pr[o+4]*pr[o+4]+pr[o+5]*pr[o+5]), lv=Math.sqrt(pr[o+6]*pr[o+6]+pr[o+7]*pr[o+7]+pr[o+8]*pr[o+8]), A=lu*lv;
      const cxp=pr[o]+pr[o+3]*.5+pr[o+6]*.5-x, cyp=pr[o+1]+pr[o+4]*.5+pr[o+7]*.5-y, czp=pr[o+2]+pr[o+5]*.5+pr[o+8]*.5-z, dc2=cxp*cxp+cyp*cyp+czp*czp, mine=pm===r; if(dc2>(mine?144:64)) continue;
      const om=A/dc2, su=!mine?2:vx?(dc2<16&&lu>1.2?3:2):om>1.6?6:om>.5?4:dc2<16&&lu>1.2?3:2, sv=!mine||vx?1:om>1.6?5:om>.5?3:2, cnt=su*sv, f=pr[o+12]*A/cnt; let acc=0;
      for(let a=0;a<su;a++) for(let b=0;b<sv;b++){ const u=(a+rnd())/su, v=(b+rnd())/sv, qx=pr[o]+pr[o+3]*u+pr[o+6]*v, qy=pr[o+1]+pr[o+4]*u+pr[o+7]*v, qz=pr[o+2]+pr[o+5]*u+pr[o+8]*v;
        const wx=qx-x, wy=qy-y, wz=qz-z, r2=wx*wx+wy*wy+wz*wz, rr=Math.sqrt(r2), cs=(nx*wx+ny*wy+nz*wz)/rr; if(cs<=0) continue; const cp=-(pnx*wx+pny*wy+pnz*wz)/rr; if(cp<=0) continue;
        if(trace(x,y,z,wx/rr,wy/rr,wz/rr,rr-.02)>=0) continue;
        acc+=cs*cp/(r2+.06); }
      acc*=f; er+=sky[0]*acc; eg+=sky[1]*acc; eb+=sky[2]*acc; }
    for(let l=0;l<nl;l++){ const o=l*12, lr=lp[o+10]; if(!link[r*nr+lr]) continue; const wx=lp[o]-x, wy=lp[o+1]-y, wz=lp[o+2]-z, r2=wx*wx+wy*wy+wz*wz; if(r2>(lr===r?36:10)) continue;
      const rr=Math.sqrt(r2), cs=(nx*wx+ny*wy+nz*wz)/rr; if(cs<=0) continue; let f=cs/(r2+.08);
      if(lp[o+9]>-1.5){ const cd=-(lp[o+6]*wx+lp[o+7]*wy+lp[o+8]*wz)/rr, c0=lp[o+9]; if(cd<=c0) continue; const q=(cd-c0)/(1-c0); f*=q*q*(3-2*q); }
      if(trace(x,y,z,wx/rr,wy/rr,wz/rr,rr-.06)>=0) continue;
      er+=lp[o+3]*f; eg+=lp[o+4]*f; eb+=lp[o+5]*f; }
    if(ny<-.5) for(let t=0;t<nt;t++){ const o=t*9; if(tr[o+5]!==r||y<tr[o+4]-.05) continue; const a=x-tr[o], b=tr[o+2]-x, c=z-tr[o+1], d=tr[o+3]-z; if(a<0||b<0||c<0||d<0) continue;
      const hh=.03, f=hh/(a*a+hh)+hh/(b*b+hh)+hh/(c*c+hh)+hh/(d*d+hh); er+=tr[o+6]*f; eg+=tr[o+7]*f; eb+=tr[o+8]*f; }
    Ed[i*3]=er; Ed[i*3+1]=eg; Ed[i*3+2]=eb; er=eg=eb=0;
    if(!out[r]) for(let v=0;v<nvp;v++){ const o=v*10; if(!link[r*nr+VP[o+9]]) continue; const wx=VP[o]-x, wy=VP[o+1]-y, wz=VP[o+2]-z, r2=wx*wx+wy*wy+wz*wz; if(r2>49||r2<.0004||VPm[v]<(r2+.2)*.006) continue;
      // рядом с пятном берём несколько его точек: иначе на стене и потолке проступают отдельные светлые облака
      const cnt=vx?1:r2<1.6?5:r2<5?3:r2<12?2:1; let f=0; for(let e=0;e<cnt;e++){ const g=v*24+((rnd()*8)|0)*3, ax=VM[g]-x, ay=VM[g+1]-y, az=VM[g+2]-z, q2=ax*ax+ay*ay+az*az, rr=Math.sqrt(q2)||1e-3, cs=(nx*ax+ny*ay+nz*az)/rr; if(cs<=0) continue; const cv=-(VP[o+3]*ax+VP[o+4]*ay+VP[o+5]*az)/rr; if(cv<=0) continue;
        if(trace(x,y,z,ax/rr,ay/rr,az/rr,rr-.04)<0) f+=cs*cv/(q2+.2); }
      if(f){ f/=cnt; er+=VP[o+6]*f; eg+=VP[o+7]*f; eb+=VP[o+8]*f; } }
    Ev[i*3]=er; Ev[i*3+1]=eg; Ev[i*3+2]=eb; };

  /* проход 2: отражённый свет. Лучи во все стороны от точки; где луч упёрся, берём свет той поверхности */
  const mkDirs=K=>{ const d=new Float32Array(K*3*16); for(let v=0;v<16;v++){ const rot=rnd()*6.2832; for(let q=0;q<K;q++){ const u1=(q+.5)/K, ph=q*2.39996323+rot, rr=Math.sqrt(u1); d[(v*K+q)*3]=rr*Math.cos(ph); d[(v*K+q)*3+1]=rr*Math.sin(ph); d[(v*K+q)*3+2]=Math.sqrt(1-u1); } } return d; };
  const KL=I.rays, KV=I.raysV||14, dirsL=mkDirs(KL), dirsV=mkDirs(KV);
  const avg=new Float32Array(nr*3), cnt=new Float32Array(nr);
  const fS=I.fS, fN=I.fN, cS=I.cS, cN=I.cN, fb=I.fb, f0x=fb[0]>>1, f0z=fb[1]>>1, c0x=fb[0]>>2, c0z=fb[1]>>2, cNv=I.cNv, fNv=I.fNv, gr=I.ground, sunUp=sun[1]>0?sun[1]:0;
  const step2=(i)=>{ const r=sr[i]-1, x=sp[i*6], y=sp[i*6+1], z=sp[i*6+2], nx=sp[i*6+3], ny=sp[i*6+4], nz=sp[i*6+5];
    let tx,ty,tz; if(Math.abs(ny)>.9){ tx=1; ty=0; tz=0; } else { const l=Math.sqrt(nx*nx+nz*nz); tx=-nz/l; ty=0; tz=nx/l; }
    const bx=ny*tz-nz*ty, by=nz*tx-nx*tz, bz=nx*ty-ny*tx, v=((i*2654435761)>>>0)%16, isOut=out[r], K=isV[i]?KV:KL, dirs=isV[i]?dirsV:dirsL; let er=0, eg=0, eb=0;
    for(let q=0;q<K;q++){ const o=(v*K+q)*3, a=dirs[o], b=dirs[o+1], c=dirs[o+2], dx=tx*a+bx*b+nx*c, dy=ty*a+by*b+ny*c, dz=tz*a+bz*b+nz*c;
      const t=trace(x,y,z,dx,dy,dz,14);
      if(t===-1){ if(isOut){ if(dy>0){ er+=sky[0]; eg+=sky[1]; eb+=sky[2]; } else { er+=gr[0]; eg+=gr[1]; eb+=gr[2]; } } continue; }
      let rm=r; if(t>=0&&hc>=0&&own[hc]) rm=own[hc]-1;
      let e0=avg[rm*3], e1=avg[rm*3+1], e2=avg[rm*3+2], a0, a1, a2, sf=0;
      if(t<0){ a0=alb[rm*6+3]; a1=alb[rm*6+4]; a2=alb[rm*6+5]; }
      else if(hk===1){ a0=alb[rm*6]; a1=alb[rm*6+1]; a2=alb[rm*6+2]; const fi=((hz*inv)|0)-f0z, fj=((hx*inv)|0)-f0x; if(fi>=0&&fj>=0&&fi<fNv&&fj<fN){ const s=fS+fi*fN+fj; if(sr[s]&&!emb[s]){ e0=Ed[s*3]; e1=Ed[s*3+1]; e2=Ed[s*3+2]; } } sf=sunUp; }
      else if(hk===2){ a0=a1=a2=.86; const fi=((hz*inv*.5)|0)-c0z, fj=((hx*inv*.5)|0)-c0x; if(fi>=0&&fj>=0&&fi<cNv&&fj<cN){ const s=cS+fi*cN+fj; if(sr[s]){ e0=Ed[s*3]; e1=Ed[s*3+1]; e2=Ed[s*3+2]; } } }
      else { a0=alb[rm*6+3]; a1=alb[rm*6+4]; a2=alb[rm*6+5]; sf=.38; }
      er+=a0*e0; eg+=a1*e1; eb+=a2*e2; }
    const f=I.boost/K; Ei[i*3]=er*f+Ev[i*3]*I.boost; Ei[i*3+1]=eg*f+Ev[i*3+1]*I.boost; Ei[i*3+2]=eb*f+Ev[i*3+2]*I.boost; };

  const live=[]; for(let i=0;i<ns;i++) if(sr[i]&&sr[i]!==255&&!emb[i]) live.push(i);
  const nL=live.length, tick=Math.max(2000,(nL/40)|0);
  for(let q=0;q<nL;q++){ step1(live[q]); if(progress&&q%tick===0) progress(.3*q/nL); }
  for(let q=0;q<nL;q++){ const i=live[q], r=sr[i]-1; avg[r*3]+=Ed[i*3]; avg[r*3+1]+=Ed[i*3+1]; avg[r*3+2]+=Ed[i*3+2]; cnt[r]++; }
  for(let r=0;r<nr;r++) if(cnt[r]){ avg[r*3]/=cnt[r]; avg[r*3+1]/=cnt[r]; avg[r*3+2]/=cnt[r]; }
  for(let q=0;q<nL;q++){ step2(live[q]); if(progress&&q%tick===0) progress(.3+.65*q/nL); }

  /* сборка карты света: в точках без расчёта значение берём у соседей, шум сглаживаем, по краю участка повторяем крайние точки */
  const atlas=new Float32Array(AW*AH*4), E=new Float32Array(ns*3), lum=new Float32Array(nr), lc=new Float32Array(nr);
  const avI=new Float32Array(nr*3), cI=new Float32Array(nr); for(let q=0;q<nL;q++){ const i=live[q], r=sr[i]-1; avI[r*3]+=Ei[i*3]; avI[r*3+1]+=Ei[i*3+1]; avI[r*3+2]+=Ei[i*3+2]; cI[r]++; }
  for(let i=0;i<ns;i++){ if(sr[i]===255){ E[i*3]=sky[0]*1.3; E[i*3+1]=sky[1]*1.3; E[i*3+2]=sky[2]*1.3; continue; }
    if(emb[i]&&isV[i]&&sr[i]){ const r=sr[i]-1, c=cI[r]||1; E[i*3]=avI[r*3]/c*.7; E[i*3+1]=avI[r*3+1]/c*.7; E[i*3+2]=avI[r*3+2]/c*.7; continue; }
    E[i*3]=Ed[i*3]+Ei[i*3]; E[i*3+1]=Ed[i*3+1]+Ei[i*3+1]; E[i*3+2]=Ed[i*3+2]+Ei[i*3+2]; }
  const npt=pt.length/6;
  const blur=(buf,okm,nu,nv,times)=>{ for(let t=0;t<times;t++){ const nb=new Float32Array(buf.length);
      for(let i=0;i<nv;i++) for(let j=0;j<nu;j++){ const q=i*nu+j; let a=0,b=0,c=0,n=0;
        for(let di=-1;di<=1;di++) for(let dj=-1;dj<=1;dj++){ const ii=i+di, jj=j+dj; if(ii<0||jj<0||ii>=nv||jj>=nu) continue; const g=ii*nu+jj; if(!okm[g]) continue; const wt=(di?1:2)*(dj?1:2); a+=buf[g*3]*wt; b+=buf[g*3+1]*wt; c+=buf[g*3+2]*wt; n+=wt; }
        if(n){ nb[q*3]=a/n; nb[q*3+1]=b/n; nb[q*3+2]=c/n; } }
      buf=nb; } return buf; };
  for(let p=0;p<npt;p++){ const ax=pt[p*6], ay=pt[p*6+1], nu=pt[p*6+2], nv=pt[p*6+3], s0=pt[p*6+4], kind=pt[p*6+5], m=nu*nv;
    let bd=new Float32Array(m*3), bi=new Float32Array(m*3), okm=new Uint8Array(m), any=0, rm=-1;
    for(let q=0;q<m;q++){ const s=s0+q; if(sr[s]&&rm<0) rm=sr[s]-1; if(sr[s]&&!emb[s]){ okm[q]=1; any++; for(let c=0;c<3;c++){ bd[q*3+c]=Ed[s*3+c]; bi[q*3+c]=Ei[s*3+c]; } } }
    if(!any&&rm>=0){ for(let q=0;q<m;q++){ okm[q]=1; for(let c=0;c<3;c++) bi[q*3+c]=avg[rm*3+c]*.5; } }
    for(let pass=0;pass<4&&any;pass++){ let ch=false; const nd=bd.slice(), ni=bi.slice(), no=okm.slice();
      for(let i=0;i<nv;i++) for(let j=0;j<nu;j++){ const q=i*nu+j; if(okm[q]) continue; let n=0; const acc=[0,0,0,0,0,0];
        for(let di=-1;di<=1;di++) for(let dj=-1;dj<=1;dj++){ const ii=i+di, jj=j+dj; if(ii<0||jj<0||ii>=nv||jj>=nu) continue; const g=ii*nu+jj; if(okm[g]){ for(let c=0;c<3;c++){ acc[c]+=bd[g*3+c]; acc[3+c]+=bi[g*3+c]; } n++; } }
        if(n){ for(let c=0;c<3;c++){ nd[q*3+c]=acc[c]/n; ni[q*3+c]=acc[3+c]/n; } no[q]=1; ch=true; } }
      bd=nd; bi=ni; okm=no; if(!ch) break; }
    // места вплотную за открытой дверью или шкафом, куда соседи не дотянулись: слабый рассеянный свет комнаты, а не чернота
    if(any&&rm>=0){ const c0=cI[rm]||1; for(let q=0;q<m;q++){ for(let c=0;c<3;c++){ const lo=avI[rm*3+c]/c0; if(!okm[q]) bi[q*3+c]=lo*.42; else if(bi[q*3+c]<lo*.16) bi[q*3+c]=lo*.16; } okm[q]=1; } }
    bd=blur(bd,okm,nu,nv,kind===1?2:1); bi=blur(bi,okm,nu,nv,kind===1?6:4);
    for(let i=-1;i<=nv;i++) for(let j=-1;j<=nu;j++){ const ii=i<0?0:i>=nv?nv-1:i, jj=j<0?0:j>=nu?nu-1:j, q=ii*nu+jj, o=((ay+i)*AW+ax+j)*4; if(o<0||o>=atlas.length) continue;
      atlas[o]=bd[q*3]+bi[q*3]; atlas[o+1]=bd[q*3+1]+bi[q*3+1]; atlas[o+2]=bd[q*3+2]+bi[q*3+2]; atlas[o+3]=1; } }
  // средняя яркость комнаты на уровне глаз: по ней показ выбирает выдержку
  for(let q=0;q<nL;q++){ const i=live[q], r=sr[i]-1, y=sp[i*6+1]; if(y<.6||y>2.2) continue; lum[r]+=.2126*E[i*3]+.7152*E[i*3+1]+.0722*E[i*3+2]; lc[r]++; }
  for(let r=0;r<nr;r++) lum[r]=lc[r]?lum[r]/lc[r]:0;
  if(progress) progress(1);
  return {atlas,E,lum,AW,AH,stat:{live:nL,vpl:nvp}};
};
// дополнительные поля для поиска света пола и потолка по ячейке
W3.bakePrep = function(sc, env){ const I=W3.bakeInput(sc,env); I.fS=sc.LF.s0; I.fN=sc.LF.nu; I.fNv=sc.LF.nv; I.cS=sc.LC.s0; I.cN=sc.LC.nu; I.cNv=sc.LC.nv; return I; };

/* в фоновом потоке: получили данные, посчитали, вернули */
if(typeof document==='undefined'&&typeof postMessage==='function'&&typeof importScripts==='function'){
  root.onmessage=function(ev){ const I=ev.data; let last=0;
    const R=W3.bakeRun(I,p=>{ const t=Date.now(); if(t-last>120||p>=1){ last=t; postMessage({p}); } });
    postMessage({done:true,atlas:R.atlas,E:R.E,lum:R.lum,AW:R.AW,AH:R.AH},[R.atlas.buffer,R.E.buffer,R.lum.buffer]); };
}
})(typeof self!=='undefined'?self:globalThis);
