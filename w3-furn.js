/* 3D-прогулка по квартире, часть 4: оформление — материалы, мебель, светильники.
   Оформление повторяет альбомы планировок застройщика по духу: светлые стены с молдингами, паркет ёлочкой или светлый мрамор,
   короб потолка с тёплой подсветкой, люстры, рейки из шпона, бархат. Мебель расставляется по правилам для каждого вида комнаты:
   у каждой двери остаётся свободный подход, а между дверями комнаты всегда остаётся проход не уже 60 см. */
(function(root){
'use strict';
const W3 = root.W3 = root.W3 || {};
const lin=c=>[Math.pow(c[0],2.2),Math.pow(c[1],2.2),Math.pow(c[2],2.2)];

/* палитры по альбомам застройщика. floor — тон паркета (ёлочка в общей комнате, спальнях, детской и гардеробе), kit — пол кухни: на фото альбомов 74а, 88б и 121 там мрамор.
   Двери в альбомах крашеные, светлые, с филёнками (в альбоме 74а оливковые): door — цвет полотна, если он не светлый */
const reroom=(r,map)=>{ const o={}; for(const i in map) o[map[i]]=r[i]; return o; };
/* планы «С мебелью» есть для блоков «В» и «З»: где на них стоит каждая вещь. Комната — по порядку в чертеже, вещь — [сторона, место вдоль неё, м]:
   N верх, S низ, W лево, E право, место считается от левого верхнего угла комнаты; 0 — такой вещи на плане нет. table — [x, y, мест, вдоль какой оси].
   fill — короб от стены до линии колонны (на плане он тоже есть): изголовье, телевизор или две кровати стоят у ровной стены. Третье число — наибольшая ширина (у bed — вместе с тумбами), четвёртое — глубина. В блоке «З» план отражён слева направо */
const PLAN={
  1:{sig:[21.75,19.27,14.65], r:{0:{bed:['N',3.36],desk:['N',.99],ward:['E',1.2],tv:['S',3.33],plant:['W',3.62],arm:0,bench:0,fill:[['N',3,4.9],['S',3.05,4.35]]}, 1:{tv:['N',2.5],arms:1,plant:['S',.3],plant2:['S',5.15],side:0}, 2:{run:['E',1.7],tall:['S',1.22],table:[1.8,1.95,6,'x'],plant:['W',.83]},
    3:{ward:['N',4.55],plant:['E',2.95]}, 4:{shower:['W',.62],basin:['N',1.32],wc:['W',1.75]}}},
  6:{sig:[21.75,19.27,14.65], r:{0:{bed:['S',3.36],desk:['S',.99],ward:['E',2.85],tv:['N',3.33],plant:['W',.35],arm:0,bench:0,fill:[['S',3,4.9],['N',3.05,4.35]]}, 1:{tv:['S',2.5],arms:1,plant:['N',.3],plant2:['N',5.15],side:0}, 2:{run:['E',2.3],tall:['N',1.22],table:[1.8,2.05,6,'x'],plant:['W',3.15]},
    3:{ward:['S',4.55],plant:['E',.45]}, 4:{shower:['W',1.56],basin:['S',1.32],wc:['W',.43]}}},
  2:{sig:[22.52,21.56,20.66], r:{1:{bed:['N',3.36],desk:['N',1.03],ward:['E',1.04],tv:['S',3.2],plant:['W',3.5],arm:0,bench:0}, 0:{tv:['N',3.9],tvw:2.2,arms:1,table:[1.02,1.7,8,'y'],plant:['S',.31],plant2:['S',6],side:0}, 2:{run:['E',3.6],table:[3.64,2.75,8,'y'],ktv:['W',2.4],plant:['N',2.82],plant2:['W',5.45]},
    3:{ward:['E',2.68],plant:['N',3.85],console:['W',1.65]}, 4:{shower:['N',.94,.96,.96],basin:['W',1.46,.6],wc:['N',1.92]}}},
  5:{sig:[22.52,21.56,20.66], r:{1:{bed:['S',3.36],desk:['S',.95],ward:['E',2.81],tv:['N',3.35],plant:['W',.35],arm:0,bench:0}, 0:{tv:['S',3.9],tvw:2.2,arms:1,table:[1.02,2,8,'y'],plant:['N',.31],plant2:['N',6],side:0}, 2:{run:['E',2.33],table:[3.64,3.17,8,'y'],ktv:['W',3.5],plant:['W',.45],plant2:['S',2.82]},
    3:{ward:['E',.9,1.56],plant:['S',3.85],bench:['E',2.2],console:['W',2.35]}, 4:{shower:['S',.94,.96,.96],basin:['W',.55,.6],wc:['S',1.92]}}},
  3:{sig:[23.62,22.35,21.78], r:{0:{run:['W',2.62],table:[1.97,2.4,8,'y'],ktv:['E',3.8],plant:['E',.35],tv:0}, 3:{tv:['S',2.08],tvw:1.9,arms:1,table:[4.9,1.85,8,'y'],plant:['N',5.62],side:0}, 2:{twin:1,bed:['S',2.85],desk:['S',.63],desk2:['S',5.2],ward:['N',.94],ward2:['N',4.65],tv:['N',2.79],shelf:0,pouf:0,plant:0,fill:[['S',1.45,2.95]]},
    1:{bed:['S',3.98,2.6],tv:['N',3.98],desk:['N',6.13],arm:['E',3.15],ward:['W',2.76],bench:0,plant:0,fill:[['N',2.95,4.4]]}, 4:{ward:['E',2.4,1.56]}, 5:{shower:['W',1.08,.98,1.4],wc:['S',2.95],bidet:['S',2.3],basin:['E',.5,.75],fill:[['W',.58,1.2]]}, 6:{shower:['N',.58,1.1,.9],wc:['N',1.78],basin:['W',1.38,.6]}}},
  4:{sig:[23.62,22.35,21.78], r:{0:{run:['W',3.31],table:[1.97,3.55,8,'y'],ktv:['E',2.2],plant:['E',5.6],tv:0}, 3:{tv:['N',2.08],tvw:1.9,arms:1,table:[4.9,1.85,8,'y'],plant:['S',5.62],side:0}, 2:{twin:1,bed:['N',2.85],desk:['N',.63],desk2:['N',5.2],ward:['S',.94],ward2:['S',4.65],tv:['S',2.79],shelf:0,pouf:0,plant:0,fill:[['N',1.45,2.95]]},
    1:{bed:['N',3.95,2.6],tv:['S',3.95],desk:['S',6.15],arm:['E',.88],ward:['W',1.28],bench:0,plant:0,fill:[['S',2.95,4.4]]}, 4:{ward:['E',1.4,1.56]}, 5:{shower:['W',.93,.98,1.4],wc:['N',3.35],bidet:['N',2.7],basin:['E',1.5,.75],fill:[['W',.8,1.43]]}, 6:{shower:['S',.58,1.1,.9],wc:['S',1.78],basin:['W',.32,.6]}}} };
/* этажи с балконами: те же квартиры, но спальня на 2 м короче и у комнат другой порядок; письменному столу места не остаётся.
   На плане «С мебелью» эти этажи отдельно не нарисованы, поэтому остальные комнаты повторяют его, а спальня — то, что из неё осталось */
const PLAN_B={ 1:{sig:[19.25,14.65,13.9], r:{...reroom(PLAN[1].r,{1:0,2:1,3:3,4:4}), 2:{bed:['N',1.98,2.6],ward:['E',1.2],tv:['S',1.98],desk:0,arm:0,bench:0,plant:0,fill:[['N',1,3.35],['S',1,3]]}}},
  6:{sig:[19.25,14.65,13.9], r:{...reroom(PLAN[6].r,{1:0,2:1,3:3,4:4}), 2:{bed:['S',1.98,2.6],ward:['E',2.5],tv:['N',1.98],desk:0,arm:0,bench:0,plant:0,fill:[['S',1,3.35],['N',1,3]]}}},
  2:{sig:[22.55,20.65,14.01], r:{...reroom(PLAN[2].r,{0:0,2:1,3:3,4:4}), 2:{bed:['N',1.98,2.6],ward:['E',1.04],tv:['S',1.98],desk:0,arm:0,bench:0,plant:0}}},
  5:{sig:[22.55,20.65,14.01], r:{...reroom(PLAN[5].r,{0:0,2:1,3:3,4:4}), 2:{bed:['S',1.98,2.6],ward:['E',2.55],tv:['N',1.98],desk:0,arm:0,bench:0,plant:0}}} };
// у квартир на 88 м² кухня на этих этажах открыта в гостиную: телевизору на той стене места нет, стол отходит от прохода
Object.assign(PLAN_B[2].r[1]={...PLAN_B[2].r[1]},{ktv:0,table:[3.72,3.05,8,'y'],plant:['N',2.82]}); Object.assign(PLAN_B[5].r[1]={...PLAN_B[5].r[1]},{ktv:0,table:[3.72,2.85,8,'y']});
// пожелания по комнатам для этой квартиры или null, если плана «С мебелью» нет
// рамка комнаты на сетке чертежа: до постройки её ещё нет в самой комнате
const planBox=(S,R)=>{ if(R.fb) return R.fb; const {gw,gh}=S.G, id=R.i+1; let x0=gw, y0=gh, x1=0, y1=0; for(let y=0;y<gh;y++) for(let x=0;x<gw;x++) if(S.room[y*gw+x]===id){ if(x<x0) x0=x; if(x>=x1) x1=x+1; if(y<y0) y0=y; if(y>=y1) y1=y+1; } return x1>x0?[x0,y0,x1,y1]:null; };
W3.roomPlan=(S,k)=>{ const q=[PLAN,PLAN_B].map(t=>t[S.X.n]).find(q=>q&&q.sig.every(v=>S.rooms.some(R=>Math.abs(R.area-v)<.006))); if(!q||S.my) return null;
  return S.rooms.map(R=>{ const w0=q.r[R.i], fb=w0&&planBox(S,R); if(!fb) return null; if(!S.mx) return w0; const w=(fb[2]-fb[0])*k, o={};
    const flip=v=>v[0]==='N'||v[0]==='S'?[v[0],w-v[1],...v.slice(2)]:[v[0]==='E'?'W':'E',...v.slice(1)];
    for(const key in w0){ const v=w0[key]; o[key]=!Array.isArray(v)?v:key==='table'?[w-v[0],...v.slice(1)]:key==='fill'?v.map(f=>f[0]==='N'||f[0]==='S'?[f[0],w-f[2],w-f[1]]:flip(f)):flip(v); } return o; }); };
// места шкафов, столов и кухонь с плана, единицы чертежа: распахнутая дверь на них не ложится
const KEEP={ward:[2.08,.66],ward2:[1.86,.6],desk:[1.25,.56],desk2:[1.25,.56],run:[3.6,.66],tall:[2.4,.66],console:[1.2,.36],basin:[.7,.5]};
W3.planKeep=(S,k)=>{ const P=W3.roomPlan(S,k), out=[]; if(!P) return out; const {gw,gh}=S.G, U=1/k;
  S.rooms.forEach(R=>{ const w=P[R.i]; if(!w) return; const b=planBox(S,R), id=R.i+1, own=(x,y)=>x>=0&&y>=0&&x<gw&&y<gh&&S.room[Math.floor(y)*gw+Math.floor(x)]===id;
    for(const key in KEEP){ const v=w[key]; if(!Array.isArray(v)) continue; const [W,D]=KEEP[key], hor=v[0]==='N'||v[0]==='S', t=v[1]*U+(hor?b[0]:b[1]), dir=v[0]==='N'||v[0]==='W'?1:-1; let q=v[0]==='N'?b[1]:v[0]==='S'?b[3]-1:v[0]==='W'?b[0]:b[2]-1, n=0;
      while(n++<400&&!(hor?own(t,q):own(q,t))) q+=dir; if(dir<0) q+=1; const q2=q+dir*D*U, a=t-W*U/2, c=t+W*U/2; out.push(hor?[a,Math.min(q,q2),c,Math.max(q,q2)]:[Math.min(q,q2),a,Math.max(q,q2),c]); } });
  return out; };
const PAL={
  '120':{floor:[1,1,1], kit:'oak', wall:[.83,.80,.755], wood:[.70,.63,.54], sofa:[.81,.78,.72], accent:[.36,.45,.49], accent2:[.56,.40,.35], bed:[.42,.25,.28], throw:[.52,.50,.48], drape:[.70,.66,.60], rug:[.78,.75,.69], cab:[.88,.87,.84], cab2:[.475,.405,.395], md:0, lamp:'cluster'},
  '88a':{floor:[.67,.65,.63], kit:'oak', wall:[.81,.78,.725], wood:[.42,.34,.285], sofa:[.62,.45,.33], accent:[.33,.42,.29], accent2:[.60,.41,.31], bed:[.50,.44,.40], throw:[.56,.42,.345], drape:[.58,.53,.47], rug:[.72,.69,.63], cab:[.36,.29,.25], cab2:[.36,.29,.25], md:1, lamp:'rings'},
  '74a':{floor:[.60,.59,.58], kit:'marble_f', door:[.56,.57,.50], wall:[.84,.81,.76], wood:[.50,.42,.35], sofa:[.85,.82,.75], accent:[.56,.36,.325], accent2:[.68,.55,.42], bed:[.62,.42,.36], throw:[.72,.64,.55], drape:[.74,.71,.65], rug:[.80,.77,.71], cab:[.50,.44,.37], cab2:[.50,.44,.37], md:0, lamp:'rings'},
  '74b':{floor:[.57,.57,.57], kit:'oak', wall:[.84,.815,.77], wood:[.58,.53,.48], sofa:[.80,.77,.72], accent:[.60,.56,.51], accent2:[.45,.42,.39], bed:[.76,.72,.67], throw:[.60,.57,.54], drape:[.74,.71,.66], rug:[.79,.77,.73], cab:[.70,.66,.61], cab2:[.60,.55,.51], md:0, lamp:'cluster'},
  '88b':{floor:[.70,.67,.64], kit:'marble_f', wall:[.84,.805,.75], wood:[.46,.39,.335], sofa:[.84,.80,.73], accent:[.36,.44,.32], accent2:[.60,.52,.42], bed:[.80,.75,.68], throw:[.40,.34,.31], drape:[.70,.66,.60], rug:[.80,.77,.71], cab:[.70,.64,.57], cab2:[.64,.58,.51], md:1, lamp:'cluster'},
  '121':{floor:[.64,.63,.61], kit:'marble_f', wall:[.85,.82,.765], wood:[.60,.53,.45], sofa:[.80,.77,.71], accent:[.66,.60,.52], accent2:[.42,.45,.41], bed:[.64,.59,.53], throw:[.50,.48,.46], drape:[.78,.745,.68], rug:[.83,.80,.74], cab:[.68,.62,.53], cab2:[.87,.84,.78], md:0, lamp:'cluster'}
};
/* отделка комнат по тем же альбомам. bed, sofa, tv — что стоит за кроватью, за диваном и под телевизором; kid — детская; lamps — люстры общей комнаты,
   кухни и спальни; leaf — цвет листьев люстры; arts — какие картины вешать; ward, wardk — двери шкафов в спальне и в детской; hall — тёмная рамка на полу холла;
   vitr — витрины в верхних шкафах кухни: at — где стоят, tex — рифлёное или прозрачное стекло, c — тон света, fr — рамка; splash — фартук кухни, если он не из светлого мрамора;
   bath — два вида санузлов: стены, стена душа, панель за унитазом, пол; каждый материал — [рисунок, повторов на метр, тон] */
const LOOK={
  '120':{vitr:{at:'alt',tex:'vitr0',c:[1,.95,1.02],fr:'brass'}, bed:'velvet', sofa:'flora', tv:'oak', kid:'mint', lamps:['leaves','cluster','leaves'], leaf:[.46,.55,.60], arts:[0,2], artsH:[6,7], ward:[.41,.28,.31], wardk:[.53,.64,.59], hall:[.20,.20,.21], hallf:['vein0',1/2.2,[.87,.87,.89]], hallLamp:'drops',
    bath:[[['vein0',1/1.8,[1,1,1]],['vtile',1/.6,[.33,.45,.36]],['wood',1.4,[.74,.66,.57]],['vein0',1/1.8,[.98,.98,.98]]],[['vtile',1/.6,[.88,.89,.90]],['vtile',1/.6,[.37,.47,.57]],['vtile',1/.6,[.37,.47,.57]],['pat0',4,[1,1,1]]]]},
  '88a':{vitr:{at:'all',tex:'vitr1',c:[.74,.78,.86],fr:'frame'}, splash:['vtile',1/.6,[.36,.10,.12]], bed:'savanna', sofa:'geo', tv:'green', kid:'oak', lamps:['sticks','sticks','rings'], leaf:[.8,.6,.4], arts:[3,0], artsH:[7,1], ward:[.37,.28,.23], wardk:[.72,.67,.60], hall:[.17,.14,.12], hallf:['vein1',1/2.2,[.94,.87,.81]], hallLamp:'drops',
    bath:[[['vein1',1/1.8,[1,.98,.95]],['vein1',1/1.8,[.80,.77,.73]],['wood',1.4,[.44,.33,.26]],['vein1',1/1.8,[.92,.90,.87]]],[['vein1',1/1.8,[1,.98,.95]],['vein1',1/1.8,[.80,.77,.73]],['wood',1.4,[.44,.33,.26]],['vein1',1/1.8,[.92,.90,.87]]]]},
  '74a':{vitr:{at:'pair',tex:'vitr0',c:[1,.86,.74],fr:'brass'}, splash:['vein0',1/1.8,[1,.985,.96]], bed:'terra', sofa:'lacq', tv:'plain', kid:'oak', lamps:['sticks','leaves','rings'], leaf:[.50,.17,.13], arts:[1], artsH:[7,6], ward:[.46,.38,.31], wardk:[.72,.67,.60], hall:[.24,.21,.18], hallf:['vein3',1/2.4,[1,.985,.96]], hallLamp:'birds',
    bath:[[['vein3',1/1.8,[1,.99,.97]],['vtile',1/.6,[.33,.34,.27]],['white',1,[.33,.34,.27]],['vein3',1/1.8,[.97,.96,.94]]],[['vein3',1/1.8,[1,.99,.97]],['vein3',1/1.8,[.93,.91,.88]],['white',1,[.33,.34,.27]],['vein3',1/1.8,[.97,.96,.94]]]]},
  '74b':{splash:['vein2',1/1.8,[1,1,1]], bed:'flute', sofa:'curve', tv:'shift', kid:'oak', lamps:['sticks','sticks','rings'], leaf:[.8,.76,.7], arts:[2,1], artsH:[0,7], ward:[.53,.48,.43], wardk:[.72,.67,.60], hall:[.27,.24,.22], hallf:['vein2',1/2.2,[1,1,1]], hallLamp:'birds',
    bath:[[['calm',1/2.4,[.95,.91,.85]],['wave1',1/1.8,[1,1,1]],['white',1,[.60,.59,.56]],['pat2',4,[1,1,1]]],[['calm',1/2.4,[.95,.91,.85]],['wave1',1/1.8,[1,1,1]],['white',1,[.60,.59,.56]],['pat2',4,[1,1,1]]]]},
  '88b':{bed:'curve6', sofa:'koi', tv:'gold', kid:'oak', lamps:['leaves','sticks','leaves'], leaf:[.48,.17,.14], leaf2:[.62,.44,.24], arts:[5,2], artsH:[7,0], ward:[.72,.64,.55], wardk:[.72,.67,.60], hall:[.20,.18,.17], hallf:['slab',1/2.4,[1,.99,.97]], hallLamp:'birds',
    bath:[[['calm',1/2.4,[.93,.90,.86]],['wave0',1/1.8,[1,1,1]],['white',1,[.45,.46,.46]],['pat1',4,[1,1,1]]],[['calm',1/2.4,[.93,.90,.86]],['wave0',1/1.8,[1,1,1]],['white',1,[.45,.46,.46]],['pat1',4,[1,1,1]]]]},
  '121':{vitr:{at:'pair',tex:'vitr1',c:[.80,.83,.82],fr:'brass'}, bed:'tree', sofa:'bars', tv:'wood', kid:'oak', lamps:['sticks','leaves','leaves'], leaf:[.90,.86,.78], arts:[4,1], artsH:[2,6], ward:[.60,.53,.45], wardk:[.72,.67,.60], hall:[.42,.37,.32], hallf:['slab',1/2.4,[1,.95,.88]], hallLamp:'birds',
    bath:[[['calm',1/2.4,[.98,.95,.91]],['vein2',1/1.8,[1,1,1]],['white',1,[.70,.65,.61]],['slab',1/2.4,[1,.96,.91]]],[['calm',1/2.4,[.98,.95,.91]],['brec',1/1.6,[1,1,1]],['white',1,[.80,.78,.75]],['pat0',4,[.98,.95,.91]]]]}
};
// средний цвет рисунка: нужен для отражённого света, чтобы тёмный камень не светил как белый
const AVG={vein0:.86,vein1:.6,vein2:.85,vein3:.78,calm:.9,slab:.9,vtile:.87,wood:.68,white:1,wave0:.24,wave1:.36,brec:.72,pat0:.8,pat1:.62,pat2:.78};
W3.styleKeys=Object.keys(PAL);

W3.style=function(key){
  if(!PAL[key]) key='120';
  const P=PAL[key], L=LOOK[key], dk=c=>[c[0]*.55,c[1]*.55,c[2]*.55], oakT=P.floor, oakL=lin(oakT);      // тон паркета и его же отражённый свет
  const mats={
    paint:{tex:'plaster',s:.5,c:P.wall,r:.9}, paint_b:{tex:'plaster',s:.5,c:[P.wall[0]-.02,P.wall[1]-.01,P.wall[2]],r:.9}, paint_k:{tex:'plaster',s:.5,c:[.88,.87,.83],r:.9},
    ceil:{tex:'plaster',s:.5,c:[.95,.94,.92],r:.9}, trim:{c:[.93,.92,.89],refl:.3,r:.3,f0:.04},
    oak:{tex:'oak',s:1/.96,rot:45,c:oakT,refl:1,r:.16,f0:.06,planar:1},
    marble_f:{tex:'slab',s:1/2.4,c:[1,.995,.98],refl:1,r:.05,f0:.09,planar:1},
    hall_f:{tex:L.hallf[0],s:L.hallf[1],c:L.hallf[2],refl:1,r:.05,f0:.09,planar:1},
    tile_f:{tex:'stone',s:1/1.2,c:[1,1,1],refl:1,r:.1,f0:.07,planar:1},
    deck:{tex:'stone',s:1/1.2,c:[.82,.8,.76],refl:.6,r:.4,f0:.04,planar:1},
    marble_w:{tex:'calm',s:1/2.4,c:[1,1,1],refl:.6,r:.14,f0:.05}, tile_w:{tex:'stone',s:1/1.2,c:[.96,.95,.93],refl:.6,r:.15,f0:.05},
    facade:{tex:'facade',s:1/1.6,c:[.92,.89,.84],r:.9},
    door:{tex:'doorp',s:1,c:P.door||[.9,.88,.83],refl:.35,r:.36,f0:.04}, door_entry:{tex:'doorp',s:1,c:[.93,.92,.89],refl:.35,r:.36,f0:.04},
    brass:{c:[.86,.74,.54],metal:1,refl:.85,r:.24}, steel:{c:[.78,.79,.8],metal:1,refl:.8,r:.25},
    frame:{c:[.15,.14,.13],refl:.4,r:.3,f0:.05}, glass:{c:[.7,.9,.95],a:.05,refl:1,r:0,f0:.07}, glass_rail:{c:[.75,.92,.95],a:.09,refl:1,r:0,f0:.07},
    sill:{tex:'marble',s:1/1.6,c:[1,1,1],refl:.8,r:.1,f0:.06}, cove:{c:[1,.92,.80],e:2.6}, under:{c:[0,0,0]}, roof:{c:[0,0,0],hide:1},
    sofa:{tex:'fabric',s:6,c:P.sofa,r:.95}, velvet:{tex:'velvet',s:2,c:P.accent,r:.9}, velvet2:{tex:'velvet',s:2,c:P.accent2,r:.9}, bed:{tex:'velvet',s:2,c:P.bed,r:.9}, throw:{tex:'fabric',s:5,c:P.throw,r:.95},
    linen:{tex:'fabric',s:5,c:[.95,.94,.91],r:.95}, linen2:{tex:'fabric',s:5,c:[.88,.86,.81],r:.95}, cush:{tex:'fabric',s:7,c:[.9,.87,.8],r:.95},
    wood:{tex:'wood',s:1.4,c:P.wood,refl:.5,r:.3,f0:.05}, wood_d:{tex:'wood',s:1.4,c:dk(P.wood),refl:.4,r:.35,f0:.05}, slat:{tex:'wood',s:2,c:P.wood,refl:.3,r:.4,f0:.05}, slat_b:{c:dk(dk(P.wood)),r:.9},
    marble_t:{tex:'marble',s:1/1.4,c:[1,1,1],refl:.9,r:.06,f0:.08}, marble_p:{tex:'marble',s:1/2.6,c:[1,.99,.97],refl:.9,r:.08,f0:.07},
    lacq:{c:[.865,.85,.82],refl:.45,r:.28,f0:.045}, cab:{c:P.cab,refl:.42,r:.42,f0:.04}, cab2:{c:P.cab2,refl:.42,r:.42,f0:.04}, black:{c:[.03,.03,.035],refl:.9,r:.06,f0:.06}, dark:{c:[.1,.1,.1],r:.8}, hobr:{c:[.34,.34,.35],r:.5}, hobb:{c:[.045,.045,.05],refl:.7,r:.08,f0:.06},
    mirror:{c:[.93,.91,.88],metal:1,refl:1,r:0}, lamp:{c:[1,.91,.77],e:9}, shade:{tex:'fabric',s:6,c:[1,.95,.86],e:1.8}, spot:{c:[1,.94,.84],e:7}, led:{c:[1,.89,.73],e:4}, washer:{tex:'washer',s:1,refl:.4,r:.2,f0:.05,e:.16},
    rug:{tex:'rug',s:1,c:P.rug,r:1,flat:1}, rug2:{tex:'rug',s:1,c:[P.accent[0]*.6+.3,P.accent[1]*.6+.3,P.accent[2]*.6+.3],r:1,flat:1},
    art0:{tex:'art0',s:1}, art1:{tex:'art1',s:1}, art2:{tex:'art2',s:1}, forest:{tex:'forest',s:1}, books:{tex:'books',s:1},
    sheer:{tex:'sheer',s:1,c:[1,.99,.96],a:.5,two:1,blend:1}, drape:{tex:'velvet',s:2,c:P.drape,r:.95,two:1},
    cer1:{c:[.90,.87,.81],refl:.3,r:.35,f0:.045}, cer2:{c:[.235,.215,.205],refl:.4,r:.3,f0:.05}, cer3:{c:[P.accent[0]*.55+.34,P.accent[1]*.55+.32,P.accent[2]*.55+.29],refl:.35,r:.34,f0:.045}, cer4:{c:[.80,.72,.58],r:.9,two:1},
    white:{c:[.95,.95,.94],refl:.8,r:.06,f0:.07}, leaf:{c:[.31,.37,.25],r:.85,two:1}, leaf2:{c:[.45,.50,.36],r:.85,two:1}, hedge:{c:[.22,.27,.18],r:.95}, twig:{c:[.33,.27,.21],r:.9,two:1}, soil:{c:[.15,.12,.1],r:1}, pot:{c:[.84,.82,.78],r:.7,refl:.2},
    // панели и камень по альбомам
    pan_g:{tex:'velvet',s:2,c:[.36,.47,.37],r:.9}, pan_o:{tex:'wood',s:1.4,c:key==='120'?[.84,.77,.68]:[.94,.87,.76],refl:.35,r:.35,f0:.045}, pan_f:{tex:'plaster',s:.8,c:[.87,.83,.77],r:.85}, pan_f2:{tex:'plaster',s:.8,c:[.81,.775,.73],r:.85}, pan_l:{c:[.84,.80,.73],refl:.35,r:.35,f0:.04},
    pan_w:{c:[.93,.91,.87],refl:.35,r:.3,f0:.04}, pan_s:{tex:'stone',s:1/1.4,c:[.47,.44,.40],refl:.3,r:.4,f0:.04}, swirl0:{tex:'swirl0',s:1/1.3,c:[1,1,1],r:.9}, swirl1:{tex:'swirl1',s:1/1.3,c:[1.08,1.1,1.05],refl:.25,r:.4,f0:.04}, sheen:{tex:'sheen',s:1/2,c:[1.06,.83,.64],refl:.55,r:.4,f0:.12},
    lacq_o:{c:[.62,.41,.27],refl:.7,r:.16,f0:.06}, flora:{tex:'flora',s:1,r:.9}, mural0:{tex:'mural0',s:1,r:.9,c:[.93,.92,.9]}, mural1:{tex:'mural1',s:1,r:.85}, mural2:{tex:'mural2',s:1,r:.9}, art3:{tex:'art3',s:1}, art4:{tex:'art4',s:1}, art5:{tex:'art5',s:1}, art6:{tex:'art6',s:1}, art7:{tex:'art7',s:1},
    gold_m:{tex:'vein4',s:1/2.2,c:key==='120'?[.97,.985,1.03]:[1,1,1],refl:.9,r:.08,f0:.07}, grey_m:{tex:'vein5',s:1/2.2,c:[1,1,1],refl:.8,r:.1,f0:.07}, green_m:{tex:'marble1',s:1/1.6,c:[.72,.80,.72],refl:.9,r:.08,f0:.07}, floor_d:{c:L.hall,refl:1,r:.06,f0:.07,planar:1},
    ward:{c:L.ward,refl:.4,r:.42,f0:.04}, wardk:{c:L.wardk,refl:.4,r:.42,f0:.04}, bedk:{tex:'velvet',s:2,c:key==='120'?[.52,.65,.59]:[.88,.83,.75],r:.9}, copper:{c:[.84,.62,.50],metal:1,refl:.8,r:.28},
    leafc:{c:L.leaf,e:.05,r:.5,two:1}, leafd:{c:L.leaf2||L.leaf,e:.05,r:.5,two:1}, twigb:{c:[.62,.50,.33],r:.5,two:1}, lampg:{c:[1,.84,.62],e:6}, crys:{c:[1,.95,.88],e:1.7,refl:.7,r:.08,f0:.08}, vitr:{tex:L.vitr?L.vitr.tex:'white',s:1,c:L.vitr?L.vitr.c:[1,1,1],e:.62,refl:.35,r:.12,f0:.05}, splash:L.splash?{tex:L.splash[0],s:L.splash[1],c:L.splash[2],refl:.8,r:.1,f0:.06}:{tex:P.md?'marble1':'marble',s:1/1.8,c:[1,1,1],refl:.9,r:.08,f0:.07},
    cl1:{tex:'fabric',s:6,c:[.86,.83,.77],r:.95}, cl2:{tex:'fabric',s:6,c:[.38,.41,.45],r:.95}, cl3:{tex:'fabric',s:6,c:P.accent,r:.95}, cl4:{tex:'fabric',s:6,c:[.95,.94,.92],r:.95}, cl5:{tex:'fabric',s:6,c:[.62,.56,.49],r:.95}, cl6:{tex:'fabric',s:6,c:[.23,.235,.25],r:.95}
  };
  L.bath.forEach((b,i)=>b.forEach((q,j)=>{ const fl=j===3; mats['bath_'+'wapf'[j]+i]={tex:q[0],s:q[1],c:q[2],refl:fl?1:q[0]==='white'||q[0]==='wood'?.35:.65,r:fl?.1:q[0]==='white'||q[0]==='wood'?.38:.13,f0:.05,planar:fl?1:0}; }));
  const wet=t=>t===7||t===9, mf=t=>t===2&&P.kit==='marble_f', bathAlb=(R,j)=>{ const q=L.bath[R.bv||0][j], a=AVG[q[0]]||.8; return lin([q[2][0]*a,q[2][1]*a,q[2][2]*a]); };
  return { key, pal:P, look:L, mats,
    wall:R=>R.out?'facade':wet(R.type)?(R.type===7?'bath_w'+(R.bv||0):'tile_w'):R.type===3||R.type===4?'paint_b':R.type===5?'paint_k':'paint',
    floor:R=>R.out?'deck':R.type===7?'bath_f'+(R.bv||0):wet(R.type)?'tile_f':R.type===6?'hall_f':mf(R.type)?'marble_f':'oak',
    tray:R=>R.type<=6,
    wallAlb:R=>R.out?[.75,.7,.62]:R.type===7?bathAlb(R,0):wet(R.type)?[.8,.8,.78]:lin(P.wall),
    floorAlb:R=>R.out?[.55,.52,.47]:R.type===7?bathAlb(R,3):wet(R.type)?[.7,.67,.6]:R.type===6?lin(L.hallf[2].map(v=>v*(AVG[L.hallf[0]]||.85))):mf(R.type)?[.78,.77,.74]:[.35*oakL[0],.25*oakL[1],.16*oakL[2]],
    sky:[2.05,2.15,2.32], sunCol:[10.2,8.5,6.4], cove:[1.42,1.2,.92]
  };
};
/* солнце светит в окна главной комнаты: сбоку, под 35° к стеклу, невысоко */
W3.sunFor=function(sc){ const rooms=sc.S.rooms; let best=null, ba=0;
  sc.portals.forEach(p=>{ const R=rooms[p.room]; if(R.type>2) return; const a=Math.hypot(p.U[0],p.U[2])*p.V[1]*(p.f||1); if(a>ba){ ba=a; best=p; } });
  if(!best) best=sc.portals[0]; if(!best) return [.5,.45,.74];
  const ax=-best.n[0], az=-best.n[2], a=Math.atan2(az,ax)+.6, el=.44; return [Math.cos(a)*Math.cos(el),Math.sin(el),Math.sin(a)*Math.cos(el)]; };

W3.furnish=function(sc,st,env){
  const S=sc.S, G=S.G, gw=G.gw, hx0=G.gx0, hy0=G.gy0, k=sc.k, H=sc.H, DROP=sc.DROP, geo=sc.geo, rooms=S.rooms, roomM=S.room, ix=(x,y)=>y*gw+x, lamps=env.lamps, P=st.pal, L=st.look, U=1/k;
  let seed=((S.X.n||1)*7919+rooms.length*104729+(S.mx?13:0)+(S.my?29:0)+Math.round((S.X.t||0)*100))>>>0; const rnd=()=>{ seed=(seed*1664525+1013904223)>>>0; return seed/4294967296; };
  sc.tall=[];                               // лампы и растения: рядом с глазами закрывают кадр, при выборе вида держимся от них подальше
  sc.panes=sc.posts.slice(); sc.wet=[];      // места (в ячейках чертежа), которые видно насквозь, но не пройти: стекло душа, полки с одеждой и книгами, стулья у острова, торшеры, стойки стеклянных дверей; wet — места под душем
  const WARM=[1,.87,.69], NEUT=[.96,.91,.82], lamp=(x,y,z,I,room,d,cos)=>{ const q=sc.S.rooms[room], w=q&&(q.type===7||q.type===9)?NEUT:WARM; lamps.push({p:[x,y,z],c:[w[0]*I,w[1]*I,w[2]*I],room,d,cos}); };        // в санузлах и прачечной свет нейтральнее: камень и плитка своего цвета
  const EM={lamp:1,shade:1,spot:1,led:1,brass:1,steel:1,mirror:1}, NO={occ:false}, LFM={p:sc.LF,fn:(x,y,z)=>[(x/k-sc.fb[0])/2,(z/k-sc.fb[1])/2]};          // светящимся и зеркальным вещам расчёт света не нужен
  let dry=false;            // пробная расстановка: места занимаются, но ничего не рисуется

  /* отметка и откат: всё, что нарисовано и поставлено после отметки, можно убрать (пробная расстановка) */
  const mark=()=>{ if(dry) return null; const m={parts:new Map(),sp:geo.sp.length,sr:geo.sr.length,occ:geo.occ.length,pat:geo.patches.length,lamps:lamps.length}; geo.parts.forEach((q,key)=>m.parts.set(key,[q.pos.length,q.nrm.length,q.uv.length,q.lm.length,q.pid.length,q.sid.length,q.idx.length,q.n])); return m; };
  const undo=m=>{ if(!m) return; geo.parts.forEach((q,key)=>{ const v=m.parts.get(key); if(!v){ geo.parts.delete(key); return; } q.pos.length=v[0]; q.nrm.length=v[1]; q.uv.length=v[2]; q.lm.length=v[3]; q.pid.length=v[4]; q.sid.length=v[5]; q.idx.length=v[6]; q.n=v[7]; });
    geo.sp.length=m.sp; geo.sr.length=m.sr; geo.occ.length=m.occ; geo.patches.length=m.pat; lamps.length=m.lamps; geo.dd.clear(); geo.nul=-1; };

  /* своя система отсчёта вещи: x вдоль стены, z от стены в комнату; ts — куда смотрит x относительно счёта вдоль стены */
  function Fr(ox,oz,a,room,ts){ this.ox=ox; this.oz=oz; this.a=a; this.c=Math.cos(a); this.s=Math.sin(a); this.room=room; this.ts=ts||1; }
  Fr.prototype.w=function(lx,lz){ return [this.ox+this.c*lx-this.s*lz, this.oz+this.s*lx+this.c*lz]; };
  Fr.prototype.rm=function(mat){ return EM[mat]?-1:this.room; };
  Fr.prototype.box=function(mat,lx,y0,lz,w,h,d,o){ if(dry) return this; const p=this.w(lx,lz); geo.box(mat,p[0],y0,p[1],w,h,d,this.a,this.rm(mat),o); return this; };
  Fr.prototype.rbox=function(mat,lx,y0,lz,w,h,d,r,o){ if(dry) return this; const p=this.w(lx,lz); geo.rbox(mat,p[0],y0,p[1],w,h,d,this.a+(o&&o.rot||0),this.rm(mat),r,o); return this; };
  Fr.prototype.cyl=function(mat,lx,y0,lz,r0,r1,h,o){ if(dry) return this; const p=this.w(lx,lz); geo.cyl(mat,p[0],y0,p[1],r0,r1,h,this.rm(mat),o); return this; };
  Fr.prototype.ball=function(mat,lx,y0,lz,r,seg){ if(dry) return this; const p=this.w(lx,lz); geo.ball(mat,p[0],y0,p[1],r,this.rm(mat),seg); return this; };
  Fr.prototype.sub=function(lx,lz,da){ const p=this.w(lx,lz); return new Fr(p[0],p[1],this.a+(da||0),this.room,this.ts); };
  // стоячий прямоугольник лицом в комнату (картина, экран, зеркало) и лежачий (ковёр)
  Fr.prototype.quad=function(mat,lx,y0,lz,w,h,t){ if(dry) return this; const p=this.w(lx-w/2,lz); geo.rect(mat,[p[0],y0,p[1]],[this.c*w,0,this.s*w],[0,h,0],[-this.s,0,this.c],t||[0,1,1,0],null,this.rm(mat)); return this; };
  Fr.prototype.lamp=function(lx,y,lz,I,d,cos){ if(dry) return this; const p=this.w(lx,lz); lamp(p[0],y,p[1],I,this.room,d,cos); return this; };
  // прямоугольник своих координат [x0,z0,x1,z1] → в единицах чертежа [x0,y0,x1,y1]
  Fr.prototype.rc=function(l){ const a=this.w(l[0],l[1]), b=this.w(l[2],l[3]); return [Math.min(a[0],b[0])*U,Math.min(a[1],b[1])*U,Math.max(a[0],b[0])*U,Math.max(a[1],b[1])*U]; };

  // где на плане «С мебелью» стоят вещи этой комнаты
  const planW=W3.roomPlan(S,k), wishes=R=>planW&&planW[R.i]||null;
  /* ---------- комната: свободное место, стены, подходы к дверям ---------- */
  const ctx=R=>{ const id=R.i+1, b=R.fb, x0=b[0], y0=b[1], w=b[2]-b[0], h=b[3]-b[1], n=w*h, cell=new Uint8Array(n), free=new Uint8Array(n), solid=new Uint8Array(n), resv=new Uint8Array(n), heavy=new Uint8Array(n);
    for(let y=0;y<h;y++) for(let x=0;x<w;x++) if(roomM[ix(x0+x,y0+y)]===id){ free[y*w+x]=1; cell[y*w+x]=1; }
    const C={R,x0,y0,w,h,free,solid,cell,resv,heavy,anch:[],walls:[],wins:[],used:[],pend:[],got:[],foc:[],hero:[],placed:{},want:wishes(R)};
    const cr=q=>[Math.max(0,Math.floor(q[0]+.01)-x0),Math.max(0,Math.floor(q[1]+.01)-y0),Math.min(w,Math.ceil(q[2]-.01)-x0),Math.min(h,Math.ceil(q[3]-.01)-y0)];
    const all=(q,ok)=>{ const ax=Math.floor(q[0]+.01)-x0, ay=Math.floor(q[1]+.01)-y0, bx=Math.ceil(q[2]-.01)-x0, by=Math.ceil(q[3]-.01)-y0; if(ax<0||ay<0||bx>w||by>h||bx<=ax||by<=ay) return false;
      for(let y=ay;y<by;y++) for(let x=ax;x<bx;x++) if(!ok(y*w+x)) return false; return true; };
    const fill=(m,q,v)=>{ const r=cr(q); for(let y=r[1];y<r[3];y++) for(let x=r[0];x<r[2];x++) m[y*w+x]=v; };
    const grow=(q,m)=>[q[0]-m,q[1]-m,q[2]+m,q[3]+m];
    C.fit=q=>all(q,j=>free[j]===1);                                   // место свободно и не слишком близко к другим вещам
    C.fitChild=q=>all(q,j=>cell[j]===1&&!solid[j]&&!resv[j]);          // место не занято и не закрывает подход к двери
    C.open=q=>all(q,j=>cell[j]===1&&!solid[j]);                         // здесь ничего не стоит (подход к двери не мешает)
    C.reserve=q=>{ fill(resv,q,1); fill(free,q,0); };
    C.pad=(q,m)=>fill(free,grow(q,m),0);
    // проход между всеми дверями комнаты: человеку нужно свободное место 55 × 55 см; места проверяются с шагом 5 см
    C.path=()=>{ if(!C.anch.length) return true; const W1=w+1, sat=new Int32Array(W1*(h+1)), ST=2, WN=C.WN, HF=WN/2;
      for(let y=0;y<h;y++){ let row=0; for(let x=0;x<w;x++){ const j=y*w+x; row+=(!cell[j]||solid[j])?1:0; sat[(y+1)*W1+x+1]=sat[y*W1+x+1]+row; } }
      const cw=Math.ceil(w/ST), chh=Math.ceil(h/ST), ok=new Uint8Array(cw*chh);
      for(let cy=0;cy<chh;cy++) for(let cx=0;cx<cw;cx++){ const ax=cx*ST+1-HF, ay=cy*ST+1-HF, bx=ax+WN, by=ay+WN; if(ax<0||ay<0||bx>w||by>h) continue; ok[cy*cw+cx]=(sat[by*W1+bx]-sat[ay*W1+bx]-sat[by*W1+ax]+sat[ay*W1+ax])===0?1:0; }
      const find=a=>{ const ax=Math.floor((a[0]-x0)/ST), ay=Math.floor((a[1]-y0)/ST); for(let r=0;r<13;r++) for(let dy=-r;dy<=r;dy++) for(let dx=-r;dx<=r;dx++){ const x=ax+dx, y=ay+dy; if(x>=0&&y>=0&&x<cw&&y<chh&&ok[y*cw+x]) return y*cw+x; } return -1; };
      const s0=find(C.anch[0]); if(s0<0) return false; const seen=new Uint8Array(cw*chh), stack=[s0]; seen[s0]=1;
      while(stack.length){ const q=stack.pop(), x=q%cw; if(x>0&&ok[q-1]&&!seen[q-1]){ seen[q-1]=1; stack.push(q-1); } if(x<cw-1&&ok[q+1]&&!seen[q+1]){ seen[q+1]=1; stack.push(q+1); } if(q>=cw&&ok[q-cw]&&!seen[q-cw]){ seen[q-cw]=1; stack.push(q-cw); } if(q<cw*(chh-1)&&ok[q+cw]&&!seen[q+cw]){ seen[q+cw]=1; stack.push(q+cw); } }
      if(!C.anch.every(a=>{ const f=find(a); return f>=0&&seen[f]; })) return false;
      // вещь не должна отрезать часть комнаты: места, куда до расстановки можно было дойти и где по-прежнему можно встать, остаются достижимыми
      if(C.reach0){ let lost=0; for(let i=0;i<ok.length;i++) if(ok[i]&&!seen[i]&&C.reach0[i]) lost++; if(lost>=36) return false; } else C.reach0=seen;
      return true; };
    /* поставить вещи (прямоугольники в единицах чертежа). o.m — отступ для следующих вещей, o.child — вещь при другой вещи (отступы не мешают),
       o.soft — не мешает ходить (ковёр, вешалка на стене), o.heavy — под неё не кладём ковёр */
    C.put=(rs,o)=>{ o=o||{}; const test=o.open?C.open:o.child?C.fitChild:C.fit; for(const q of rs) if(!test(q)) return false;
      if(!o.soft){ rs.forEach(q=>fill(solid,q,1)); if(C.base&&!C.path()){ rs.forEach(q=>fill(solid,q,0)); return false; } }
      rs.forEach(q=>{ fill(free,grow(q,o.m==null?6:o.m),0); if(o.heavy) fill(heavy,q,1); }); return true; };
    C.snap=()=>({free:free.slice(),solid:solid.slice(),heavy:heavy.slice(),resv:resv.slice(),used:C.used.length,got:C.got.length,pend:C.pend.length,foc:C.foc.length,hero:C.hero.length,panes:sc.panes.length,wet:sc.wet.length,tall:sc.tall.length,geo:mark()});
    C.back=s=>{ free.set(s.free); solid.set(s.solid); heavy.set(s.heavy); resv.set(s.resv); C.used.length=s.used; C.got.length=s.got; C.pend.length=s.pend; C.foc.length=s.foc; C.hero.length=s.hero; sc.panes.length=s.panes; sc.wet.length=s.wet; sc.tall.length=s.tall; undo(s.geo); };
    /* подходы к дверям и проёмам остаются свободными: там, куда открывается полотно, на всю его длину, с другой стороны на 65 см */
    let wdx=0, wdy=0;
    S.ops.forEach(o=>{ if(o.diag){ if(o.a===R.i){ wdx-=o.nx*o.len; wdy-=o.ny*o.len; } return; }
      if(o.type==='rail'||o.type==='win') return; if(o.a!==R.i&&o.b!==R.i) return;
      const hor=o.hor, off=hor?hx0:hy0, Q0=o.c-(hor?hy0:hx0), Q1=Q0+o.nrm*o.depth, mine=o.a===R.i, q=mine?Q0:Q1, dir=mine?-o.nrm:o.nrm;
      let a=o.t0-off, b2=o.t1-off; if(o.type==='bal'&&o.door){ a=o.door[0]-off; b2=o.door[1]-off; }
      const lf=o.leaf, leafIn=lf?(lf.side<0)===mine&&lf.ang<1.75:false;                      // полотно стоит в этой комнате поперёк стены
      const D=o.type==='tech'?14:o.type==='open'?26:o.type==='entry'?36:leafIn?Math.max(36,Math.min(52,b2-a+4)):26, q2=q+dir*D, lo=Math.min(q,q2), hi=Math.max(q,q2);
      C.reserve(hor?[a-3,lo,b2+3,hi]:[lo,a-3,hi,b2+3]);
      C.used.push({hor,c:q,t0:a-4,t1:b2+4});
      if(o.type!=='tech'){ const m=(a+b2)/2, qa=q+dir*16; C.anch.push(hor?[m,qa]:[qa,m]); } });
    // сами полотна: под ними ничего не стоит, и проход считается с ними
    (sc.leaves||[]).forEach(l=>{ if(l.x1<x0||l.y1<y0||l.x0>x0+w||l.y0>y0+h) return; const q=[l.x0-1,l.y0-1,l.x1+1,l.y1+1]; fill(solid,q,1); C.reserve(grow(q,2)); });
    sc.faces.forEach(f=>{ if(f.ext||f.ow!==R.i||f.t1-f.t0<8) return; C.walls.push({hor:f.hor,c:f.c,t0:f.t0,t1:f.t1,dir:f.dir,len:f.t1-f.t0}); });
    sc.wins.forEach(wn=>{ if(wn.room!==R.i) return; C.wins.push(wn); if(wn.hor) wdy+=wn.dir*(wn.t1-wn.t0); else wdx+=wn.dir*(wn.t1-wn.t0); });
    C.wd=(wdx||wdy)?(Math.abs(wdx)>Math.abs(wdy)?[Math.sign(wdx),0]:[0,Math.sign(wdy)]):[0,0];        // куда в комнату светят окна
    C.walls.forEach(r=>{ const nx=r.hor?0:r.dir, ny=r.hor?r.dir:0; r.wdot=nx*C.wd[0]+ny*C.wd[1];
      r.win=C.wins.some(wn=>wn.hor===r.hor&&Math.abs(wn.c-r.c)<=14&&wn.dir===r.dir); r.door=C.used.some(u=>u.hor===r.hor&&Math.abs(u.c-r.c)<=14&&u.t1>r.t0-30&&u.t0<r.t1+30); });
    // короб между стеной и линией колонны: стена за изголовьем, телевизором или кроватями становится ровной
    for(const [sd,p0,p1] of C.want&&C.want.fill||[]){ const hor=sd==='N'||sd==='S', f0=p0*U+(hor?x0:y0), f1=p1*U+(hor?x0:y0), rs=C.walls.filter(r=>sideOf(r)===sd), mid=(f0+f1)/2, B=rs.find(r=>r.t0<=mid&&r.t1>=mid), A=B&&rs.filter(r=>r!==B&&(r.c-B.c)*r.dir>4&&(Math.abs(r.t1-B.t0)<=6||Math.abs(r.t0-B.t1)<=6)).sort((p,q)=>Math.abs(p.c-B.c)-Math.abs(q.c-B.c))[0];
      if(!A) continue; const left=A.t1<=B.t0+6, t0=left?B.t0:Math.max(B.t0,f0), t1=left?Math.min(B.t1,f1):B.t1, dm=Math.abs(A.c-B.c), q=hor?[t0,Math.min(A.c,B.c),t1,Math.max(A.c,B.c)]:[Math.min(A.c,B.c),t0,Math.max(A.c,B.c),t1]; for(const m of [solid,heavy,resv]) fill(m,q,1); fill(free,q,0); fill(cell,q,0);
      if(left){ A.t1=t1; B.t0=t1; } else { A.t0=t0; B.t1=t0; } A.len=A.t1-A.t0; B.len=B.t1-B.t0; const F=frameOf(A,(t0+t1)/2,R); F.box('paint_b',0,0,-dm*k/2,(t1-t0)*k,H-R.cap,dm*k,{f:'xXZ'}); }
    let wsx=0, wsy=0, wsn=0; C.wins.forEach(wn=>{ const l=wn.t1-wn.t0, m=(wn.t0+wn.t1)/2; wsx+=(wn.hor?m:wn.c)*l; wsy+=(wn.hor?wn.c:m)*l; wsn+=l; }); C.winC=wsn?[wsx/wsn,wsy/wsn]:null;
    // если даже в пустой комнате между дверями тесно (узкий тамбур), проход проверяем по меньшей мерке, но проверяем
    // свободный квадрат прохода: 60 см, с запасом на то, что сетка ходьбы грубее (5 см) и мебель чуть шире своего пятна; в тесных комнатах 55 и 47,5 см
    C.base=false; for(const wn of [24,22,19]){ C.WN=wn; C.reach0=null; C.base=C.path(); if(C.base) break; }
    return C; };
  const rectOf=(r,t,W,D,off)=>{ const q0=r.c+r.dir*(off||0), q1=r.c+r.dir*((off||0)+D), lo=Math.min(q0,q1), hi=Math.max(q0,q1); return r.hor?[t-W/2,lo,t+W/2,hi]:[lo,t-W/2,hi,t+W/2]; };
  const frameOf=(r,t,R)=>{ const vx=r.hor?0:r.dir, vz=r.hor?r.dir:0; return new Fr((r.hor?t:r.c)*k,(r.hor?r.c:t)*k,Math.atan2(-vx,vz),R.i,r.hor?r.dir:-r.dir); };
  // сколько свободной глубины перед стеной в точке t, единицы чертежа
  const depthAt=(C,r,t)=>{ let d=0; for(;d<400;d+=2){ const q=r.c+r.dir*(d+1), x=Math.floor(r.hor?t:q)-C.x0, y=Math.floor(r.hor?q:t)-C.y0; if(x<0||y<0||x>=C.w||y>=C.h||!C.cell[y*C.w+x]) break; } return d; };
  /* лучшее место у стены для вещи шириной Wm и глубиной Dm (метры). score(r,t,g0,g1) — оценка места: g0 и g1 — сколько стены остаётся по бокам;
     o.clear — сколько метров перед вещью должно быть свободно, o.tall — вещь закрывает стену (молдинги за ней не нужны), o.k — имя вещи в пожеланиях с плана;
     o.zone=[ширина, глубина] — место перед вещью, чтобы ею пользоваться: там ничего не стоит, но пройти к двери можно */
  const sideOf=r=>r.hor?(r.dir>0?'N':'S'):(r.dir>0?'W':'E');
  const wish=(C,key,r,t)=>{ const w=key&&C.want&&C.want[key]; if(!w) return 0; return sideOf(r)!==w[0]?-20:60-Math.abs((t-(r.hor?C.x0:C.y0))*k-w[1])*12; };
  // вещь, у которой есть место на плане, встаёт туда, даже если вокруг теснее обычного: проверяем только, что место пустое и проход остался
  const atWall=(C,Wm,Dm,score,o)=>{ o=o||{}; if(o.k&&C.want&&C.want[o.k]===0) return null; const pl=!!(o.k&&C.want&&C.want[o.k]); if(pl) o=Object.assign({},o,{open:true,clear:Math.min(o.clear||0,.04),m:Math.min(o.m==null?6:o.m,4),tries:60}); const W=Wm*U, D=Dm*U, Df=D+(o.clear||0)*U, cand=[];
    for(const r of o.walls||C.walls){ if(r.len<W-.01||(pl&&sideOf(r)!==C.want[o.k][0])) continue; const ts=[]; for(let t=r.t0+W/2; t<r.t1-W/2; t+=2) ts.push(t); ts.push(r.t1-W/2);
      for(const t of ts){ if(!(pl?C.open:C.fit)(rectOf(r,t,W,Df))||(o.zone&&!C.open(rectOf(r,t,o.zone[0]*U,o.zone[1]*U,D)))) continue; const sv=score?score(r,t,t-W/2-r.t0,r.t1-t-W/2):0; if(!(sv>-1e9)||(pl&&Math.abs((t-(r.hor?C.x0:C.y0))*k-C.want[o.k][1])>1.1)) continue; cand.push({r,t,sc:sv+wish(C,o.k,r,t)-Math.abs(t-(r.t0+r.t1)/2)*.003}); } }
    cand.sort((a,b)=>b.sc-a.sc);
    const seen=[]; for(let i=0, n=0;i<cand.length&&n<(o.tries||8);i++){ const c=cand[i]; if(o.check&&seen.some(q=>q.r===c.r&&Math.abs(q.t-c.t)<6)) continue; seen.push(c); n++; const sn=o.check?C.snap():null; c.rc=rectOf(c.r,c.t,W,D); if(!C.put([c.rc],o)) continue;
      c.F=frameOf(c.r,c.t,C.R); c.half=Math.min(c.t-c.r.t0,c.r.t1-c.t)*k; if(o.tall) C.used.push({hor:c.r.hor,c:c.r.c,t0:c.t-W/2,t1:c.t+W/2}); if(o.zone) C.reserve(rectOf(c.r,c.t,o.zone[0]*U,o.zone[1]*U,D));
      if(o.check&&!o.check(c)){ C.back(sn); continue; }                 // зависимые вещи не встали: пробуем следующее место
      if(o.k) C.placed[o.k]=[sideOf(c.r),(c.t-(c.r.hor?C.x0:C.y0))*k]; return c; }
    return null; };
  const useWall=(C,c,halfM)=>C.used.push({hor:c.r.hor,c:c.r.c,t0:c.t-halfM*U,t1:c.t+halfM*U});
  const freeRect=C=>W3.inscribed((x,y)=>{ const lx=x-C.x0, ly=y-C.y0; return lx>=0&&ly>=0&&lx<C.w&&ly<C.h&&C.free[ly*C.w+lx]===1; },C.x0,C.y0,C.x0+C.w,C.y0+C.h);

  /* ---------- вещи ---------- */
  // главное в комнате: пятно вещи на полу, вес, высота и куда она обращена; по ним выбирается первый вид в комнату
  const hero=(C,F,x0,z0,x1,z1,wt,h,all)=>{ C.hero.push({q:[F.w(x0,z0),F.w(x1,z0),F.w(x1,z1),F.w(x0,z1)],w:wt,h,n:[-F.s,F.c],all}); };      // all — вещь одинаково хороша с любой стороны
  /* вазы трёх видов: конус, бутыль с узким горлом, круглая с сухими ветками; какая — зависит от комнаты и места, чтобы соседние не повторялись */
  let vaseN=0;
  const vase=(F,x,y,z,h,kind)=>{ if(dry) return; const v=kind==null?(vaseN++*2+F.room)%3:kind, r=h*.36, O={occ:false,seg:20};
    if(v===0){ F.cyl('cer1',x,y,z,r*.62,r,h*.8,O); F.cyl('dark',x,y+h*.8-.004,z,r*.86,r*.86,.004,{occ:false,seg:18}); return; }
    if(v===1){ F.cyl('cer2',x,y,z,r*.62,r,h*.34,O); F.cyl('cer2',x,y+h*.34,z,r,r*.3,h*.3,{occ:false,seg:20,cap:false}); F.cyl('cer2',x,y+h*.64,z,r*.26,r*.34,h*.42,{occ:false,seg:14,cap:false}); F.cyl('dark',x,y+h*1.05,z,r*.3,r*.3,.004,{occ:false,seg:12}); return; }
    F.cyl('cer3',x,y,z,r*.6,r,h*.32,O); F.cyl('cer3',x,y+h*.32,z,r,r*.72,h*.3,{occ:false,seg:20,cap:false}); F.cyl('dark',x,y+h*.615,z,r*.7,r*.7,.004,{occ:false,seg:16});
    for(let i=0;i<5;i++){ const a=i*2.4+x*3, e=.16+.1*(i%3), d=unit([Math.cos(a)*e,1,Math.sin(a)*e*.7]), p=[x,y+h*.6,z], len=h*(1.15+.22*((i*7)%4)), b=v3(p,d,len); rod(F,p,b,.0022,'twigb'); for(let j=0;j<4;j++) petal(F,v3(p,d,len*(.55+j*.15)),unit([Math.cos(a+j*2.1)*.8,.75,Math.sin(a+j*2.1)*.8]),.045,.5,'cer4'); } };
  const legs=(F,x0,z0,x1,z1,h,mat,r)=>{ [[x0,z0],[x1,z0],[x0,z1],[x1,z1]].forEach(p=>F.cyl(mat||'brass',p[0],0,p[1],r||.014,r||.014,h,{occ:false,seg:8,cap:false})); };
  // ковёр: кладём только там, где пол комнаты свободен от шкафов и подходов к дверям
  const rug=(C,F,lx,lz,w,d,mat)=>{ if(dry) return; const q=F.rc([lx-w/2,lz-d/2,lx+w/2,lz+d/2]), ok=(x,y)=>{ const ax=x-C.x0, ay=y-C.y0; if(ax<0||ay<0||ax>=C.w||ay>=C.h) return false; const j=ay*C.w+ax; return C.cell[j]===1&&!C.resv[j]&&!C.heavy[j]; };
    const r=W3.inscribed(ok,Math.floor(q[0]),Math.floor(q[1]),Math.ceil(q[2]),Math.ceil(q[3])); if(r[2]-r[0]<36||r[3]-r[1]<36) return;
    geo.rect(mat||'rug',[(r[0]+1)*k,.012,(r[1]+1)*k],[(r[2]-r[0]-2)*k,0,0],[0,0,(r[3]-r[1]-2)*k],[0,1,0],[0,0,1,1],LFM); };
  // диван: спинкой к z=0, лицом к +z
  const sofa=(F,W,D,n)=>{ const arm=.2, sw=(W-2*arm)/n;
    F.rbox('sofa',0,.09,D/2,W,.24,D,.05,{f:'xXzZT'}); F.rbox('sofa',0,.09,.11,W,.66,.22,.07,NO);
    for(let i=0;i<n;i++){ const x=-W/2+arm+sw*(i+.5); F.rbox('sofa',x,.33,.22+(D-.22)/2,sw-.015,.16,D-.24,.06,NO); F.rbox('sofa',x,.47,.3,sw-.03,.36,.18,.08,NO); }
    F.rbox('sofa',-W/2+arm/2,.09,D/2,arm,.52,D,.07,NO); F.rbox('sofa',W/2-arm/2,.09,D/2,arm,.52,D,.07,NO);
    legs(F,-W/2+.1,.1,W/2-.1,D-.1,.09);
    F.rbox('velvet',-W/2+arm+.24,.5,.44,.42,.38,.14,.07,{occ:false,rot:.25}); F.rbox('cush',W/2-arm-.24,.5,.44,.42,.38,.14,.07,{occ:false,rot:-.3}); if(n>2) F.rbox('velvet2',W/2-arm-.62,.5,.42,.36,.32,.12,.06,{occ:false,rot:-.1}); };
  // кресло: спинкой к z=0
  const armchair=(F,mat)=>{ const W=.82, D=.8; F.rbox(mat,0,.12,D/2,W,.22,D,.06,{f:'xXzZT'}); F.rbox(mat,0,.12,.1,W,.62,.2,.08,NO); F.rbox(mat,0,.34,.2+(D-.2)/2,W-.3,.14,D-.24,.06,NO);
    F.rbox(mat,-W/2+.08,.12,D/2,.16,.46,D,.07,NO); F.rbox(mat,W/2-.08,.12,D/2,.16,.46,D,.07,NO); legs(F,-W/2+.09,.09,W/2-.09,D-.09,.12); };
  const chair=(F,mat)=>{ F.rbox(mat,0,.43,.24,.46,.09,.46,.035,{f:'xXzZTB'}); F.rbox(mat,0,.5,.035,.44,.42,.07,.03,NO); legs(F,-.19,.05,.19,.43,.43,'dark',.013); };
  const coffee=(F,r)=>{ F.cyl('marble_t',0,.36,0,r,r,.04,{seg:28}); F.cyl('brass',0,0,0,r*.44,r*.4,.36,{seg:20,cap:false});
    if(r>=.5){ F.cyl('wood',.62,.44,.2,.27,.27,.03,{seg:22}); F.cyl('brass',.62,0,.2,.03,.03,.44,{seg:8,cap:false,occ:false}); }
    bowl(F,'cer1',-.12,.08,[[.05,.05,.4],[.09,.09,.425],[.125,.125,.47],[.12,.12,.474],[.085,.085,.435],[0,0,.42]],2,26); F.box('books',.12,.4,-.1,.28,.05,.2,{occ:false,t:[0,0,.2,1]}); };
  const sideTable=(F,x,z)=>{ F.cyl('marble_t',x,.52,z,.22,.22,.03,{seg:20}); F.cyl('brass',x,0,z,.025,.025,.52,{seg:8,cap:false,occ:false}); F.cyl('brass',x,0,z,.15,.15,.015,{seg:18,occ:false}); };
  const floorLamp=(F,x,z)=>{ sc.panes.push(F.rc([x-.13,z-.13,x+.13,z+.13])); F.cyl('brass',x,0,z,.14,.14,.02,{seg:18,occ:false}); F.cyl('brass',x,.02,z,.012,.012,1.42,{seg:8,cap:false}); F.cyl('shade',x,1.38,z,.2,.15,.28,{seg:20,occ:false,capB:true}); F.lamp(x,1.5,z,.6); };
  const tableLamp=(F,x,y,z)=>{ if(!dry) sc.tall.push(F.w(x,z)); F.cyl('brass',x,y,z,.06,.06,.015,{seg:14,occ:false}); F.cyl('brass',x,y,z,.012,.012,.26,{seg:8,cap:false,occ:false}); F.cyl('shade',x,y+.24,z,.13,.1,.18,{seg:18,occ:false,capB:true}); F.lamp(x,y+.34,z,.3); };
  /* оливковое дерево в кашпо: тонкий ствол с изгибом, ветви вверх и в стороны, листья-ромбы. Крона не выходит из квадрата 62 см,
     чтобы не задеть стену за деревом и соседнюю мебель */
  const plant=(F,x,z,hgt)=>{ if(dry) return; sc.tall.push(F.w(x,z)); const rm=F.room, Pw=q=>{ const p=F.w(x+q[0],z+q[2]); return [p[0],q[1],p[1]]; }, Tv=v=>[F.c*v[0]-F.s*v[2],v[1],F.s*v[0]+F.c*v[2]];
    const add=(a,b,m)=>[a[0]+b[0]*m,a[1]+b[1]*m,a[2]+b[2]*m], cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], nm=a=>{ const l=Math.hypot(a[0],a[1],a[2])||1; return [a[0]/l,a[1]/l,a[2]/l]; };
    const inside=q=>Math.abs(q[0])<=.31&&Math.abs(q[2])<=.31&&z+q[2]>=.03;
    F.cyl('pot',x,0,z,.16,.2,.4,{seg:18}); F.cyl('soil',x,.386,z,.15,.15,.01,{seg:14,occ:false});
    const stick=(a,b,r)=>{ const U=[b[0]-a[0],b[1]-a[1],b[2]-a[2]], d=nm(U), s1=nm(cr(d,Math.abs(d[1])>.92?[1,0,0]:[0,1,0])), s2=cr(d,s1);
      for(const sd of [s1,s2]) geo.rect('twig',Pw(add(a,sd,-r)),Tv(U),Tv([sd[0]*2*r,sd[1]*2*r,sd[2]*2*r]),Tv(nm(cr(U,sd))),null,null,rm); };
    const leaf=(at,dir,len,i)=>{ const sd=nm(cr(dir,Math.abs(dir[1])>.9?[1,0,0]:[0,1,0])), w=len*.31, tip=add(at,dir,len); if(!inside(tip)||!inside(at)) return;
      const U=add([dir[0]*len/2,dir[1]*len/2,dir[2]*len/2],sd,w/2), V=add([dir[0]*len/2,dir[1]*len/2,dir[2]*len/2],sd,-w/2); let n=nm(cr(U,V)); if(n[1]<0) n=[-n[0],-n[1],-n[2]];
      geo.rect(i%3?'leaf':'leaf2',Pw(at),Tv(U),Tv(V),Tv(n),null,null,rm); };
    let li=0; const branch=(a,d,len,lvl)=>{ let b=add(a,d,len); for(let m=0;m<6&&!inside(b);m++){ len*=.86; b=add(a,d,len); } if(len<.1) return; stick(a,b,lvl?.0035:.0055);
      const s1=nm(cr(d,Math.abs(d[1])>.92?[1,0,0]:[0,1,0])), s2=cr(d,s1), step=.043/len;
      for(let t=lvl?.18:.3;t<=1.001;t+=step){ const ph=li*2.4+rnd()*.5, rad=add([s1[0]*Math.cos(ph),s1[1]*Math.cos(ph),s1[2]*Math.cos(ph)],s2,Math.sin(ph)); li++;
        leaf(add(a,d,len*t),nm(add(add([d[0]*.6,d[1]*.6,d[2]*.6],rad,.8),[0,1,0],rnd()*.3-.2)),.082+rnd()*.036,li); }
      leaf(b,d,.1,0);
      if(!lvl) for(const t of [.42,.68]){ const ph=rnd()*6.283, rad=add([s1[0]*Math.cos(ph),s1[1]*Math.cos(ph),s1[2]*Math.cos(ph)],s2,Math.sin(ph)); branch(add(a,d,len*t),nm(add(add([d[0]*.62,d[1]*.62,d[2]*.62],rad,.78),[0,1,0],.15)),.17+rnd()*.09,1); } };
    const h1=hgt*.54, tr=[[0,.39,0]]; for(let i=1;i<=3;i++) tr.push([(rnd()-.5)*.035*i,.39+(h1-.39)*i/3,(rnd()-.5)*.035*i]);
    for(let i=1;i<=3;i++) stick(tr[i-1],tr[i],.012-.002*i);
    const n=6, a0=rnd()*6.283; for(let i=0;i<n;i++){ const ph=a0+i*6.283/n+rnd()*.5, e=.36+rnd()*.14, u=i/(n-1)*.8+.2, st=add(tr[2],[tr[3][0]-tr[2][0],tr[3][1]-tr[2][1],tr[3][2]-tr[2][2]],u);
      branch(st,nm([Math.cos(ph)*e,1,Math.sin(ph)*e]),.44+rnd()*.24,0); }
    branch(tr[3],nm([(rnd()-.5)*.16,1,(rnd()-.5)*.16]),hgt-h1-.06,0); };
  // самшит в длинной кадке: тёмная сердцевина, которую закрывают листья по округлому объёму 88 × 34 × 32 см
  const hedge=F=>{ if(dry) return; const h=[.44,.17,.16], y0=.55, z0=.2; F.box('pot',0,0,z0,.96,.42,.36,{}); F.rbox('hedge',0,.4,z0,h[0]*2-.12,h[1]*2-.09,h[2]*2-.1,.1,{occ:false,f:'xXzZT'});
    const nm=a=>{ const l=Math.hypot(a[0],a[1],a[2])||1; return [a[0]/l,a[1]/l,a[2]/l]; }, cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], Tv=v=>[F.c*v[0]-F.s*v[2],v[1],F.s*v[0]+F.c*v[2]];
    // грани объёма: верх, две длинные стороны, два торца; число листьев по площади
    for(const [ax,sg,n] of [[1,1,190],[2,1,150],[2,-1,60],[0,1,46],[0,-1,46]]) for(let i=0;i<n;i++){ const q=[rnd()*2-1,rnd()*2-1,rnd()*2-1]; q[ax]=sg; const r2=q[0]*q[0]+q[1]*q[1]+q[2]*q[2], e=[0,1,2].map(c=>q[c]*(1-.11*(r2-q[c]*q[c]))), out=[0,0,0]; out[ax]=sg;
      const lift=.9+rnd()*.16, p=F.w(e[0]*h[0]*lift,z0+e[2]*h[2]*lift), dir=nm([out[0]*.5+e[0]*.35+(rnd()-.5)*1.1,out[1]*.35+.45+(rnd()-.5)*.8,out[2]*.55+e[2]*.3+(rnd()-.5)*1.1]), sd=nm(cr(dir,nm([out[0]+.2,out[1]+.15,out[2]+.1]))), len=.044+rnd()*.024, w=len*.52;
      const U=[0,1,2].map(c=>dir[c]*len/2+sd[c]*w/2), V=[0,1,2].map(c=>dir[c]*len/2-sd[c]*w/2); let nn=nm(cr(U,V)); if(nn[0]*out[0]+nn[1]*out[1]+nn[2]*out[2]<0) nn=nn.map(v=>-v);
      geo.rect(i%3?'leaf':'leaf2',[p[0],y0+e[1]*h[1]*lift,p[1]],Tv(U),Tv(V),Tv(nn),null,null,F.room); } };
  const artOn=(F,x,y,w,h,kk,set)=>{ const A=set||L.arts; F.box('brass',x,y-.02,.018,w+.04,h+.04,.03,{occ:false,f:'xXZTB'}); F.quad('art'+A[kk%A.length],x,y,.036,w,h); };
  const mirrorOn=(F,x,y,w,h)=>{ F.box('brass',x,y-.015,.014,w+.03,h+.03,.024,{occ:false,f:'xXZTB'}); F.quad('mirror',x,y,.028,w,h); };
  // рейки из шпона на стене: от x0 до x1
  const slats=(F,x0,x1,y0,y1)=>{ const W=x1-x0; if(W<.1) return; F.box('slat_b',(x0+x1)/2,y0,.006,W,y1-y0,.012,{occ:false,f:'xXZ'}); const n=Math.max(2,Math.round(W/.058)), st2=W/n;
    for(let i=0;i<n;i++) F.box('slat',x0+st2*(i+.5),y0,.026,.03,y1-y0,.028,{occ:false,f:'xXZ'}); };
  // панель на стене: плита толщиной d; роспись: рисунок с пропорцией asp обрезается по краям, низ рисунка остаётся на месте
  const pan=(F,mat,x,y0,w,h,d)=>F.box(mat,x,y0,(d||.03)/2,w,h,d||.03,{occ:false,f:'xXZT'});
  const mural=(F,mat,x,y0,w,h,z,asp)=>{ const q=w/h/asp, du=Math.min(1,q), dv=Math.min(1,1/q); F.quad(mat,x,y0,z,w,h,[.5-du/2,1,.5+du/2,1-dv]); };
  const strips=(tw,list)=>{ const sum=list.reduce((a,q)=>a+q[1],0), m=Math.min(1,tw/sum); let x=-sum*m/2; list.forEach(q=>{ const w=q[1]*m; q[0](x+w/2,w); x+=w; }); return sum*m; };       // полосы слева направо; если стены мало, все сужаются
  // выпуклые вертикальные панели: n штук на ширину w вокруг x
  const flute=(F,mat,x,w,n,y0,y1,r)=>{ const dw=w/n; for(let i=0;i<n;i++) F.rbox(mat,x-w/2+dw*(i+.5),y0,.012,dw-.004,y1-y0,r*2,r*.96,{occ:false,f:'xXZ'}); };
  // стена за кроватью. hb — высота изголовья, tw — сколько стены можно занять; возвращает занятую ширину
  const bedWall=(F,tw,top,hb)=>{ const V=(mat,d)=>(x,w)=>pan(F,mat,x,0,w-.008,top,d); switch(L.bed){
    case 'velvet': return strips(tw,[[V('pan_g'),.42],[V('pan_o',.022),.5],[V('pan_g'),.36],[V('swirl0'),.42],[V('pan_g'),.36],[V('pan_o',.022),.5],[V('pan_g'),.42]]);
    case 'savanna': return strips(tw,[[V('wood_d',.04),.14],[V('pan_s',.02),.42],[(x,w)=>{ const y=hb-.2, h=top-y-.12; pan(F,'wood_d',x,0,w,top,.02); mural(F,'mural1',x,y,w-.1,h,.024,1.6); for(const e of [-w/2+.025,0,w/2-.025]) pan(F,'wood_d',x+e,y,.035,h,.045); for(const e of [y,y+h*.42,y+h-.035]) pan(F,'wood_d',x,e,w,.035,.045);
        for(const e of [-1,1]) F.box('led',x+e*(w/2+.012),hb*.5,.03,.012,top-hb*.5-.1,.012,{occ:false,f:'xXZ'}); },1.8],[V('pan_s',.02),.42],[V('wood_d',.04),.14]]);
    case 'terra': return strips(tw,[[V('swirl1'),1.15],[V('sheen',.045),1.05],[V('swirl1'),.4]]);
    case 'flute': return strips(tw,[[(x,w)=>{ flute(F,'pan_f2',x,w,Math.max(6,Math.round(w/.2)),0,top,.035); const pw=Math.min(1.15,w*.42), y=hb+.12, h=Math.min(1.75,top-y-.2); F.box('brass',x+w*.12,y-.012,.05,pw+.024,h+.024,.03,{occ:false,f:'xXZTB'}); for(let i=0;i<3;i++) F.box('pan_f',x+w*.12-pw/2+pw*(i+.5)/3,y,.056,pw/3-.008,h,.036,{occ:false,f:'xXZ'}); },2.9]]);
    case 'curve6': return strips(tw,[[(x,w)=>{ const n=Math.max(4,Math.round(w/.48)); flute(F,'pan_f',x,w,n,0,top,.06); for(let i=1;i<n;i++) F.box('brass',x-w/2+w/n*i,.0,.03,.012,top,.05,{occ:false,f:'xXZ'}); },2.95]]);
    default: { const w=.95, y=hb+.1, h=top-y-.22, x=Math.min(.42,tw/2-w/2-.06); if(x<-.1) return 0; F.box('brass',x,y-.02,.018,w+.04,h+.04,.03,{occ:false,f:'xXZTB'}); mural(F,'mural2',x,y,w,h,.036,1); return Math.min(tw,2*(Math.abs(x)+w/2+.08)); } } };
  // детская: мягкая нижняя панель и роспись над ней (альбом 120) или панель из светлого дуба в сетку (альбом 121)
  const kidWall=(F,mw,top,hb)=>{ if(L.kid==='mint'){ const y=1.12; pan(F,'wardk',0,0,mw,y,.03); F.box('copper',0,y,.02,mw,.022,.04,{occ:false,f:'xXZTB'}); mural(F,'mural0',0,y+.022,mw,top-y-.1,.014,1.6); for(const e of [-mw/2+.011,mw/2-.011]) F.box('copper',e,0,.02,.022,top-.08,.04,{occ:false,f:'xXZ'}); F.box('copper',0,top-.09,.02,mw,.022,.04,{occ:false,f:'xXZTB'}); return mw; }
    const w=Math.min(mw,2.6), n=Math.max(2,Math.round(w/.62)), h=Math.min(2.9,top-.1); for(let i=0;i<n;i++) for(let j=0;j<2;j++) pan(F,'pan_o',-w/2+w/n*(i+.5),j*h/2,w/n-.012,h/2-.012,.035); if(mw-w>.24) for(const sd of [-1,1]) flute(F,'pan_f',sd*(w/2+(mw-w)/4),(mw-w)/2-.02,Math.max(2,Math.round((mw-w)/2/.09)),0,h,.014); return mw; };
  // стена с телевизором: основа шириной pw до верха; scr — ширина экрана
  const tvWall=(F,pw,top,scr)=>{ switch(L.tv){
    case 'oak': F.box('gold_m',0,0,.02,pw,top,.04,{occ:false,f:'xXZ'}); F.box('pan_o',0,.72,.05,pw,1.62,.03,{occ:false,f:'xXZTB'}); F.box('brass',0,2.34,.05,pw,.012,.034,{occ:false,f:'xXZTB'}); break;
    case 'green': F.box('grey_m',0,0,.02,pw,top,.04,{occ:false,f:'xXZ'}); F.box('green_m',0,.46,.05,Math.min(pw-.1,scr+.72),1.86,.03,{occ:false,f:'xXZTB'}); break;
    case 'shift': [[-.33,.34,.03],[.02,.36,.055],[.35,.3,.035]].forEach(q=>F.box('pan_l',q[0]*pw,0,q[2]/2,q[1]*pw-.012,top,q[2],{occ:false,f:'xXZ'})); break;
    case 'gold': F.box('gold_m',0,0,.02,pw,top,.04,{occ:false,f:'xXZ'}); break;
    case 'wood': F.box('pan_l',-pw*.14,0,.02,pw*.72-.01,top,.04,{occ:false,f:'xXZ'}); F.box('wood',pw*.36,0,.028,pw*.28,top,.056,{occ:false,f:'xXZ'}); for(const e of [-.38,-.02]) F.box('brass',pw*e,0,.042,.014,top,.008,{occ:false,f:'xXZ'}); break;
    default: F.box('pan_w',0,0,.015,pw,top,.03,{occ:false,f:'xXZ'}); for(const e of [-.46,-.42,.42,.46]) F.box('trim',pw*e,.12,.036,.03,top-.24,.014,{occ:false,f:'xXZTB'}); } };
  // стена за диваном; возвращает занятую ширину
  const sofaBack=(F,tw,top)=>{ const V=(mat,d)=>(x,w)=>pan(F,mat,x,0,w-.008,top,d), pic=(i,w,h,y)=>x=>artOn(F,x,y||1.4,w,h,i); switch(L.sofa){
    case 'flora': return strips(tw,[[V('pan_o',.03),.46],[(x,w)=>slats(F,x-w/2,x+w/2,0,top),.3],[(x,w)=>{ pan(F,'wood_d',x,0,w,top,.012); mural(F,'flora',x,.02,w-.04,top-.04,.016,.75); },1.25],[(x,w)=>slats(F,x-w/2,x+w/2,0,top),.3],[V('pan_o',.03),.46]]);
    case 'geo': return strips(tw,[[V('wood_d'),.16],[V('brass',.02),.05],[pic(0,Math.min(.92,tw*.36),1.3,1.3),1.2],[V('brass',.02),.05],[V('wood_d'),.16]]);
    case 'lacq': return strips(tw,[[V('pan_o'),.34],[(x,w)=>{ const n=Math.max(2,Math.round(w/.52)), m=5; for(let i=0;i<n;i++) for(let j=0;j<m;j++) pan(F,'lacq_o',x-w/2+w/n*(i+.5),j*top/m,w/n-.01,top/m-.01,.03); },1.65],[V('pan_o'),.34]]);
    case 'curve': return strips(tw,[[V('wood',.03),.5],[(x,w)=>flute(F,'pan_f2',x,w,2,0,top,.07),1.5],[V('wood',.03),.5]]);
    case 'koi': return strips(tw,[[pic(0,Math.min(.62,tw*.2),.92,1.36),.86],[(x,w)=>{ pan(F,'wood_d',x,0,w,top,.03); slats(F,x-.3,x+.3,0,top); },1.3],[pic(0,Math.min(.62,tw*.2),.92,1.36),.86]]);
    default: return strips(tw,[[V('wood_d'),.24],[V('pan_l',.02),.3],[V('wood'),.2],[(x,w)=>{ pan(F,'pan_l',x,0,w-.008,top,.02); artOn(F,x,1.38,Math.min(.9,w-.2),1.2,0); },1.15],[V('wood'),.2],[V('pan_l',.02),.3],[V('wood_d'),.24]]); } };
  // встроенный шкаф во всю высоту: W ширина, D глубина, top — до какой отметки доходит
  const wardrobe=(F,W,D,mat,top)=>{ const hh=2.5, n=Math.max(2,Math.round(W/.52)), dw=W/n; F.box('wood_d',0,0,D/2-.012,W,top,D-.024,{f:'xXZ'});
    for(let i=0;i<n;i++){ const x=-W/2+dw*(i+.5); F.box(mat,x,.08,D-.011,dw-.006,hh-.085,.022,{occ:false,f:'xXZ'}); F.box(mat,x,hh,D-.011,dw-.006,top-hh-.012,.022,{occ:false,f:'xXZ'}); F.box('brass',x+(i&1?-1:1)*(dw/2-.035),.95,D+.012,.012,.7,.018,{occ:false,f:'xXZ'}); } };
  // тонкий прут между двумя точками и лист-ромб (точки в своих координатах вещи)
  const v3=(a,b,m)=>[a[0]+b[0]*m,a[1]+b[1]*m,a[2]+b[2]*m], crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], unit=a=>{ const l=Math.hypot(a[0],a[1],a[2])||1; return [a[0]/l,a[1]/l,a[2]/l]; };
  const rod=(F,a,b,r,mat)=>{ if(dry) return; const D=[b[0]-a[0],b[1]-a[1],b[2]-a[2]], d=unit(D), s1=unit(crs(d,Math.abs(d[1])>.92?[1,0,0]:[0,1,0])), s2=crs(d,s1), T=v=>[F.c*v[0]-F.s*v[2],v[1],F.s*v[0]+F.c*v[2]];
    for(const q of [s1,s2]){ const o=v3(a,q,-r), p=F.w(o[0],o[2]); geo.rect(mat,[p[0],o[1],p[1]],T(D),T([q[0]*2*r,q[1]*2*r,q[2]*2*r]),T(unit(crs(D,q))),null,null,F.room); } };
  /* чаша или тело с гладкими стенками и сечением «скруглённый прямоугольник»: prof — точки [полуширина, полуглубина, высота] снизу по наружной стороне, через край и внутрь;
     e — прямизна сторон (2 — овал, 4 и больше — почти прямоугольник); inside — prof идёт сразу по внутренней стороне (мойка в столешнице) */
  const bowl=(F,mat,x,z,prof,e,seg,inside)=>{ if(dry) return; const n=seg||28, m=prof.length-1, ex=2/(e||2.6), sp=v=>Math.sign(v)*Math.pow(Math.abs(v),ex);
    const P=(t,q)=>[x+q[0]*sp(Math.cos(t)),q[2],z+q[1]*sp(Math.sin(t))], pts=[]; let sg=0;
    for(let i=0;i<=m;i++) for(let j=0;j<=n;j++){ const t=j/n*Math.PI*2, q=prof[i], p=P(t,q), a=P(t-.03,q), b=P(t+.03,q), c=P(t,prof[Math.max(0,i-1)]), d=P(t,prof[Math.min(m,i+1)]);
      const T=[b[0]-a[0],b[1]-a[1],b[2]-a[2]], V=[d[0]-c[0],d[1]-c[1],d[2]-c[2]]; let N=crs(V,T), l=Math.hypot(N[0],N[1],N[2]); if(l<1e-9) N=[0,i>m/2?1:-1,0]; else { N=[N[0]/l,N[1]/l,N[2]/l]; if(!sg) sg=(N[0]*Math.cos(t)+N[2]*Math.sin(t)>=0?1:-1)*(inside?-1:1); N=[N[0]*sg,N[1]*sg,N[2]*sg]; }
      const w=F.w(p[0],p[2]); pts.push([w[0],p[1],w[1],F.c*N[0]-F.s*N[2],N[1],F.s*N[0]+F.c*N[2],j/n*2,i/m]); }
    geo.grid(mat,n,m,(i,j)=>pts[i*(n+1)+j],F.rm(mat)); };
  const petal=(F,at,dir,len,wd,mat)=>{ if(dry) return; const q=unit(crs(dir,Math.abs(dir[1])>.9?[1,0,0]:[0,1,0])), T=v=>[F.c*v[0]-F.s*v[2],v[1],F.s*v[0]+F.c*v[2]], A=v3([dir[0]*len/2,dir[1]*len/2,dir[2]*len/2],q,len*wd/2), B=v3([dir[0]*len/2,dir[1]*len/2,dir[2]*len/2],q,-len*wd/2); let n=unit(crs(A,B)); if(n[1]<0) n=[-n[0],-n[1],-n[2]];
    const p=F.w(at[0],at[2]); geo.rect(mat,[p[0],at[1],p[1]],T(A),T(B),T(n),null,null,F.room); };
  const chandelier=(F,area,top,kind,bedr)=>{ const lf=bedr?'leafd':'leafc', I=.75+area*.036;
    if(kind==='sticks'){ // гроздь светящихся стеклянных трубочек на разной высоте
      F.cyl('brass',0,top-.025,0,.30,.30,.025,{occ:false,seg:22,capB:true}); const n=26+Math.round(area*.5); for(let i=0;i<n;i++){ const a=i*2.4, r=Math.sqrt((i+.5)/n)*.5, x=Math.cos(a)*r, z=Math.sin(a)*r*.72, y=top-1.02-(1-r/.5)*.22+rnd()*.16;
        F.cyl('lampg',x,y,z,.0085,.0085,.17,{occ:false,seg:6,capB:true}); F.cyl('brass',x,y+.17,z,.011,.011,.05,{occ:false,seg:6,cap:false}); F.cyl('brass',x,y+.22,z,.0018,.0018,top-y-.24,{occ:false,seg:3,cap:false}); } F.lamp(0,top-1.0,0,I); return; }
    if(kind==='leaves'){ // ветви с листьями и маленькими лампами
      F.cyl('brass',0,top-.02,0,.11,.11,.02,{occ:false,capB:true}); rod(F,[0,top-.02,0],[0,top-.78,0],.005,'twigb'); const y0=top-.78, m=11; for(let i=0;i<m;i++){ const a=i/m*6.283+rnd()*.35, e=(rnd()-.35)*.55, d=unit([Math.cos(a),e,Math.sin(a)*.8]), len=.42+rnd()*.2, b=v3([0,y0,0],d,len); rod(F,[0,y0,0],b,.0035,'twigb');
        for(let j=0;j<9;j++){ const t=.3+j*.085, q=v3([0,y0,0],d,len*t), rv=unit([rnd()-.5,rnd()-.5,rnd()-.5]); petal(F,q,unit(v3([d[0]*.5,d[1]*.5,d[2]*.5],rv,.9)),.085+rnd()*.045,.62,lf); }
        if(i%2===0) F.ball('lamp',b[0],b[1]-.022,b[2],.0225,10); } F.lamp(0,y0,0,I); return; }
    if(kind==='rings'){ F.cyl('brass',0,top-.02,0,.1,.1,.02,{occ:false,capB:true}); [[.5,top-.85],[.34,top-1.1]].forEach(q=>{ const p=F.w(0,0); geo.ring('lamp',p[0],q[1],p[1],q[0],.013,-1); [[q[0],0],[-q[0],0],[0,q[0]],[0,-q[0]]].forEach(e=>F.cyl('brass',e[0],q[1],e[1],.003,.003,top-q[1],{occ:false,seg:5,cap:false})); }); F.lamp(0,top-1.0,0,I); }
    else { F.cyl('brass',0,top-.02,0,.22,.22,.02,{occ:false,seg:20,capB:true}); const n=13+Math.round(area*.25); for(let i=0;i<n;i++){ const a=rnd()*6.283, r=Math.sqrt(rnd())*.42, y=top-.55-rnd()*.7, x=Math.cos(a)*r, z=Math.sin(a)*r*.8;
        F.ball('lamp',x,y,z,.0375,14); F.cyl('brass',x,y+.07,z,.0025,.0025,top-y-.07,{occ:false,seg:4,cap:false}); } F.lamp(0,top-.95,0,I); } };
  // подвесы над столом или островом: шары на тонких подвесах
  const pendants=(C,F,xs,z,y,I)=>{ xs.forEach(x=>{ F.cyl('brass',x,y+.14,z,.003,.003,H-y-.14,{occ:false,seg:4,cap:false}); F.ball('lamp',x,y,z,.075,26); F.lamp(x,y-.1,z,I); C.pend.push(F.w(x,z)); }); };
  // встроенный светильник в потолке
  const spot=(x,z,room,y,I)=>{ geo.cyl('spot',x,y-.007,z,.048,.048,.006,-1,{occ:false,seg:12,cap:false,capB:true}); lamp(x,y-.06,z,I||1.15,room,[0,-1,0],.3); };

  /* ---------- шторы у окон: вешаются до мебели, полоса у окна остаётся за ними ---------- */
  const curtains=C=>{ const R=C.R, y1=H-R.cap-.03; C.wins.forEach(wn=>{ const off=6, mid=(wn.t0+wn.t1)/2, F=frameOf(wn,mid,R), hw=(wn.t1-wn.t0)/2*k, z=off*k;
      const side=(a,b)=>{ const p=F.w(a,z), q=F.w(b,z); geo.drape('drape',p[0],p[1],q[0],q[1],.02,y1,.035,.11,R.i); };
      if(wn.full){ const d0=(wn.door[0]-mid)*k*F.ts, d1=(wn.door[1]-mid)*k*F.ts, lo=Math.min(d0,d1), hi=Math.max(d0,d1); if(lo+hw>.7) side(-hw-.05,-hw+.4); if(hw-hi>.7) side(hw-.4,hw+.05); }
      else { side(-hw-.12,-hw+.3); side(hw-.3,hw+.12); const sw=Math.min(.75,hw*.5); [[-hw+.26,-hw+.26+sw],[hw-.26-sw,hw-.26]].forEach(e=>{ const p=F.w(e[0],z-.03), q=F.w(e[1],z-.03); geo.drape('sheer',p[0],p[1],q[0],q[1],.02,y1,.02,.09,R.i); }); }
      C.reserve(rectOf(wn,mid,(wn.t1-wn.t0)+10,10)); }); };

  /* ---------- комнаты ---------- */
  /* ---------- вещи спальни и детской ---------- */
  // тумба шириной w с лампой
  const nightstand=(F,x,w)=>{ F.box('wood',x,.12,.23,w-.05,.4,.4,{}); F.box('marble_t',x,.52,.23,w-.03,.025,.42,NO); F.box('brass',x,.3,.435,Math.min(.16,w*.34),.012,.014,NO); legs(F,x-w/2+.07,.08,x+w/2-.07,.38,.12); tableLamp(F,x,.545,.2); };
  // бра: латунная пластина и светящаяся трубка вверх и вниз от неё
  const sconce=(F,x,y,I)=>{ F.box('brass',x,y-.07,.012,.055,.14,.022,{occ:false,f:'xXZTB'}); F.box('brass',x,y-.03,.04,.022,.06,.05,NO); F.cyl('brass',x,y-.045,.072,.027,.027,.09,{occ:false,seg:14,capB:true}); F.cyl('lampg',x,y+.045,.072,.02,.02,.24,{occ:false,seg:12}); F.cyl('lampg',x,y-.285,.072,.02,.02,.24,{occ:false,seg:12,capB:true}); F.lamp(x,y,.2,I||.28); };
  // одна кровать: середина x, ширина bw, длина bl; изголовье рисуется отдельно
  const bedBody=(F,x,bw,bl,kid,ti)=>{ F.rbox(kid?'bedk':'bed',x,.06,.1+bl/2,bw+.08,.3,bl+.04,.05,{f:'xXzZT'}); F.rbox('linen',x,.36,.1+bl/2,bw-.02,.2,bl-.04,.07,NO);
    F.rbox('linen2',x,.5,.1+bl*.62,bw+.05,.1,bl*.74,.045,NO); F.rbox('throw',x,.585,.1+bl-.42,bw+.08,.035,.62,.017,NO);
    const pn=kid?1:2; for(let i=0;i<pn;i++){ const px=x+(pn===1?0:(i?.4:-.4)*bw/1.6); F.rbox('linen',px,.55,.38,kid?.6:.68,.17,.42,.08,NO); F.rbox(i||ti?'velvet':'cush',px,.58,.68,.46,.36,.14,.07,{occ:false,rot:i||ti?-.12:.1}); } };
  /* размеры кровати от лучшего к запасному: ширина, длина, сколько тумб, ширина тумбы; tw — две детские кровати с тумбой между ними */
  const bedSizes=(C,kid)=>{ const all=bedAll(C,kid), mw=C.want&&C.want.bed&&C.want.bed[2]; return mw?all.filter(z=>bedW(z)<=mw):all; };
  const bedAll=(C,kid)=>C.want&&C.want.twin?[{bw:.95,bl:2,n:1,nw:.62,tw:1}]:kid?[{bw:1,bl:2,n:1,nw:.5},{bw:1,bl:2,n:0,nw:0},{bw:.9,bl:1.9,n:0,nw:0}]
    :[...(C.R.area>=16?[{bw:1.8,bl:2.1,n:2,nw:.56}]:[]),{bw:1.6,bl:2.1,n:2,nw:.54},{bw:1.6,bl:2.05,n:2,nw:.44},{bw:1.4,bl:2,n:2,nw:.42},{bw:1.6,bl:2.05,n:1,nw:.5},{bw:1.4,bl:2,n:1,nw:.44},{bw:1.6,bl:2.05,n:0,nw:0},{bw:1.4,bl:2,n:0,nw:0}];
  const bedW=z=>z.tw?z.bw*2+z.nw+.12:z.bw+z.n*z.nw+.1;
  const bedDraw=(C,c,z,kid)=>{ const F=c.F, W=bedW(z), hbw=W-.04, sg=(F.ts>0?c.t-c.r.t0:c.r.t1-c.t)<=(F.ts>0?c.r.t1-c.t:c.t-c.r.t0)?1:-1, xb=z.tw?0:z.n===1?-sg*z.nw/2:0, topB=H-C.R.cap;      // при одной тумбе кровать ближе к углу
    C.got.push(z.tw?'две кровати':'кровать'+z.n); c.xb=xb;
    const heads=z.tw?[-(z.bw+z.nw)/2,(z.bw+z.nw)/2]:[xb]; heads.forEach((x,i)=>{ const hw=z.tw?z.bw+.06:hbw, hx=z.tw?x:0, nb=Math.max(3,Math.round(hw/.26)), pw=hw/nb; for(let j=0;j<nb;j++) F.rbox(kid?'bedk':'bed',hx-hw/2+pw*(j+.5),.08,.085,pw-.006,kid?1.02:1.14,.1,.04,NO); bedBody(F,x,z.bw,z.bl,kid,i); });
    (z.tw?[0]:z.n===2?[-(z.bw/2+z.nw/2+.02),z.bw/2+z.nw/2+.02]:z.n===1?[xb+sg*(z.bw/2+z.nw/2+.02)]:[]).forEach(x=>nightstand(F,x,z.nw));
    // стена над изголовьем
    const mw=kid?kidWall(F,Math.min(3.8,c.half*2-.06),topB,1.1):bedWall(F,Math.min(3.4,c.half*2-.06),topB,1.22); if(mw) useWall(C,c,mw/2);
    if(!kid&&!z.n&&c.half>z.bw/2+.3) for(const e of [-1,1]) sconce(F,e*(z.bw/2+.2),1.5,.3);
    hero(C,F,-W/2,0,W/2,z.bl+.14,3,1.1); };
  // телевизор напротив кровати: панель до потолка, рейки по бокам и подвесная тумба; если места мало, без тумбы
  const TVB={oak:'pan_o',green:'grey_m',shift:'pan_f',gold:'pan_f',wood:'pan_l',plain:'grey_m'};
  const bedTv=(F,W,dp,top)=>{ const pw=W-.56; pan(F,TVB[L.tv]||'pan_l',0,0,pw,top,.026); for(const e of [-1,1]){ slats(F,e>0?pw/2+.03:-W/2+.02,e>0?W/2-.02:-pw/2-.03,0,top); F.box('led',e*(pw/2+.014),.05,.018,.014,top-.1,.02,{occ:false,f:'xXZ'}); }
    F.box('black',0,1.0,.05,1.24,.71,.035,NO); F.quad('black',0,1.013,.069,1.21,.684); F.lamp(0,1.4,.3,.22);
    if(dp>.1){ F.box('wood',0,.28,dp/2+.01,W-.16,.24,dp-.02,{}); F.box('brass',0,.52,dp/2+.01,W-.15,.008,dp-.01,NO); vase(F,-W*.32,.528,dp/2,.2); F.box('books',W*.28,.528,dp/2,.3,.05,.21,{occ:false,t:[0,0,.25,1]}); } };
  // письменный или туалетный стол со стулом; в детской полка с книгами, в спальне зеркало
  const desk=(C,kid,key,near)=>{ const W=kid?1.25:1.15, d=atWall(C,W,.56,(r,t,g0,g1)=>(r.win?.6:0)+(r.wdot===0?1:0)-(near?Math.hypot((r.hor?t:r.c)-near[0],(r.hor?r.c:t)-near[1])*.006:0)-Math.min(g0,g1,30)*.03,{m:4,tall:true,clear:.56,k:key}); if(!d) return null;
    const D=d.F, body=kid?'lacq':'wood'; C.got.push('стол'); D.box('wood',0,.715,.27,W,.035,.54,{}); D.box(body,-W/2+.21,0,.27,.4,.715,.5,{}); for(let i=0;i<3;i++) D.box('brass',-W/2+.21,.19+i*.22,.526,.13,.01,.012,NO); D.box(body,W/2-.018,0,.27,.036,.715,.5,NO);
    for(const z0 of [1.06,.88]) if(C.put([D.rc([-.06,.56,.42,z0])],{child:true,m:2})){ chair(D.sub(.18,z0,Math.PI),kid?'velvet2':'velvet'); C.got.push('стул'); break; }
    if(kid){ tableLamp(D,-W/2+.2,.75,.2); D.box('wood',0,1.36,.12,W-.05,.028,.23,NO); D.box('books',-W*.18,1.388,.12,W*.42,.21,.16,{occ:false,t:[0,0,.6,1]}); D.rbox('velvet2',W*.2,1.388,.12,.14,.15,.14,.05,{occ:false,f:'xXzZT'}); vase(D,W*.36,1.388,.12,.16); }
    else { D.box('led',.14,.93,.008,.66,.98,.012,{occ:false,f:'xXTB'}); mirrorOn(D,.14,.95,.6,.94); tableLamp(D,-W/2+.17,.75,.2); vase(D,W/2-.14,.75,.16,.15); D.lamp(.14,1.5,.35,.3); }
    hero(C,D,-W/2,0,W/2,.95,1,1.0); return d; };
  // кресло у окна с торшером и столиком; если тесно, одно кресло
  const reading=(C,near)=>{ for(const [W,Dp,n] of [[1.55,1.0,2],[1.0,.95,1]]){ const a=atWall(C,W,Dp,(r,t,g0,g1)=>(Math.min(g0,g1)<20?1:0)-(near?Math.hypot((r.hor?t:r.c)-near[0],(r.hor?r.c:t)-near[1])*.008:0),{m:4,k:'arm',tall:n>1}); if(!a) continue;
      C.got.push('кресло'); armchair(a.F.sub(n>1?-.28:0,.1,0),'velvet'); if(n>1){ sideTable(a.F,.5,.62); floorLamp(a.F,.52,.2); } hero(C,a.F,-W/2,0,W/2,.95,.9,.8); return a; } return null; };
  const greens=(C,key,h)=>{ const p=atWall(C,.56,.56,(r,t,g0,g1)=>(r.win?2.5:0)+(r.wdot===0?.6:0)+(Math.min(g0,g1)<4?2:0),{m:2,k:key||'plant'}); if(p){ plant(p.F,0,.28,h||1.75); C.got.push('растение'); } return p; };
  // детский стеллаж: открытый короб, книги и игрушки на полках
  const shelf=C=>{ const bk=atWall(C,1.2,.36,(r,t,g0,g1)=>(r.wdot===0?1:0)-Math.min(g0,g1,20)*.03,{m:6,tall:true,clear:.4,k:'shelf'}); if(!bk) return null; C.got.push('стеллаж'); const B=bk.F; sc.panes.push(B.rc([-.6,0,.6,.36]));
    B.box('wood',0,.04,.02,1.16,1.82,.02,{occ:false,f:'Z'}); for(const e of [-.585,.585]) B.box('lacq',e,0,.17,.03,1.9,.34,{f:'xXZT'}); B.box('lacq',0,0,.17,1.14,.06,.34,{f:'ZT',occ:false}); B.box('lacq',0,1.87,.17,1.14,.03,.34,{f:'ZTB',occ:false}); B.box('lacq',0,.04,.16,.03,1.83,.3,{f:'xXZ',occ:false});
    [.06,.515,.97,1.425].forEach((y,i)=>{ if(i<3) B.box('lacq',0,y+.425,.17,1.14,.03,.32,{occ:false,f:'ZTB'});
      for(const e of [-1,1]){ const x=e*.29, m=(i*2+(e>0?1:0))%4; if(m===0||m===3) B.box('books',x-.05*e,y,.17,.4,.25+.02*(i%2),.2,{occ:false,t:[m?.1:.45,0,m?.5:.85,1]}); else if(m===1) B.rbox('cl'+(1+i),x,y,.18,.42,.24,.28,.04,{occ:false,f:'xXZT'}); else { vase(B,x-.08,y,.18,.2); B.rbox('copper',x+.1,y,.18,.1,.1,.1,.05,{occ:false,f:'xXzZT'}); } } });
    hero(C,B,-.6,0,.6,.36,.7,1.5); return bk; };
  // остальная мебель спальни; возвращает, насколько полно она встала (для выбора места кровати)
  const bedRest=(C,c,z,kid)=>{ const R=C.R, F=c.F, top=H-DROP, xb=c.xb||0; let v=0;
    const near=C.winC, hasW=R.ops.some(o=>{ const q=o.a===R.i?o.b:o.a; return q>=0&&rooms[q].type===8; });
    const wd=C.want&&C.want.twin?.54:.62, wards=(key,WS)=>{ for(const Wd of WS){ const w=atWall(C,Wd,wd,(r,t,g0,g1)=>(r.wdot===0?1:r.wdot>0?-2:0)+(r.hor===c.r.hor&&r.dir===c.r.dir?-2:0)+r.len*.002-Math.min(g0,g1,20)*.06,{tall:true,heavy:true,m:2,clear:.55,k:key}); if(!w) continue; C.reserve(w.F.rc([-Wd/2,wd,Wd/2,wd+.5])); wardrobe(w.F,Wd,wd-.02,kid?'wardk':'ward',top); C.got.push('шкаф'+Wd); hero(C,w.F,-Wd/2,.3,Wd/2,.62,.7,1.6); v+=2+Wd*.8; return w; } return null; };
    if(!hasW||R.area>18||(C.want&&C.want.ward)) wards('ward',C.want&&C.want.twin?[1.82,1.56,1.04]:C.want&&C.want.ward?[2.08,2,1.56,1.04].filter(q=>q<=(C.want.ward[2]||9)):kid?[2.08,1.56,1.04]:[3.12,2.6,2.08,1.56,1.04]);
    if(C.want&&C.want.ward2) wards('ward2',[1.82,1.56,1.04]);
    for(const [W,dp] of [[1.9,.36],[1.6,.34],[1.6,.07]]){ const tv=atWall(C,W,dp,(r,t)=>{ if(r.hor!==c.r.hor||r.dir!==-c.r.dir) return -1e12; const off=Math.abs(t-(c.t+xb*F.ts*U))*k, ds=Math.abs(r.c-c.r.c)*k; return off>1.05||ds<z.bl+.14+dp+(dp>.1?.62:.5)?-1e12:5-off; },{tall:true,m:dp>.1?3:0,soft:dp<.1,k:'tv'});
      if(tv){ bedTv(tv.F,W,dp,top); C.got.push('тв'); hero(C,tv.F,-W/2,0,W/2,dp,1.1,1.4); v+=dp>.1?4:3; break; } }
    if(desk(C,kid,'desk',near)) v+=kid?4:2.4; if(C.want&&C.want.desk2) desk(C,kid,'desk2',near);
    if(kid&&shelf(C)) v+=2;
    if(!kid&&(R.area>=14||(C.want&&C.want.arm))&&reading(C,near)) v+=2.2;
    if(kid){ const pf=atWall(C,.8,.8,(r,t,g0,g1)=>(Math.min(g0,g1)<10?1:0)-(near?Math.hypot((r.hor?t:r.c)-near[0],(r.hor?r.c:t)-near[1])*.004:0),{m:4,k:'pouf'}); if(pf){ C.got.push('пуф'); pf.F.rbox('velvet2',0,0,.4,.68,.34,.68,.16,{f:'xXzZT'}); pf.F.rbox('cush',.08,.34,.36,.4,.12,.4,.06,NO); v+=.6; } }
    if(R.area>=12&&greens(C)) v+=.8;
    if(!kid&&!z.side&&!z.tw&&!(C.want&&C.want.bench===0)&&C.put([F.rc([xb-.65,z.bl+.24,xb+.65,z.bl+.68])],{m:0,child:true})){ C.got.push('банкетка'); F.rbox('velvet',xb,.3,z.bl+.46,1.3,.14,.42,.06,{f:'xXzZTB'}); legs(F,xb-.58,z.bl+.3,xb+.58,z.bl+.62,.3); v+=1; }
    if(z.side) rug(C,F,0,z.bw+.75,2,1.3,kid?'rug2':'rug'); else rug(C,F,z.tw?0:xb,.1+z.bl*.78,(z.tw?bedW(z):z.bw)+1.3,z.bl*.95,kid?'rug2':'rug');
    return v; };
  /* места для кровати: у каждой стены самые большие размеры, какие встают, в середине свободного отрезка и у его краёв */
  const bedPlaces=(C,kid)=>{ const out=[], SZ=bedSizes(C,kid), w=C.want&&C.want.bed; C.walls.forEach(r=>{ let hit=0; for(let i=0;i<SZ.length&&hit<2;i++){ const z=SZ[i], W=bedW(z)*U, D=(z.bl+.14+.34)*U; if(r.len<W-.01) continue; let run=null; const runs=[];
        for(let t=r.t0+W/2;t<=r.t1-W/2+.01;t+=2){ if(C.fit(rectOf(r,t,W,D))){ if(run&&t-run[1]<3) run[1]=t; else runs.push(run=[t,t]); } } if(!runs.length) continue; hit++;
        runs.forEach(q=>{ const ts=q[1]-q[0]>36?[(q[0]+q[1])/2,q[0],q[1]]:[(q[0]+q[1])/2]; if(w){ const side=r.hor?(r.dir>0?'N':'S'):(r.dir>0?'W':'E'), at=w[1]*U+(r.hor?C.x0:C.y0); if(side===w[0]) ts.push(Math.max(q[0],Math.min(q[1],at))); }
          ts.forEach((t,ti)=>{ const depth=depthAt(C,r,t)*k-z.bl-.14; let sv=(r.wdot===0?3:r.wdot<0?2:-5)+(r.door?-1:0)+[0,-.6,-1.2,-2.6,-4,-5,-6.5,-7.5][z.tw||kid?Math.min(i*3,7):i+(C.R.area>=16?0:1)]+Math.min(1,depth/.9)*2-(ti===1||ti===2?.7:0);
            if(w){ const side=r.hor?(r.dir>0?'N':'S'):(r.dir>0?'W':'E'); if(side===w[0]) sv+=40-Math.abs((t-(r.hor?C.x0:C.y0))*k-w[1])*12; } out.push({r,t,z,sv}); }); }); } }); return out.sort((a,b)=>b.sv-a.sv); };
  const bedPut=(C,p)=>{ const W=bedW(p.z)*U, c={r:p.r,t:p.t,rc:rectOf(p.r,p.t,W,(p.z.bl+.14)*U)}; if(!C.put([c.rc],{m:2})) return null; c.F=frameOf(p.r,p.t,C.R); c.half=Math.min(p.t-p.r.t0,p.r.t1-p.t)*k; C.used.push({hor:p.r.hor,c:p.r.c,t0:p.t-W/2,t1:p.t+W/2}); C.placed.bed=[sideOf(p.r),(p.t-(p.r.hor?C.x0:C.y0))*k]; return c; };
  const bedroom=C=>{ const kid=C.R.type===5, list=bedPlaces(C,kid); let best=null, tried=0;
    // примеряем лучшие места вместе с остальной мебелью и оставляем то, где комната получается полнее
    const N=C.want&&C.want.bed?1:W3.deep||4; if(N>1) for(const p of list){ if(tried>=N) break; const sn=C.snap(); dry=true; const c=bedPut(C,p); if(c){ tried++; bedDraw(C,c,p.z,kid); const v=p.sv*1.4+bedRest(C,c,p.z,kid); if(!best||v>best.v) best={v,p}; } dry=false; C.back(sn); }
    if(best){ const c=bedPut(C,best.p); bedDraw(C,c,best.p.z,kid); bedRest(C,c,best.p.z,kid); return; }
    for(const p of list){ const c=bedPut(C,p); if(c){ bedDraw(C,c,p.z,kid); bedRest(C,c,p.z,kid); return; } }
    bedSide(C,kid); };
  // кровать боком вдоль стены, изголовьем в угол: для узких комнат, где кровать изголовьем к стене не оставляет прохода
  const bedSide=(C,kid)=>{ const R=C.R, bw=kid?1:1.4, bl=2, c=atWall(C,bl+.12,bw+.08,(r,t,g0,g1)=>(r.wdot===0?2:r.wdot<0?2:-3)+(r.door?-1:0)+(Math.min(g0,g1)<3?4:0)-Math.min(g0,g1,60)*.05,{clear:.5,tall:true,m:4}); if(!c) return;
    C.got.push('кровать-боком'); const F=c.F, sg=(F.ts>0?c.t-c.r.t0:c.r.t1-c.t)<=(F.ts>0?c.r.t1-c.t:c.t-c.r.t0)?-1:1, zc=bw/2+.04; c.xb=0;      // изголовье со стороны ближнего угла
    F.rbox(kid?'bedk':'bed',0,.06,zc,bl+.04,.3,bw+.04,.05,{f:'xXzZT'}); F.rbox('linen',0,.36,zc,bl-.04,.2,bw-.02,.07,NO); F.rbox('linen2',-sg*bl*.12,.5,zc,bl*.74,.1,bw+.04,.045,NO);
    F.rbox(kid?'bedk':'bed',sg*(bl/2+.01),.08,zc,.1,1.0,bw+.06,.04,NO); F.rbox('linen',sg*(bl/2-.3),.55,zc,.42,.17,bw*.62,.08,NO);
    for(let i=0;i<3;i++) F.rbox(i===1?'velvet2':'velvet',-sg*bl*.3+sg*i*.5-sg*.1,.56,.14,.44,.38,.14,.07,NO);
    if(kid){ const mw=kidWall(F,Math.min(bl+.9,c.half*2-.06),H-R.cap,1.1); useWall(C,c,mw/2); } else artOn(F,0,1.5,.8,1.0,R.i); hero(C,F,-bl/2,0,bl/2,bw,3,1);
    bedRest(C,{r:c.r,t:c.t,F,xb:0},{bw,bl:bw-.1,n:0,nw:0,side:1},kid); };
  // зона гостиной: стена с телевизором, диван напротив, столик, кресла, ковёр. Место для стены с телевизором годится, только если напротив встаёт диван
  const lounge=(C,kc)=>{ const kx=kc?(kc.r.hor?kc.t:kc.r.c):0, ky=kc?(kc.r.hor?kc.r.c:kc.t):0;
    const seat=c=>{ const F=c.F, depth=depthAt(C,c.r,c.t)*k, dists=[]; if(depth>=2.5&&depth<=4.4) dists.push(depth-.04); [3.7,3.4,3.1,2.8,2.55,2.3].forEach(d=>{ if(d<depth-.1) dists.push(d); });
      for(const dist of dists) for(const W of [2.6,2.2,1.9,1.6]){ if(C.put([F.rc([-W/2,dist-.96,W/2,dist])],{m:6})){ c.sofa={dist,W}; return true; } } return false; };
    let tv=null, TW=0;
    for(const w of (C.want&&C.want.tvw?[C.want.tvw,1.6]:[2.6,1.9])){ tv=atWall(C,w,.4,(r,t)=>{ const d=depthAt(C,r,t); if(d<96) return -1e12; const far=kc?Math.hypot((r.hor?t:r.c)-kx,(r.hor?r.c:t)-ky)*.005:0; return (r.wdot===0?3:r.wdot<0?0:-6)+(r.door?-1.5:0)+Math.min(d,170)*.012+Math.min(r.len,220)*.004+far; },{tall:true,heavy:true,m:4,check:seat,tries:14,k:'tv'}); if(tv){ TW=w; break; } }
    if(!tv) return null;
    C.got.push('тв','диван');
    const F=tv.F, top=H-DROP, pw=Math.min(TW-.4,tv.half*2-.1), sw=Math.max(0,Math.min(.75,tv.half-pw/2-.05)), dist=tv.sofa.dist, W=tv.sofa.W, scr=TW>2?1.5:1.24;
    tvWall(F,pw,top,scr);
    if(sw>.3){ slats(F,-pw/2-sw,-pw/2-.03,0,top); slats(F,pw/2+.03,pw/2+sw,0,top); F.box('led',-pw/2-.015,.05,.03,.02,top-.1,.03,{occ:false,f:'xXZ'}); F.box('led',pw/2+.015,.05,.03,.02,top-.1,.03,{occ:false,f:'xXZ'}); F.lamp(-pw/2-.02,1.4,.14,.35); F.lamp(pw/2+.02,1.4,.14,.35); }
    useWall(C,tv,pw/2+sw+.05);
    F.box('wood',0,.24,.22,Math.min(pw+.2,TW-.3),.3,.4,{}); F.box('black',0,1.02,.088,scr,scr*.573,.035,NO); F.quad('black',0,1.035,.108,scr-.04,scr*.573-.03);
    vase(F,-pw*.36,.54,.22,.27); F.box('books',pw*.33,.54,.22,.34,.06,.24,{occ:false,t:[0,0,.25,1]});
    sofa(F.sub(0,dist,Math.PI),W,.95,W>2.3?3:2);
    { const r0=tv.r, qb=r0.c+r0.dir*dist*U, back=C.walls.find(r=>r.hor===r0.hor&&r.dir===-r0.dir&&Math.abs(r.c-qb)<=5&&r.t0<=tv.t-W*U*.4&&r.t1>=tv.t+W*U*.4);       // стена за спинкой дивана
      if(back){ const B=frameOf(back,tv.t,C.R), av=2*Math.min(tv.t-back.t0,back.t1-tv.t)*k-.06, tot=sofaBack(B,Math.min(3.4,av),top); C.used.push({hor:back.hor,c:back.c,t0:tv.t-(tot/2+.05)*U,t1:tv.t+(tot/2+.05)*U}); } }
    const front=dist-.96, gap=front-.44, r=gap>=1.9?.5:gap>=1.45?.38:0, tz=front-.4-r;
    if(r&&C.put([F.rc([-r,tz-r,r+(r>=.5?.42:0),tz+r])],{child:true,m:2})) coffee(F.sub(0,tz,0),r);
    rug(C,F,0,front-.8,Math.min(3.4,W+1.2),Math.min(2.6,gap+.5),'rug');
    hero(C,F,-pw/2,0,pw/2,.4,2,1.7); hero(C,F.sub(0,dist,Math.PI),-W/2,0,W/2,.95,3,.85); if(r) hero(C,F.sub(0,tz-r,0),-r,0,r,r*2,.8,.4,1);
    // на плане кресла стоят друг против друга у торцов столика
    if(C.want&&C.want.arms) for(const sd of [-1,1]) for(const ex of [1.36,1.26]){ if(!C.put([F.rc([sd*ex-.42,tz-.43,sd*ex+.42,tz+.43])],{open:true,m:4})) continue; armchair(F.sub(sd*(ex+.4),tz,sd*Math.PI/2),'velvet'); C.got.push('кресло'); break; }
    else for(const sd of [-1,1]){ const ax=sd*(W/2+.72), az=front-.75, ph=.42, dx=-sd*Math.cos(ph), dz=-Math.sin(ph);
      if(C.put([F.rc([ax-.52,az-.52,ax+.52,az+.52])],{child:true,m:4})){ armchair(F.sub(ax-dx*.4,az-dz*.4,Math.atan2(-dx,dz)),'velvet'); C.got.push('кресло'); } }
    for(const sd of [1,-1]){ const lx=sd*(W/2+.34), lz=dist-.3; if(C.put([F.rc([lx-.24,lz-.24,lx+.24,lz+.24])],{child:true,m:0})){ if(sd>0){ sideTable(F,lx,lz); tableLamp(F,lx,.55,lz); } else floorLamp(F,lx,lz); } }
    return tv; };
  // запасной вариант гостиной: диван у стены, столик и картина
  const sofaWall=C=>{ const R0=C.R; for(const W of [2.3,1.9,1.6]){ const a=atWall(C,W+.1,1.0,(r,t)=>(r.wdot<0?2:r.wdot===0?1:-2)+(r.door?-1:0),{m:8,tall:true,clear:.6}); if(!a) continue; C.got.push('диван');
      sofa(a.F.sub(0,.04,0),W,.95,W>2.2?3:2); rug(C,a.F,0,1.7,W+.5,1.8); if(C.put([a.F.rc([-.4,1.3,.4,2.1])],{child:true,m:2})) coffee(a.F.sub(0,1.7,0),.38); { const tot=sofaBack(a.F,Math.min(3.4,a.half*2-.06),H-R0.cap); useWall(C,a,tot/2+.05); } return a; } return null; };
  /* обеденный стол со стульями вокруг точки (единицы чертежа): вдоль длинной стороны свободного места; вокруг стульев остаётся 30 см */
  const dining=(C,cx,cy,W,Dp,alongX,noPend,ends,per)=>{
    const Wf=W+(ends?.62:0); const cp=per?.42:.6; for(const rot of (per?[alongX?0:1]:alongX?[0,1]:[1,0])){ const ox=(rot?Dp+cp:Wf)*U/2, oy=(rot?Wf:Dp+cp)*U/2, m=per?4:12, sn=C.snap(); if(!(per?C.open:C.fitChild)([cx-ox-m,cy-oy-m,cx+ox+m,cy+oy+m])) continue;
      if(!C.put([[cx-ox,cy-oy,cx+ox,cy+oy]],{m:per?4:10,open:!!per})){ C.back(sn); continue; }
      const F=new Fr(cx*k,cy*k,rot?Math.PI/2:0,C.R.i,1), n=per||(W>=1.7?3:2);
      if(ends) for(const e of [-1,1]) chair(F.sub(e*(W/2+.31),0,e*Math.PI/2),'velvet'); hero(C,F,-W/2,-Dp/2-.3,W/2,Dp/2+.3,2.4,.95,1);
      F.box('marble_t',0,.72,0,W,.04,Dp,{}); F.box('wood_d',-W*.28,0,0,.14,.72,Dp*.5,NO); F.box('wood_d',W*.28,0,0,.14,.72,Dp*.5,NO); F.box('wood_d',0,.1,0,W*.56,.06,.1,NO);
      for(let i=0;i<n;i++){ const x=-W/2+W*(i+.5)/n; chair(F.sub(x,-Dp/2-cp/2,0),'velvet'); chair(F.sub(x,Dp/2+cp/2,Math.PI),'velvet'); }
      vase(F,0,.76,0,.24,2); if(!noPend) pendants(C,F,n>2?[-W*.3,0,W*.3]:[-W*.22,W*.22],0,1.55,.4); C.foc.push([F.ox,F.oz,.4]); C.got.push('стол'); C.placed.table=[(cx-C.x0)*k,(cy-C.y0)*k,per?per*2+(ends?2:0):0]; return F; }
    return null; };
  // стол в комнате: большой или малый посреди свободного места, иначе небольшой стол у стены
  const diningAuto=(C,noPend)=>{ const ir=freeRect(C), w=(ir[2]-ir[0])*k, h=(ir[3]-ir[1])*k, cx=(ir[0]+ir[2])/2, cy=(ir[1]+ir[3])/2;
    if(Math.min(w,h)>=1.5){ if(Math.max(w,h)>=2.7&&Math.min(w,h)>=1.9&&dining(C,cx,cy,1.9,.95,w>=h,noPend)) return true; if(dining(C,cx,cy,1.3,.85,w>=h,noPend)) return true; }
    for(const W of [1.4,1.1,.8]){ const a=atWall(C,W,1.05,(r,t)=>(r.win?1.5:0)+(r.wdot===0?1:0)+(r.door?-1:0),{m:8,clear:.3}); if(!a) continue; const F=a.F, n=W>1.2?2:1;
      F.box('marble_t',0,.72,.36,W,.04,.7,{}); F.box('wood_d',0,0,.3,W*.5,.72,.1,NO); for(let i=0;i<n;i++) chair(F.sub(-W/2+W*(i+.5)/n,1.0,Math.PI),'velvet');
      vase(F,W*.25,.76,.22,.2); if(!noPend) pendants(C,F,[0],.36,1.55,.45); C.got.push('стол'); return true; }
    return false; };
  // кухонный гарнитур вдоль стены: с края колонны с духовкой и холодильником, дальше тумбы с мойкой и плитой, сверху шкафы с подсветкой
  const kitchen=(C,only)=>{ let c=null, W=0; const wc=C.winC;
    for(const w of (only?[only]:[4.2,3.6,3.0,2.4,1.8])){ c=atWall(C,w,.62,(r,t,g0,g1)=>(r.wdot===0?2:r.wdot<0?2.5:-8)+(r.door?-1:0)-Math.min(g0,g1,10)*.08+(wc?Math.min(300,Math.hypot((r.hor?t:r.c)-wc[0],(r.hor?r.c:t)-wc[1]))*.006:0),{tall:true,heavy:true,m:30,clear:.6,k:'run'}); if(c){ W=w; break; } }
    if(!c) return null;
    C.got.push('кухня'+W); for(let i=-2;i<=2;i++) focus(C,c.F.sub(i*W*.21,0,0),.3,i?.55:.9,1.3);      // пять точек по длине: гарнитур должен быть виден целиком
   
    hero(C,c.F,-W/2,0,W/2,.62,2.6,2.2);
    const F=c.F, tallW=C.want&&C.want.tall?0:W>=3?1.2:W>=2.4?.6:0, bw=W-tallW, nearT0=c.t-c.r.t0<c.r.t1-c.t, sx=(nearT0?1:-1)*F.ts, X=x=>sx*x, cx=X(-W/2+tallW+bw/2);      // колонны со стороны ближнего угла
    if(tallW){ const tx=X(-W/2+tallW/2), n=Math.round(tallW/.6); F.box('wood_d',tx,0,.3,tallW,2.36,.58,{f:'xXZ'});
      for(let i=0;i<n;i++){ const x=X(-W/2+.3+i*.6); F.box('cab',x,.1,.585,.594,1.2,.02,NO); F.box('cab',x,1.31,.585,.594,1.04,.02,NO); F.box('brass',x+X(.24),.75,.6,.012,.5,.016,NO); F.box('brass',x+X(.24),1.45,.6,.012,.5,.016,NO); }
      if(n>1){ const x=X(-W/2+.9); F.box('black',x,.9,.598,.56,.46,.01,NO); F.box('black',x,1.42,.598,.56,.34,.01,NO); } for(let i=0;i<n;i++) F.box('cab',X(-W/2+.3+i*.6),2.36,.585,.594,.68,.02,NO); F.box('wood_d',tx,2.36,.3,tallW,.69,.56,{f:'xXZ',occ:false}); F.box('paint',tx,3.05,.3,tallW,H-3.05,.6,{f:'xXZ',occ:false}); }
    F.box('dark',cx,0,.27,bw,.1,.5,{f:'xXZ'}); F.box('wood_d',cx,.1,.29,bw,.76,.56,{f:'xXZ'}); const nb=Math.max(1,Math.round(bw/.6)), dw=bw/nb;
    for(let i=0;i<nb;i++){ const x=cx-bw/2+dw*(i+.5); F.box('cab2',x,.11,.585,dw-.006,.72,.02,NO); F.box('brass',x,.74,.6,dw*.5,.012,.014,NO); }
    const s1=cx-X(bw*.22), s2=cx+X(bw*.24), slab=(x0,x1,z0,z1)=>F.box('marble_t',(x0+x1)/2,.86,(z0+z1)/2,x1-x0,.04,z1-z0,NO), e0=cx-bw/2-.005, e1=cx+bw/2+.005; slab(e0,s1-.27,-.005,.625); slab(s1+.27,e1,-.005,.625); slab(s1-.27,s1+.27,-.005,.13); slab(s1-.27,s1+.27,.51,.625); F.box('splash',cx,.9,.012,bw,.56,.02,{occ:false,f:'Z'});
    F.box('wood_d',cx,1.46,.18,bw,.86,.33,{f:'xXZB',occ:false}); // витрины с посудой и тёплым светом: стекло на всю высоту верхних шкафов в тонкой рамке
    const vt=st.look.vitr, vm=nb>>1, isV=i=>!!vt&&(vt.at==='all'||(vt.at==='alt'?(nb<4?i===vm:i%2===1):i===vm||(nb>3&&i===vm-1)));
    for(let i=0;i<nb;i++){ const x=cx-bw/2+dw*(i+.5), w=dw-.006; if(!isV(i)){ F.box('cab',x,1.465,.355,w,.85,.02,NO); F.box('cab',x,2.325,.355,w,.715,.02,NO); continue; }
      F.quad('vitr',x,1.467,.36,w-.02,1.571); for(const e of [-1,1]) F.box(vt.fr,x+e*(w/2-.007),1.465,.356,.014,1.575,.022,NO); for(const y of [1.465,3.026]) F.box(vt.fr,x,y,.356,w-.028,.014,.022,NO); } F.box('wood_d',cx,2.32,.18,bw,.73,.33,{f:'xXZ',occ:false}); F.box('paint',cx,3.05,.19,bw,H-3.05,.38,{f:'xXZ',occ:false});
    F.box('led',cx,1.452,.2,bw-.1,.008,.02,{occ:false,f:'B'}); for(let x=-bw/2+.4;x<bw/2;x+=.8) F.lamp(cx+x,1.4,.22,.3,[0,-1,0],.1);
    bowl(F,'steel',s1,.32,[[.272,.192,.899],[.262,.182,.89],[.252,.172,.80],[.215,.14,.715],[.1,.07,.705],[0,0,.704]],6,36,true); F.cyl('dark',s1,.706,.32,.03,.03,.003,{occ:false,seg:14}); F.cyl('brass',s1,.9,.07,.014,.014,.32,{occ:false,seg:10}); F.box('brass',s1,1.2,.16,.02,.02,.2,NO); F.box('brass',s1,1.165,.25,.02,.04,.02,NO); F.box('brass',s1+.05,.92,.07,.09,.014,.014,NO);
    F.box('black',s2,.9,.3,.58,.005,.5,NO); for(const q of [[-.14,.19,.1],[.14,.19,.075],[-.14,.42,.075],[.14,.42,.1]]){ F.cyl('hobr',s2+q[0],.905,q[1],q[2],q[2],.0006,{occ:false,seg:30}); F.cyl('hobb',s2+q[0],.9056,q[1],q[2]-.006,q[2]-.006,.0006,{occ:false,seg:30}); } if(bw>1.7) vase(F,cx+X(bw*.45),.9,.17,.21); if(bw>2.3){ const x=cx+X(bw*.02); F.box('wood',x,.9,.1,.3,.025,.16,NO); F.box('wood',x-.04,.9,.05,.26,.36,.02,NO); F.box('wood_d',x+.09,.9,.075,.18,.27,.018,NO); }
    return c; };
  const island=(C,c)=>{ const F=c.F, z=1.78; if(!C.put([F.rc([-.95,z-.42,.95,z+.92])],{child:true,m:8,heavy:true})) return false;
    F.box('cab2',0,.1,z,1.8,.76,.8,{f:'xXzZ'}); F.box('dark',0,0,z,1.7,.1,.7,{f:'xXzZ',occ:false}); F.box('marble_t',0,.86,z,1.9,.04,.92,NO);
    for(const x of [-.55,0,.55]){ const s=F.sub(x,z+.72,0); sc.panes.push(s.rc([-.17,-.17,.17,.17])); s.cyl('velvet',0,.62,0,.18,.18,.07,{seg:16,occ:false}); s.cyl('brass',0,0,0,.02,.02,.62,{seg:8,cap:false,occ:false}); s.cyl('brass',0,0,0,.16,.16,.015,{seg:16,occ:false}); }
    pendants(C,F,[-.5,.5],z,1.6,.4); C.got.push('остров'); return true; };

  // колонны кухни отдельно от гарнитура: четыре шкафа во всю высоту, один из них холодильник
  const tallBlock=C=>{ let W=2.4, c=null; for(W of [2.4,1.8]){ c=atWall(C,W,.62,(r,t,g0,g1)=>(r.door?-1:0)-Math.min(g0,g1,20)*.05,{tall:true,heavy:true,m:6,clear:.55,k:'tall'}); if(c) break; } if(!c) return null; const F=c.F, n=Math.round(W/.6); C.got.push('колонны'); hero(C,F,-W/2,0,W/2,.62,1.4,2.4);
    F.box('wood_d',0,0,.3,W,3.05,.58,{f:'xXZ'}); F.box('paint',0,3.05,.3,W,H-3.05,.6,{f:'xXZ',occ:false}); for(let i=0;i<n;i++){ const x=-W/2+.3+i*.6, e=i&1?-1:1; F.box('cab',x,.1,.585,.594,1.2,.02,NO); F.box('cab',x,1.31,.585,.594,1.04,.02,NO); F.box('cab',x,2.36,.585,.594,.68,.02,NO); for(const y of [.75,1.45]) F.box('brass',x+e*.24,y,.6,.012,.5,.016,NO); } return c; };
  // телевизор на стене у обеденного стола
  const wallTv=C=>{ const c=atWall(C,1.4,.07,(r,t)=>(r.door?-1:0)-(r.wdot>0?2:0),{tall:true,soft:true,m:0,k:'ktv'}); if(!c) return null; C.got.push('тв-стена'); const F=c.F; pan(F,TVB[L.tv]||'pan_l',0,0,1.36,H-C.R.cap,.026); F.box('black',0,1.15,.05,1.16,.66,.035,NO); F.quad('black',0,1.163,.069,1.13,.634); F.lamp(0,1.5,.3,.18); return c; };
  /* комната по плану «С мебелью»: сначала вещи, которые на нём есть, на своих местах; чего не хватило, добирают обычные правила */
  const byPlan=C=>{ const w=C.want; let kc=null; if(w.run){ for(const q of (w.tall?[3.3,3,2.4]:[4.2,3.9,3.6,3,2.4])){ kc=kitchen(C,q); if(kc) break; } if(w.tall) tallBlock(C); }
    if(w.tv) lounge(C,kc)||sofaWall(C);
    if(w.table){ const t=w.table, cx=C.x0+t[0]*U, cy=C.y0+t[1]*U, along=t[3]==='x'; let ok=false; for(const [lw,ld,e] of (t[2]===8?[[1.84,.85,1],[1.7,.8,1],[1.84,.85,0],[1.7,.8,0]]:[[1.42,.82,1],[1.3,.8,1],[1.42,.82,0]])){ for(const [dx,dy] of [[0,0],[.1,0],[-.1,0],[0,.1],[0,-.1],[.2,0],[-.2,0],[0,.2],[0,-.2],[.2,.2],[-.2,.2],[.2,-.2],[-.2,-.2],[.35,0],[-.35,0],[0,.35],[0,-.35]]){ ok=!!dining(C,cx+dx*U,cy+dy*U,lw,ld,along,false,e,t[2]===8?3:2); if(ok) break; } if(ok) break; } if(!ok) diningAuto(C); }
    if(w.ktv) wallTv(C); greens(C,'plant'); if(w.plant2) greens(C,'plant2'); };
  const living=C=>{ const R=C.R, ty=R.type, KS=[4.2,3.6,3.0,2.4,1.8]; let kc=null, table=false, tv=null;
    if(C.want) return byPlan(C);
    if(ty===2){                                   // кухня-столовая: гарнитур такой длины, чтобы встал стол
      for(const w of KS){ const sn=C.snap(); kc=kitchen(C,w); if(!kc) continue; table=diningAuto(C); if(table) break; C.back(sn); kc=null; }
      if(!kc){ kc=kitchen(C); table=diningAuto(C); }
      if(R.area>22) tv=lounge(C,kc); }
    else if(ty===1){                              // общая комната с кухней: гарнитур такой длины, чтобы встали диван и телевизор
      for(const w of KS){ const sn=C.snap(); kc=kitchen(C,w); if(!kc) continue; tv=lounge(C,kc); if(tv) break; C.back(sn); kc=null; }
      if(!kc){ for(const w of KS){ const sn=C.snap(); kc=kitchen(C,w); if(!kc) continue; tv=sofaWall(C); if(tv) break; C.back(sn); kc=null; } }
      if(!kc) kc=kitchen(C);
      table=diningAuto(C); }
    else { tv=lounge(C,null)||sofaWall(C); if(R.area>27) table=diningAuto(C); }
    if(kc&&(!table||R.area>30)) island(C,kc);     // остров со стульями, если стола нет или места много
    const pl=atWall(C,.6,.6,(r,t,g0,g1)=>(r.win?3:0)+(Math.min(g0,g1)<4?2:0),{m:2}); if(pl) plant(pl.F,0,.3,1.75);
    const sb=atWall(C,1.6,.44,(r,t)=>(r.wdot===0?1:0)+(r.door?-.5:0),{m:8,tall:true,clear:.5}); if(sb){ const D=sb.F; D.box('wood',0,.14,.21,1.6,.62,.4,{}); D.box('marble_t',0,.76,.21,1.62,.025,.42,NO); legs(D,-.72,.06,.72,.36,.14); artOn(D,0,1.12,1.1,.8,2); tableLamp(D,-.55,.785,.2); vase(D,.5,.785,.2,.28,2); }
  };
  /* холл: шкаф для верхней одежды, консоль с зеркалом и лампой, пуф, дерево в кашпо */
  const hall=C=>{ const top=H-C.R.cap; let got=false; const big=C.R.area>=9;
    for(const dp of [.62,.44]){ for(const W of [2.6,2.08,1.56,1.04]){ if(C.want&&C.want.ward&&W>(C.want.ward[2]||9)) continue; const w=atWall(C,W,dp,(r,t,g0,g1)=>depthAt(C,r,t)<dp*U+38?-1e12:r.len*.004+(r.door?-.5:0)-Math.min(g0,g1,20)*.03,{tall:true,heavy:true,m:20,k:'ward'}); if(w){ wardrobe(w.F,W,dp-.02,'ward',top); hero(C,w.F,-W/2,dp*.6,W/2,dp,1,1.8); C.got.push('шкаф'+W); got=true; break; } } if(got) break; }
    let c=null; for(const W of [1.5,1.2,1.0]){ c=atWall(C,W,.36,(r,t)=>depthAt(C,r,t)<50?-1e12:(r.door?-.3:0)+r.len*.002,{tall:true,m:6,k:'console'}); if(c){ c.W=W; break; } }
    if(c){ C.got.push('консоль'); const D=c.F, W=c.W, mh=Math.min(1.75,top-1.35); D.box('marble_t',0,.8,.17,W,.045,.32,{}); D.box('cab2',0,.66,.17,W-.06,.14,.28,NO); for(const e of [-1,1]) D.box('brass',e*(W/2-.05),0,.17,.03,.8,.26,NO); D.box('brass',0,.06,.17,W-.1,.02,.03,NO);
      D.box('led',0,.99,.008,W*.62+.05,mh+.04,.012,{occ:false,f:'xXTB'}); mirrorOn(D,0,1.01,W*.62,mh); vase(D,-W*.34,.845,.17,.24,2); tableLamp(D,W*.36,.845,.16); D.box('books',W*.05,.845,.17,.26,.05,.19,{occ:false,t:[0,0,.2,1]}); D.lamp(0,1.6,.3,.4); hero(C,D,-W/2,0,W/2,.34,2.2,1.8);
      if(C.put([D.rc([-.27,.4,.27,.86])],{child:true,m:4})){ C.got.push('пуф'); D.rbox('velvet2',0,.06,.63,.5,.36,.42,.1,{f:'xXzZT'}); legs(D,-.18,.48,.18,.78,.07); } }
    else { const m=atWall(C,.95,.06,(r,t)=>(r.door?-.3:0),{tall:true,m:0,soft:true,k:'console'})||atWall(C,.72,.06,(r,t)=>(r.door?-.3:0),{tall:true,m:0,soft:true}); if(m){ C.got.push('зеркало'); const W=(m.rc[2]-m.rc[0]>m.rc[3]-m.rc[1]?m.rc[2]-m.rc[0]:m.rc[3]-m.rc[1])*k-.16; m.F.box('led',0,.14,.008,W+.08,2.34,.012,{occ:false,f:'xXTB'}); mirrorOn(m.F,0,.16,W,2.3); m.F.lamp(0,1.5,.3,.4); hero(C,m.F,-W/2,0,W/2,.05,1.6,2.2);
        if(C.put([m.F.rc([-.34,.08,.34,.52])],{child:true,m:4})){ C.got.push('пуф'); m.F.rbox('velvet2',0,.08,.3,.64,.36,.4,.09,{f:'xXzZT'}); legs(m.F,-.25,.16,.25,.44,.09); } } }
    if(!C.got.includes('пуф')){ const p=atWall(C,.9,.44,(r,t)=>depthAt(C,r,t)<54?-1e12:0,{m:4,k:'bench'})||atWall(C,.6,.5,(r,t)=>depthAt(C,r,t)<54?-1e12:0,{m:4}); if(p){ C.got.push('пуф'); const w=(p.rc[2]-p.rc[0]>p.rc[3]-p.rc[1]?p.rc[2]-p.rc[0]:p.rc[3]-p.rc[1])*k-.1; p.F.rbox('velvet2',0,.08,.24,w,.36,.38,.1,{f:'xXzZT'}); legs(p.F,-w/2+.08,.1,w/2-.08,.38,.09); } }
    if(big){ const p=atWall(C,.58,.58,(r,t,g0,g1)=>(Math.min(g0,g1)<4?2:0)+(r.door?-.3:0),{m:2,k:'plant'}); if(p){ plant(p.F,0,.29,1.8); C.got.push('растение'); hero(C,p.F,-.28,0,.28,.56,.8,1.7,1); } } };
  /* ---------- санузел ---------- */
  // главное в маленькой комнате: точка, вес и куда эта вещь обращена (от стены в комнату)
  const focus=(C,D,lz,wt,hgt)=>{ const p=D.w(0,lz); C.foc.push([p[0],p[1],wt,-D.s,D.c,hgt||1.1]); };
  const wallAt=(C,F,lx,lz)=>{ const p=F.w(lx,lz), x=Math.floor(p[0]*U)-C.x0, y=Math.floor(p[1]*U)-C.y0; return x<0||y<0||x>=C.w||y>=C.h||!C.cell[y*C.w+x]; };
  const mixer=(F,x,y,z,h,r)=>{ F.cyl('brass',x,y,z,.013,.013,h,{occ:false,seg:10}); F.box('brass',x,y+h-.02,z+r/2,.018,.018,r,NO); F.box('brass',x+.045,y+.01,z,.012,.05,.012,NO); };
  // ванна: гладкая чаша с бортом, внутри пусто
  const tub=(D,W,Dp)=>{ const z=Dp/2, a=W/2-.02, b=Dp/2-.02, y=.56; bowl(D,'white',0,z,[[a*.86,b*.8,.02],[a*.95,b*.92,.16],[a,b,y-.03],[a-.004,b-.004,y-.006],[a-.02,b-.02,y],[a-.05,b-.05,y-.006],[a-.065,b-.065,y-.04],[a-.11,b-.1,.3],[a-.2,b-.15,.17],[a*.5,b*.4,.145],[0,0,.14]],4.4,40);
    D.cyl('steel',-a*.3,.143,z,.03,.03,.004,{occ:false,seg:16}); for(const q of [[0,.035,W-.04,.03],[0,Dp-.035,W-.04,.03],[-W/2+.035,z,.03,Dp-.06],[W/2-.035,z,.03,Dp-.06]]){ const p=D.w(q[0],q[1]); if(!dry) geo.occ.push([p[0],p[1],q[2],q[3],D.a,0,y-.02,0]); } const p=D.w(0,z); if(!dry) geo.occ.push([p[0],p[1],W-.04,Dp-.04,D.a,0,.12,0]);
    mixer(D,-W/2+.3,y-.005,.075,.2,.17); D.rbox('cl4',W*.2,y-.02,Dp-.03,.42,.03,.11,.012,NO); D.rbox('cl4',W*.2,y-.3,Dp+.012,.42,.3,.016,.008,NO); };
  // душ: поддон, тропическая лейка, стекло с дверью; стеклом закрыты все стороны без стены
  const shower=(C,D,W,Dp)=>{ const y=2.05; D.box('white',0,0,Dp/2,W-.02,.04,Dp-.02,{f:'xXzZT',walk:1}); D.box('steel',0,.04,Dp*.22,.3,.003,.05,NO); sc.wet.push([C.R.i,...D.rc([-W/2,0,W/2,Dp])]);
    const zf=Dp-.02, dw=Math.min(.62,W*.62), sd=wallAt(C,D,W/2+.12,Dp*.5)&&!wallAt(C,D,-W/2-.12,Dp*.5)?-1:1, xd=sd*(W/2-dw);          // дверь со стороны открытого края
    D.quad('glass',0,.04,zf,W-.02,y-.04); D.box('brass',0,y,zf,W-.02,.022,.022,NO); D.box('brass',xd,.04,zf,.014,y-.04,.014,NO); D.box('brass',xd+sd*.09,.95,zf+.03,.016,.3,.016,NO); for(const h of [.3,1.75]) D.box('brass',sd*(W/2-.03),h,zf+.004,.05,.07,.02,NO);
    sc.panes.push(D.rc([-W/2,zf-.02,W/2,zf+.02]));
    for(const e of [-1,1]) if(!wallAt(C,D,e*(W/2+.1),Dp*.5)){ const S2=D.sub(e*(W/2-.02),Dp/2-.01,e>0?-Math.PI/2:Math.PI/2); S2.quad('glass',0,.04,0,Dp-.03,y-.04); S2.box('brass',0,y,0,Dp-.03,.022,.022,NO); sc.panes.push(D.rc([e*(W/2-.02)-.02,0,e*(W/2-.02)+.02,Dp])); }
    D.cyl('brass',0,2.2,Dp*.45,.13,.13,.012,{occ:false,seg:22,capB:true}); D.box('brass',0,2.216,Dp*.225,.018,.018,Dp*.45,NO); D.box('brass',0,1.02,.03,.24,.05,.045,NO); D.box('brass',.1,1.05,.022,.012,.62,.012,NO); D.cyl('brass',.1,1.6,.075,.032,.022,.16,{occ:false,seg:12}); };
  // унитаз на стене с клавишей и крышкой
  const toilet=(D,kind)=>{ const z=.33; D.box('white',0,0,.035,.5,1.1,.07,{}); D.box('white',0,1.1,.045,.52,.02,.1,NO); if(kind!=='bidet') D.box('steel',0,.9,.075,.2,.13,.012,NO);
    bowl(D,'white',0,z,[[.10,.15,.2],[.14,.21,.24],[.17,.245,.33],[.178,.255,.40],...(kind==='bidet'?[[.172,.25,.412],[.13,.19,.405],[.11,.16,.33],[0,0,.29]]:[[.17,.248,.412],[0,0,.413]])],2.7,26); if(kind==='bidet'){ mixer(D,0,.41,.14,.12,.09); } else bowl(D,'lacq',0,z+.004,[[.176,.25,.414],[.18,.254,.424],[.176,.25,.436],[0,0,.439]],2.7,26);
    if(!dry){ const p=D.w(0,.33); geo.occ.push([p[0],p[1],.34,.5,D.a,.2,.41,0]); } };
  // раковина: тумба, столешница, накладная чаша, зеркало с подсветкой
  const basin=(D,W,Dp)=>{ const bw=Math.min(.23,W/2-.05), bd=Math.min(.165,Dp/2-.05), z=Dp/2+.03, y=.80; if(W>=.45) D.box('wood',0,.40,Dp/2-.01,W,.36,Dp-.03,{}); else D.box('wood',0,.68,Dp/2-.01,W,.08,Dp-.03,{}); D.box('marble_t',0,.76,Dp/2,W+.02,.04,Dp,NO);
    bowl(D,'white',0,z,[[bw*.72,bd*.7,y],[bw*.95,bd*.94,y+.06],[bw,bd,y+.115],[bw-.006,bd-.006,y+.121],[bw-.014,bd-.014,y+.115],[bw*.84,bd*.82,y+.06],[bw*.5,bd*.46,y+.022],[0,0,y+.018]],3.2,30); D.cyl('steel',0,y+.02,z,.02,.02,.003,{occ:false,seg:14}); mixer(D,0,y,.045,.24,.12);
    if(W>=.85) for(const e of [-1,1]) D.box('brass',e*W*.25,.7,Dp-.022,W*.26,.01,.012,NO); if(W>=.7){ D.cyl('cer2',W/2-.09,y,.1,.026,.026,.12,{occ:false,seg:12}); D.cyl('brass',W/2-.09,y+.12,.1,.008,.008,.035,{occ:false,seg:6}); }
    const mw=Math.max(.34,W-.14), my=1.12, mh=W>=.45?1.0:.7; D.box('led',0,my-.02,.008,mw+.05,mh+.04,.012,{occ:false,f:'xXTB'}); mirrorOn(D,0,my,mw,mh); D.lamp(0,1.65,.35,W>=.45?.55:.4); };
  /* в каждом санузле есть унитаз и раковина; душ или ванна — если есть место, от большого к малому: сантехника уменьшается, пока не встанет вся.
     Перед каждой вещью остаётся место, чтобы ею пользоваться; душ тянется в угол подальше от двери */
  const bath=C=>{ const R=C.R, tiny=R.area<2.3, bi=R.bv||0, W=C.want||{}; let kind=null, big=null, v=null, t=null, bd=null;
    const sB=(r,t2,g0,g1)=>(Math.min(g0,g1)<2?3:0)+(r.door?-1.5:0), sV=(r,t2,g0,g1)=>(r.door?-1.5:0)+r.len*.002-(tiny?Math.min(g0,g1)*.1:0), sT=(r,t2,g0,g1)=>(r.door?-1.5:0)-(tiny?Math.min(g0,g1)*.1:0);
    const wc=z=>()=>{ for(const s of [[.62,.62],[.54,.6]]){ t=atWall(C,s[0],s[1],sT,{m:1,zone:[.5,z],k:'wc',tries:5}); if(t) return true; } return false; };
    const bs=(sizes,z)=>()=>{ for(const s of sizes){ v=atWall(C,s[0],s[1],sV,{tall:true,m:1,zone:[Math.max(.4,s[0]-.2),z],k:'basin',tries:6,check:wc(z)}); if(v){ v.sz=s; return true; } } return false; };
    // размеры с плана: душ [сторона, место, ширина, глубина], раковина [сторона, место, ширина]
    const BS=W.basin&&W.basin[2]?[[W.basin[2],W.basin[2]>.62?.48:.46],[.46,.38],[.4,.3]]:R.area>=3.4?[[1.2,.5],[.9,.5],[.75,.48],[.6,.46],[.46,.38]]:tiny?[[.6,.42],[.46,.36],[.4,.3]]:[[.75,.48],[.6,.46],[.46,.38],[.4,.3]];
    const BIG=[...(W.shower&&W.shower[2]?[['душ',W.shower[2],W.shower[3]||.92],['душ',W.shower[2]-.06,(W.shower[3]||.92)-.1]]:[]),...(R.area>=4.3&&!W.shower?[['ванна',1.74,.8],['ванна',1.6,.76]]:[]),...(R.area>=4.6||(W.shower&&!W.shower[2])?[['душ',1.5,.92]]:[]),...(R.area>=2.2?[['душ',1.2,.92],['душ',.96,.96],['душ',1.2,.8],['душ',.9,.8],['душ',.8,.8]]:[])];
    for(const z of [.5,.36]){ for(const b of BIG){ big=atWall(C,b[1],b[2],sB,{m:1,tall:true,zone:[.56,z],k:'shower',tries:6,check:bs(R.area<2.8?BS.slice(-2):BS,z)}); if(big){ kind=b[0]; big.sz=b; break; } } if(big) break; }
    // по плану не встало: ставим по общим правилам
    if(!big&&C.want){ C.want=null; return bath(C); }
    if(!big&&!bs(BS,.36)()&&!bs([[.4,.3],[.36,.26]],.2)()){ v=null; t=atWall(C,.54,.6,sT,{m:1}); v=atWall(C,.36,.26,sV,{tall:true,m:1}); if(v) v.sz=[.36,.26]; }
    if(W.bidet) bd=atWall(C,.5,.6,sT,{m:1,zone:[.4,.4],k:'bidet'});
    { const hb=H-R.cap, done=[], full=(c,mat)=>{ const r=c.r; if(done.includes(r)) return; done.push(r); const F=frameOf(r,(r.t0+r.t1)/2,R); F.box(mat,0,0,.004,r.len*k+.024,hb,.008,{occ:false,f:'Z'}); };
      if(big) full(big,'bath_a'+bi); else if(t) full(t,'bath_a'+bi);
      if(t&&big&&t.r!==big.r){ const c=t, w=Math.min(1.0,c.half*2-.02); c.F.box('bath_p'+bi,0,0,.012,w,hb,.024,{occ:false,f:'xXZ'}); for(const e of [-w/2,w/2]) c.F.box('brass',e,0,.014,.008,hb,.03,{occ:false,f:'xXZ'}); } }
    if(big){ C.got.push(kind+big.sz[1]+'×'+big.sz[2]); const D=big.F, Wb=big.sz[1], Db=big.sz[2]; hero(C,D,-Wb/2,0,Wb/2,Db,kind==='ванна'?1.6:1.2,kind==='ванна'?.6:1.9); if(kind==='ванна'){ focus(C,D,.4,2,.7); tub(D,Wb,Db); } else { focus(C,D,Db/2,1.5,1.2); shower(C,D,Wb,Db); const mz=Db+.3; if(C.open(D.rc([-.3,Db+.06,.3,mz+.2]))) D.rbox('cl4',0,.004,mz,.62,.016,.42,.008,NO); } }
    if(v){ C.got.push('раковина'+v.sz[0]); focus(C,v.F,.2,3); hero(C,v.F,-v.sz[0]/2,0,v.sz[0]/2,v.sz[1],2.2,1.6); basin(v.F,v.sz[0],v.sz[1]); }
    if(t){ C.got.push('унитаз'); focus(C,t.F,.3,1,.6); hero(C,t.F,-.25,0,.25,.6,.7,.8); toilet(t.F); }
    if(bd){ C.got.push('биде'); toilet(bd.F,'bidet'); }
    const tw=atWall(C,.56,.12,null,{m:0,soft:true}); if(tw){ for(const x of [-.24,.24]) tw.F.box('brass',x,.86,.055,.018,.78,.018,NO); for(let i=0;i<5;i++) tw.F.box('brass',0,.9+i*.17,.06,.48,.014,.014,NO); tw.F.rbox('cl4',.02,1.0,.072,.36,.6,.05,.02,NO); }
  };
  const closet=C=>{ for(let i=0;i<3;i++){ const W=i?1.2:1.8, c=atWall(C,W,.56,(r,t,g0,g1)=>r.len*.004+(r.door?-.4:0)-Math.min(g0,g1,20)*.03,{tall:true,heavy:true,m:2}); if(!c) continue; C.got.push('полки'); const D=c.F; sc.panes.push(D.rc([-W/2,0,W/2,.55])); focus(C,D,.27,i?1:3,1.45);
      D.box('wood',0,0,.012,W,2.5,.024,{f:'Z',occ:false}); D.box('wood',-W/2+.012,0,.27,.024,2.5,.54,{}); D.box('wood',W/2-.012,0,.27,.024,2.5,.54,{});
      [0,.42,1.0,2.02,2.48].forEach(y=>D.box('wood',0,y,.27,W-.05,.024,.52,{occ:y<.1}));
      D.box('brass',0,1.9,.3,W-.08,.016,.016,NO); // одежда висит группами от светлой к тёмной, в группе одна длина
      const m=Math.floor((W-.2)/.056), g=Math.max(2,Math.round(m/5)), s0=(rnd()*2)|0, SET=[['cl4',.62],['cl1',.66],['cl5',.80],['cl2',.70],['cl6',.82],['cl3',.76]];
      for(let j=0;j<m;j++){ const q=SET[(s0+Math.floor(j*g/m))%6], hh=q[1]+rnd()*.02, x=-W/2+.12+j*.056; D.rbox(q[0],x,1.85-hh,.29+rnd()*.03,.026+rnd()*.016,hh-rnd()*.03,.4+rnd()*.06,.012,{occ:false,f:'xXzZTB',rot:(rnd()-.5)*.13}); D.cyl('steel',x,1.845,.3,.0025,.0025,.055,{occ:false,seg:5,cap:false}); }
      D.box('led',0,2.0,.03,W-.1,.012,.012,{occ:false,f:'ZB'}); D.lamp(0,1.9,.4,.35); for(let j=0;j<3&&-W/2+.3+j*.5<W/2-.2;j++){ const x=-W/2+.3+j*.5; D.rbox(j&1?'cl5':'cl1',x,.444,.28,.38,.24,.4,.015,NO); D.box('brass',x,.55,.482,.1,.012,.006,NO); D.rbox(j&1?'cl4':'cl5',x,2.044,.28,.38,.26,.38,.015,NO);
        for(const e of [-.055,.055]) D.rbox(j&1?'cl6':'cl5',x+e,.03,.3,.085,.08,.26,.035,NO); } } };
  const laundry=C=>{ const c=atWall(C,.66,.64,(r,t)=>(r.door?-2:0),{tall:true,m:2}); if(c){ C.got.push('стирка'); const D=c.F; focus(C,D,.31,3,1.0); for(const y of [0,.86]){ D.rbox('white',0,y+.01,.31,.6,.84,.6,.02,{f:'xXzZT'}); D.quad('washer',0,y+.02,.6125,.585,.82); } }
    const s=atWall(C,.8,.4,null,{tall:true,m:2}); if(s){ const D=s.F; focus(C,D,.2,1.5); [.9,1.3,1.7].forEach(y=>D.box('wood',0,y,.18,.8,.025,.34,NO)); for(let i=0;i<4;i++) D.rbox(i&1?'cl4':'cl1',-.18,.925+i*.055,.18,.3,.05,.26,.02,NO); for(let i=0;i<3;i++) D.rbox(i&1?'cl5':'cl4',.2,1.325+i*.055,.18,.28,.05,.26,.02,NO); D.rbox('cl5',-.18,1.325,.18,.3,.2,.26,.015,NO); vase(D,.2,.925,.18,.18,1); D.cyl('steel',.32,.925,.2,.035,.035,.16,{occ:false}); D.box('wood',0,0,.2,.8,.86,.38,{}); D.box('marble_t',0,.86,.2,.82,.03,.4,NO); }
  };
  /* ---------- балкон и терраса ---------- */
  // садовое кресло: рама из дерева, светлые подушки; спинкой к z=0
  const outChair=(F,w)=>{ const W=w||.66, D=.7; for(const e of [-1,1]){ F.box('wood',e*(W/2-.025),0,.06,.045,.72,.045,{occ:false}); F.box('wood',e*(W/2-.025),0,D-.05,.045,.56,.045,{occ:false}); F.box('wood',e*(W/2-.025),.56,D/2,.05,.03,D-.02,NO); }
    F.box('wood',0,.26,D/2+.01,W-.06,.05,D-.08,{}); F.box('wood',0,.62,.055,W-.06,.05,.03,NO); F.rbox('cl4',0,.31,D/2+.03,W-.11,.13,D-.14,.045,NO); F.rbox('cl4',0,.42,.15,W-.12,.40,.14,.055,NO); F.rbox('velvet',W*.1,.45,.27,.34,.3,.12,.055,{occ:false,rot:.2}); };
  const outSofa=(F,W)=>{ const D=.82, n=W>2?3:2; for(const e of [-1,1]){ F.box('wood',e*(W/2-.04),0,D/2,.07,.58,D-.04,{f:'xXzZT'}); } F.box('wood',0,.2,D/2,W-.1,.08,D-.06,{}); F.box('wood',0,.28,.05,W-.1,.42,.05,NO);
    for(let i=0;i<n;i++){ const sw=(W-.18)/n, x=-W/2+.09+sw*(i+.5); F.rbox('cl4',x,.28,D/2+.05,sw-.015,.16,D-.16,.05,NO); F.rbox('cl4',x,.42,.17,sw-.03,.38,.16,.06,NO); } F.rbox('velvet',-W/2+.34,.45,.31,.42,.36,.13,.06,{occ:false,rot:.22}); F.rbox('velvet2',W/2-.34,.45,.31,.42,.36,.13,.06,{occ:false,rot:-.22}); };
  const outTable=(F,x,z,r,h)=>{ F.cyl('marble_t',x,h,z,r,r,.028,{seg:26}); F.cyl('brass',x,.012,z,.022,.022,h-.012,{seg:8,cap:false,occ:false}); F.cyl('brass',x,0,z,r*.62,r*.62,.014,{seg:22,occ:false}); vase(F,x+r*.28,h+.028,z-r*.2,.15,0); F.cyl('white',x-r*.38,h+.028,z+r*.24,.034,.042,.07,{occ:false,seg:14}); };
  const lounger=F=>{ F.box('wood',0,.2,1.0,.68,.05,1.9,{}); for(const e of [-1,1]) for(const z of [.14,1.82]) F.box('wood',e*.3,0,z,.045,.2,.045,NO); F.rbox('cl4',0,.25,1.24,.64,.1,1.36,.045,NO); for(let i=0;i<4;i++) F.rbox('cl4',0,.27+i*.085,.55-i*.125,.64,.1,.2,.045,NO); F.rbox('velvet',0,.6,.2,.42,.12,.22,.05,NO); };
  /* наборы: [имя, ширина, глубина, рисунок]. На балконе — у торца, лицом вдоль балкона, или у стены дома; на террасе ещё диван и стол */
  const OUT={ duo:[1.86,.86,F=>{ outChair(F.sub(-.58,.08,.1),.68); outChair(F.sub(.58,.08,-.1),.68); outTable(F,0,.5,.22,.46); }], duoS:[1.5,.8,F=>{ outChair(F.sub(-.44,.06,0),.6); outChair(F.sub(.44,.06,0),.6); outTable(F,0,.56,.13,.46); }],
    solo:[1.12,.82,F=>{ outChair(F.sub(-.2,.06,.08),.68); outTable(F,.36,.46,.17,.46); }], bistro:[1.72,.74,F=>{ outChair(F.sub(-.84,.37,-Math.PI/2),.6); outChair(F.sub(.84,.37,Math.PI/2),.6); outTable(F,0,.37,.2,.6); }], bed:[.8,2.0,F=>lounger(F)], sofa:[2.1,.9,F=>outSofa(F.sub(0,.04,0),2.0)] };
  const balcony=C=>{ const R=C.R, ter=R.type===12, ir=R.ir, x0=ir[0]-hx0, y0=ir[1]-hy0, x1=ir[2]-hx0, y1=ir[3]-hy0;
    // кадки с зеленью вдоль открытого края
    const rails=S.ops.filter(o=>o.type==='rail'&&o.a===R.i).map(o=>({hor:o.hor,t0:o.t0-(o.hor?hx0:hy0),t1:o.t1-(o.hor?hx0:hy0),q:o.c-(o.hor?hy0:hx0),n:o.nrm}));
    const long=Math.max(...rails.map(o=>o.t1-o.t0),0);
    rails.forEach(o=>{ const len=o.t1-o.t0; if(len<(ter?70:Math.max(100,long*.6))) return; const r={hor:o.hor,c:o.q-o.n*3,dir:-o.n}, n=Math.max(1,Math.floor(len/(ter?90:110))); for(let i=0;i<n;i++){ const t=o.t0+len*(i+.5)/n; if(!C.put([rectOf(r,t,40,16)],{m:2})) continue; C.got.push('зелень'); hedge(frameOf(r,t,R)); } });
    const side=(hor,c,dir,t0,t1)=>{ const len=t1-t0, open=rails.reduce((a,o)=>a+(o.hor===hor&&Math.abs(o.q-c)<=14?Math.max(0,Math.min(t1,o.t1)-Math.max(t0,o.t0)):0),0)/len; return {hor,c:c+dir*2,dir,t0,t1,len,open,short:len<=(hor?y1-y0:x1-x0)*1.05}; };
    const sides=[side(true,y0,1,x0,x1),side(true,y1,-1,x0,x1),side(false,x0,1,y0,y1),side(false,x1,-1,y0,y1)], walls=[...sides,...(ter?C.walls:[])];
    // where: end — у торца, лицом вдоль балкона; wall — у стены дома
    const set=(key,where)=>{ const q=OUT[key], a=atWall(C,q[0],q[1],(r,t,g0,g1)=>(where==='end'&&!r.short)||(where==='wall'&&r.short)?-1e12:(r.short?3:0)+(r.open>.5&&!r.short?-6:0)-(ter&&r.open>.5?3:0)-Math.min(g0,g1,30)*(r.short?.02:-.005),{walls,m:6,zone:[Math.min(.7,q[0]*.6),.42],k:'out'}); if(!a) return null; C.got.push('сад-'+key); q[2](a.F); hero(C,a.F,-q[0]/2,0,q[0]/2,q[1],key==='duo'||key==='sofa'?2.4:1.6,.9); return a; };
    const tree=()=>{ const p=atWall(C,.56,.56,(r,t,g0,g1)=>(Math.min(g0,g1)<4?3:0)+(r.short?1:0),{walls,m:10}); if(p){ plant(p.F,0,.28,1.7+rnd()*.3); C.got.push('дерево'); } };
    if(!ter){ const len=Math.max(x1-x0,y1-y0)*k; set('duo','end')||set('duoS','end')||set('duo')||set('duoS')||set('bistro','wall')||set('solo'); if(len>5.2) set('bed','end')||set('bed'); if(len>6.8) set('bistro','wall')||set('duoS','wall'); tree(); return; }
    // терраса: стол на шестерых, диван с креслами вокруг столика на ковре, шезлонги
    const spot2=(w,d,fn)=>{ const q=freeRect(C), a=(q[2]-q[0])*k, b=(q[3]-q[1])*k, al=a>=b, need=al?[w,d]:[d,w]; if(a<need[0]||b<need[1]) return false; return fn((q[0]+q[2])/2,(q[1]+q[3])/2,al); };
    const sofaSet=F=>{ C.got.push('сад-диван'); rug(C,F,0,1.3,2.5,1.9,'rug'); outSofa(F.sub(0,.06,0),2.1); outTable(F,0,1.45,.36,.32); for(const e of [-1,1]) outChair(F.sub(e*1.22,1.55,e*Math.PI/2),.68); hero(C,F,-1.35,0,1.35,2.4,3,.9); };
    // узкая терраса: диван вдоль стены, рядом столик и кресло боком
    const sofaLine=F=>{ C.got.push('сад-диван'); outSofa(F.sub(-.72,.06,0),2.1); outTable(F,.66,.46,.2,.46); outChair(F.sub(1.76,.47,Math.PI/2),.68); hero(C,F,-1.8,0,1.8,1.0,2.4,.9); };
    // совсем мало стены: диван и столик сбоку
    const sofaShort=F=>{ C.got.push('сад-диван'); outSofa(F.sub(-.3,.06,0),2.1); outTable(F,1.07,.46,.2,.46); hero(C,F,-1.375,0,1.375,1.0,2.2,.9); };
    /* диванная группа. Сначала у стены дома; если ровной стены нужной длины нет (терраса огибает дом уступами), группа встаёт отдельно:
       перебираем места с шагом 10 см в 4 поворотах, лучше то, где перед диваном открытый край, а за спиной стена или ограждение; в узкой полосе диван встаёт в линию,
       с креслом сбоку или, если стены совсем мало, только со столиком */
    const lounge=()=>{ if(C.want&&C.want.out===0) return false; const sw=(r,t)=>(r.open>.5?-3:1)+(r.len||0)*.001;
      const c=atWall(C,2.7,2.5,sw,{walls,m:16,k:'out',tries:12})||atWall(C,2.7,2.05,sw,{walls,m:10,k:'out',tries:16}); if(c){ sofaSet(c.F); return true; }
      { const q=freeRect(C), cx=(q[0]+q[2])/2, cy=(q[1]+q[3])/2, near=rails.map(o=>({o,d:Math.abs((o.hor?cy:cx)-o.q)-(o.t1-o.t0)*.3})).sort((a,b)=>a.d-b.d);
        for(const {o} of near){ const W=(o.hor?2.7:2.5)*U, D=(o.hor?2.5:2.7)*U; if(q[2]-q[0]<W||q[3]-q[1]<D||!C.put([[cx-W/2,cy-D/2,cx+W/2,cy+D/2]],{m:14})) continue; sofaSet(new Fr(cx*k,cy*k,o.hor?(o.n>0?0:Math.PI):-o.n*Math.PI/2,R.i,1).sub(0,-1.25,0)); return true; } }
      const W=2.7*U, D=2.05*U, cand=[];
      for(const [dx,dy] of [[0,1],[0,-1],[1,0],[-1,0]]){ const w2=(dx?D:W)/2, h2=(dx?W:D)/2, sg=dx||dy;
        for(let cy=C.y0+h2; cy<=C.y0+C.h-h2; cy+=4) for(let cx=C.x0+w2; cx<=C.x0+C.w-w2; cx+=4){ const q=[cx-w2,cy-h2,cx+w2,cy+h2]; if(!C.fit(q)) continue;
          let view=1e9; for(const o of rails){ if(o.hor!==!dx||o.n!==sg) continue; const lat=o.hor?cx:cy, ds=(o.q-(o.hor?cy:cx))*sg; if(lat<o.t0-20||lat>o.t1+20||ds<0) continue; view=Math.min(view,ds); }
          let back=0; for(;back<160;back+=4){ const x=Math.floor(cx-dx*(w2+back+2))-C.x0, y=Math.floor(cy-dy*(h2+back+2))-C.y0; if(x<0||y<0||x>=C.w||y>=C.h||!C.cell[y*C.w+x]) break; }
          const door=C.anch.reduce((m,a)=>Math.min(m,Math.hypot(a[0]-cx,a[1]-cy)),1e9);
          cand.push({q,cx,cy,dx,dy,sc:(view<1e9?6-Math.abs(view*k-2.4)*.8:0)-back*k*1.2+Math.min(door*k,3)*.6}); } }
      cand.sort((a,b)=>b.sc-a.sc); const tried=[];
      for(let i=0;i<cand.length&&tried.length<40;i++){ const c=cand[i]; if(tried.some(t=>t.dx===c.dx&&t.dy===c.dy&&Math.hypot(t.cx-c.cx,t.cy-c.cy)<24)) continue; tried.push(c); if(!C.put([c.q],{m:10})) continue;
        sofaSet(new Fr(c.cx*k,c.cy*k,c.dy?(c.dy>0?0:Math.PI):-c.dx*Math.PI/2,R.i,1).sub(0,-D*k/2,0)); return true; }
      const lw=(r,t,g0,g1)=>(r.open>.5?-6:2)-Math.min(g0,g1,30)*.01;
      const l=atWall(C,3.6,.95,lw,{walls,m:6,k:'out',tries:16}); if(l){ sofaLine(l.F); return true; }
      const sh=atWall(C,2.75,.95,lw,{walls:C.walls,m:6,k:'out',tries:16,zone:[1.4,.42]}); if(sh){ sofaShort(sh.F); return true; }      // только у настоящей стены: спинка не должна выходить за её край
      return false; };
    const dine=()=>spot2(2.4,2.2,(cx,cy,al)=>dining(C,cx,cy,1.9,.95,al,true))||spot2(1.8,1.9,(cx,cy,al)=>dining(C,cx,cy,1.3,.85,al,true));
    // на большой террасе сначала стол (ему нужно самое просторное место), потом диванная группа в другой части; на средней наоборот
    if(R.area>40){ dine(); lounge(); } else { if(R.area>16) lounge(); dine(); }
    if(R.area>30) for(let i=0;i<2;i++) set('bed','wall'); if(R.area>45||!C.got.some(g=>/диван|стол/.test(g))) set('duo')||set('duoS')||set('solo');
    for(let i=0;i<(R.area>45?3:2);i++) tree(); };

  /* ---------- отделка стен: плинтус, молдинги, картины и бра на свободных участках ---------- */
  // длинное бра в холле, как в альбомах: латунная планка и столбик светящихся стеклянных секций
  const longSconce=(F,x,y0,h)=>{ const n=Math.max(4,Math.round(h/.15)), s=h/n; F.box('brass',x,y0+h*.42,.018,.075,.17,.036,NO); F.cyl('brass',x,y0-.03,.062,.009,.009,h+.06,{occ:false,seg:8,capB:true}); for(let i=0;i<n;i++){ F.cyl('lampg',x,y0+s*i+.012,.062,.021,.021,s-.03,{occ:false,seg:12}); F.cyl('brass',x,y0+s*(i+1)-.018,.062,.026,.026,.016,{occ:false,seg:12,capB:true}); } F.lamp(x,y0+h/2,.22,.34); };
  const trimWalls=C=>{ const R=C.R, T=R.type, wetR=T===7||T===9; if(R.out) return; const hallR=T===6, y1=H-R.cap-.24, spots=[];
    C.walls.forEach(r=>{ const F=frameOf(r,(r.t0+r.t1)/2,R), Lm=r.len*k;
      if(!wetR) F.box('trim',0,0,.007,Lm,.09,.014,{occ:false,f:'ZT'});
      if(wetR||T>6||r.len<40) return;
      // свободные от мебели и дверей участки
      let segs=[[r.t0+3,r.t1-3]]; C.used.forEach(u=>{ if(u.hor!==r.hor||Math.abs(u.c-r.c)>14) return; const out=[]; segs.forEach(s2=>{ if(u.t1<=s2[0]||u.t0>=s2[1]){ out.push(s2); return; } if(u.t0-s2[0]>4) out.push([s2[0],u.t0-4]); if(s2[1]-u.t1>4) out.push([u.t1+4,s2[1]]); }); segs=out; });
      segs.forEach(s2=>{ const Ls=(s2[1]-s2[0])*k; if(Ls<(hallR?.5:.72)) return; const gap=hallR?.1:.16, n=Math.max(1,Math.round(Ls/(hallR?1.3:1.15))), fw=(Ls-gap*(n+1))/n, off=((s2[0]+s2[1])/2-(r.t0+r.t1)/2)*k*F.ts, b=.028, d=.012;
        const frame=(x,a,z)=>{ F.box('trim',x,a,d/2,fw,b,d,{occ:false,f:'ZTB'}); F.box('trim',x,z-b,d/2,fw,b,d,{occ:false,f:'ZTB'}); for(const e of [-1,1]) F.box('trim',x+e*(fw/2-b/2),a+b,d/2,b,z-a-2*b,d,{occ:false,f:'ZxX'}); };
        for(let i=0;i<n;i++){ const x=off-Ls/2+gap+fw/2+i*(fw+gap); if(hallR){ frame(x,.2,.84); frame(x,.96,y1); } else frame(x,.26,y1);
          // открытое полотно двери рядом со стеной закрывает простенок: там ничего не вешаем
          const mid=(r.t0+r.t1)/2+x*F.ts*U, q=rectOf(r,mid,Math.min(fw,1)*U,18), shut=(sc.leaves||[]).some(l=>l.x0<q[2]&&l.x1>q[0]&&l.y0<q[3]&&l.y1>q[1]); if(!shut&&!r.win) spots.push({F,x,fw,d:depthAt(C,r,mid)*k,r}); } }); });
    /* картина — на самом широком простенке, перед которым есть откуда смотреть; бра — на остальных, не больше трёх в холле и двух в комнате */
    const wide=spots.filter(s=>s.fw>=.78&&s.d>=1.3).sort((a,b)=>Math.min(b.fw,1.5)+Math.min(b.d,4)*.2-Math.min(a.fw,1.5)-Math.min(a.d,4)*.2), nA=T<=5&&C.got.some(g=>/диван|кровать/.test(g))?1:hallR&&R.area<8?1:hallR?2:1, taken=[];
    for(const s of wide){ if(taken.length>=nA) break; const w=Math.min(1.0,s.fw-.2), h=Math.min(1.3,w*1.32), y=1.12+(1.3-h)*.4; artOn(s.F,s.x,y,w,h,(hallR?0:R.i)+taken.length,hallR&&L.artsH); s.F.lamp(s.x,2.5,.5,.18); hero(C,s.F,s.x-w/2,0,s.x+w/2,.05,.8,1.9); C.got.push('картина'); taken.push(s); }
    let nS=0; const lim=hallR?3:2; spots.filter(s=>!taken.includes(s)&&s.fw>=.3&&s.fw<=1.6).sort((a,b)=>b.d-a.d).forEach(s=>{ if(nS>=lim) return; if(hallR) longSconce(s.F,s.x,1.3,Math.min(1.2,y1-1.3-.35)); else sconce(s.F,s.x,1.72,.26); C.got.push('бра'); taken.push(s); nS++; }); };

  /* рамка на полу холла, как в альбомах: полоса тёмного камня 6 см в 25 см от стен и шкафов, с прямыми углами */
  const floorFrame=C=>{ const w=C.w, h=C.h, d=new Uint8Array(w*h); for(let y=0;y<h;y++) for(let x=0;x<w;x++){ const j=y*w+x; d[j]=!C.cell[j]||C.heavy[j]?0:Math.min(200,1+Math.min(x&&y?d[j-w-1]:0,y?d[j-w]:0,y&&x<w-1?d[j-w+1]:0,x?d[j-1]:0)); }
    for(let y=h-1;y>=0;y--) for(let x=w-1;x>=0;x--){ const j=y*w+x; if(d[j]) d[j]=Math.min(d[j],1+Math.min(x<w-1&&y<h-1?d[j+w+1]:0,y<h-1?d[j+w]:0,y<h-1&&x?d[j+w-1]:0,x<w-1?d[j+1]:0)); }
    W3.rects((x,y)=>{ const v=d[y*w+x]; return v>=11&&v<=12; },0,0,w,h).forEach(q=>geo.rect('floor_d',[(q[0]+C.x0)*k,.0015,(q[1]+C.y0)*k],[(q[2]-q[0])*k,0,0],[0,0,(q[3]-q[1])*k],[0,1,0],null,LFM)); };

  /* ---------- свет комнаты ---------- */
  // люстра холла: нити с каплями хрусталя (альбомы 120 и 88а) или стая металлических «птиц» (альбомы 121, 88б и 74)
  const hallLight=(F,area,top)=>{ const kind=L.hallLamp||'drops', rx=Math.min(.55,.26+area*.02), rz=rx*.72, n=kind==='drops'?64:30; F.box('brass',0,top-.02,0,rx*1.5,.02,rz*1.5,NO);
    for(let i=0;i<n;i++){ const a=i*2.4, r=Math.sqrt((i+.5)/n), x=Math.cos(a)*r*rx, z=Math.sin(a)*r*rz, y=top-.42-(1-r*r)*.42-rnd()*.2;
      if(kind==='drops'){ F.cyl('brass',x,y+.09,z,.0013,.0013,top-y-.11,{occ:false,seg:3,cap:false}); F.cyl(i%3?'crys':'lampg',x,y,z,.0065,.0065,.075,{occ:false,seg:6,capB:true}); if(i%4===0) F.cyl('copper',x,y+.16+rnd()*.18,z,.006,.006,.035,{occ:false,seg:6}); if(i%3===1) F.ball('crys',x,y-.03,z,.012,7); }
      else { F.cyl('brass',x,y,z,.0012,.0012,top-y-.02,{occ:false,seg:3,cap:false}); const b=rnd()*6.283, m=i%3?'leafc':'copper'; for(const e of [0,2.1,4.2]) petal(F,[x,y,z],unit([Math.cos(b+e),.25-rnd()*.4,Math.sin(b+e)]),.095+rnd()*.03,.5,m); if(i%5===0) F.ball('lamp',x,y-.05,z,.016,9); } }
    F.lamp(0,top-.8,0,.85+area*.035); };
  const lights=C=>{ const R=C.R, t=R.tray, type=R.type; if(type===12) return;                                   // терраса под открытым небом
    const inRoom=(gx,gy,m)=>{ for(let dy=-m;dy<=m;dy+=m||1) for(let dx=-m;dx<=m;dx+=m||1){ const lx=Math.floor(gx)+dx-C.x0, ly=Math.floor(gy)+dy-C.y0; if(lx<0||ly<0||lx>=C.w||ly>=C.h||!C.cell[ly*C.w+lx]) return false; } return true; };
    if(t&&type<=6){ const cx=(t[0]+t[2])/2*k, cz=(t[1]+t[3])/2*k;
      if(type===6) hallLight(new Fr(cx,cz,t[2]-t[0]>=t[3]-t[1]?0:Math.PI/2,R.i,1),R.area,H);
      else if(!C.pend.some(p=>Math.hypot(p[0]-cx,p[1]-cz)<1.3)) chandelier(new Fr(cx,cz,0,R.i,1),R.area,H,L.lamps[type<2?0:type===2?1:2],type>2);
      const m=9, pts=[[t[0]-m,t[1]-m],[t[2]+m,t[1]-m],[t[0]-m,t[3]+m],[t[2]+m,t[3]+m]]; if(t[2]-t[0]>110){ pts.push([(t[0]+t[2])/2,t[1]-m],[(t[0]+t[2])/2,t[3]+m]); } if(t[3]-t[1]>110){ pts.push([t[0]-m,(t[1]+t[3])/2],[t[2]+m,(t[1]+t[3])/2]); }
      pts.forEach(p=>{ if(inRoom(p[0],p[1],0)) spot(p[0]*k,p[1]*k,R.i,H-DROP,.5); });
      // холл сложной формы: светильники и в рукавах, куда короб не дошёл
      if(type===6){ const stp=50; for(let y=C.y0+25;y<C.y0+C.h;y+=stp) for(let x=C.x0+25;x<C.x0+C.w;x+=stp){ if(x>=t[0]-34&&x<=t[2]+34&&y>=t[1]-34&&y<=t[3]+34) continue; if(inRoom(x,y,10)) spot(x*k,y*k,R.i,H-DROP,.9); } } }
    else { const yc=H-R.cap, ir=R.ir, w=ir[2]-ir[0], h=ir[3]-ir[1], nx=Math.max(1,Math.round(w*k/1.25)), ny=Math.max(1,Math.round(h*k/1.25)), I=R.out?.5:type===7?1.2:1.0;
      for(let j=0;j<ny;j++) for(let i=0;i<nx;i++) spot((ir[0]-hx0+w*(i+.5)/nx)*k,(ir[1]-hy0+h*(j+.5)/ny)*k,R.i,yc,I);
      // длинный холл и комнаты сложной формы: светильники и вне главного прямоугольника
      const stp=50; for(let y=C.y0+25;y<C.y0+C.h;y+=stp) for(let x=C.x0+25;x<C.x0+C.w;x+=stp){ if(x>=ir[0]-hx0-24&&x<=ir[2]-hx0+24&&y>=ir[1]-hy0-24&&y<=ir[3]-hy0+24) continue; if(inRoom(x,y,10)) spot(x*k,y*k,R.i,yc,I); } } };

  const ctxs=[];
  rooms.forEach(R=>{ if(R.skip||!R.fb||!R.ir) return; const C=ctx(R); ctxs.push(C);
    try{ if(!R.out&&R.type<=5) curtains(C);
      switch(R.type){ case 0: case 1: case 2: living(C); break; case 3: case 4: case 5: bedroom(C); break; case 6: hall(C); floorFrame(C); break; case 7: bath(C); break; case 8: closet(C); break; case 9: laundry(C); break; case 11: case 12: balcony(C); break; }
      trimWalls(C); lights(C); }
    catch(e){ (sc.warn||(sc.warn=[])).push('комната '+R.i+' (вид '+R.type+'): '+e.message+' '+String(e.stack||'').split('\n')[1]); } });
  sc.ctxs=ctxs; sc.foci={}; sc.heroes={}; ctxs.forEach(C=>{ if(C.foc.length) sc.foci[C.R.i]=C.foc; if(C.hero.length) sc.heroes[C.R.i]=C.hero; });
  return sc;
};
})(typeof self!=='undefined'?self:globalThis);
