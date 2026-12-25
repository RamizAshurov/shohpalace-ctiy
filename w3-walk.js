/* Шоҳ Палас: 3D-прогулка по квартире. Ходьба.
   W3.nav(sc)   — сетка проходимости: где может стоять человек, расстояние до ближайшей преграды, путь между точками.
   W3.walk(opt) — прогулка целиком: строит квартиру, считает свет в фоне, слушает клавиши, мышь и палец, рисует кадры.
   Нужны w3-scene.js, w3-furn.js, w3-bake.js, w3-gl.js. Сторонних библиотек нет. */
(function(root){
'use strict';
const W3 = root.W3 = root.W3 || {};
const CS = .05;            // ячейка сетки проходимости, м
const RAD = .23;           // человек — круг такого радиуса
const EYE = 1.6;           // высота глаз, м

/* ---------- сетка проходимости ---------- */
W3.nav = function(sc){
  const G=sc.S.G, k=sc.k, f=Math.max(1,Math.round(CS/k)), w=Math.ceil(G.gw/f), h=Math.ceil(G.gh/f), n=w*h, rooms=sc.S.rooms;
  const floor=new Uint8Array(n), free=new Uint8Array(n), room=new Int16Array(n).fill(-1);
  for(let j=0;j<h;j++) for(let i=0;i<w;i++){ let ok=1, r=-1;
    for(let b=0;b<f&&ok;b++) for(let a=0;a<f;a++){ const x=i*f+a, y=j*f+b, v=x<G.gw&&y<G.gh?sc.flr[y*G.gw+x]:0; if(!v){ ok=0; break; } r=v-1; }
    if(ok&&rooms[r]&&!rooms[r].skip){ floor[j*w+i]=1; free[j*w+i]=1; room[j*w+i]=r; } }
  // закрытые двери, глухие части остекления, ограждения балконов (в ячейках чертежа)
  sc.blocks.forEach(b=>{ const x0=b.hor?b.t0:b.q0, x1=b.hor?b.t1:b.q1, y0=b.hor?b.q0:b.t0, y1=b.hor?b.q1:b.t1;
    for(let j=Math.max(0,Math.floor(y0/f));j<Math.min(h,Math.ceil(y1/f));j++) for(let i=Math.max(0,Math.floor(x0/f));i<Math.min(w,Math.ceil(x1/f));i++){ free[j*w+i]=0; floor[j*w+i]=0; } });
  // мебель, подоконные стены, полотна дверей: всё, во что упирается идущий человек
  sc.geo.occ.forEach(o=>{ const cx=o[0], cz=o[1], hw=o[2]/2+CS*.35, hd=o[3]/2+CS*.35, a=o[4]||0; if(o[7]||o[5]>1.75||o[6]<.2) return;
    const ca=Math.cos(a), sa=Math.sin(a), ex=Math.abs(ca)*hw+Math.abs(sa)*hd, ez=Math.abs(sa)*hw+Math.abs(ca)*hd;
    for(let j=Math.max(0,Math.floor((cz-ez)/CS));j<=Math.min(h-1,Math.floor((cz+ez)/CS));j++) for(let i=Math.max(0,Math.floor((cx-ex)/CS));i<=Math.min(w-1,Math.floor((cx+ex)/CS));i++){
      const dx=(i+.5)*CS-cx, dz=(j+.5)*CS-cz, lx=dx*ca+dz*sa, lz=-dx*sa+dz*ca; if(Math.abs(lx)<=hw&&Math.abs(lz)<=hd) free[j*w+i]=0; } });
  // стекло душа, полки с одеждой, стулья у острова, торшеры: видно насквозь, но не пройти
  (sc.panes||[]).forEach(p=>{ for(let j=Math.max(0,Math.floor(p[1]/f));j<Math.min(h,Math.ceil(p[3]/f));j++) for(let i=Math.max(0,Math.floor(p[0]/f));i<Math.min(w,Math.ceil(p[2]/f));i++) free[j*w+i]=0; });
  // что закрывает обзор на высоте глаз: шкафы, холодильник, открытые полотна дверей
  const see=new Uint8Array(floor);
  sc.geo.occ.forEach(o=>{ if(o[5]>1.45||o[6]<1.7) return; const cx=o[0], cz=o[1], hw=o[2]/2+CS*.5, hd=o[3]/2+CS*.5, a=o[4]||0, ca=Math.cos(a), sa=Math.sin(a), ex=Math.abs(ca)*hw+Math.abs(sa)*hd, ez=Math.abs(sa)*hw+Math.abs(ca)*hd;
    for(let j=Math.max(0,Math.floor((cz-ez)/CS));j<=Math.min(h-1,Math.floor((cz+ez)/CS));j++) for(let i=Math.max(0,Math.floor((cx-ex)/CS));i<=Math.min(w-1,Math.floor((cx+ex)/CS));i++){
      const dx=(i+.5)*CS-cx, dz=(j+.5)*CS-cz, lx=dx*ca+dz*sa, lz=-dx*sa+dz*ca; if(Math.abs(lx)<=hw&&Math.abs(lz)<=hd) see[j*w+i]=0; } });
  // точное расстояние от центра каждой свободной ячейки до ближайшей занятой (в метрах)
  const INF=1e12, d2=new Float64Array(n), fcol=new Float64Array(Math.max(w,h)), vv=new Int32Array(Math.max(w,h)), zz=new Float64Array(Math.max(w,h)+1), out=new Float64Array(Math.max(w,h));
  const edt1=len=>{ let q=0; vv[0]=0; zz[0]=-INF; zz[1]=INF;
    for(let i=1;i<len;i++){ let s; for(;;){ const p=vv[q]; s=((fcol[i]+i*i)-(fcol[p]+p*p))/(2*i-2*p); if(s<=zz[q]&&q>0) q--; else break; } q++; vv[q]=i; zz[q]=s; zz[q+1]=INF; }
    q=0; for(let i=0;i<len;i++){ while(zz[q+1]<i) q++; const p=vv[q]; out[i]=(i-p)*(i-p)+fcol[p]; } };
  for(let i=0;i<n;i++) d2[i]=free[i]?INF:0;
  for(let i=0;i<w;i++){ for(let j=0;j<h;j++) fcol[j]=d2[j*w+i]; edt1(h); for(let j=0;j<h;j++) d2[j*w+i]=out[j]; }
  for(let j=0;j<h;j++){ for(let i=0;i<w;i++) fcol[i]=d2[j*w+i]; edt1(w); for(let i=0;i<w;i++) d2[j*w+i]=out[i]; }
  const D=new Float32Array(n); for(let i=0;i<n;i++) D[i]=free[i]?Math.max(0,Math.sqrt(d2[i])*CS-CS*.5):0;
  const at=(x,z)=>{ const i=Math.floor(x/CS), j=Math.floor(z/CS); return i<0||j<0||i>=w||j>=h?-1:j*w+i; };
  // расстояние до преграды в любой точке: плавно между центрами ячеек
  const dist=(x,z)=>{ const u=x/CS-.5, v=z/CS-.5, i=Math.floor(u), j=Math.floor(v); if(i<0||j<0||i>=w-1||j>=h-1) return 0; const a=u-i, b=v-j, q=j*w+i;
    return (D[q]*(1-a)+D[q+1]*a)*(1-b)+(D[q+w]*(1-a)+D[q+w+1]*a)*b; };
  const ok=(x,z,m)=>dist(x,z)>=RAD+(m||0);
  /* шаг с упором: если дальше преграда, человек скользит вдоль неё */
  const move=(px,pz,dx,dz)=>{ const len=Math.hypot(dx,dz); if(len<1e-7) return [px,pz]; const steps=Math.max(1,Math.ceil(len/.04)); dx/=steps; dz/=steps;
    for(let s=0;s<steps;s++){ let x=px+dx, z=pz+dz, d=dist(x,z);
      if(d<RAD){ for(let it=0;it<5&&d<RAD;it++){ const e=.02, gx=dist(x+e,z)-dist(x-e,z), gz=dist(x,z+e)-dist(x,z-e), gl=Math.hypot(gx,gz); if(gl<1e-6) break; const p=RAD-d+.002; x+=gx/gl*p; z+=gz/gl*p; d=dist(x,z); }
        if(d<RAD-.003){ if(dist(px+dx,pz)>=RAD){ x=px+dx; z=pz; } else if(dist(px,pz+dz)>=RAD){ x=px; z=pz+dz; } else break; } }
      px=x; pz=z; }
    return [px,pz]; };
  /* ближайшее место, где можно встать, не дальше lim метров; same — только в комнате с этим номером */
  const snap=(x,z,lim,same,dd)=>{ const ci=Math.floor(x/CS), cj=Math.floor(z/CS), R=Math.ceil((lim||1)/CS); let best=-1, bd=1e9;
    for(let j=Math.max(1,cj-R);j<=Math.min(h-2,cj+R);j++) for(let i=Math.max(1,ci-R);i<=Math.min(w-2,ci+R);i++){ const q=j*w+i; if(D[q]<RAD+.03||(same!=null&&room[q]!==same)||(dd&&dd[q]>1e8)) continue;
      const d=Math.hypot(i-ci,j-cj)-Math.min(8,(D[q]-RAD)/CS)*.35; if(d<bd){ bd=d; best=q; } }
    return best<0?null:[(best%w+.5)*CS,(Math.floor(best/w)+.5)*CS]; };
  /* кратчайший путь с запасом от стен и мебели. Возвращает точки пути или null */
  const NB=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.4142],[1,-1,1.4142],[-1,1,1.4142],[-1,-1,1.4142]];
  const gS=new Float64Array(n), from=new Int32Array(n), mark=new Uint32Array(n); let stamp=0;   // стоимость хранится с двойной точностью: с одинарной равные пути перезаписывали друг друга без конца
  let thr=RAD+.012; const walkable=q=>D[q]>=thr;
  const pen=q=>{ const d=D[q]; return d>=.55?1:1+(.55-d)*(.55-d)*14+(d<RAD+.012?60:0); };      // узкое место — только если иначе никак
  // сначала обычный путь с запасом; если его нет (человек протиснулся с клавиш в угол за кадкой или креслом), разрешаем узкие места, через которые он туда попал
  const path=(x0,z0,x1,z1)=>{ let P=pathT(x0,z0,x1,z1); if(!P){ thr=RAD-.012; P=pathT(x0,z0,x1,z1); thr=RAD+.012; } return P; };
  const pathT=(x0,z0,x1,z1)=>{ let s=at(x0,z0); const t=at(x1,z1); if(s<0||t<0||!walkable(t)) return null; if(s===t) return [[x0,z0],[x1,z1]];
    // человек стоит вплотную к стене или мебели (туда можно дойти с клавиш): путь начинаем с ближайшей свободной ячейки, до которой от него можно шагнуть по прямой
    let pre=false; if(!walkable(s)){ const si=s%w, sj=(s-si)/w; let bd=1e9, bq=-1;
      for(let b=-9;b<=9;b++) for(let a=-9;a<=9;a++){ const i=si+a, j=sj+b; if(i<0||j<0||i>=w||j>=h) continue; const q=j*w+i; if(!walkable(q)) continue; const cx=(i+.5)*CS, cz=(j+.5)*CS, dd=Math.hypot(cx-x0,cz-z0); if(dd>=bd) continue;
        let free2=true; for(let u=.02;u<dd;u+=.02){ if(dist(x0+(cx-x0)*u/dd,z0+(cz-z0)*u/dd)<RAD-.012){ free2=false; break; } } if(free2){ bd=dd; bq=q; } }
      if(bq<0) return null; s=bq; pre=true; if(s===t) return [[x0,z0],[x1,z1]]; }
    stamp++; const heap=[], hk=[], ti=t%w, tj=Math.floor(t/w);
    const push=(q,kf)=>{ let i=heap.length; heap.push(q); hk.push(kf); while(i>0){ const p=(i-1)>>1; if(hk[p]<=kf) break; heap[i]=heap[p]; hk[i]=hk[p]; i=p; } heap[i]=q; hk[i]=kf; };
    const pop=()=>{ const top=heap[0], q=heap.pop(), kf=hk.pop(), len=heap.length; if(len){ let i=0; for(;;){ let c=2*i+1; if(c>=len) break; if(c+1<len&&hk[c+1]<hk[c]) c++; if(hk[c]>=kf) break; heap[i]=heap[c]; hk[i]=hk[c]; i=c; } heap[i]=q; hk[i]=kf; } return top; };
    const hf=q=>{ const dx=Math.abs(q%w-ti), dy=Math.abs(Math.floor(q/w)-tj); return (Math.max(dx,dy)+.4142*Math.min(dx,dy)); };
    gS[s]=0; from[s]=-1; mark[s]=stamp; push(s,hf(s)); let found=false, guard=0;
    while(heap.length){ const q=pop(); if(q===t){ found=true; break; } if(++guard>n*4) break; const qi=q%w, qj=(q-qi)/w, g=gS[q];
      for(let m=0;m<8;m++){ const b=NB[m], i=qi+b[0], j=qj+b[1]; if(i<0||j<0||i>=w||j>=h) continue; const p=j*w+i; if(!walkable(p)&&p!==s) continue;
        // шаг наискосок: по обе стороны должно быть свободно, а в середине шага (на стыке четырёх ячеек) человек должен проходить. Иначе узкий косой проход превращается в цепочку ячеек, между которыми нет пути
        if(m>3){ const o1=qj*w+i, o2=j*w+qi; if(!free[o1]||!free[o2]||(D[q]+D[p]+D[o1]+D[o2])/4<Math.min(RAD+.006,thr)) continue; }
        const ng=g+b[2]*pen(p); if(mark[p]===stamp&&gS[p]<=ng+1e-9) continue; gS[p]=ng; from[p]=q; mark[p]=stamp; push(p,ng+hf(p)); } }
    if(!found) return null;
    const cells=[]; for(let q=t;q>=0;q=from[q]) cells.push(q); cells.reverse();
    const P=cells.map(q=>[(q%w+.5)*CS,(Math.floor(q/w)+.5)*CS]); if(pre) P.unshift([x0,z0]); else P[0]=[x0,z0]; P[P.length-1]=[x1,z1];
    // спрямление: убираем лишние точки, пока между оставшимися можно пройти с тем же запасом
    const clear=(a,b)=>{ const L=Math.hypot(b[0]-a[0],b[1]-a[1]), m=Math.max(1,Math.ceil(L/.025)), need=Math.min(.42,Math.min(dist(a[0],a[1]),dist(b[0],b[1])))-.02;
      for(let i=1;i<m;i++){ const u=i/m; if(dist(a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u)<Math.max(RAD+.01,need)) return false; } return true; };
    const outP=[P[0]]; let a=0; while(a<P.length-1){ let b=Math.min(P.length-1,a+1), lo=a+1, hi=P.length-1;
      // самая дальняя точка, до которой видно по прямой (поиск делением, потом шаг назад для надёжности)
      while(lo<=hi){ const mid=(lo+hi)>>1; if(clear(P[a],P[mid])){ b=mid; lo=mid+1; } else hi=mid-1; }
      outP.push(P[b]); a=b; }
    return outP; };
  /* расстояния по проходимым ячейкам от точки до всех остальных (для порядка обхода комнат) */
  const flood=(x,z)=>{ const dd=new Float32Array(n).fill(1e9), s=at(x,z); if(s<0) return dd; let cur=[s]; dd[s]=0;
    while(cur.length){ const nx=[]; for(const q of cur){ const qi=q%w, qj=(q-qi)/w, g=dd[q]; for(let m=0;m<4;m++){ const i=qi+NB[m][0], j=qj+NB[m][1]; if(i<0||j<0||i>=w||j>=h) continue; const p=j*w+i; if(!walkable(p)||dd[p]<=g+1) continue; dd[p]=g+1; nx.push(p); } } cur=nx; }
    return dd; };
  // направление, в котором от точки видно дальше всего; pref — желаемое направление, wgt — насколько оно важно
  // луч, упёршийся в шкаф или открытое полотно, считается короче: смотреть в шкаф скучнее, чем в стену с окном.
  // wide — вид от входа: учитываем лучи пошире и не выбираем направление, где сбоку вплотную преграда
  const bestYaw=(x,z,pref,wgt,only,wide)=>{ let best=pref||0, bs=-1; const N=24, len=new Float32Array(N), raw=new Float32Array(N);
    for(let i=0;i<N;i++){ const a=i/N*2*Math.PI, dx=Math.cos(a), dz=Math.sin(a); let t=0, q=-1; while(t<9){ q=at(x+dx*t,z+dz*t); if(q<0||!see[q]||(only!=null&&room[q]!==only&&t>.25)) break; t+=.05; }
      raw[i]=t; len[i]=t<9&&q>=0&&floor[q]&&!see[q]?t*.55:t; }
    for(let i=0;i<N;i++){ const a=i/N*2*Math.PI, L=d=>len[(i+N+d)%N]; let sc2=wide?(.5*L(-2)+L(-1)+2*L(0)+L(1)+.5*L(2))/5:(L(-1)+2*L(0)+L(1))/4;
      if(wide) sc2*=.55+.45*Math.min(1,Math.min(raw[(i+N-3)%N],raw[(i+3)%N],raw[(i+N-2)%N],raw[(i+2)%N])/1.1);
      sc2*=pref==null?1:1+wgt*Math.cos(a-pref); if(sc2>bs){ bs=sc2; best=a; } }
    return best; };
  // сколько свободно по бокам от взгляда на высоте глаз (до стены, шкафа, полотна двери), не больше метра
  const side=(x,z,yaw)=>{ let m=1; for(const da of [-1.5708,-.7854,.7854,1.5708]){ const dx=Math.cos(yaw+da), dz=Math.sin(yaw+da); let t=0; while(t<1){ const q=at(x+dx*t,z+dz*t); if(q<0||!see[q]) break; t+=.05; } if(t<m) m=t; } return m; };
  // сколько свободно перед глазами (лучи до 35° влево и вправо от оси взгляда), не больше двух метров: если там близко стена, она займёт полкадра
  const front=(x,z,yaw)=>{ let m=2; for(const da of [-.61,-.35,-.12,.12,.35,.61]){ const dx=Math.cos(yaw+da), dz=Math.sin(yaw+da); let t=0; while(t<2){ const q=at(x+dx*t,z+dz*t); if(q<0||!see[q]) break; t+=.05; } if(t<m) m=t; } return m; };
  /* маленькая комната (санузел, гардероб, прачечная) и кухня: где встать и куда смотреть, чтобы главное было в кадре.
     foci — точки [x,z,вес] от расстановки мебели; встаём подальше от них (не дальше far метров), обычно у двери, но не под душ */
  const poseFor=(ri,foci,dd,far)=>{ if(!foci||!foci.length) return null; let best=null, bs=0; const cap=far||2.6, wet=(sc.wet||[]).filter(r=>r[0]===ri);
    for(let j=1;j<h-1;j++) for(let i=1;i<w-1;i++){ const q=j*w+i; if(room[q]!==ri||D[q]<RAD+.03||(dd&&dd[q]>1e8)) continue; const x=(i+.5)*CS, z=(j+.5)*CS; let sx=0, sz=0, sum=0, top=null, tw=0, td=1, th=1.1;
      for(const f of foci){ const dx=f[0]-x, dz=f[1]-z, d=Math.hypot(dx,dz); if(d<.75) continue; let vis=true; for(let t=.1;t<d-.4;t+=.05){ const p=at(x+dx/d*t,z+dz/d*t); if(p<0||!see[p]){ vis=false; break; } } if(!vis) continue;
        const front=f.length>4?Math.max(0,-(dx*f[3]+dz*f[4])/d):1, g=f[2]*(far?Math.sqrt(Math.min(d,cap))*Math.min(1,d*d/6.2)*(.2+.8*front):Math.min(d,cap)*(.35+.65*front)); sum+=g; sx+=dx/d*g; sz+=dz/d*g; if(f[2]>tw){ tw=f[2]; top=[dx/d,dz/d]; td=d; th=f[5]||1.1; } }
      if(!sum) continue; let yaw=Math.atan2(sz,sx); const ta=Math.atan2(top[1],top[0]); let dy=yaw-ta; while(dy>Math.PI) dy-=2*Math.PI; while(dy<-Math.PI) dy+=2*Math.PI; if(Math.abs(dy)>.38) yaw=ta+Math.sign(dy)*.38;   // главная вещь остаётся ближе к середине кадра
      const inWet=wet.some(r=>x>r[1]*k&&z>r[2]*k&&x<r[3]*k&&z<r[4]*k), sc2=sum*(.7+.3*Math.min(1,(D[q]-RAD)/.25))*(inWet?.4:1)*(far&&sum*1.0001>bs?.3+.7*Math.min(1,front(x,z,yaw)/1.7):1); if(sc2>bs){ bs=sc2; best=[x,z,yaw,-Math.min(.42,Math.max(.04,Math.atan((1.6-th)/td)))]; } }
    return best; };
  /* комната от 7 м² и терраса: откуда она красивее всего с первого взгляда. Перебираем места, где можно встать, и направления через 5°.
     Хорошо, когда главное (кровать, диван, стол, кухня) целиком в кадре, повёрнуто к нам лицом и ничем не закрыто, рядом видно окно, взгляд уходит вглубь,
     а вплотную перед глазами нет стены или шкафа. asp — ширина кадра к высоте: на телефоне в кадр помещается меньше. Возвращает [x,z,поворот,наклон,оценка,что видно].
     skip — что уже хорошо видно в первом виде (оно весит меньше), away — куда смотрит первый вид: второй смотрит в другую сторону, не ближе 80°,
     from — где стоит первый вид: второй не ближе метра от него */
  const poseBig=(ri,dd,asp,skip,away,from)=>{ const R=rooms[ri], tv=Math.tan(W3.fovOf(asp)*Math.PI/360), th=tv*asp, N=72, TA=2*Math.PI/N, LIM=1.45;
    const hs=((sc.heroes||{})[ri]||[]).map((o,i)=>{ const q=o.q, c=[(q[0][0]+q[2][0])/2,(q[0][1]+q[2][1])/2], in8=p=>[c[0]+(p[0]-c[0])*.8,c[1]+(p[1]-c[1])*.8]; return {q,c,n:o.n,w:o.w*(skip&&skip[i]>.6?.12:1),h:o.h,all:!!o.all,flat:Math.hypot(q[3][0]-q[0][0],q[3][1]-q[0][1])<.5,pts:[[c,.2],[in8([(q[0][0]+q[1][0])/2,(q[0][1]+q[1][1])/2]),.2],[in8(q[0]),.2],[in8(q[1]),.2],[in8(q[2]),.1],[in8(q[3]),.1]]}; });      // сторона у стены (изголовье, спинка) важнее края
    const wn=sc.portals.filter(p=>p.room===ri).map(p=>({a:[p.o[0],p.o[2]],b:[p.o[0]+p.U[0],p.o[2]+p.U[2]],n:[p.n[0],p.n[2]]}));
    // открытые края террасы: там вид на город
    if(R.out) sc.S.ops.forEach(o=>{ if(o.type!=='rail'||o.a!==ri) return; const c=(o.c-(o.hor?G.gy0:G.gx0))*k, t0=(o.t0-(o.hor?G.gx0:G.gy0))*k, t1=(o.t1-(o.hor?G.gx0:G.gy0))*k; wn.push(o.hor?{a:[t0,c],b:[t1,c],n:[0,-o.nrm]}:{a:[c,t0],b:[c,t1],n:[-o.nrm,0]}); });
    if(!hs.length&&!wn.length) return null;
    const HALL=R.type===6, KH=HALL?.5:1, KD=HALL?5.5:2.2, top=HALL||skip?-1:hs.reduce((m,o,i)=>o.w>2.3&&(m<0||o.w>hs[m].w)?i:m,-1);      // холл красив глубиной, комната — мебелью; top — главное: спальня без кровати в кадре не спальня
    // торшеры, высокие растения, стеллажи: сквозь них видно, но вплотную перед глазами они закрывают кадр
    const thin=(sc.panes||[]).map(p=>[(p[0]+p[2])/2*k,(p[1]+p[3])/2*k]).concat(sc.tall||[]);
    // внутри ли пятна вещи (с запасом): шкаф и кухня сами закрывают обзор, луч должен дойти до них, а не сквозь них
    const inQ=(q,x,z)=>{ const ux=q[1][0]-q[0][0], uz=q[1][1]-q[0][1], vx=q[3][0]-q[0][0], vz=q[3][1]-q[0][1], lu=Math.hypot(ux,uz)||1, lv=Math.hypot(vx,vz)||1, a=((x-q[0][0])*ux+(z-q[0][1])*uz)/lu, b=((x-q[0][0])*vx+(z-q[0][1])*vz)/lv; return a>-.12&&a<lu+.12&&b>-.12&&b<lv+.12; };
    const seen=(x,z,p,q)=>{ const dx=p[0]-x, dz=p[1]-z, d=Math.hypot(dx,dz); for(let t=.1;t<d-.08;t+=.07){ const px=x+dx/d*t, pz=z+dz/d*t, c=at(px,pz); if(c<0||!see[c]) return q&&inQ(q,px,pz)?1:0; } return 1; };
    const wrapA=a=>{ while(a>Math.PI) a-=2*Math.PI; while(a<-Math.PI) a+=2*Math.PI; return a; };
    let dmin=1e9; const cells=[]; for(let j=1;j<h-1;j++) for(let i=1;i<w-1;i++){ const q=j*w+i; if(room[q]!==ri||D[q]<RAD+.05||dd[q]>1e8) continue; if(dd[q]<dmin) dmin=dd[q]; if(j%3===1&&i%3===1) cells.push(q); }
    let best=null, bs=-1e9; const len=new Float32Array(N), eff=new Float32Array(N), inn=new Float32Array(N);
    for(const q of cells){ const x=(q%w+.5)*CS, z=(Math.floor(q/w)+.5)*CS; if(from&&Math.hypot(x-from[0],z-from[1])<1) continue;
      // лучи по кругу: сколько до стены или шкафа; окно и открытый край считаем далью
      for(let i=0;i<N;i++){ const a=i*TA, dx=Math.cos(a), dz=Math.sin(a); let t=0, own=0, c=-1, wc=0; while(t<8){ c=at(x+dx*t,z+dz*t); if(c<0||!see[c]) break; const r=room[c]; if(r===ri||r<0||rooms[r].out) own=t; else if(rooms[r].type===7) wc=1; t+=.08; }
        len[i]=t; inn[i]=Math.min(4,own)/4; eff[i]=wc?-1.5:t<8&&c>=0&&floor[c]&&!see[c]?t*.6:own+(t-own)*(HALL?.8:.4); }      // чужая комната в проёме хороша, но смотреть пришли на эту
      const W0=[]; for(const p of wn){ const mx=(p.a[0]+p.b[0])/2, mz=(p.a[1]+p.b[1])/2, d=Math.hypot(mx-x,mz-z)||1, c=((x-mx)*p.n[0]+(z-mz)*p.n[1])/d; if(c<.06) continue; const e=.12, pa=[p.a[0]+(p.b[0]-p.a[0])*e,p.a[1]+(p.b[1]-p.a[1])*e], pb=[p.b[0]+(p.a[0]-p.b[0])*e,p.b[1]+(p.a[1]-p.b[1])*e], nn=pt=>[pt[0]+p.n[0]*.22,pt[1]+p.n[1]*.22];
        const v=(seen(x,z,nn([mx,mz]))+seen(x,z,nn(pa))+seen(x,z,nn(pb)))/3; if(!v) continue; const A=Math.atan2(p.a[1]-z,p.a[0]-x), B=Math.atan2(p.b[1]-z,p.b[0]-x), s2=wrapA(B-A); W0.push({m:A+s2/2,r:Math.abs(s2)/2,v,c:Math.min(1,c/.35)});
        for(let i=0;i<N;i++) if(Math.abs(wrapA(i*TA-A-s2/2))<=Math.abs(s2)/2&&len[i]>=Math.hypot(mx-x,mz-z)*.5) eff[i]=Math.min(8,Math.max(eff[i],len[i]+3)); }
      const T0=[]; for(const p of thin){ const dx=p[0]-x, dz=p[1]-z, d=Math.hypot(dx,dz); if(d<1.75) T0.push([Math.atan2(dz,dx),4.5*(1-d/1.75),Math.asin(Math.min(.9,.22/d))]); }
      const H0=[]; hs.forEach((o,i)=>{ const dx=x-o.c[0], dz=z-o.c[1], d=Math.hypot(dx,dz)||1, c=(dx*o.n[0]+dz*o.n[1])/d; let v=0; for(const p of o.pts) if(seen(x,z,p[0],o.q)) v+=p[1]; if(v<.3) return;
        if(c<-.1&&!o.all&&!o.flat&&d<1.9) T0.push([Math.atan2(-dz,-dx),1.1*(1-d/1.9),0]);
        const face=o.all?1:o.flat?(c<.12?0:Math.min(1,(c-.12)/.4)):c<0?.16:Math.min(1,.45+c*1.2); if(!face) return; let near=1e9; const an=o.q.map(p=>{ const e=Math.hypot(p[0]-x,p[1]-z); if(e<near) near=e; return Math.atan2(p[1]-z,p[0]-x); });
        H0.push({i,o,d,an,g:KH*o.w*Math.pow(v,1.9)*face*Math.max(.3,Math.min(1,near+.1))}); });
      const base=-.11*(dd[q]-dmin)*CS-.6*(1-Math.min(1,(D[q]-RAD)/.18));
      for(let m=0;m<N;m++){ const yaw=m*TA; if(away!=null&&Math.abs(wrapA(yaw-away))<1.4) continue; let s=base, sw=0; const got=[];
        for(const e of H0){ let u0=1e9, u1=-1e9, out=0; for(const a of e.an){ const r=wrapA(a-yaw); if(Math.abs(r)>LIM){ out++; const u=Math.sign(r)*8; if(u<u0) u0=u; if(u>u1) u1=u; continue; } const u=Math.tan(r)/th; if(u<u0) u0=u; if(u>u1) u1=u; } if(out===4||u1<-.97||u0>.97) continue;
          const vis=Math.min(.97,u1)-Math.max(-.97,u0), part=Math.min(1,vis/Math.max(.02,u1-u0)), share=vis/2, uc=(Math.min(.97,u1)+Math.max(-.97,u0))/2;
          const g=Math.pow(part,1.6)*Math.min(1,share/.24)*(share>.72?1-(share-.72)*1.3:1)*(1-.32*uc*uc); s+=e.g*g; const ge=g*e.g/(e.o.w*KH); got.push([e.i,ge,uc,e.d,e.o.h]); if(e.i===top) s+=2.4*Math.min(1,ge/.5); }
        for(const e of W0){ const r=wrapA(e.m-yaw), lo=Math.max(-1.4,r-e.r), hi=Math.min(1.4,r+e.r); if(lo>=1.4||hi<=-1.4) continue; const a=Math.max(-1,Math.tan(lo)/th), b=Math.min(1,Math.tan(hi)/th); if(b>a) sw+=(b-a)/2*e.v*e.c; }
        s+=(R.out?2.6:1.7)*Math.min(1,sw/.3); for(const e of T0){ const r=Math.max(0,Math.abs(wrapA(e[0]-yaw))-e[2]); if(r<LIM&&Math.tan(r)/th<1.02) s-=e[1]; }
        // глубина кадра и то, что стоит вплотную: девять лучей поперёк кадра
        let dep=0; for(let i=-4;i<=4;i++){ const u=i/4.4, r=Math.atan(u*th), id=((Math.round((yaw+r)/TA)%N)+N)%N, t=len[id], lim=Math.abs(u)<.55?1.5:1.1; dep+=(Math.min(6,eff[id])/6*(HALL?.55:1)+(HALL?.45*inn[id]:0))*(1.3-.6*Math.abs(u))/9; if(t<lim) s-=.75*(1-t/lim); }
        s+=KD*dep; if(s>bs){ bs=s; let pw=0, pa=0; for(const g of got){ const o=hs[g[0]], k2=o.w*g[1]; pw+=k2; pa+=k2*Math.atan((EYE-g[4]*.5)/Math.max(1.2,g[3])); } const lo=asp<1?.1:.06; best=[x,z,yaw,-Math.min(.2,Math.max(lo,pw?pa/pw*.55:lo)),s,got]; } } }
    return best; };
  /* где встать при входе и место для осмотра в каждой комнате (null — в комнату не пройти) */
  const S=sc.S, toW=(px,py)=>[(px-G.gx0)*k,(py-G.gy0)*k];
  const place=()=>{ const mid=R=>toW((R.ir[0]+R.ir[2])/2,(R.ir[1]+R.ir[3])/2); let p=null, yaw=0;
    if(S.entry&&S.entryDir){ const e=toW(S.entry[0],S.entry[1]), d=S.entryDir; yaw=Math.atan2(d[1],d[0]); for(const m of [1.0,.75,1.4,.5,1.9]){ p=snap(e[0]+d[0]*m,e[1]+d[1]*m,.6); if(p) break; } }
    if(!p){ const hl=rooms.find(R=>R.type===6&&!R.skip&&R.ir)||rooms.find(R=>!R.skip&&R.ir); if(hl){ const c=mid(hl); p=snap(c[0],c[1],3,hl.i); } if(!p) p=[G.gw*k/2,G.gh*k/2]; }
    // место для осмотра: ближе к середине комнаты, но только там, куда от входа можно дойти
    let sy=bestYaw(p[0],p[1],yaw,.4,null,true);
    // первый вид: в пределах пары шагов от двери ищем место, откуда квартира видна дальше и перед глазами нет стены вплотную
    if(S.entry&&S.entryDir){ const e=toW(S.entry[0],S.entry[1]), d=S.entryDir, d0=flood(p[0],p[1]), home=room[at(p[0],p[1])];
      const deep=(x,z,a)=>{ let m=0; for(let i=-3;i<=3;i++){ const dx=Math.cos(a+i*.2), dz=Math.sin(a+i*.2); let t=0; while(t<6){ const q=at(x+dx*t,z+dz*t); if(q<0||!see[q]) break; t+=.05; } m+=t/7; } return m; };
      const rate=(x,z,a)=>front(x,z,a)*1.1+deep(x,z,a)*.55+side(x,z,a)*.8; let bs=rate(p[0],p[1],sy)+.35;
      for(let m=.5;m<=2.6;m+=.3) for(let u=-1.2;u<=1.21;u+=.3){ const x=e[0]+d[0]*m-d[1]*u, z=e[1]+d[1]*m+d[0]*u, q=at(x,z); if(q<0||room[q]!==home||D[q]<RAD+.06||d0[q]>1e8) continue;
        const a=bestYaw(x,z,yaw,.4,null,true), v=rate(x,z,a)-.12*Math.hypot(m-1,u); if(v>bs){ bs=v; p=[x,z]; sy=a; } } }
    const dd=flood(p[0],p[1]), anchors=rooms.map(R=>{ if(R.skip||!R.ir) return null; const c=mid(R); return snap(c[0],c[1],2.2,R.i,dd)||snap(c[0],c[1],6,R.i,dd); });
    // маленьким комнатам и кухне хватает одного места на любой экран, остальным вид подбирается под форму кадра
    const small=R=>!R.out&&(R.area<7||R.type===2), poses=rooms.map(R=>R.skip||!R.ir||!anchors[R.i]||!small(R)?null:poseFor(R.i,sc.foci&&sc.foci[R.i],dd,R.type===2?3.8:0)), kept={};
    const pose=(i,asp)=>{ const R=rooms[i]; if(!R||!anchors[i]) return null; if(small(R)) return poses[i]; const key=i+':'+Math.round(asp*6); return key in kept?kept[key]:(kept[key]=poseBig(i,dd,asp)); };
    /* второй вид большой комнаты для автоматической прогулки. Сначала то главное (диван, стол, кровать, кухня), что в первый вид не попало или видно
       в нём плохо; если всё главное уже показано, в комнате от 22 м² (в общей от 18 м²) смотрим в обратную сторону, когда вид оттуда не намного хуже первого.
       Встаём не ближе метра от первого места, иначе второго вида нет. В холле его нет: там одна дальняя перспектива */
    const kept2={}, MAIN=2.2;
    const pose2=(i,asp)=>{ const R=rooms[i], p1=pose(i,asp); if(!p1||!p1[5]||small(R)||R.area<16) return null; const key=i+':'+Math.round(asp*6); if(key in kept2) return kept2[key];
      const hs=(sc.heroes||{})[i]||[], was=[]; p1[5].forEach(g=>{ was[g[0]]=g[1]; });
      let p2=hs.some((o,j)=>o.w>=MAIN&&!(was[j]>.6))?poseBig(i,dd,asp,was,null,p1):null;
      if(p2&&!(p2[5]||[]).some(g=>hs[g[0]].w>=MAIN&&!(was[g[0]]>.6)&&g[1]>.5)) p2=null;
      if(!p2&&R.area>=(R.type<2?18:22)&&R.type!==6){ const q=poseBig(i,dd,asp,null,p1[2],p1); if(q&&q[4]>=p1[4]*.7) p2=q; }
      if(p2&&front(p2[0],p2[1],p2[2])<1) p2=null;                              // вплотную перед глазами стена или шкаф: такой вид не показываем
      return (kept2[key]=p2); };
    return {start:p,yaw:sy,anchors,poses,pose,pose2}; };
  return {w,h,n,CS,RAD,free,floor,room,D,at,dist,ok,move,snap,path,flood,bestYaw,side,front,place,roomAt:(x,z)=>{ const q=at(x,z); return q<0?-1:room[q]; }};
};

