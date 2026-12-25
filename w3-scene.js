/* 3D-прогулка по квартире, часть 1: сцена.
   Из чертежа квартиры (plans.js: стены W, линии L, комнаты R, контур o, вход e) собирает описание квартиры в пространстве:
   комнаты, стены, проёмы дверей и окон, а дальше мебель и готовые сетки для показа.
   Файл не зависит от браузера: проверки запускают его в node. 1 м = 40 единиц чертежа, высота потолка 3,6 м. */
(function(root){
'use strict';
const W3 = root.W3 = root.W3 || {};
const U = 40;
W3.U = U;

/* ---------- разбор пути SVG: команды M, L, H, V, Z в обоих регистрах ---------- */
function parsePath(d){
  const out=[], tok=d.match(/[MmLlHhVvZz]|-?\d*\.?\d+/g)||[];
  let cur=null, x=0, y=0, sx=0, sy=0, cmd='', i=0;
  const num=()=>parseFloat(tok[i++]);
  const add=()=>{ if(!cur){ cur={pts:[[sx,sy]],closed:false}; out.push(cur); } cur.pts.push([x,y]); };
  while(i<tok.length){
    if(/[A-Za-z]/.test(tok[i])){ cmd=tok[i++]; if(cmd==='Z'||cmd==='z'){ if(cur) cur.closed=true; x=sx; y=sy; cur=null; continue; } }
    switch(cmd){
      case 'M': x=num(); y=num(); sx=x; sy=y; cur={pts:[[x,y]],closed:false}; out.push(cur); cmd='L'; break;
      case 'm': x+=num(); y+=num(); sx=x; sy=y; cur={pts:[[x,y]],closed:false}; out.push(cur); cmd='l'; break;
      case 'L': x=num(); y=num(); add(); break;
      case 'l': x+=num(); y+=num(); add(); break;
      case 'H': x=num(); add(); break;
      case 'h': x+=num(); add(); break;
      case 'V': y=num(); add(); break;
      case 'v': y+=num(); add(); break;
      default: i++;
    }
  }
  // замкнутый путь часто повторяет первую точку последней: убираем повтор
  out.forEach(s=>{ const p=s.pts, n=p.length; if(n>1&&p[0][0]===p[n-1][0]&&p[0][1]===p[n-1][1]){ p.pop(); s.closed=true; } });
  return out;
}
W3.parsePath = parsePath;

/* заливка пути в маску по правилу nonzero; ячейка 1×1 единица, проверяется её середина */
function fillPath(mask, G, subs, val){
  const {gw,gh,gx0,gy0}=G, edges=[];
  for(const s of subs){ const p=s.pts, n=p.length; if(n<3) continue;
    for(let i=0;i<n;i++){ const a=p[i], b=p[(i+1)%n]; if(a[1]===b[1]) continue;
      edges.push(a[1]<b[1]?[a[0],a[1],b[0],b[1],1]:[b[0],b[1],a[0],a[1],-1]); } }
  const xs=[];
  for(let gy=0; gy<gh; gy++){ const y=gy0+gy+.5; xs.length=0;
    for(const e of edges) if(y>=e[1]&&y<e[3]) xs.push([e[0]+(e[2]-e[0])*(y-e[1])/(e[3]-e[1]), e[4]]);
    if(xs.length<2) continue; xs.sort((a,b)=>a[0]-b[0]);
    let w=0;
    for(let k=0;k<xs.length-1;k++){ w+=xs[k][1]; if(!w) continue;
      let a=Math.ceil(xs[k][0]-gx0-.5), b=Math.ceil(xs[k+1][0]-gx0-.5); if(a<0) a=0; if(b>gw) b=gw;
      for(let gx=a; gx<b; gx++) mask[gy*gw+gx]=val; }
  }
}

/* ---------- разбор чертежа ----------
   Виды комнат (как в app.js, RN): 0 общая, 1 общая с кухней, 2 кухня-столовая, 3 спальня, 4 мастер-спальня, 5 детская, 6 холл,
   7 санузел, 8 гардероб, 9 прачечная, 10 помещение кондиционера, 11 балкон, 12 терраса.
   Проём ищем от каждой стороны комнаты наружу: если до соседней комнаты или до улицы нет стены, это проём.
   Виды проёмов: door дверь между комнатами, open граница без стены, bal остеклённый выход на балкон или террасу,
   tech дверь в помещение кондиционера (закрыта), win окно, entry входная дверь, rail открытый край балкона. */
const OUTDOOR = t => t===11||t===12;
W3.analyze = function(P, X, mx, my){
  const [bx0,by0,bx1,by1]=X.b, M=48;
  const tx=x=>mx?bx0+bx1-x:x, ty=y=>my?by0+by1-y:y;
  const tr=subs=>subs.map(s=>({closed:s.closed, pts:s.pts.map(p=>[tx(p[0]),ty(p[1])])}));
  const G={gx0:bx0-M, gy0:by0-M, gw:bx1-bx0+2*M, gh:by1-by0+2*M};
  const {gx0,gy0,gw,gh}=G, N=gw*gh;
  const wall=new Uint8Array(N), room=new Uint8Array(N), inside=new Uint8Array(N);
  const Wp=tr(parsePath(X.W)), Op=tr(parsePath(X.o)), Lp=tr(parsePath(X.L));
  fillPath(inside,G,Op,1);
  const rooms=X.R.map((r,i)=>{ const subs=tr(parsePath(r[2])); fillPath(room,G,subs,i+1);
    return {i, type:r[0], area:r[1], poly:subs[0].pts, lx:tx(r[3]), ly:ty(r[4])}; });
  fillPath(wall,G,Wp,1);
  for(let i=0;i<N;i++) if(wall[i]) room[i]=0;
  const ci=(x,y)=>(y-gy0)*gw+(x-gx0), ok=(x,y)=>x>=gx0&&y>=gy0&&x<gx0+gw&&y<gy0+gh;

  /* проёмы: идём от стороны комнаты наружу, пока не встретим стену, другую комнату или улицу */
  const T=44, raw=[];
  rooms.forEach(R=>{ const p=R.poly, n=p.length, id=R.i+1;
    for(let e=0;e<n;e++){ const a=p[e], b=p[(e+1)%n], hor=a[1]===b[1], ver=a[0]===b[0]; if(hor===ver) continue;
      const lo=Math.min(hor?a[0]:a[1],hor?b[0]:b[1]), hi=Math.max(hor?a[0]:a[1],hor?b[0]:b[1]), c=hor?a[1]:a[0];
      let run=null; const flush=()=>{ if(run){ raw.push(run); run=null; } };
      for(let t=lo;t<hi;t++){
        const inP=hor?(ok(t,c)&&room[ci(t,c)]===id):(ok(c,t)&&room[ci(c,t)]===id), inM=hor?(ok(t,c-1)&&room[ci(t,c-1)]===id):(ok(c-1,t)&&room[ci(c-1,t)]===id);
        if(inP===inM){ flush(); continue; }
        const nrm=inP?-1:1; let kind=0, tgt=-1, depth=0;
        for(let k=0;k<T;k++){ const q=c+(nrm>0?k:-1-k), x=hor?t:q, y=hor?q:t;
          if(!ok(x,y)){ kind=2; depth=k; break; }
          const j=ci(x,y);
          if(wall[j]) break;
          const rm=room[j];
          if(rm===id) break;
          if(rm){ kind=1; tgt=rm-1; depth=k; break; }
          if(!inside[j]){ kind=2; depth=k; break; }
        }
        if(!kind){ flush(); continue; }
        if(run&&run.kind===kind&&run.tgt===tgt&&run.nrm===nrm&&Math.abs(run.depth-depth)<=4){ run.t1=t+1; run.depth=depth; if(depth>run.dmax) run.dmax=depth; }
        else { flush(); run={a:R.i, kind, tgt, hor, c, nrm, t0:t, t1:t+1, depth, dmax:depth}; }
      }
      flush();
    }
  });
  const ops=[];
  const en=X.e?[tx(X.e[0]),ty(X.e[1])]:null;
  raw.forEach(o=>{ const w=o.t1-o.t0, A=rooms[o.a];
    if(o.kind===1){ const B=rooms[o.tgt];
      if(o.dmax===0){ if(w<6) return; o.type='open'; }
      else { if(w<18) return;
        o.type=(A.type===10||B.type===10)?'tech':(OUTDOOR(A.type)||OUTDOOR(B.type))?'bal':'door'; }
      // один проём виден с обеих сторон: оставляем тот, что найден из комнаты с меньшим номером
      const twin=ops.find(q=>q.kind===1&&q.a===o.tgt&&q.tgt===o.a&&q.hor===o.hor&&Math.min(q.t1,o.t1)-Math.max(q.t0,o.t0)>Math.min(w,q.t1-q.t0)*.5&&Math.abs((q.c+q.nrm*q.dmax)-o.c)<=6);
      if(twin){ twin.t0=Math.min(twin.t0,o.t0); twin.t1=Math.max(twin.t1,o.t1); return; }
      o.b=o.tgt; ops.push(o);
    } else {
      if(OUTDOOR(A.type)){ if(w<10) return; o.type='rail'; o.b=-1; ops.push(o); return; }
      if(w<16) return;
      const m=(o.t0+o.t1)/2, px=o.hor?m:o.c, py=o.hor?o.c:m;
      o.b=-1;
      o.type=en&&Math.hypot(px-en[0],py-en[1])<Math.max(34,w*.75)?'entry':'win';
      ops.push(o);
    }
  });
  // комнаты одного вида открытые друг в друга: чертёж делит большую комнату на части, для прогулки это одно помещение
  return {P,X,mx,my,G,wall,room,inside,rooms,ops,lines:Lp,walls:Wp,outline:Op,entry:en,entryDir:X.e?dirOf(X.e[2],mx,my):null,tx,ty};
};
// сторона, куда входят (0 вверх, 1 вправо, 2 вниз, 3 влево), после отражения чертежа
function dirOf(c,mx,my){ let v=[[0,-1],[1,0],[0,1],[-1,0]][c]; return [mx?-v[0]:v[0], my?-v[1]:v[1]]; }

/* у двери на чертеже нарисовано полотно и дуга: по ним находим, с какого края петли и в какую комнату дверь открывается */
W3.swings = function(S){
  const pts=[]; S.lines.forEach(s=>s.pts.forEach(p=>pts.push(p)));
  S.ops.forEach(o=>{ if(o.type!=='door'&&o.type!=='tech'&&o.type!=='bal'&&o.type!=='entry') return;
    const w=o.t1-o.t0, d=o.dmax, fa=o.c, fb=o.c+o.nrm*d;          // грани проёма: со стороны комнаты a и с другой стороны
    const lo=Math.min(fa,fb), hi=Math.max(fa,fb);
    // точки линий рядом с проёмом, по сторонам от стены: s<0 в комнате a, s>0 по другую сторону
    const near=[]; for(const p of pts){ const al=o.hor?p[0]:p[1], pe=o.hor?p[1]:p[0];
      if(al<o.t0-w*1.25||al>o.t1+w*1.25) continue;
      const dist=pe<lo?lo-pe:pe>hi?pe-hi:0; if(dist>w*1.25) continue;
      const side=pe<lo?(fa===lo?-1:1):pe>hi?(fa===hi?-1:1):0;
      near.push({al,pe,dist,side}); }
    let best=null;
    for(const side of [-1,1]) for(const end of [0,1]){ const hx=end?o.t1:o.t0, hy=side<0?fa:fb; let sc=0;
      for(const q of near){ if(q.side!==side||q.dist<w*.12) continue; const r=Math.hypot(q.al-hx,q.pe-hy); if(Math.abs(r-w)<w*.2) sc++; }
      if(!best||sc>best.sc) best={side,end,sc}; }
    o.swing=best&&best.sc>=2?{side:best.side,end:best.end,sc:best.sc}:null;
  });
};

/* ---------- подготовка: достраиваем то, чего нет в разборе по сторонам комнат ---------- */
const HC = 3.6;                       // высота потолка, м: как в буклете застройщика и на странице квартиры
// высоты проёмов, м: [низ, верх]
const OPEN_H = {door:[0,2.4], pass:[0,2.4], portal:[0,3.05], open:[0,3.05], bal:[0,3.05], tech:[0,2.4], entry:[0,2.4], win:[.45,3.1], cwin:[.12,3.15]};
W3.HC = HC; W3.OPEN_H = OPEN_H;

W3.prepare = function(S){
  const {G,wall,room,inside,rooms,ops}=S, {gx0,gy0,gw,gh}=G, N=gw*gh;
  const ci=(x,y)=>(y-gy0)*gw+(x-gx0), ok=(x,y)=>x>=gx0&&y>=gy0&&x<gx0+gw&&y<gy0+gh;
  const cellAt=(x,y)=>{ const X=Math.floor(x), Y=Math.floor(y); return ok(X,Y)?ci(X,Y):-1; };

  /* окна на наклонных сторонах: у угловых квартир наружная сторона общей комнаты скруглена и остеклена целиком */
  rooms.forEach(R=>{ const p=R.poly, n=p.length, id=R.i+1;
    for(let e=0;e<n;e++){ const a=p[e], b=p[(e+1)%n]; if(a[0]===b[0]||a[1]===b[1]) continue;
      const len=Math.hypot(b[0]-a[0],b[1]-a[1]), dx=(b[0]-a[0])/len, dy=(b[1]-a[1])/len; let nx=-dy, ny=dx;
      const mxp=(a[0]+b[0])/2, myp=(a[1]+b[1])/2, j1=cellAt(mxp+nx*1.6,myp+ny*1.6), j2=cellAt(mxp-nx*1.6,myp-ny*1.6);
      const in1=j1>=0&&room[j1]===id, in2=j2>=0&&room[j2]===id; if(in1===in2) continue;
      if(in1){ nx=-nx; ny=-ny; }                                   // (nx,ny) смотрит из комнаты наружу
      let out=0, tot=0, dsum=0;
      for(let s=.5;s<len;s+=1){ tot++; for(let k=.6;k<44;k+=1){ const j=cellAt(a[0]+dx*s+nx*k, a[1]+dy*s+ny*k);
          if(j<0){ out++; dsum+=k; break; } if(wall[j]) break; if(room[j]===id) continue; if(room[j]) break; if(!inside[j]){ out++; dsum+=k; break; } } }
      if(tot&&out/tot>.7) ops.push({a:R.i, b:-1, type:'cwin', diag:true, p0:a, p1:b, nx, ny, depth:Math.max(2,Math.round(dsum/out)), len});
    }
  });

  /* виды проёмов для постройки */
  ops.forEach(o=>{ if(o.diag) return; const w=o.t1-o.t0; o.w=w; o.depth=Math.max(o.dmax,o.type==='open'?0:1);
    if(o.type==='door'&&w>50) o.type='portal';
    if(o.type==='portal'||o.type==='open') o.swing=null; });

  /* выход на балкон: остекление во всю ширину проёма, дверь там, где на чертеже нарисована её дуга */
  const pts=[]; S.lines.forEach(s=>s.pts.forEach(p=>pts.push(p)));
  ops.forEach(o=>{ if(o.type!=='bal') return; const lo=Math.min(o.c,o.c+o.nrm*o.depth), hi=Math.max(o.c,o.c+o.nrm*o.depth); let sum=0, cnt=0, side=0;
    for(const p of pts){ const al=o.hor?p[0]:p[1], pe=o.hor?p[1]:p[0]; if(al<o.t0-4||al>o.t1+4) continue; const d=pe<lo?lo-pe:pe>hi?pe-hi:0; if(d<7||d>44) continue; sum+=al; cnt++; side+=pe<lo?-1:1; }
    const dw=Math.min(36,o.w-8), mid=cnt>3?sum/cnt:(o.t0+o.t1)/2, d0=Math.round(Math.max(o.t0+4,Math.min(o.t1-4-dw,mid-dw/2)));
    o.door=[d0,d0+dw]; });

  /* комната без двери на чертеже: открываем проход в соседнюю комнату через тонкую перегородку (так нарисованы кухни на этажах с балконами в блоках «В» и «З») */
  const reach=()=>{ const adj=rooms.map(()=>[]); ops.forEach(o=>{ if(o.b>=0&&o.type!=='tech'){ adj[o.a].push(o.b); adj[o.b].push(o.a); } });
    const ent=ops.find(o=>o.type==='entry'), seen=new Set(), st=ent?[ent.a]:[rooms.findIndex(r=>r.type===6)]; while(st.length){ const r=st.pop(); if(r<0||seen.has(r)) continue; seen.add(r); adj[r].forEach(q=>st.push(q)); } return seen; };
  for(let guard=0;guard<6;guard++){ const seen=reach(), lost=rooms.filter(r=>r.type!==10&&!seen.has(r.i)); if(!lost.length) break;
    let best=null;
    lost.forEach(R=>{ const p=R.poly, n=p.length, id=R.i+1;
      for(let e=0;e<n;e++){ const a=p[e], b=p[(e+1)%n], hor=a[1]===b[1], ver=a[0]===b[0]; if(hor===ver) continue;
        const lo=Math.min(hor?a[0]:a[1],hor?b[0]:b[1]), hi=Math.max(hor?a[0]:a[1],hor?b[0]:b[1]), c=hor?a[1]:a[0];
        let run=null; const fl=()=>{ if(run&&(!best||run.t1-run.t0>best.t1-best.t0)) best=run; run=null; };
        for(let t=lo;t<hi;t++){ const inP=hor?room[ci(t,c)]===id:room[ci(c,t)]===id, nrm=inP?-1:1; let tgt=-1, depth=0;
          for(let k=0;k<12;k++){ const q=c+(nrm>0?k:-1-k), x=hor?t:q, y=hor?q:t; if(!ok(x,y)) break; const j=ci(x,y), rm=room[j];
            if(rm===id) break; if(rm){ if(seen.has(rm-1)&&rooms[rm-1].type!==10){ tgt=rm-1; depth=k; } break; } }
          if(tgt<0||depth<1){ fl(); continue; }
          if(run&&run.b===tgt&&run.nrm===nrm&&run.depth===depth) run.t1=t+1; else { fl(); run={a:R.i,b:tgt,kind:1,tgt,hor,c,nrm,t0:t,t1:t+1,depth,dmax:depth,type:'portal',made:true}; } }
        fl(); } });
    if(!best) break;
    // проход шириной до 2,4 м посередине общей стены
    const w=best.t1-best.t0, pw=Math.min(96,Math.max(36,Math.round(w*.62))), m=Math.round((best.t0+best.t1)/2); best.t0=m-(pw>>1); best.t1=best.t0+pw; best.w=pw;
    for(let t=best.t0;t<best.t1;t++) for(let k=0;k<best.depth;k++){ const q=best.c+(best.nrm>0?k:-1-k); wall[best.hor?ci(t,q):ci(q,t)]=0; }
    ops.push(best);
  }

  /* помещение кондиционера закрыто дверью, внутрь не заходят: делаем его глухим объёмом; узкая дверь в стене террасы целиком дверь;
     широкий проём без дуги на чертеже (гардероб) остаётся открытым проходом */
  for(let i=0;i<N;i++){ const r=room[i]; if(r&&rooms[r-1].type===10){ room[i]=0; wall[i]=1; } }
  for(let k=ops.length-1;k>=0;k--){ const o=ops[k]; if(o.type==='win'&&rooms[o.a].type===10) ops.splice(k,1); }
  ops.forEach(o=>{ if(o.type==='tech'&&rooms[o.a].type===10){ const b=o.b; o.c=o.c+o.nrm*o.depth; o.nrm=-o.nrm; o.b=o.a; o.a=b; if(o.swing) o.swing.side=-o.swing.side; }
    if(o.type==='bal'&&o.w<=44) o.door=[o.t0+1,o.t1-1];
    if(o.type==='door'&&!o.swing) o.type='pass'; });
  /* толщина стены у окна: комната на чертеже доходит до наружной грани, подоконник и перемычку строим на эту толщину */
  ops.forEach(o=>{ if(o.type!=='win') return; let th=0;
    for(const t of [o.t0-1,o.t1]){ let k=0; for(;k<30;k++){ const q=o.c+o.depth*o.nrm-(o.nrm>0?k+1:-k), x=o.hor?t:q, y=o.hor?q:t; if(!ok(x,y)||!wall[ci(x,y)]) break; } if(k>th) th=k; }
    o.th=Math.max(6,Math.min(26,th||12)); });
  /* ячейки проёмов: по ним кладём пол порога и отличаем проём от шахты */
  const opcell=new Uint16Array(N);
  ops.forEach((o,i)=>{ if(o.diag||o.type==='rail') return; const d=Math.max(1,o.depth);
    for(let t=o.t0;t<o.t1;t++) for(let k=0;k<d;k++){ const q=o.c+(o.nrm>0?k:-1-k), x=o.hor?t:q, y=o.hor?q:t; if(ok(x,y)&&!room[ci(x,y)]&&!wall[ci(x,y)]) opcell[ci(x,y)]=i+1; } });
  S.opcell=opcell;

  /* места внутри контура, которые на чертеже не отнесены ни к комнате, ни к стене:
     щель до трёх клеток между стеной и комнатой (линия балкона не доходит до стены) — тоже стена, иначе сквозь неё видно улицу;
     щель внутри одной комнаты (след нарисованной створки на террасе) — пол этой комнаты;
     шахта, у которой со стороны комнаты стена не нарисована, получает тонкую стенку. Открытый край балкона и дуговое остекление не трогаем */
  { const gap=j=>inside[j]&&!room[j]&&!wall[j]&&!opcell[j], rm=j=>room[j]||opcell[j], toW=[], toR=[], st={wall:0,floor:0,shaft:0};
    for(let y=1;y<gh-1;y++) for(let x=1;x<gw-1;x++){ const j=y*gw+x; if(!gap(j)) continue;
      for(const d of [1,gw]){ let a=j-d, b=j+d, n=1; while(n<=3&&a>0&&gap(a)){ a-=d; n++; } while(n<=3&&b<N&&gap(b)){ b+=d; n++; } if(n>3||a<0||b>=N) continue;
        if((wall[a]&&rm(b))||(wall[b]&&rm(a))){ toW.push(j); break; } if(room[a]&&room[a]===room[b]){ toR.push(j,room[a]); break; } } }
    toW.forEach(j=>{ wall[j]=1; }); for(let i=0;i<toR.length;i+=2) if(!wall[toR[i]]) room[toR[i]]=toR[i+1];
    const arc=(x,y)=>ops.some(o=>{ if(!o.diag) return false; const px=x+.5+gx0-o.p0[0], py=y+.5+gy0-o.p0[1], ex=(o.p1[0]-o.p0[0])/o.len, ey=(o.p1[1]-o.p0[1])/o.len, u=px*ex+py*ey, v=px*o.nx+py*o.ny; return u>-8&&u<o.len+8&&v>-4&&v<30; });
    let near=new Set(); for(let step=0;step<2;step++){ const add=[];
      for(let y=1;y<gh-1;y++) for(let x=1;x<gw-1;x++){ const j=y*gw+x; if(!gap(j)) continue;
        for(const d of [1,-1,gw,-gw]){ const q=j+d; if(step?near.has(q):(room[q]&&!OUTDOOR(rooms[room[q]-1].type)&&rooms[room[q]-1].type!==10)){ if(!arc(x,y)) add.push(j); break; } } }
      add.forEach(j=>{ wall[j]=1; }); near=new Set(add); st.shaft+=add.length; }
    st.wall=toW.length; st.floor=toR.length/2; S.gaps=st; }

  /* у какой комнаты пол под стенами и в проёмах: от комнат растём наружу, пока не встретимся */
  const owner=new Uint8Array(N); let front=[];
  for(let i=0;i<N;i++) if(room[i]){ owner[i]=room[i]; front.push(i); }
  for(let step=0; step<40&&front.length; step++){ const next=[];
    for(const i of front){ const x=i%gw, y=(i-x)/gw, o=owner[i];
      if(x>0&&!owner[i-1]){ owner[i-1]=o; next.push(i-1); } if(x<gw-1&&!owner[i+1]){ owner[i+1]=o; next.push(i+1); }
      if(y>0&&!owner[i-gw]){ owner[i-gw]=o; next.push(i-gw); } if(y<gh-1&&!owner[i+gw]){ owner[i+gw]=o; next.push(i+gw); } }
    front=next; }
  S.owner=owner;

  /* сведения о комнатах: рамка, стороны со свободными от проёмов участками */
  rooms.forEach(R=>{ let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9; R.poly.forEach(p=>{ if(p[0]<x0)x0=p[0]; if(p[0]>x1)x1=p[0]; if(p[1]<y0)y0=p[1]; if(p[1]>y1)y1=p[1]; });
    R.bb=[x0,y0,x1,y1]; R.skip=R.type===10; R.out=OUTDOOR(R.type); R.ops=ops.filter(o=>o.a===R.i||o.b===R.i); });
  S.HC=HC;
  return S;
};

/* ---------- сетки для показа и точки, в которых считается свет ----------
   Грань стены, пола или потолка получает участок общей карты света (свет запекается один раз при открытии квартиры);
   мелкие детали и мебель получают свет в вершинах. */
const TS=0.1;                         // шаг карты света на стенах, м
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], mul=(a,f)=>[a[0]*f,a[1]*f,a[2]*f], neg=a=>[-a[0],-a[1],-a[2]];
function Geo(){ this.parts=new Map(); this.sp=[]; this.sr=[]; this.patches=[]; this.occ=[]; this.dd=new Map(); this.nul=-1; }
Geo.prototype.part=function(mat){ let p=this.parts.get(mat); if(!p){ p={mat,pos:[],nrm:[],uv:[],lm:[],pid:[],sid:[],idx:[],n:0}; this.parts.set(mat,p); } return p; };
// точка для расчёта света; room: номер комнаты, -1 точка не нужна, -2 фасад (свет улицы без расчёта)
Geo.prototype.sample=function(x,y,z,n,room){ this.sp.push(x,y,z,n[0],n[1],n[2]); this.sr.push(room===-2?255:room+1); return this.sr.length-1; };
/* точка света для вершины. Вершины, которые лежат рядом (в одной клетке 10 см) и смотрят в одну сторону, берут общую точку:
   у скруглённых подушек и тонких ножек сотни вершин, а свет на них меняется плавно. Вещам без расчёта света хватает одной общей пустой точки. */
Geo.prototype.vsample=function(x,y,z,n,room){
  if(room==null||room===-1){ if(this.nul<0||this.nul>=this.sr.length) this.nul=this.sample(0,0,0,n,-1); return this.nul; }
  if(room<0) return this.sample(x,y,z,n,room);
  const kx=Math.round(x*10)+40, ky=Math.round(y*10)+4, kz=Math.round(z*10)+40, b=(n[0]>.4?2:n[0]<-.4?0:1)+3*(n[1]>.4?2:n[1]<-.4?0:1)+9*(n[2]>.4?2:n[2]<-.4?0:1);
  const key=((((kx*1024+kz)*64+ky)*32+b)*64)+room; let i=this.dd.get(key);
  if(i==null||i>=this.sr.length){ i=this.sample(x,y,z,n,room); this.dd.set(key,i); } return i; };
Geo.prototype.patch=function(o,U,V,n,room,ts){ const lu=Math.hypot(U[0],U[1],U[2]), lv=Math.hypot(V[0],V[1],V[2]);
  const nu=Math.max(1,Math.round(lu/ts)), nv=Math.max(1,Math.round(lv/ts)), s0=this.sr.length;
  for(let i=0;i<nv;i++) for(let j=0;j<nu;j++){ const a=(j+.5)/nu, b=(i+.5)/nv;
    this.sample(o[0]+U[0]*a+V[0]*b+n[0]*.012, o[1]+U[1]*a+V[1]*b+n[1]*.012, o[2]+U[2]*a+V[2]*b+n[2]*.012, n, room); }
  const p={id:this.patches.length,nu,nv,s0,ax:0,ay:0,area:lu/nu*lv/nv}; this.patches.push(p); return p; };
/* прямоугольник: угол o, стороны U и V, нормаль n (куда смотрит лицо), t=[u0,v0,u1,v1] координаты рисунка материала.
   L: число ≥ 0 — номер комнаты, грань получает свой участок карты света; {p,fn} — общий участок (пол, потолок);
   иначе свет считается в вершинах, room — комната, чьи светильники учитывать. */
Geo.prototype.rect=function(mat,o,U,V,n,t,L,room){
  const p=this.part(mat), tt=t||[0,0,1,1];
  const cx=U[1]*V[2]-U[2]*V[1], cy=U[2]*V[0]-U[0]*V[2], cz=U[0]*V[1]-U[1]*V[0], flip=cx*n[0]+cy*n[1]+cz*n[2]<0;
  let pt=null, own=false;
  if(typeof L==='number'&&L>=0){ pt=this.patch(o,U,V,n,L,TS); own=true; } else if(L&&L.p) pt=L.p;
  // грани со светом в вершинах делим на части не длиннее 0,8 м: свет ложится плавнее
  const lu=Math.hypot(U[0],U[1],U[2]), lv=Math.hypot(V[0],V[1],V[2]), nu=pt?1:Math.max(1,Math.ceil(lu/.8)), nv=pt?1:Math.max(1,Math.ceil(lv/.8)), b=p.n;
  for(let i=0;i<=nv;i++) for(let j=0;j<=nu;j++){ const a=j/nu, c=i/nv, x=o[0]+U[0]*a+V[0]*c, y=o[1]+U[1]*a+V[1]*c, z=o[2]+U[2]*a+V[2]*c;
    p.pos.push(x,y,z); p.nrm.push(n[0],n[1],n[2]); p.uv.push(tt[0]+(tt[2]-tt[0])*a, tt[1]+(tt[3]-tt[1])*c);
    if(pt){ if(own) p.lm.push(a*pt.nu,c*pt.nv); else { const q=L.fn(x,y,z); p.lm.push(q[0],q[1]); } p.pid.push(pt.id); p.sid.push(-1); }
    else { const ia=(.5-a)*.06, ic=(.5-c)*.06; p.lm.push(-1,-1); p.pid.push(-1);
      p.sid.push(this.vsample(x+U[0]*ia+V[0]*ic+n[0]*.02, y+U[1]*ia+V[1]*ic+n[1]*.02, z+U[2]*ia+V[2]*ic+n[2]*.02, n, room==null?-1:room)); } }
  for(let i=0;i<nv;i++) for(let j=0;j<nu;j++){ const q=b+i*(nu+1)+j, r=q+nu+1;
    if(flip) p.idx.push(q,r+1,q+1,q,r,r+1); else p.idx.push(q,q+1,r+1,q,r+1,r); }
  p.n+=(nu+1)*(nv+1); return this; };
/* брусок: середина основания (x,z), низ y0, размеры w по своей оси X, h вверх, d по своей оси Z, a — поворот вокруг вертикали.
   o.f — какие грани рисовать (x X торцы, z Z стороны, T верх, B низ), o.ts — масштаб рисунка, o.occ=false — не бросает тень и не мешает ходить */
Geo.prototype.box=function(mat,x,y0,z,w,h,d,a,room,o){ o=o||{}; const c=Math.cos(a||0), s=Math.sin(a||0), ax=[c,0,s], az=[-s,0,c], hw=w/2, hd=d/2;
  const C=(i,j,k)=>[x+ax[0]*i*hw+az[0]*k*hd, y0+j*h, z+ax[2]*i*hw+az[2]*k*hd], sc=o.ts||1, f=o.f||'xXzZT', t=o.t;
  if(f.includes('X')) this.rect(o.mX||mat,C(1,0,-1),mul(az,d),[0,h,0],ax,t||[0,0,d*sc,h*sc],null,room);
  if(f.includes('x')) this.rect(o.mx||mat,C(-1,0,1),mul(az,-d),[0,h,0],neg(ax),t||[0,0,d*sc,h*sc],null,room);
  if(f.includes('Z')) this.rect(o.mZ||mat,C(1,0,1),mul(ax,-w),[0,h,0],az,t||[0,0,w*sc,h*sc],null,room);
  if(f.includes('z')) this.rect(o.mz||mat,C(-1,0,-1),mul(ax,w),[0,h,0],neg(az),t||[0,0,w*sc,h*sc],null,room);
  if(f.includes('T')) this.rect(o.mT||mat,C(-1,1,-1),mul(ax,w),mul(az,d),[0,1,0],t||[0,0,w*sc,d*sc],null,room);
  if(f.includes('B')) this.rect(o.mB||mat,C(-1,0,-1),mul(ax,w),mul(az,d),[0,-1,0],t||[0,0,w*sc,d*sc],null,room);
  if(o.occ!==false) this.occ.push([x,z,w,d,a||0,y0,y0+h,o.walk?1:0]);
  return this; };
/* сетка точек с гладкими нормалями: pts(i,j) → [x,y,z,nx,ny,nz,u,v]; свет считается в вершинах */
Geo.prototype.grid=function(mat,nu,nv,pts,room){ const p=this.part(mat), b=p.n; let P=[];
  for(let i=0;i<=nv;i++) for(let j=0;j<=nu;j++){ const q=pts(i,j); P.push(q); p.pos.push(q[0],q[1],q[2]); p.nrm.push(q[3],q[4],q[5]); p.uv.push(q[6],q[7]); p.lm.push(-1,-1); p.pid.push(-1);
    p.sid.push(this.vsample(q[0]+q[3]*.02,q[1]+q[4]*.02,q[2]+q[5]*.02,[q[3],q[4],q[5]],room==null?-1:room)); }
  // обход треугольников подбираем по нормали первой клетки; берём её диагональ: у крышек цилиндра первая сторона клетки стянута в точку
  const A=P[0], B=P[nu+2], C=P[nu+1], ux=B[0]-A[0], uy=B[1]-A[1], uz=B[2]-A[2], vx=C[0]-A[0], vy=C[1]-A[1], vz=C[2]-A[2];
  const M=i=>A[i]+B[i]+C[i], flip=((uy*vz-uz*vy)*M(3)+(uz*vx-ux*vz)*M(4)+(ux*vy-uy*vx)*M(5))<0;
  for(let i=0;i<nv;i++) for(let j=0;j<nu;j++){ const q=b+i*(nu+1)+j, r=q+nu+1; if(flip) p.idx.push(q,r+1,q+1,q,r,r+1); else p.idx.push(q,q+1,r+1,q,r+1,r); }
  p.n+=(nu+1)*(nv+1); return this; };
/* скруглённый брусок с гладкими нормалями (подушки, сиденья, сантехника): r — радиус скругления; o.f — грани, как у box */
Geo.prototype.rbox=function(mat,x,y0,z,w,h,d,a,room,r,o){ o=o||{}; const c=Math.cos(a||0), s=Math.sin(a||0), hw=w/2, hh=h/2, hd=d/2, sc=o.ts||1, f=o.f||'xXzZT'; r=Math.max(.002,Math.min(r,hw,hh,hd));
  const ln=H=>[-H,-H+.3*r,-H+r,H-r,H-.3*r,H], LX=ln(hw), LY=ln(hh), LZ=ln(hd), cl=(v,H)=>v<-(H-r)?-(H-r):v>H-r?H-r:v;
  const pt=(lx,ly,lz,fn,u,v)=>{ const ix=cl(lx,hw), iy=cl(ly,hh), iz=cl(lz,hd); let dx=lx-ix, dy=ly-iy, dz=lz-iz, l=Math.hypot(dx,dy,dz); if(l<1e-6){ dx=fn[0]; dy=fn[1]; dz=fn[2]; l=1; } dx/=l; dy/=l; dz/=l;
    const px=ix+dx*r, py=iy+dy*r, pz=iz+dz*r; return [x+c*px-s*pz, y0+hh+py, z+s*px+c*pz, c*dx-s*dz, dy, s*dx+c*dz, u*sc, v*sc]; };
  if(f.includes('X')) this.grid(mat,5,5,(i,j)=>pt(hw,LY[i],LZ[j],[1,0,0],LZ[j],LY[i]),room);
  if(f.includes('x')) this.grid(mat,5,5,(i,j)=>pt(-hw,LY[i],LZ[j],[-1,0,0],LZ[j],LY[i]),room);
  if(f.includes('Z')) this.grid(mat,5,5,(i,j)=>pt(LX[j],LY[i],hd,[0,0,1],LX[j],LY[i]),room);
  if(f.includes('z')) this.grid(mat,5,5,(i,j)=>pt(LX[j],LY[i],-hd,[0,0,-1],LX[j],LY[i]),room);
  if(f.includes('T')) this.grid(mat,5,5,(i,j)=>pt(LX[j],hh,LZ[i],[0,1,0],LX[j],LZ[i]),room);
  if(f.includes('B')) this.grid(mat,5,5,(i,j)=>pt(LX[j],-hh,LZ[i],[0,-1,0],LX[j],LZ[i]),room);
  if(o.occ!==false) this.occ.push([x,z,w,d,a||0,y0,y0+h,o.walk?1:0]);
  return this; };
/* цилиндр или конус: радиусы внизу r0 и вверху r1; o.cap=false без крышки, o.capB — с дном, o.seg — число граней */
Geo.prototype.cyl=function(mat,x,y0,z,r0,r1,h,room,o){ o=o||{}; const n=o.seg||14, sl=(r0-r1)/h, nl=Math.hypot(1,sl);
  this.grid(mat,n,1,(i,j)=>{ const t=j/n*Math.PI*2, cs=Math.cos(t), sn=Math.sin(t), rr=i?r1:r0; return [x+cs*rr,y0+i*h,z+sn*rr,cs/nl,sl/nl,sn/nl,j/n*6.283*Math.max(r0,r1),i*h]; },room);
  const cap=(yy,rr,up)=>{ if(rr<1e-4) return; this.grid(mat,n,1,(i,j)=>{ const t=j/n*Math.PI*2, q=i?rr:0; return [x+Math.cos(t)*q,yy,z+Math.sin(t)*q,0,up,0,Math.cos(t)*q,Math.sin(t)*q]; },room); };
  if(o.cap!==false) cap(y0+h,r1,1); if(o.capB) cap(y0,r0,-1);
  if(o.occ!==false) this.occ.push([x,z,Math.max(r0,r1)*2,Math.max(r0,r1)*2,0,y0,y0+h,o.walk?1:0]);
  return this; };
// шар: низ y0, радиус r; seg — сколько граней по кругу
Geo.prototype.ball=function(mat,x,y0,z,r,room,seg){ const n=seg||22, m=Math.max(5,Math.round(n*.6));
  return this.grid(mat,n,m,(i,j)=>{ const t=j/n*Math.PI*2, ph=i/m*Math.PI, q=Math.sin(ph), ny=-Math.cos(ph), nx=Math.cos(t)*q, nz=Math.sin(t)*q; return [x+nx*r,y0+r+ny*r,z+nz*r,nx,ny,nz,j/n,i/m]; },room); };
// кольцо (тор) в горизонтальной плоскости: R — радиус кольца, rt — радиус трубки
Geo.prototype.ring=function(mat,x,y,z,R,rt,room){ const n=28, m=7;
  return this.grid(mat,n,m,(i,j)=>{ const t=j/n*Math.PI*2, ph=i/m*Math.PI*2, cs=Math.cos(t), sn=Math.sin(t), q=Math.cos(ph), w=Math.sin(ph); return [x+cs*(R+rt*q),y+rt*w,z+sn*(R+rt*q),cs*q,w,sn*q,j/n*8,i/m]; },room); };
// штора со складками от точки (x0,z0) до (x1,z1): amp — глубина складки, lam — шаг
Geo.prototype.drape=function(mat,x0,z0,x1,z1,y0,y1,amp,lam,room){ const L=Math.hypot(x1-x0,z1-z0), n=Math.max(4,Math.round(L/lam*6)), ux=(x1-x0)/L, uz=(z1-z0)/L;
  return this.grid(mat,n,3,(i,j)=>{ const t=j/n*L, ph=t/lam*Math.PI*2, off=Math.sin(ph)*amp*(.7+.3*i/3), sl=Math.cos(ph)*amp*Math.PI*2/lam, nl=Math.hypot(1,sl);
    return [x0+ux*t-uz*off, y0+(y1-y0)*i/3, z0+uz*t+ux*off, (-uz-ux*sl)/nl, 0, (ux-uz*sl)/nl, t/L, i/3]; },room); };
// раскладка участков по общей карте света (полками по высоте) и готовые массивы
Geo.prototype.finish=function(){
  const AW=1024, ps=this.patches.slice().sort((a,b)=>b.nv-a.nv); let x=0, y=0, rowH=0;
  ps.forEach(p=>{ const w=p.nu+2, h=p.nv+2; if(x+w>AW){ x=0; y+=rowH; rowH=0; } p.ax=x+1; p.ay=y+1; x+=w; if(h>rowH) rowH=h; });
  const AH=y+rowH, out=[]; this.AW=AW; this.AH=AH;
  this.parts.forEach(p=>{ const n=p.n, lm=new Float32Array(n*2);
    for(let i=0;i<n;i++){ const pid=p.pid[i]; if(pid<0){ lm[i*2]=-1; lm[i*2+1]=-1; } else { const pt=this.patches[pid]; lm[i*2]=(pt.ax+p.lm[i*2])/AW; lm[i*2+1]=(pt.ay+p.lm[i*2+1])/AH; } }
    out.push({mat:p.mat,n,pos:new Float32Array(p.pos),nrm:new Float32Array(p.nrm),uv:new Float32Array(p.uv),lm,sid:new Int32Array(p.sid),idx:new Uint32Array(p.idx)}); });
  return out; };
W3.Geo=Geo;

// наибольший прямоугольник внутри области test в рамке x0..x1, y0..y1
function inscribed(test,x0,y0,x1,y1){ const w=x1-x0, h=new Int32Array(w+1), st=[]; let best=[x0,y0,x0,y0], ba=0;
  for(let y=y0;y<y1;y++){ for(let x=0;x<w;x++) h[x]=test(x0+x,y)?h[x]+1:0; h[w]=0; st.length=0;
    for(let x=0;x<=w;x++){ let sx=x; while(st.length&&st[st.length-1][1]>=h[x]){ const e=st.pop(), a=e[1]*(x-e[0]); if(a>ba){ ba=a; best=[x0+e[0],y-e[1]+1,x0+x,y+1]; } sx=e[0]; } st.push([sx,h[x]]); } }
  return best; }
// область test в рамке разбивается на прямоугольники: полосы строк с одинаковыми границами склеиваются
function rects(test,x0,y0,x1,y1){ const out=[]; let open=new Map();
  for(let y=y0;y<=y1;y++){ const cur=new Map();
    if(y<y1){ let x=x0; while(x<x1){ if(!test(x,y)){ x++; continue; } let e=x; while(e<x1&&test(e,y)) e++; const key=x*8192+e, r=open.get(key);
        if(r){ r[3]=y+1; cur.set(key,r); open.delete(key); } else cur.set(key,[x,y,e,y+1]); x=e; } }
    open.forEach(r=>out.push(r)); open=cur; }
  return out; }
// тот же участок, нарезанный поперёк: второй слой на 3 мм за первым закрывает точки, где сходятся углы кусков пола и потолка
const rects2=(test,x0,y0,x1,y1)=>rects((x,y)=>test(y,x),y0,x0,y1,x1).map(r=>[r[1],r[0],r[3],r[2]]);
W3.inscribed=inscribed; W3.rects=rects;

/* постройка квартиры: стены из маски стен, проёмы, окна, полы и потолки. st — оформление (какой материал у какой комнаты) */
W3.build=function(S,st){
  const {G,wall,room,inside,owner,opcell,rooms,ops}=S, {gx0,gy0,gw,gh}=G, N=gw*gh, k=1/U, H=HC, ix=(x,y)=>y*gw+x;
  // два вида отделки санузлов: самый большой получает первый, следующий второй
  rooms.filter(R=>R.type===7).sort((a,b)=>b.area-a.area).forEach((R,i)=>{ R.bv=i%2; });
  const geo=new Geo(), portals=[], blocks=[], posts=[], trays=[], wins=[];     // posts — стойки у стеклянных дверей: рядом может быть вторая дверь, сквозь стойку не пройти
  const Wp=(hor,t,q,y)=>hor?[t*k,y,q*k]:[q*k,y,t*k], qv=(hor,q)=>hor?[0,0,q]:[q,0,0];

  /* стены: каждая граница «стена — не стена» даёт грань; соседние ячейки одной комнаты склеиваются в длинную грань */
  const faces=[];
  const scan=hor=>{ const A=hor?gh:gw, B=hor?gw:gh;
    for(let c=1;c<A;c++){ let run=null;
      for(let t=0;t<=B;t++){ let key=0;
        if(t<B){ const j0=hor?ix(t,c-1):ix(c-1,t), j1=hor?ix(t,c):ix(c,t), a=wall[j0], b=wall[j1];
          if(a!==b){ const j=a?j1:j0, cls=(room[j]||opcell[j])?1:inside[j]?0:2; if(cls) key=(a?1:2)|(cls<<2)|(owner[j]<<4); } }
        if(run&&run.key===key) continue;
        if(run&&run.key) faces.push({hor,c,t0:run.t,t1:t,dir:(run.key&3)===1?1:-1,ext:((run.key>>2)&3)===2,ow:(run.key>>4)-1});
        run={key,t}; } } };
  scan(true); scan(false);
  /* карта света одна на всю стену комнаты: простенки и куски стены над дверями и окнами лежат в одной плоскости
     и делят один участок карты, поэтому на стыках нет ступеней тона */
  const planes=[]; { const by=new Map(); faces.forEach(f=>{ if(f.ext||f.ow<0) return; const q=(f.hor?'h':'v')+f.c+'|'+f.dir+'|'+f.ow; if(!by.has(q)) by.set(q,[]); by.get(q).push(f); });
    by.forEach(L=>{ L.sort((a,b)=>a.t0-b.t0); let g=null; L.forEach(f=>{ if(g&&f.t0-g.t1<=130) g.t1=Math.max(g.t1,f.t1); else planes.push(g={hor:f.hor,c:f.c,dir:f.dir,ow:f.ow,t0:f.t0,t1:f.t1}); f.pl=g; }); }); }
  // проём у самого угла: за ним стены уже нет, поэтому участок карты продлевается на кусок стены над этим проёмом
  const reach=(hor,c,dir,ow,t0,t1)=>{ const g=planes.find(q=>q.hor===hor&&q.ow===ow&&q.dir===dir&&Math.abs(q.c-c)<1.01&&t0<=q.t1+3&&t1>=q.t0-3); if(g){ g.t0=Math.min(g.t0,t0); g.t1=Math.max(g.t1,t1); } };
  ops.forEach(o=>{ if(o.diag||o.type==='open'||o.type==='rail') return; const t0=o.t0-(o.hor?gx0:gy0), t1=o.t1-(o.hor?gx0:gy0), Q0=o.c-(o.hor?gy0:gx0), Q1=Q0+o.nrm*o.depth;
    if(o.type==='win') return reach(o.hor,Q1-o.nrm*o.th,-o.nrm,o.a,t0,t1);
    reach(o.hor,Q0,-o.nrm,o.a,t0,t1); if(o.b>=0) reach(o.hor,Q1,o.nrm,o.b,t0,t1); });
  const lightOf=g=>{ if(!g.L){ const len=(g.t1-g.t0)*k, p=geo.patch(Wp(g.hor,g.t0,g.c,0),g.hor?[len,0,0]:[0,0,len],[0,H,0],qv(g.hor,g.dir),g.ow,TS); g.L={p,fn:(x,y,z)=>[((g.hor?x:z)/k-g.t0)/(g.t1-g.t0)*p.nu,y/H*p.nv]}; } return g.L; };
  const planeAt=(hor,c,dir,ow,t0,t1)=>{ const g=planes.find(q=>q.hor===hor&&q.ow===ow&&q.dir===dir&&Math.abs(q.c-c)<1.01&&t0>=q.t0-2&&t1<=q.t1+2); return g?lightOf(g):ow; };
  faces.forEach(f=>{ const len=(f.t1-f.t0)*k, o=Wp(f.hor,f.t0,f.c,0), Uv=f.hor?[len,0,0]:[0,0,len], n=qv(f.hor,f.dir);
    if(f.ext||f.ow<0){ f.ext=true; geo.rect('facade',o,Uv,[0,H,0],n,[f.t0*k,0,f.t1*k,H],null,-2); return; }
    f.R=rooms[f.ow]; geo.rect(st.wall(f.R),o,Uv,[0,H,0],n,[f.t0*k,0,f.t1*k,H],lightOf(f.pl)); });

  /* кусок стены над проёмом или под окном: грань к комнате ra (на линии Qa), грань к комнате rb (на линии Qb), низ u и верх t */
  const slab=(hor,T0,T1,Qa,Qb,y0,y1,ra,rb,sides,mTop)=>{ const w=(T1-T0)*k, At=hor?[w,0,0]:[0,0,w], d=(Qb-Qa)*k, nq=d<0?-1:1;
    const ma=ra>=0?st.wall(rooms[ra]):'facade', mb=rb>=0?st.wall(rooms[rb]):'facade', E=.2, Ae=hor?[w+2*E*k,0,0]:[0,0,w+2*E*k], te=[(T0-E)*k,y0,(T1+E)*k,y1];      // грани заходят на соседнюю стену на 5 мм: иначе на стыке видна щель в один пиксель
    if(sides.includes('a')) geo.rect(ma,Wp(hor,T0-E,Qa,y0),Ae,[0,y1-y0,0],qv(hor,-nq),te,ra>=0?planeAt(hor,Qa,-nq,ra,T0,T1):null,-2);
    if(sides.includes('b')) geo.rect(mb,Wp(hor,T0-E,Qb,y0),Ae,[0,y1-y0,0],qv(hor,nq),te,rb>=0?planeAt(hor,Qb,nq,rb,T0,T1):null,-2);
    if(sides.includes('u')) geo.rect(ma,Wp(hor,T0,Qa,y0),At,qv(hor,d),[0,-1,0],[T0*k,0,T1*k,Math.abs(d)],ra>=0?ra:null,-2);
    if(sides.includes('t')) geo.rect(mTop||ma,Wp(hor,T0,Qa,y1),At,qv(hor,d),[0,1,0],[T0*k,0,T1*k,Math.abs(d)],ra>=0?ra:null,-2);
    const qa=Math.min(Qa,Qb), qb=Math.max(Qa,Qb); geo.occ.push(hor?[(T0+T1)/2*k,(qa+qb)/2*k,w,(qb-qa)*k,0,y0,y1,0]:[(qa+qb)/2*k,(T0+T1)/2*k,(qb-qa)*k,w,0,y0,y1,0]); };
  // брусок вдоль проёма: t0..t1 вдоль стены, q0..q1 поперёк
  const bar=(mat,hor,t0,t1,q0,q1,y0,y1,room,o)=>{ const tc=(t0+t1)/2*k, qc=(q0+q1)/2*k, w=Math.abs(t1-t0)*k, d=Math.abs(q1-q0)*k;
    return hor?geo.box(mat,tc,y0,qc,w,y1-y0,d,0,room,o):geo.box(mat,qc,y0,tc,d,y1-y0,w,0,room,o); };
  // наличник вокруг проёма со стороны комнаты: line — линия стены, dq — куда выступает
  const casing=(hor,T0,T1,line,dq,top,room)=>{ const cw=2.8, th=.6, q0=line, q1=line+dq*th, O={occ:false};
    bar('trim',hor,T0-cw,T0,q0,q1,0,top+cw*k,room,O); bar('trim',hor,T1,T1+cw,q0,q1,0,top+cw*k,room,O); bar('trim',hor,T0,T1,q0,q1,top,top+cw*k,room,O); };
  // остекление в плоскости q: рама, импосты и стёкла между отметками y0 и y1; skip — участок без стекла (открытая дверь)
  const glazing=(hor,T0,T1,q,y0,y1,room,pane,skip)=>{ const fd=1.3, fw=2, O={occ:false}, w=T1-T0, n=Math.max(1,Math.round(w/pane)), cuts=[T0];
    for(let i=1;i<n;i++) cuts.push(T0+w*i/n); cuts.push(T1);
    if(skip){ for(let i=cuts.length-2;i>0;i--) if(cuts[i]>skip[0]-6&&cuts[i]<skip[1]+6) cuts.splice(i,1); cuts.push(skip[0],skip[1]); cuts.sort((a,b)=>a-b); }
    bar('frame',hor,T0,T1,q-fd,q+fd,y1-fw*k,y1,room,O);
    for(let i=0;i<cuts.length-1;i++){ const a=cuts[i], b=cuts[i+1]; if(b-a<1) continue; const open=skip&&a>=skip[0]-.5&&b<=skip[1]+.5;
      bar('frame',hor,a-(i?fw/2:0),a+(i?fw/2:fw),q-fd,q+fd,y0,y1-fw*k,room,O);
      if(open) continue;
      bar('frame',hor,a,b,q-fd,q+fd,y0,y0+fw*k,room,O);
      geo.rect('glass',Wp(hor,a,q,y0),hor?[(b-a)*k,0,0]:[0,0,(b-a)*k],[0,y1-y0,0],qv(hor,1),null,null,-1); }
    bar('frame',hor,T1-fw,T1,q-fd,q+fd,y0,y1-fw*k,room,O); };

  const doors=[];
  ops.forEach((o,oi)=>{
    if(o.diag){ /* панорамное остекление по дуге: низкий борт, стекло, стойки, перемычка под потолком */
      const a=[o.p0[0]-gx0,o.p0[1]-gy0], b=[o.p1[0]-gx0,o.p1[1]-gy0], len=Math.hypot(b[0]-a[0],b[1]-a[1]), ang=Math.atan2(b[1]-a[1],b[0]-a[0]), yb=OPEN_H.cwin[0], yt=OPEN_H.cwin[1];
      const cx=(a[0]+b[0])/2+o.nx*2, cz=(a[1]+b[1])/2+o.ny*2, wm=st.wall(rooms[o.a]);
      geo.box(wm,cx*k,0,cz*k,(len+1.5)*k,yb,8*k,ang,o.a); geo.box(wm,cx*k,yt,cz*k,(len+1.5)*k,H-yt,8*k,ang,o.a,{f:'xXzZB'});
      const gx=o.nx*1.5, gz=o.ny*1.5, p0=[(a[0]+gx)*k,yb,(a[1]+gz)*k], Uv=[(b[0]-a[0])*k,0,(b[1]-a[1])*k];
      geo.rect('glass',p0,Uv,[0,yt-yb,0],[o.nx,0,o.ny],null,null,-1);
      geo.box('frame',(a[0]+gx)*k,yb,(a[1]+gz)*k,2*k,yt-yb,3*k,ang,o.a,{occ:false}); geo.box('frame',(b[0]+gx)*k,yb,(b[1]+gz)*k,2*k,yt-yb,3*k,ang,o.a,{occ:false});
      geo.box('frame',(cx-o.nx*.5)*k,yb,(cz-o.ny*.5)*k,len*k,.05,3*k,ang,o.a,{occ:false}); geo.box('frame',(cx-o.nx*.5)*k,yt-.05,(cz-o.ny*.5)*k,len*k,.05,3*k,ang,o.a,{occ:false});
      portals.push({o:[a[0]*k,yb,a[1]*k],U:Uv,V:[0,yt-yb,0],n:[-o.nx,0,-o.ny],room:o.a,f:1}); rooms[o.a].pano=true; return; }
    const hor=o.hor, T0=o.t0-(hor?gx0:gy0), T1=o.t1-(hor?gx0:gy0), Q0=o.c-(hor?gy0:gx0), Q1=Q0+o.nrm*o.depth, hh=OPEN_H[o.type]||OPEN_H.door, top=hh[1], ty=o.type;
    const inner=o.b>=0&&rooms[o.b].out&&!rooms[o.a].out?o.a:o.b>=0&&rooms[o.a].out?o.b:o.a;     // жилая комната у проёма на балкон
    if(ty==='open') return;
    if(ty==='rail'){ /* открытый край балкона: борт, стекло и поручень */
      const O={occ:false}; bar('facade',hor,T0,T1,Q0-2,Q0+2,0,.08,o.a,O); bar('steel',hor,T0,T1,Q0-.9,Q0+.9,1.07,1.11,o.a,O);
      geo.rect('glass_rail',Wp(hor,T0,Q0,.08),hor?[(T1-T0)*k,0,0]:[0,0,(T1-T0)*k],[0,.99,0],qv(hor,1),null,null,-1);
      blocks.push({hor,t0:T0,t1:T1,q0:Q0-2,q1:Q0+2}); return; }
    if(ty==='win'){ const Qo=Q1, Qi=Qo-o.nrm*o.th, Qg=Qo-o.nrm*Math.max(3,o.th*.3), sill=hh[0];
      slab(hor,T0,T1,Qi,Qo,0,sill,o.a,-1,'a'); slab(hor,T0,T1,Qi,Qo,top,H,o.a,-1,'au');
      bar('sill',hor,T0,T1,Qi-o.nrm*1.4,Qg,sill-.03,sill,o.a,{occ:false});
      glazing(hor,T0,T1,Qg,sill,top,o.a,36);
      portals.push({o:Wp(hor,T0,Qg,sill),U:hor?[(T1-T0)*k,0,0]:[0,0,(T1-T0)*k],V:[0,top-sill,0],n:qv(hor,-o.nrm),room:o.a,f:1});
      wins.push({hor,c:Qi,t0:T0,t1:T1,dir:-o.nrm,room:o.a}); o.Qi=Qi; return; }
    if(ty==='bal'){ const Qm=(Q0+Q1)/2, ra=o.a, rb=o.b, dr=o.door.map(v=>v-(hor?gx0:gy0)), wide=o.w>44, out=inner===o.a?1:-1;   // out: в какую сторону по q балкон
      slab(hor,T0,T1,Q0,Q1,top,H,ra,rb,'abu');
      glazing(hor,T0,T1,Qm,.0,top,inner,34,dr);
      if(wide){ /* раздвижная створка сдвинута на соседнее стекло */
        const dw=dr[1]-dr[0], left=dr[0]-T0>T1-dr[1], s0=left?dr[0]-dw+3:dr[1]-3, q=Qm+o.nrm*out*2.4, O={occ:false};
        bar('frame',hor,s0,s0+dw,q-1,q+1,.02,.07,inner,O); bar('frame',hor,s0,s0+dw,q-1,q+1,top-.09,top-.04,inner,O);
        bar('frame',hor,s0,s0+2,q-1,q+1,.07,top-.09,inner,O); bar('frame',hor,s0+dw-2,s0+dw,q-1,q+1,.07,top-.09,inner,O);
        geo.rect('glass',Wp(hor,s0+2,q,.07),hor?[(dw-4)*k,0,0]:[0,0,(dw-4)*k],[0,top-.16,0],qv(hor,1),null,null,-1);
      } else doors.push({hor,T0:dr[0],T1:dr[1],Q0,Q1,nrm:o.nrm,top,swing:{side:inner===o.a?1:-1,end:0},room:inner,glass:true,ra:o.a,rb:o.b,op:o});
      if(dr[0]-T0>1) blocks.push({hor,t0:T0,t1:dr[0],q0:Math.min(Q0,Q1),q1:Math.max(Q0,Q1)}); else posts.push(hor?[T0-1,Qm-1.5,T0+2,Qm+1.5]:[Qm-1.5,T0-1,Qm+1.5,T0+2]);
      if(T1-dr[1]>1) blocks.push({hor,t0:dr[1],t1:T1,q0:Math.min(Q0,Q1),q1:Math.max(Q0,Q1)}); else posts.push(hor?[T1-2,Qm-1.5,T1+1,Qm+1.5]:[Qm-1.5,T1-2,Qm+1.5,T1+1]);
      const Qp=inner===o.a?Q0:Q1, np=inner===o.a?-o.nrm:o.nrm;
      portals.push({o:Wp(hor,T0,Qp,.05),U:hor?[(T1-T0)*k,0,0]:[0,0,(T1-T0)*k],V:[0,top-.05,0],n:qv(hor,np),room:inner,f:.55});
      wins.push({hor,c:Qp,t0:T0,t1:T1,dir:np,room:inner,full:true,door:dr});
      return; }
    /* двери и проходы */
    const hasB=o.b>=0&&ty!=='tech'&&ty!=='entry';
    slab(hor,T0,T1,Q0,Q1,top,H,o.a,hasB?o.b:-1,hasB?'abu':'au');
    if(ty==='portal') return;
    casing(hor,T0,T1,Q0,-o.nrm,top,o.a); if(hasB) casing(hor,T0,T1,Q1,o.nrm,top,o.b);
    if(ty==='pass') return;
    if(ty==='tech'||ty==='entry'){ const th=ty==='entry'?2.4:1.6, mat=ty==='entry'?'door_entry':'door';
      bar(mat,hor,T0,T1,Q0,Q0+o.nrm*th,0,top,o.a,{t:[0,0,1,1]});
      const hx=o.swing&&o.swing.end?T0+4:T1-4; bar('brass',hor,hx-.5,hx+.5,Q0-o.nrm*2.2,Q0,ty==='entry'?.8:.98,ty==='entry'?1.25:1.02,o.a,{occ:false});
      blocks.push({hor,t0:T0,t1:T1,q0:Math.min(Q0,Q1)-1,q1:Math.max(Q0,Q1)+1}); return; }
    doors.push({hor,T0,T1,Q0,Q1,nrm:o.nrm,top,swing:o.swing,ra:o.a,rb:o.b,op:o});
  });
  /* распахнутые двери. На чертеже полотно открыто на 90° в ту комнату, куда дверь открывается; так его и ставим (86°), если оно никому не мешает.
     В тесном тамбуре или на узком балконе такое полотно перегораживает проход. Тогда дверь открывается шире, до стены; если и так не пройти,
     её вешаем на другую сторону проёма, потом открываем в другую комнату; в крайнем случае полотна нет, остаётся проём с наличником.
     Проверка: человек — круг радиусом 23 см; ставим полотно и смотрим, не пропала ли часть мест, куда можно было дойти от этой двери. */
  const leaves=[];
  { const nw=Math.ceil(gw/2), nh=Math.ceil(gh/2), nn=nw*nh, base=new Uint8Array(nn), pass=new Uint8Array(nn), near=new Uint8Array(nn), taken=new Uint8Array(nn), seen=new Uint32Array(nn); let stamp=0;
    const openC=(x,y)=>{ if(x<0||y<0||x>=gw||y>=gh) return false; const j=ix(x,y); return !wall[j]&&!!owner[j]&&!!(room[j]||opcell[j]); };
    for(let j=0;j<nh;j++) for(let i=0;i<nw;i++) base[j*nw+i]=openC(i*2,j*2)&&openC(i*2+1,j*2)&&openC(i*2,j*2+1)&&openC(i*2+1,j*2+1)?1:0;
    blocks.forEach(b=>{ const x0=b.hor?b.t0:b.q0, x1=b.hor?b.t1:b.q1, y0=b.hor?b.q0:b.t0, y1=b.hor?b.q1:b.t1;
      for(let j=Math.max(0,Math.floor(y0/2));j<Math.min(nh,Math.ceil(y1/2));j++) for(let i=Math.max(0,Math.floor(x0/2));i<Math.min(nw,Math.ceil(x1/2));i++) base[j*nw+i]=0; });
    const DISK=[]; for(let b=-6;b<=6;b++) for(let a=-6;a<=6;a++) if(a*a+b*b<36.5) DISK.push([a,b]);       // с запасом: центр человека не ближе 30 см к преграде (при ходьбе хватает 24)
    pass.set(base);
    for(let j=0;j<nh;j++) for(let i=0;i<nw;i++){ if(base[j*nw+i]) continue; let edge=false;
      for(let b=-1;b<=1&&!edge;b++) for(let a=-1;a<=1;a++){ const x=i+a, y=j+b; if(x>=0&&y>=0&&x<nw&&y<nh&&base[y*nw+x]){ edge=true; break; } }
      if(edge) for(const o of DISK){ const x=i+o[0], y=j+o[1]; if(x>=0&&y>=0&&x<nw&&y<nh) pass[y*nw+x]=0; } }
    // полотно: откуда растёт, куда смотрит. side — в какую комнату (−1 в комнату a), end — у какого края проёма петли, ph — угол от закрытого положения
    const leafAt=(d,side,end,ph)=>{ const hor=d.hor, tH=end?d.T1:d.T0, ti=end?-1:1, qs=side<0?d.Q0:d.Q1, dq=side<0?-d.nrm:d.nrm, lw=(d.T1-d.T0-1.2)*k, off=ph>1.75?1.5:.9;
      const lt=Math.cos(ph)*ti, lq=Math.sin(ph)*dq, L=hor?[lt,lq]:[lq,lt], hp=hor?[(tH+ti*.6)*k,(qs+dq*off)*k]:[(qs+dq*off)*k,(tH+ti*.6)*k];
      // распахнутое настежь полотно должно лежать на стене: считаем, какая его часть прикрыта стеной сзади
      let back=0; { let n=0, m=0; const fold=ph>2.6, isW=(tt,qq)=>!(hor?openC(Math.floor(tt),Math.floor(qq)):openC(Math.floor(qq),Math.floor(tt)));
        for(let u=.1;u<=lw+.001;u+=.05){ n++; if(fold){ if(isW(tH+ti*.6+lt*u/k,qs-dq*2.2)) m++; } else { const t0=tH+ti*.6+lt*u/k, q0=qs+dq*off+lq*u/k; if(isW(t0-ti*4,q0)||isW(t0-ti*8,q0)||isW(t0-ti*11,q0)) m++; } } back=n?m/n:0; }
      return {side,end,ph,L,hp,lw,back,ang:Math.atan2(L[1],L[0]),cx:hp[0]+L[0]*lw/2,cz:hp[1]+L[1]*lw/2}; };
    const CSn=.05, cellsOf=g=>{ const out=[], hw=g.lw/2+.018, hd=.021+.018, ca=Math.cos(g.ang), sa=Math.sin(g.ang), ex=Math.abs(ca)*hw+Math.abs(sa)*hd, ez=Math.abs(sa)*hw+Math.abs(ca)*hd;
      for(let j=Math.max(0,Math.floor((g.cz-ez)/CSn));j<=Math.min(nh-1,Math.floor((g.cz+ez)/CSn));j++) for(let i=Math.max(0,Math.floor((g.cx-ex)/CSn));i<=Math.min(nw-1,Math.floor((g.cx+ex)/CSn));i++){
        const dx=(i+.5)*CSn-g.cx, dz=(j+.5)*CSn-g.cz; if(Math.abs(dx*ca+dz*sa)<=hw&&Math.abs(-dx*sa+dz*ca)<=hd) out.push(j*nw+i); }
      return out; };
    // полотно не входит в стену и не задевает другое полотно
    const hitWall=g=>{ const nx=-g.L[1], nz=g.L[0]; for(let u=Math.min(.12,g.lw*.2);u<=g.lw+.001;u+=.012) for(const v of [-.03,0,.03]){ const x=g.hp[0]+g.L[0]*u+nx*v, z=g.hp[1]+g.L[1]*u+nz*v; if(!openC(Math.floor(x/k),Math.floor(z/k))) return true; } return false; };
    const fits=g=>{ if(hitWall(g)) return false; for(const q of cellsOf(g)) if(taken[q]) return false; return true; };
    // сколько свободного места за концом полотна, м: если там узкая щель, людям будет тесно
    const tipGap=g=>{ let t=0; for(;t<1.2;t+=.025){ const x=g.hp[0]+g.L[0]*(g.lw+.03+t), z=g.hp[1]+g.L[1]*(g.lw+.03+t), gx=Math.floor(x/k), gz=Math.floor(z/k); if(!openC(gx,gz)) break; const q=Math.floor(z/CSn)*nw+Math.floor(x/CSn); if(q>=0&&q<nn&&taken[q]) break; } return t; };
    // ячейки, куда с этим полотном не встать
    const band=g=>{ const out=[]; for(const c of cellsOf(g)){ const i=c%nw, j=(c-i)/nw; for(const o of DISK){ const x=i+o[0], y=j+o[1]; if(x<0||y<0||x>=nw||y>=nh) continue; const q=y*nw+x; if(!near[q]){ near[q]=1; out.push(q); } } } return out; };
    // сколько мест достижимо от двери в окне 5,6 × 5,6 м вокруг неё
    const WN=56, reach=(ci,cj)=>{ stamp++; let s=-1; for(let r=0;r<=5&&s<0;r++) for(let b=-r;b<=r&&s<0;b++) for(let a=-r;a<=r;a++){ const x=ci+a, y=cj+b; if(x<0||y<0||x>=nw||y>=nh) continue; const q=y*nw+x; if(pass[q]&&!near[q]){ s=q; break; } }
      if(s<0) return 0; const st2=[s]; seen[s]=stamp; let n=0;
      while(st2.length){ const q=st2.pop(), x=q%nw, y=(q-x)/nw; n++;
        if(x>ci-WN&&x>0){ const p=q-1; if(seen[p]!==stamp&&pass[p]&&!near[p]){ seen[p]=stamp; st2.push(p); } }
        if(x<ci+WN&&x<nw-1){ const p=q+1; if(seen[p]!==stamp&&pass[p]&&!near[p]){ seen[p]=stamp; st2.push(p); } }
        if(y>cj-WN&&y>0){ const p=q-nw; if(seen[p]!==stamp&&pass[p]&&!near[p]){ seen[p]=stamp; st2.push(p); } }
        if(y<cj+WN&&y<nh-1){ const p=q+nw; if(seen[p]!==stamp&&pass[p]&&!near[p]){ seen[p]=stamp; st2.push(p); } } }
      return n; };
    const A86=86*Math.PI/180;
    // места вещей с плана «С мебелью»: полотно, которое на них ложится, берём в последнюю очередь
    const keep=W3.planKeep?W3.planKeep(S,k):[], onKeep=g=>{ if(!keep.length) return false; const hw=g.lw/2, ca=Math.abs(Math.cos(g.ang)), sa=Math.abs(Math.sin(g.ang)), ex=(ca*hw+sa*.021)/k, ez=(sa*hw+ca*.021)/k, x=g.cx/k, z=g.cz/k; return keep.some(q=>x-ex<q[2]&&x+ex>q[0]&&z-ez<q[3]&&z+ez>q[1]); };
    doors.forEach(d=>{ const sw=d.swing, tm=(d.T0+d.T1)/2, qm=(d.Q0+d.Q1)/2, ci=Math.floor((d.hor?tm:qm)/2), cj=Math.floor((d.hor?qm:tm)/2);
      const n0=reach(ci,cj), st0=stamp, mark0=[]; let pick=null;
      if(n0){ for(let y=Math.max(0,cj-WN);y<=Math.min(nh-1,cj+WN);y++) for(let x=Math.max(0,ci-WN);x<=Math.min(nw-1,ci+WN);x++) if(seen[y*nw+x]===st0) mark0.push(y*nw+x); }     // куда можно дойти без полотна
      const order=d.glass?[[sw.side,sw.end],[sw.side,1-sw.end]]:[[sw.side,sw.end],[sw.side,1-sw.end],[-sw.side,sw.end],[-sw.side,1-sw.end]], cands=[];
      for(const [sd,en] of order){
        // в тесный санузел, гардероб или прачечную дверь внутрь не открываем, если так не нарисовано на чертеже: полотно займёт место сантехники
        if(sd!==sw.side){ const Rs=S.rooms[sd<0?d.ra:d.rb]; if(Rs&&(Rs.type===7||Rs.type===8)&&Rs.area<6) continue; }
        let pm=0; for(let a=96;a<=176;a+=10){ if(fits(leafAt(d,sd,en,a*Math.PI/180))) pm=a; else break; }      // шире 90°: до первого угла, на котором полотно упирается в стену
        /* аккуратнее всего полотно, которое лежит на стене: распахнутое настежь вдоль стены с проёмом или открытое под прямым углом вдоль стены сбоку (класс 0);
           затем распахнутое до упора концом в стену сбоку (1), затем открытое под прямым углом на свободном месте (2), остальное — если иначе никак (3) */
        const g86=leafAt(d,sd,en,A86); if(fits(g86)){ const tg=tipGap(g86); g86.cls=g86.back>=.8?0:tg>.1&&tg<.82?3:2; cands.push(g86); }
        if(pm>100){ const g=leafAt(d,sd,en,pm*Math.PI/180); g.cls=pm>=166?(g.back>=.85?0:3):pm<=126&&hitWall(leafAt(d,sd,en,(pm+10)*Math.PI/180))?1:3; cands.push(g); } }
      cands.forEach(g=>{ if(onKeep(g)) g.cls=4; });
      for(const cls of [0,1,2,3,4]){ if(pick) break;
        for(const g of cands){ if(g.cls!==cls) continue;
          const cells=band(g); let direct=0; for(const q of mark0) if(near[q]) direct++;
          const n1=n0?reach(ci,cj):0; cells.forEach(q=>{ near[q]=0; });
          if(!n0||n0-n1-direct<=40){ pick=g; pick.cells=cells; break; } } }
      d.leaf=pick; if(d.op) d.op.leaf=pick?{side:pick.side,end:pick.end,ang:pick.ph}:null;
      if(pick){ pick.cells.forEach(q=>{ pass[q]=0; }); cellsOf(pick).forEach(q=>{ taken[q]=1; });
        const hw=pick.lw/2, ca=Math.abs(Math.cos(pick.ang)), sa=Math.abs(Math.sin(pick.ang)), ex=(ca*hw+sa*.021)/k, ez=(sa*hw+ca*.021)/k;
        leaves.push({x0:pick.cx/k-ex,y0:pick.cz/k-ez,x1:pick.cx/k+ex,y1:pick.cz/k+ez,room:pick.side<0?d.ra:d.rb,ang:pick.ph,cls:pick.cls,back:pick.back,other:pick.side<0?d.rb:d.ra}); } });
  }
  doors.forEach(d=>{ const g=d.leaf; if(!g) return; const L=g.L, hp=g.hp, lw=g.lw, ang=g.ang, cx=g.cx, cz=g.cz, hgt=d.top-.03, rm=d.glass?d.room:(g.side<0?d.ra:d.rb);
    if(d.glass){ const O={occ:false}; geo.box('frame',cx,.02,cz,lw,.06,.04,ang,rm,O); geo.box('frame',cx,hgt-.06,cz,lw,.06,.04,ang,rm,O);
      geo.box('frame',hp[0]+L[0]*.025,.08,hp[1]+L[1]*.025,.05,hgt-.14,.04,ang,rm,O); geo.box('frame',hp[0]+L[0]*(lw-.025),.08,hp[1]+L[1]*(lw-.025),.05,hgt-.14,.04,ang,rm,O);
      geo.rect('glass',[hp[0]+L[0]*.05,.08,hp[1]+L[1]*.05],[L[0]*(lw-.1),0,L[1]*(lw-.1)],[0,hgt-.14,0],[-L[1],0,L[0]],null,null,-1);
      geo.occ.push([cx,cz,lw,.05,ang,0,.3,0]); }
    else { geo.box('door',cx,.012,cz,lw,hgt,.042,ang,rm,{t:[0,0,1,1]});
      const ex=hp[0]+L[0]*(lw-.09), ez=hp[1]+L[1]*(lw-.09); geo.box('brass',ex,.97,ez,.13,.022,.11,ang,rm,{occ:false}); } });

  /* полы и потолки. Пол порога в проёме достаётся ближайшей комнате */
  const flr=new Uint8Array(N); let fx0=gw, fy0=gh, fx1=0, fy1=0;
  for(let y=0;y<gh;y++) for(let x=0;x<gw;x++){ const j=ix(x,y); if(!wall[j]&&owner[j]&&(room[j]||opcell[j])){ flr[j]=owner[j]; if(x<fx0)fx0=x; if(x>=fx1)fx1=x+1; if(y<fy0)fy0=y; if(y>=fy1)fy1=y+1; } }
  fx0&=~3; fy0&=~3; fx1=Math.min(gw,(fx1+3)&~3); fy1=Math.min(gh,(fy1+3)&~3);
  // потолок: в жилых комнатах середина выше на 14 см, по краю опущенный короб с подсветкой
  const lvl=new Uint8Array(N), DROP=.18;
  rooms.forEach(R=>{ R.cap=R.out?0:st.tray(R)?DROP:R.type===7||R.type===8||R.type===9?.45:0; });          // насколько потолок комнаты ниже плиты
  rooms.forEach(R=>{ if(R.skip) return; const id=R.i+1, b=R.bb; R.ir=inscribed((x,y)=>x>=gx0&&y>=gy0&&x<gx0+gw&&y<gy0+gh&&room[ix(x-gx0,y-gy0)]===id,b[0],b[1],b[2],b[3]);
    const r=R.ir, w=r[2]-r[0], h=r[3]-r[1];
    if(st.tray(R)&&Math.min(w,h)>=(R.type===6?62:96)){ const m=R.type===6?13:18, t=[r[0]+m-gx0,r[1]+m-gy0,r[2]-m-gx0,r[3]-m-gy0]; R.tray=t;
      for(let y=t[1];y<t[3];y++) for(let x=t[0];x<t[2];x++) lvl[ix(x,y)]=1;
      trays.push({x0:t[0]*k,z0:t[1]*k,x1:t[2]*k,z1:t[3]*k,y:H,room:R.i});
      const O={occ:false}, e=.004;
      geo.rect('cove',[t[0]*k,H-DROP,t[1]*k+e],[(t[2]-t[0])*k,0,0],[0,DROP,0],[0,0,1],null,null,R.i); geo.rect('cove',[t[0]*k,H-DROP,t[3]*k-e],[(t[2]-t[0])*k,0,0],[0,DROP,0],[0,0,-1],null,null,R.i);
      geo.rect('cove',[t[0]*k+e,H-DROP,t[1]*k],[0,0,(t[3]-t[1])*k],[0,DROP,0],[1,0,0],null,null,R.i); geo.rect('cove',[t[2]*k-e,H-DROP,t[1]*k],[0,0,(t[3]-t[1])*k],[0,DROP,0],[-1,0,0],null,null,R.i); } });
  const plane=(step,up)=>{ const nu=Math.ceil((fx1-fx0)/step), nv=Math.ceil((fy1-fy0)/step), s0=geo.sr.length, n=up?[0,1,0]:[0,-1,0];
    for(let i=0;i<nv;i++) for(let j=0;j<nu;j++){ const bx=fx0+j*step, by=fy0+i*step; let f=-1, fxx=0, fyy=0, cnt=0;
      for(let dy=0;dy<step;dy++) for(let dx=0;dx<step;dx++){ const x=bx+dx, y=by+dy; if(x<gw&&y<gh&&flr[ix(x,y)]&&(up||rooms[flr[ix(x,y)]-1].type!==12)){ if(f<0) f=ix(x,y); fxx+=x+.5; fyy+=y+.5; cnt++; } }
      if(f<0){ geo.sample(0,0,0,n,-1); continue; }
      const cxm=bx+step/2, cym=by+step/2, cj=ix(Math.min(gw-1,cxm|0),Math.min(gh-1,cym|0)), okc=flr[cj]>0, px=okc?cxm:fxx/cnt, py=okc?cym:fyy/cnt, jj=okc?cj:f;
      geo.sample(px*k, up?.012:(lvl[jj]?H:H-rooms[flr[jj]-1].cap)-.012, py*k, n, flr[jj]-1); }
    const p={id:geo.patches.length,nu,nv,s0,ax:0,ay:0,step,area:step*k*step*k}; geo.patches.push(p); return {p,fn:(x,y,z)=>[(x/k-fx0)/step,(z/k-fy0)/step]}; };
  const LF=plane(2,true), LC=plane(4,false);
  rooms.forEach(R=>{ if(R.skip) return; const id=R.i+1; let x0=gw,y0=gh,x1=0,y1=0;
    for(let y=fy0;y<fy1;y++) for(let x=fx0;x<fx1;x++) if(flr[ix(x,y)]===id){ if(x<x0)x0=x; if(x>=x1)x1=x+1; if(y<y0)y0=y; if(y>=y1)y1=y+1; }
    if(x1<=x0) return; R.fb=[x0,y0,x1,y1];
    const fm=st.floor(R);
    [rects,rects2].forEach((cut,q)=>cut((x,y)=>flr[ix(x,y)]===id,x0,y0,x1,y1).forEach(r=>geo.rect(fm,[r[0]*k,-.003*q,r[1]*k],[(r[2]-r[0])*k,0,0],[0,0,(r[3]-r[1])*k],[0,1,0],[r[0]*k,r[1]*k,r[2]*k,r[3]*k],LF)));
    if(R.type===12) return;                                          // терраса под открытым небом
    const low=H-R.cap;
    for(const lv of [0,1]){ const yc=lv?H:low; [rects,rects2].forEach((cut,q)=>cut((x,y)=>flr[ix(x,y)]===id&&lvl[ix(x,y)]===lv,x0,y0,x1,y1).forEach(r=>geo.rect('ceil',[r[0]*k,yc+.003*q,r[1]*k],[(r[2]-r[0])*k,0,0],[0,0,(r[3]-r[1])*k],[0,-1,0],[r[0]*k,r[1]*k,r[2]*k,r[3]*k],LC))); } });
  // крыша для карты теней: сплошная плита чуть ниже верха стен, чтобы солнце не просачивалось в стыки стен и потолка; над террасой её нет
  rects((x,y)=>{ const j=ix(x,y), f=flr[j]; return f?rooms[f-1].type!==12:!!(wall[j]||inside[j]); },0,0,gw,gh).forEach(r=>geo.rect('roof',[(r[0]-1)*k,H-.004,(r[1]-1)*k],[(r[2]-r[0]+2)*k,0,0],[0,0,(r[3]-r[1]+2)*k],[0,-1,0],null,null,-1));
  // подложка под полом: тёмная, чтобы стыки не светились небом; за край балкона и за остекление не выходит
  rects((x,y)=>{ const j=ix(x,y); return !!(flr[j]||wall[j]); },0,0,gw,gh).forEach(r=>geo.rect('under',[r[0]*k,-.04,r[1]*k],[(r[2]-r[0])*k,0,0],[0,0,(r[3]-r[1])*k],[0,1,0],null,null,-1));

  return {S,geo,faces,portals,blocks,posts,trays,wins,leaves,flr,lvl,fb:[fx0,fy0,fx1,fy1],LF:LF.p,LC:LC.p,k,H,DROP};
};
})(typeof self!=='undefined'?self:globalThis);