/* ---------- прогулка ---------- */
const clamp=(v,a,b)=>v<a?a:v>b?b:v, wrap=a=>{ a=(a+Math.PI)%(2*Math.PI); if(a<0) a+=2*Math.PI; return a-Math.PI; };
const QL=[{scale:1,msaa:4,planar:true,bloom:true},{scale:.8,msaa:4,planar:true,bloom:true},{scale:.8,msaa:4,planar:false,bloom:true},{scale:.62,msaa:0,planar:false,bloom:false}];

/* вертикальный угол обзора в градусах по форме кадра: на узком экране телефона шире, чтобы комната помещалась */
W3.fovOf = a=>clamp(2*Math.atan(Math.tan(36*Math.PI/180)/a)*180/Math.PI,62,84);
/* наклон взгляда [настоящий наклон камеры, сдвиг кадра]: до 0,2 рад кадр только сдвигается, поэтому стены и двери не заваливаются */
W3.tilt = p=>{ const s=clamp(p,-.2,.2); return [p-s,Math.tan(s)]; };
W3.walkOK = function(){ if(W3._ok!=null) return W3._ok; let ok=false;
  try{ const c=document.createElement('canvas'), gl=c.getContext('webgl2'); ok=!!gl; if(gl){ const e=gl.getExtension('WEBGL_lose_context'); if(e) e.loseContext(); } }catch(e){ ok=false; }
  return W3._ok=ok; };

/* opt: canvas, stage (элемент, по которому водят мышью и пальцем), P, X, mx, my, style (ключ оформления), bakeUrl (файл расчёта света для фонового потока),
        calm (движение в системе отключено), level (уровень качества 0–3, иначе подбирается сам), blocked() — true, пока поверх открыто другое окно,
        on: {step(text,p), ready(info), room(i), pose(x,z,yaw), mode(m), tap(sx,sy,ok), fail(code,err), lost()} */
W3.walk = function(opt){
  const on=opt.on||{}, canvas=opt.canvas, stage=opt.stage||canvas, emit=(n,...a)=>{ try{ on[n]&&on[n](...a); }catch(e){ root.console&&console.error(e); } };
  let dead=false, sc=null, S=null, view=null, nav=null, env=null, worker=null, raf=0, last=0, active=0, k=1;
  const cam={x:0,y:EYE,z:0,yaw:0,pitch:-.05,fov:62,room:-1};
  const tgt={yaw:0,pitch:-.05};           // куда камера доворачивается: мышь и палец задают цель, камера идёт к ней плавно
  const vel={f:0,s:0,w:0};                // скорость вперёд, вбок и поворота
  const keys=new Set(); let joy=null, auto=null, tourQ=null, tourT=0, level=opt.level==null?0:opt.level, fixed=opt.level!=null, perf=[], moved=false, curRoom=-2, anchors=[], poseOf=()=>null, pose2Of=()=>null, pan=null, settle=0, vy=0;
  const kick=n=>{ active=Math.max(active,n||45); };
  const yieldUI=()=>new Promise(r=>{ let done=false; const go=()=>{ if(!done){ done=true; r(); } }; requestAnimationFrame(()=>setTimeout(go,0)); setTimeout(go,120); });

  /* --- постройка --- */
  async function build(){
    emit('step','Строим стены',.04); await yieldUI(); if(dead) return;
    const st=W3.style(opt.style||'120'); S=W3.analyze(opt.P,opt.X,!!opt.mx,!!opt.my); W3.swings(S); W3.prepare(S); sc=W3.build(S,st); k=sc.k;
    emit('step','Расставляем мебель',.16); await yieldUI(); if(dead) return;
    env={sky:st.sky,sunCol:st.sunCol,cove:st.cove,floorAlb:st.floorAlb,wallAlb:st.wallAlb,lamps:[]}; W3.furnish(sc,st,env); sc.parts=sc.geo.finish(); env.sun=W3.sunFor(sc);
    nav=W3.nav(sc); place();
    if(!W3.gl(canvas,opt.keep)){ emit('fail','nogl'); return; }
    // свет считает фоновый поток, а страница тем временем рисует отделку: вместе это быстрее, чем по очереди
    const I=W3.bakePrep(sc,env); if(opt.rays){ I.rays=opt.rays; I.raysV=Math.max(6,opt.rays>>1); }
    let pa=0, pb=0; const prog=()=>emit('step',pa<1?'Готовим отделку':'Считаем свет',.22+.32*pa+.44*pb); prog();
    const light=bake(I,p=>{ pb=p; prog(); }); light.catch(()=>{});
    let t0=performance.now(); await yieldUI(); await W3.paint(sc,st.mats,()=>{ if(performance.now()-t0<40) return; return yieldUI().then(()=>{ t0=performance.now(); }); },p=>{ pa=p*.98; prog(); }); if(dead) return;
    view=W3.view(canvas,sc,st.mats,{maxDpr:opt.maxDpr||1.5,keep:!!opt.keep,eyeH:opt.eyeH}); if(!view){ emit('fail','nogl'); return; }
    view.quality(QL[level]); view.setSun(env.sun,st.sunCol.map(v=>v*.8));
    canvas.addEventListener('webglcontextlost',lost,false); pa=1; prog();
    let R; try{ R=await light; }catch(e){ if(!dead) emit('fail','bake',e); return; } if(dead) return;
    view.setLight(R); sc.geo=null;                                        // исходные массивы больше не нужны
    cam.room=nav.roomAt(cam.x,cam.z); view.frame(view0()); view.frame(view0());
    listen(); last=performance.now(); kick(90); raf=requestAnimationFrame(tick);
    emit('ready',{rooms:S.rooms.map((R,i)=>({i,type:R.type,area:R.area,skip:!!R.skip,out:!!R.out,can:!!anchors[i]})),level});
    roomNow(true);
  }
  // расчёт света: в фоновом потоке, чтобы страница не замирала; если поток не запустился — в самой странице
  function bake(I,on){ return new Promise((res,rej)=>{ let done=false, timer=0;
      const local=()=>{ if(done) return; done=true; clearTimeout(timer); if(worker){ try{ worker.terminate(); }catch(e){} worker=null; }
        setTimeout(()=>{ if(dead) return rej(new Error('closed')); try{ res(W3.bakeRun(I)); }catch(e){ rej(e); } },30); };
      if(!opt.bakeUrl||typeof Worker==='undefined'||opt.noWorker){ local(); return; }
      try{ worker=new Worker(opt.bakeUrl); }catch(e){ worker=null; local(); return; }
      const arm=ms=>{ clearTimeout(timer); timer=setTimeout(local,ms); };
      worker.onmessage=ev=>{ const m=ev.data||{}; if(done) return;
        if(m.done){ done=true; clearTimeout(timer); try{ worker.terminate(); }catch(e){} worker=null; res(m); }
        else if(m.p!=null){ arm(20000); on&&on(m.p); } };
      worker.onerror=()=>local();
      arm(9000); try{ worker.postMessage(I); }catch(e){ local(); } }); }

  /* --- где встать --- */
  function place(){ const pl=nav.place(); anchors=pl.anchors; poseOf=pl.pose; pose2Of=pl.pose2; cam.x=pl.start[0]; cam.z=pl.start[1]; cam.yaw=tgt.yaw=pl.yaw; }
  const bestYaw=(x,z,pref,wgt,only,wide)=>nav.bestYaw(x,z,pref,wgt,only,wide);
  const aspect=()=>canvas.clientWidth/Math.max(1,canvas.clientHeight)||1.6, fovFor=()=>W3.fovOf(aspect());
  const view0=()=>{ cam.fov=fovFor(); return cam; };

  /* --- путь до точки и до комнаты --- */
  function goTo(x,z,o){ o=o||{}; const P=nav.path(cam.x,cam.z,x,z); if(!P||P.length<2) return false; const Rg=o.room!=null?S.rooms[o.room]:null, pit=o.pit!=null?o.pit:Rg&&Rg.area<7&&!Rg.out?-.22:-.06;
    const L=[0]; for(let i=1;i<P.length;i++) L.push(L[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));
    let total=L[L.length-1]; if(o.room!=null&&cam.room!==o.room&&!o.whole){ // в чужую комнату заходим на шаг и смотрим внутрь
      let sIn=-1; for(let s=0;s<total;s+=.1){ const p=along(P,L,s); if(nav.roomAt(p[0],p[1])===o.room){ sIn=s; break; } }
      if(sIn>=0){ let st=sIn+Math.min(1.5,Math.max(.7,(total-sIn)*.55));
        // если сбоку вплотную стена или шкаф, идём дальше, пока вид не откроется
        while(st<total-.05){ const p=along(P,L,st), b=along(P,L,Math.max(0,st-.4)), hd=Math.atan2(p[1]-b[1],p[0]-b[0]), lk=o.look&&Math.hypot(o.look[0]-p[0],o.look[1]-p[1])>.6?Math.atan2(o.look[1]-p[1],o.look[0]-p[0]):hd;
          if(nav.side(p[0],p[1],hd)>=.5&&nav.front(p[0],p[1],lk)>=1) break; st+=.1; }
        total=Math.min(total,st);
        if(o.yaw==null&&o.look){ const e=along(P,L,total); if(Math.hypot(o.look[0]-e[0],o.look[1]-e[1])<=.6){ const b=along(P,L,Math.max(0,total-.5)); o=Object.assign({},o,{yaw:bestYaw(e[0],e[1],Math.atan2(e[1]-b[1],e[0]-b[0]),.5,o.room,true)}); } } } }
    if(total<.04){ if(o.yaw!=null){ tgt.yaw=cam.yaw+wrap(o.yaw-cam.yaw); settle=1.6; kick(90); } return true; }
    if(opt.calm){ const e=along(P,L,total), b=along(P,L,Math.max(0,total-.5)); let y=o.yaw; if(y==null) y=o.look&&Math.hypot(o.look[0]-e[0],o.look[1]-e[1])>.45?Math.atan2(o.look[1]-e[1],o.look[0]-e[0]):Math.atan2(e[1]-b[1],e[0]-b[0]);
      fade(()=>{ cam.x=e[0]; cam.z=e[1]; cam.yaw=tgt.yaw=cam.yaw+wrap(y-cam.yaw); tgt.pitch=cam.pitch=pit; vel.f=vel.s=vel.w=0; auto=null; const r=nav.roomAt(e[0],e[1]); if(r>=0) cam.room=r; roomNow(); if(o.then) o.then(); }); return true; }
    auto={P,L,total,pit,s:0,v:0,room:o.room,yaw:o.yaw,look:o.look,stuck:0,fast:total>9?Math.min(3.4,total/3.6):1.9,then:o.then}; mode(); kick(60); return true; }
  const along=(P,L,s)=>{ if(s<=0) return P[0]; const n=P.length; if(s>=L[n-1]) return P[n-1]; let i=1; while(L[i]<s) i++; const u=(s-L[i-1])/(L[i]-L[i-1]||1); return [P[i-1][0]+(P[i][0]-P[i-1][0])*u,P[i-1][1]+(P[i][1]-P[i-1][1])*u]; };
  function goRoom(i,then){ const a=anchors[i]; if(!a) return false; const R=S.rooms[i];
    moved=true;
    if(cam.room===i&&Math.hypot(a[0]-cam.x,a[1]-cam.z)<.35){ tgt.yaw=cam.yaw+wrap(bestYaw(a[0],a[1],cam.yaw+Math.PI*.6,.25,i)-cam.yaw); if(opt.calm) cam.yaw=tgt.yaw; else settle=1.6; kick(90); if(then) setTimeout(then,900); return true; }
    const ps=poseOf(i,aspect()); if(ps&&(cam.room!==i||Math.hypot(ps[0]-cam.x,ps[1]-cam.z)>.3)) return goTo(ps[0],ps[1],{room:i,yaw:ps[2],pit:ps[3],whole:true,then});
    return goTo(a[0],a[1],cam.room===i?{room:i,yaw:bestYaw(a[0],a[1],Math.atan2(a[1]-cam.z,a[0]-cam.x),.3,i),then}:{room:i,look:a,then}); }
  function fade(fn){ canvas.style.transition='opacity .16s'; canvas.style.opacity='0'; setTimeout(()=>{ if(dead) return; fn(); kick(30); canvas.style.opacity='1'; },170); }
  function stopAuto(){ pan=null; settle=0; if(auto){ auto=null; mode(); } if(tourQ){ tourQ=null; clearTimeout(tourT); mode(); } }
  const mode=()=>emit('mode',tourQ?'tour':auto?'auto':'free');
  /* обход всех комнат: каждый раз идём в ближайшую из тех, где ещё не были */
  function tour(onOff){ if(!onOff){ stopAuto(); return; } if(tourQ) return; tourQ=S.rooms.filter(R=>anchors[R.i]&&R.i!==cam.room).map(R=>R.i); mode(); nextStop(); }
  function nextStop(){ if(!tourQ) return; pan=null; if(!tourQ.length){ tourQ=null; mode(); emit('tourEnd'); return; }
    const dd=nav.flood(cam.x,cam.z), rank=t=>t<=2?0:t<=5?1:t>=11?2:t===6?3:4; let bi=0, bd=1e9, bg=9;
    tourQ.forEach((r,j)=>{ const a=anchors[r], d=dd[nav.at(a[0],a[1])], g=rank(S.rooms[r].type); if(g<bg||(g===bg&&d<bd)){ bg=g; bd=d; bi=j; } });
    const r=tourQ.splice(bi,1)[0], rest=next=>{ if(!tourQ) return; panStart(); tourT=setTimeout(next,2800); };
    // в просторной комнате после первого вида идём ко второму
    const second=()=>{ if(!tourQ) return; pan=null; const p2=cam.room===r?pose2Of(r,aspect()):null;
      if(!p2||Math.hypot(p2[0]-cam.x,p2[1]-cam.z)<.5||!goTo(p2[0],p2[1],{room:r,yaw:p2[2],pit:p2[3],whole:true,then:()=>rest(nextStop)})) nextStop(); };
    if(!goRoom(r,()=>rest(second))) nextStop(); }
  /* на остановке прогулки кадр не замирает и не уходит в сторону: после короткой паузы камера медленно поворачивается на 7–14° туда, где комната глубже,
     так что выбранный для комнаты вид остаётся в кадре. При настройке «меньше движения» камера стоит на месте */
  function panStart(){ if(opt.calm) return; const y0=tgt.yaw, d=wrap(bestYaw(cam.x,cam.z,y0,.55,cam.room)-y0), lead=Math.abs(y0-cam.yaw)>.03?Math.sign(y0-cam.yaw):0;      // камера ещё доворачивается: продолжаем в ту же сторону, а не назад
    let a=clamp(Math.abs(d)*.5,.12,.24), dir=lead||(Math.abs(d)>.05?Math.sign(d):nav.front(cam.x,cam.z,y0+.2)>=nav.front(cam.x,cam.z,y0-.2)?1:-1);
    if(nav.front(cam.x,cam.z,y0+dir*a)<1.1){ if(nav.front(cam.x,cam.z,y0-dir*a)>=1.1) dir=-dir; else a=.08; }
    pan={y0,a:dir*a,t:-.45,T:2.1}; kick(60); }

  /* --- кадр --- */
  function tick(now){ if(dead) return; raf=requestAnimationFrame(tick);
    const dtR=(now-last)/1000, dt=clamp(dtR,.001,.05); last=now;
    const busy=opt.blocked&&opt.blocked(); if(busy){ keys.clear(); joy=null; }
    // желаемое движение: клавиши и круг под пальцем
    let f=0, s=0, w=0; const run=keys.has('ShiftLeft')||keys.has('ShiftRight');
    if(keys.has('KeyW')||keys.has('ArrowUp')) f+=1; if(keys.has('KeyS')||keys.has('ArrowDown')) f-=1;
    if(keys.has('KeyD')) s+=1; if(keys.has('KeyA')) s-=1;
    if(keys.has('ArrowRight')||keys.has('KeyE')) w+=1; if(keys.has('ArrowLeft')||keys.has('KeyQ')) w-=1;
    if(joy){ f+=-joy.y; w+=joy.x*.85; }
    const manual=f||s||w; if(manual){ settle=0; if(auto||tourQ) stopAuto(); }
    if(auto) stepAuto(dt);
    else {
      const sp=run?2.7:1.55, a=1-Math.exp(-dt/.11), l=Math.hypot(f,s)||1, nf=f/Math.max(1,l), ns=s/Math.max(1,l);
      vel.f+=(nf*sp-vel.f)*a; vel.s+=(ns*sp*.8-vel.s)*a; vel.w+=(w*1.75-vel.w)*(1-Math.exp(-dt/.09));
      if(Math.abs(vel.w)>1e-4){ tgt.yaw+=vel.w*dt; }
      if(Math.abs(vel.f)>.004||Math.abs(vel.s)>.004){ const c=Math.cos(cam.yaw), sn=Math.sin(cam.yaw), dx=(c*vel.f-sn*vel.s)*dt, dz=(sn*vel.f+c*vel.s)*dt, p=nav.move(cam.x,cam.z,dx,dz);
        if(p[0]!==cam.x||p[1]!==cam.z){ cam.x=p[0]; cam.z=p[1]; moved=true; } kick(20); } else { vel.f=vel.s=0; }
    }
    if(pan){ pan.t+=dt; const u=clamp(pan.t/pan.T,0,1); tgt.yaw=pan.y0+pan.a*u*u*(3-2*u); kick(12); if(u>=1) pan=null; }
    /* камера доворачивается к цели. За рукой и клавишами сразу; когда идёт сама (путь до комнаты, остановка прогулки) — плавно:
       поворот разгоняется, идёт не быстрее 130° в секунду и мягко останавливается, без рывка в начале */
    const dy=tgt.yaw-cam.yaw, dp=tgt.pitch-cam.pitch, soft=!!(auto||pan||settle>0); if(settle>0) settle-=dt;
    if(Math.abs(dy)>2e-4||Math.abs(dp)>2e-4){
      if(soft){ const want=clamp(dy/.22,-2.3,2.3), up=Math.abs(want)>Math.abs(vy)&&want*vy>=0; vy+=clamp(want-vy,-(up?7:14)*dt,(up?7:14)*dt); let st=vy*dt; if(Math.abs(st)>=Math.abs(dy)){ st=dy; vy=0; } cam.yaw+=st; cam.pitch+=dp*(1-Math.exp(-dt/.2)); }
      else { const e=1-Math.exp(-dt/.055); cam.yaw+=dy*e; cam.pitch+=dp*e; vy=0; }
      kick(12); } else { cam.yaw=tgt.yaw; cam.pitch=tgt.pitch; vy=0; }
    if(active<=0) return; active--;
    const r=nav.roomAt(cam.x,cam.z); if(r>=0) cam.room=r; roomNow();
    const t0=performance.now(); view.frame(view0(),dt); emit('pose',cam.x,cam.z,cam.yaw);
    if(!fixed&&active>2){ perf.push(dtR); if(perf.length>=45){ perf.sort((a,b)=>a-b); const med=perf[22]; perf=[]; if(med>.034&&level<QL.length-1){ level++; view.quality(QL[level]); emit('level',level); } } }
  }
  function stepAuto(dt){ const A=auto, rem=A.total-A.s;
    // скорость: плавный разгон, торможение перед концом, медленнее на повороте
    const p0=along(A.P,A.L,A.s), ahead=along(A.P,A.L,Math.min(A.total,A.s+.9)), hd=Math.atan2(ahead[1]-p0[1],ahead[0]-p0[0]);
    let face=rem>.45?hd:null; if(rem<1.1){ const fy=A.yaw!=null?A.yaw:A.look&&Math.hypot(A.look[0]-cam.x,A.look[1]-cam.z)>.45?Math.atan2(A.look[1]-cam.z,A.look[0]-cam.x):null; if(fy!=null) face=fy; }
    if(face!=null) tgt.yaw=cam.yaw+wrap(face-cam.yaw); tgt.pitch+=(A.pit-tgt.pitch)*(1-Math.exp(-dt/.5));
    const turn=rem<1.1?0:Math.abs(wrap(hd-cam.yaw)), want=Math.min(A.fast*(turn>1.2?.22:turn>.5?.55:1),Math.sqrt(2*1.6*Math.max(0,rem))+.12);
    A.v+=clamp(want-A.v,-4*dt,2.2*dt); A.s=Math.min(A.total,A.s+A.v*dt);
    const q=along(A.P,A.L,A.s), p=nav.move(cam.x,cam.z,q[0]-cam.x,q[1]-cam.z), err=Math.hypot(q[0]-p[0],q[1]-p[1]);
    cam.x=p[0]; cam.z=p[1]; moved=true; kick(20);
    if(err>.35){ A.stuck+=dt; A.s=Math.max(0,A.s-A.v*dt); if(A.stuck>.8){ const then=A.then; auto=null; mode(); if(tourQ&&then) then(); return; } } else A.stuck=0;      // упёрлись: путь бросаем, но обход комнат идёт дальше
    if(rem<.02&&A.v<.2){ const then=A.then; auto=null; settle=1.6; vel.f=vel.s=0; mode(); if(then) then(); } }
  function roomNow(force){ if(cam.room!==curRoom||force){ curRoom=cam.room; emit('room',cam.room); } }

  /* --- мышь, палец, клавиши --- */
  let ptr=null; const offs=[];
  const listen=()=>{ const add=(t,ev,fn,o)=>{ t.addEventListener(ev,fn,o); offs.push(()=>t.removeEventListener(ev,fn,o)); };
    add(stage,'pointerdown',e=>{ if(e.button>0||ptr||e.target.closest('[data-w3-joy],button,a')) return; ptr={id:e.pointerId,x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,t:performance.now(),drag:false}; try{ stage.setPointerCapture(e.pointerId); }catch(er){} });
    add(stage,'pointermove',e=>{ if(!ptr||e.pointerId!==ptr.id) return; const dx=e.clientX-ptr.x, dy=e.clientY-ptr.y; ptr.x=e.clientX; ptr.y=e.clientY;
      if(!ptr.drag&&Math.hypot(e.clientX-ptr.x0,e.clientY-ptr.y0)>6){ ptr.drag=true; settle=0; stage.classList.add('drag'); if(auto||tourQ) stopAuto(); }
      if(ptr.drag){ const sv=cam.fov*Math.PI/180/Math.max(200,canvas.clientHeight)*1.15; tgt.yaw-=dx*sv; tgt.pitch=clamp(tgt.pitch+dy*sv,-.95,.95); moved=true; kick(30); } });
    const up=e=>{ if(!ptr||e.pointerId!==ptr.id) return; const p=ptr; ptr=null; stage.classList.remove('drag'); try{ stage.releasePointerCapture(e.pointerId); }catch(er){}
      if(e.type==='pointerup'&&!p.drag&&performance.now()-p.t<450) tap(e.clientX,e.clientY); };
    add(stage,'pointerup',up); add(stage,'pointercancel',up);
    add(document,'keydown',e=>{ if(e.ctrlKey||e.metaKey||e.altKey||(opt.blocked&&opt.blocked())) return; const t=e.target, tn=t&&t.tagName; if(tn==='INPUT'||tn==='TEXTAREA'||tn==='SELECT'||(t&&t.isContentEditable)) return;
      if(MOVE.has(e.code)){ keys.add(e.code); if(e.code.startsWith('Arrow')) e.preventDefault(); moved=true; kick(20); emit('key'); } });
    add(document,'keyup',e=>{ keys.delete(e.code); });
    add(root,'blur',()=>keys.clear()); add(document,'visibilitychange',()=>{ keys.clear(); last=performance.now(); });
    if(typeof ResizeObserver!=='undefined'){ const ro=new ResizeObserver(()=>kick(8)); ro.observe(canvas); offs.push(()=>ro.disconnect()); } else add(root,'resize',()=>kick(8)); };
  const MOVE=new Set(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight']);
  /* нажатие на картинку: идём к этому месту на полу */
  function tap(cx,cy){ const r=canvas.getBoundingClientRect(), nx=(cx-r.left)/r.width*2-1, ny=1-(cy-r.top)/r.height*2, th=Math.tan(cam.fov*Math.PI/360), asp=r.width/r.height;
    const tl=W3.tilt(cam.pitch), cp=Math.cos(tl[0]), sp=Math.sin(tl[0]), cy2=Math.cos(cam.yaw), sy=Math.sin(cam.yaw), F=[cy2*cp,sp,sy*cp], Rt=[-sy,0,cy2], U=[-cy2*sp,cp,-sy*sp];
    const up=ny*th+tl[1], d=[F[0]+Rt[0]*nx*th*asp+U[0]*up,F[1]+U[1]*up,F[2]+Rt[2]*nx*th*asp+U[2]*up], hl=Math.hypot(d[0],d[2]); if(hl<1e-4) return;
    const reach=d[1]<-.03?Math.min(14,EYE/-d[1]*hl):7, ux=d[0]/hl, uz=d[2]/hl; let t=0, lastOK=0;
    while(t<reach){ const q=nav.at(cam.x+ux*t,cam.z+uz*t); if(q<0||!nav.floor[q]) break; lastOK=t; t+=.025; }
    // показали на стену или окно: подходим на удобное расстояние, а не вплотную
    const far=t<reach?(lastOK>2?lastOK-.9:lastOK>1.2?lastOK-.6:Math.max(0,lastOK-(RAD+.04))):reach, p=nav.snap(cam.x+ux*far,cam.z+uz*far,.7);
    const ok=!!p&&Math.hypot(p[0]-cam.x,p[1]-cam.z)>.15&&(stopAuto(),goTo(p[0],p[1],{})); emit('tap',cx-r.left,cy-r.top,!!ok,p?Math.hypot(p[0]-cam.x,p[1]-cam.z):0); moved=true; }
  function lost(e){ e.preventDefault(); if(dead) return; cancelAnimationFrame(raf); raf=0; emit('lost'); }

  const api={
    cam, goRoom:i=>{ stopAuto(); return goRoom(i); }, tour, stop:stopAuto, kick,
    joy:(x,y)=>{ joy=x==null?null:{x:clamp(x,-1,1),y:clamp(y,-1,1)}; if(joy){ moved=true; kick(20); } },
    // точка квартиры в координатах чертежа (как их рисует план на странице)
    toPlan:(x,z)=>[S.tx(x/k+S.G.gx0),S.ty(z/k+S.G.gy0)],
    // повернуть взгляд на заданные углы (в радианах): для кнопок поворота и проверок
    look:(dyaw,dpitch)=>{ stopAuto(); tgt.yaw+=dyaw||0; tgt.pitch=clamp(tgt.pitch+(dpitch||0),-1.05,1.05); cam.yaw=tgt.yaw; cam.pitch=tgt.pitch; kick(8); },
    moved:()=>moved, level:()=>level, nav:()=>nav, scene:()=>sc, view:()=>view,
    frame:()=>{ if(view&&!dead){ view.frame(view0()); } },
    destroy(){ if(dead) return; dead=true; cancelAnimationFrame(raf); clearTimeout(tourT); offs.forEach(f=>f()); canvas.removeEventListener('webglcontextlost',lost,false);
      if(worker){ try{ worker.terminate(); }catch(e){} worker=null; } if(view){ try{ view.destroy(); }catch(e){} } view=null; sc=null; nav=null; S=null; }
  };
  build().catch(e=>{ if(!dead) emit('fail','build',e); });
  return api;
};
})(typeof self!=='undefined'?self:globalThis);
