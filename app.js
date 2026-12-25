/* Шоҳ Палас, прототип сайта. Планы, комнаты и площади квартир с чертежей застройщика; пока сайт не подключён к AmarCRM, все квартиры показаны свободными. */
{
const PHONE = '+992 380 88 88 88';
const PHONE_RAW = '992380888888';
const WA = 'https://wa.me/' + PHONE_RAW;
const TG = 'https://t.me/shohpalace'; // ник Telegram отдела продаж уточнить
const IG = 'https://instagram.com/shohpalace';

/* ---------- языки: интерфейс ---------- */
const T = {
  ru:{nav:['Проекты','Шоҳ Палас Сити','Выбор квартиры','О компании','Контакты'],pick:'Выбрать квартиру',call:'Позвонить',ask:'Спросить ассистента',show:'Записаться на показ',price:'Узнать цену',other:'Подобрать другую',req:'Оставить заявку',find:'Поиск',fav:'Избранное'},
  tg:{nav:['Лоиҳаҳо','Шоҳ Палас Сити','Интихоби хона','Дар бораи ширкат','Тамос'],pick:'Интихоби хона',call:'Занг задан',ask:'Пурсидан аз ёрдамчӣ',show:'Сабт барои тамошо',price:'Нархро донистан',other:'Хонаи дигар ёфтан',req:'Дархост гузоштан',find:'Ҷустуҷӯ',fav:'Писандидаҳо'},
  en:{nav:['Projects','Shoh Palace City','Apartments','About','Contacts'],pick:'Choose an apartment',call:'Call',ask:'Ask the assistant',show:'Book a viewing',price:'Get the price',other:'Find another',req:'Leave a request',find:'Search',fav:'Saved'}
};
let lang = 'ru';
// сайт только на русском: выбор языка убран, сохранённый раньше выбор не учитывается
const t = k => (T[lang]||T.ru)[k];

/* ---------- данные ---------- */
const BLOCKS = ['А','Б','В','Г','Д','Е','Ж','З','И','К'];
const BID = ['a','b','v','g','d','e','zh','z','i','k'];
// Число этажей дома: рендеры и «22–24 везде» (23.12). На каких этажах есть квартиры, сказано в названиях чертежей блоков: таблица FLS ниже
const FL = [24,22,24,22,24,24,22,24,22,24], F1 = 2;
// Квартиры взяты с чертежей застройщика от 23.12.2026: 32 PDF по блокам (этаж без балконов, с балконами, этажи с пентхаусами) и три общих листа.
// Вид квартиры: [комнат, м² на обычном этаже, м² на этаже с балконами, балкон м², санузлов, терраса м², общий вид для карточки]
const KIND = {
  a1:[1,62.42,62.6,6.55,2],      b1:[1,74.98,75.34,9.78,2],
  a2:[2,67.09,67.09,0,2],       v2:[2,74,73.9,7.8,1],          w2:[2,87.81,88.3,8.1,1],    b2:[2,87.8,87.8,0,2],     c2:[2,99.54,99.7,8.17,2],
  v3:[3,120.65,120.65,0,2],     y3:[3,122,122,0,2],     b3:[3,128.04,128.74,16.14,3], a3:[3,135.42,135.42,0,3],
  c3:[3,138.09,138.09,0,3],     d3:[3,143.38,144.26,21.68,3],  e3:[3,146.72,147.58,18.25,3],
  a4:[4,138.13,138.13,0,2],     p4:[4,173.25,173.25,8.17,3,66.4],   p3:[3,133.57,133.57,0,3,80.1],
  d5:[5,211.1,212.44,28.8,4],   p5:[5,215.17,215.17,0,4,72.65]
};
// Чертёж блока сверен по комнатам с 32 PDF блоков. Одинаковые блоки стоят парами друг против друга: А и К, Б и И, В и З, Г и Ж, Д и Е.
// Правый из пары отражён слева направо, Б и И ещё и сверху вниз
const SHEET = 'DSMSUUSMSD', MX = bi => bi>4, MY = bi => bi===1||bi===8;
const ROW = {U:['d3','a2','e3','a4','a3','a1'], S:['b2','c3','c2','b1','b3'], M:['v2','w2','v3','y3','w2','v2'], D:['d5','a2','e3','a4','a3']};
// на этажах с пентхаусами две соседние квартиры объединены: на 21–22 в пентхаус на 4 или 5 комнат, на 23–24 в пентхаус на 3 комнаты с тремя террасами
const TOP = [null,null,{e3:'p5',a4:'',c3:'p4',c2:''},{e3:'p3',a4:''}];
// этажи каждой пары блоков по видам чертежа: без балконов, с балконами, пентхаусы 21–22, пентхаусы 23–24. Этажей, которых здесь нет, нет и в чертежах
const FLS = [
  [[3,4,5,8,9,10,13,14,15,19],[6,7,11,12,16,17,18],[21,22],[23,24]], // А и К
  [[3,4,5,8,9,10,13,14,15,17],[6,7,11,12,16,18],[21,22]],            // Б и И
  [[2,3,4,5,8,9,10,13,14,15],[6,7,11,12,16,17,18,22,23]],            // В и З
  [[5,8,9,10,13,14,15,20],[6,7,11,12,16,17],[21,22]],                // Г и Ж
  [[2,3,4,5,8,9,10,13,14,15],[6,7,11,12,16,17,18],[21,22],[23,24]]   // Д и Е
];
const flsOf = bi => FLS[bi<5?bi:9-bi];
const sheetN = (bi,f) => flsOf(bi).findIndex(a=>a.includes(f)); // −1: такого этажа в чертежах нет
const floorsOf = bi => flsOf(bi).flat().sort((a,b)=>a-b);
const nearF = (bi,f) => floorsOf(bi).reduce((a,c)=>Math.abs(c-f)<Math.abs(a-f)?c:a);
// Альбомы дизайн-проектов есть у квартир блоков В и З: оттуда фото комнат и план с мебелью
const G5 = ['Общая комната','Кухня-столовая','Спальня','Холл','Санузел','Прачечная'];
const G6 = ['Общая комната','Кухня-столовая','Спальня','Детская','Холл','Санузел 1','Санузел 2','Гардероб','Прачечная']; // комната 22,35 м²: в альбомах «Мастер спальня», на чертежах «Спальня»; на сайте везде как на чертеже
const LAY = [ // n: место квартиры на плане этажа; bed: спальня без балкона и на этажах с балконом, м²
  {k:'74b', n:1, w:1378, h:923,  gal:G5, bed:[21.75,13.9]}, {k:'88a', n:2, w:1378, h:1160, gal:G5, bed:[21.56,14.01]}, {k:'120', n:3, w:997,  h:1178, gal:G6},
  {k:'121', n:4, w:1025, h:1210, gal:G6}, {k:'88b', n:5, w:1378, h:1155, gal:G5, bed:[21.56,14.01]}, {k:'74a', n:6, w:1353, h:892,  gal:G5, bed:[21.75,13.9]}
];
const LK = k => LAY.find(l=>l.k===k);
// координаты блоков на генплане, % от картинки. Букв на генплане нет ни в одном источнике: А и К поставлены снизу, Д и Е сверху,
// по скруглённым наружным углам домов на чертежах. Подтвердить у застройщика
const GP = [
  [4,79,34,14],[4,63,34,15.5],[4,40,34,18],[4,20.5,34,14.5],[4,6,34,14],
  [62,6,34,14],[62,20.5,34,14.5],[62,40,34,18],[62,63,34,15.5],[62,79,34,14]
];
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const FLATS = []; // квартиры настоящие; пока сайт не подключён к AmarCRM, все показаны свободными
BLOCKS.forEach((b,bi)=>{
  floorsOf(bi).forEach(f=>{ const v=sheetN(bi,f), T=TOP[v]; ROW[SHEET[bi]].forEach((k,i)=>{ const q=T&&k in T?T[k]:k; if(q) FLATS.push(mk(bi,f,i+1,q,v)); }); });
});
function mk(bi,f,n,k,v){
  const r = rnd(), K = KIND[k];
  return {id:BID[bi]+'-'+f+'-'+n, b:bi, block:BLOCKS[bi], floor:f, n, g:K[6]||k, rooms:K[0], area:v?K[2]:K[1], bal:v?K[3]:0, wc:K[4], terr:K[5]||0, ph:k[0]==='p',
    lay:SHEET[bi]==='M'?LAY[n-1]:null, st:'free', num:(bi+1)*1000+f*10+n};
}
const byId = id => FLATS.find(x=>x.id===id);
const isFree = x => x.st==='free';
const freeIn = bi => FLATS.filter(x=>x.b===bi && isFree(x)).length;

/* ---------- избранное ---------- */
let favs = [];
try{ const v=JSON.parse(localStorage.getItem('sp-fav2')||'[]'); if(Array.isArray(v)) favs=[...new Set(v.filter(i=>typeof i==='string'&&byId(i)))]; }catch(e){} // чужое или старое значение не ломает страницу
const saveFav = () => { try{ localStorage.setItem('sp-fav2', JSON.stringify(favs)); }catch(e){} };

/* ---------- утилиты ---------- */
const OVER = ['home','city','about']; // первый экран под прозрачной шапкой
const icoX = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="m5 5 14 14M19 5 5 19"/></svg>';
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const roomsShort = r => r+'-комн.';
const area = a => String(Math.round(a*10)/10).replace('.',',')+'\u00a0м²'; // в названиях один знак после запятой
const m2 = a => String(a).replace('.',',')+'\u00a0м²'; // у комнат как на чертеже
const stTxt = {free:'Свободна',hold:'Забронирована',sold:'Продана'};
const plural = (n,a,b,c) => { const m=n%10, h=n%100; return m===1&&h!==11?a: m>=2&&m<=4&&(h<12||h>14)?b:c; };
const ico = {
  phone:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M21.97 18.33c0 .36-.08.73-.25 1.09-.17.36-.39.7-.68 1.02-.49.54-1.03.93-1.64 1.18-.6.25-1.25.38-1.95.38-1.02 0-2.11-.24-3.26-.73a17.6 17.6 0 0 1-3.44-1.98 28.75 28.75 0 0 1-3.28-2.8 28.42 28.42 0 0 1-2.79-3.27c-.82-1.14-1.48-2.28-1.96-3.41C2.24 8.67 2 7.58 2 6.54c0-.68.12-1.33.36-1.93.24-.61.62-1.17 1.15-1.67C4.15 2.31 4.85 2 5.59 2c.28 0 .56.06.81.18.26.12.49.3.67.56l2.32 3.27c.18.25.31.48.4.7.09.21.14.42.14.61 0 .24-.07.48-.21.71-.13.23-.32.47-.56.71l-.76.79c-.11.11-.16.24-.16.4 0 .08.01.15.03.23.03.08.06.14.08.2.18.33.49.76.93 1.28.45.52.93 1.05 1.45 1.58.54.53 1.06 1.02 1.59 1.47.52.44.95.74 1.29.92.05.02.11.05.18.08.08.03.16.04.25.04.17 0 .3-.06.41-.17l.76-.75c.25-.25.49-.44.72-.56.23-.14.46-.21.71-.21.19 0 .39.04.61.13.22.09.45.22.7.39l3.31 2.35c.26.18.44.39.55.64.1.25.16.5.16.78Z"/></svg>',
  wa:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.5 14.4c-.3-.1-1.7-.8-2-.9-.3-.1-.5-.1-.7.1-.2.3-.8.9-.9 1.1-.2.2-.3.2-.6.1-.3-.1-1.2-.4-2.3-1.4-.9-.8-1.4-1.7-1.6-2-.2-.3 0-.5.1-.6l.4-.5c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.4s1 2.8 1.2 3c.1.2 2 3.1 4.9 4.3.7.3 1.2.5 1.6.6.7.2 1.3.2 1.8.1.6-.1 1.7-.7 1.9-1.4.2-.7.2-1.2.2-1.4-.1-.1-.3-.2-.6-.3ZM12 21.8c-1.8 0-3.5-.5-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4A9.8 9.8 0 1 1 12 21.8Zm8.4-18.2A11.8 11.8 0 0 0 1.8 17.8L.1 24l6.3-1.7A11.8 11.8 0 0 0 24 12c0-3.2-1.2-6.1-3.6-8.4Z"/></svg>',
  tg:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M21.9 4.3 18.7 19.4c-.2 1-.9 1.3-1.8.8l-4.8-3.6-2.3 2.2c-.3.3-.5.5-1 .5l.3-4.9 8.9-8c.4-.3-.1-.5-.6-.2L6.4 13.1l-4.7-1.5c-1-.3-1-1 .2-1.5L20.5 3c.9-.3 1.6.2 1.4 1.3Z"/></svg>',
  ig:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="5.2"/><circle cx="12" cy="12" r="4.1"/><circle cx="17.3" cy="6.7" r="1.05" fill="currentColor" stroke="none"/></svg>',
  chat:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M8.5 19H8c-4 0-6-1-6-6V8c0-4 2-6 6-6h8c4 0 6 2 6 6v5c0 4-2 6-6 6h-.5c-.31 0-.61.15-.8.4l-1.5 2c-.66.88-1.74.88-2.4 0l-1.5-2c-.16-.22-.53-.4-.8-.4Z"/><path d="M16 11h.01M12 11h.01M8 11h.01" stroke-width="2" stroke-linecap="round"/></svg>',
  spark:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 3v3M12 18v3M3 12h3M18 12h3M6 6l2 2M16 16l2 2M6 18l2-2M16 8l2-2"/><circle cx="12" cy="12" r="3"/></svg>',
  heart:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M12.6 20.8c-.3.1-.9.1-1.2 0C8.8 19.9 3 16.2 3 9.9 3 7.1 5.2 4.9 8 4.9c1.6 0 3.1.8 4 2 .9-1.2 2.4-2 4-2 2.8 0 5 2.2 5 5 0 6.3-5.8 10-8.4 10.9Z"/></svg>',
  cube:'<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3"><path d="m3.2 7.4 8.8 5.1 8.7-5.1M12 21.6v-9.1"/><path d="M9.9 2.5 4.6 5.4C3.4 6.1 2.4 7.8 2.4 9.2v5.6c0 1.4 1 3.1 2.2 3.8l5.3 3c1.2.6 3 .6 4.2 0l5.3-3c1.2-.7 2.2-2.4 2.2-3.8V9.2c0-1.4-1-3.1-2.2-3.8l-5.3-2.9c-1.2-.7-3-.7-4.2 0Z"/></svg>',
  check:'<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  full:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
  play:'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8.5 5.6v12.8L19 12 8.5 5.6Z"/></svg>',
  pause:'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7.5 5.5h3v13h-3zM13.5 5.5h3v13h-3z"/></svg>',
  sound:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5l5 4v-13l-5 4H4Z"/><path d="M16 9.2a4.2 4.2 0 0 1 0 5.6M18.6 6.6a7.8 7.8 0 0 1 0 10.8"/></svg>',
  mute:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5l5 4v-13l-5 4H4Z"/><path d="m16.5 9.5 5 5M21.5 9.5l-5 5"/></svg>'
};

/* ---------- планы квартир и этажей: рисуем из чертежей застройщика ----------
   Чертежи лежат в plans.js (в сжатом виде около 60 КБ) и грузятся, когда на странице есть план. 1 м = 40 единиц.
   Место под план: <span class="pln" data-pl="v-12-2">, под этаж: <span class="pln" data-fl="v-12">. Подписи комнат ставятся, только если помещаются. */
const RN = ['Общая комната','Общая комната с кухней','Кухня-столовая','Спальня','Мастер-спальня','Детская','Холл','Санузел','Гардероб','Прачечная','Помещение кондиционера','Балкон','Терраса'];
const RS = ['Общая','Общая с кухней','Кухня','Спальня','Спальня','Детская','Холл','С/у','Гардероб','Прачка','','Балкон','Терраса'];
let planWait = null;
const planLoad = () => window.PLANS ? Promise.resolve() : planWait || (planWait = new Promise((ok,no)=>{ const s=document.createElement('script'); s.src='plans.js'; s.onload=ok; s.onerror=()=>{ planWait=null; s.remove(); no(); }; document.head.append(s); }));
const planOf = id => { const [b,f,n]=id.split('-'), bi=BID.indexOf(b), l=SHEET[bi], v=sheetN(bi,+f), P=PLANS[l+(v<0?1:v)]||PLANS[l+1]; return {bi, f:+f, P, X:n&&P.F.find(q=>q.n===+n), mx:MX(bi), my:MY(bi)}; };
const flip = (o,w,h) => `translate(${o.mx?w:0} ${o.my?h:0})scale(${o.mx?-1:1} ${o.my?-1:1})`;
// подпись комнаты: полное название, короткое, только метры или ничего, смотря сколько места. r: вид комнаты, м², контур, центр подписи, свободно от центра по ширине и по высоте
const penC = document.createElement('canvas').getContext('2d');
const PFONT = '"Times New Roman",Times,serif'; // подписи на планах как на чертежах: жирная антиква
const penW = (s,fs) => { penC.font=`700 ${fs}px ${PFONT}`; return penC.measureText(s).width; };
// подписи комнат. Сначала для каждой комнаты решаем, что в неё помещается: 0 полное название и площадь, 1 короткое название и площадь,
// 2 только короткое название, 3 только площадь, 4 ничего. Комнаты одного вида подписаны одинаково: если хоть одному санузлу хватает места
// только на «С/у», так подписаны все. Число без «м²» не пишем. r: вид комнаты, м², контур, центр подписи, свободно от центра по ширине и по высоте
function planLabs(o,k,fs,big,col){
  const lh=fs*1.16, gap=fs*.25, words=s=>s.replace(/-/g,'- ').split(' ');
  const L=o.X.R.map(r=>{ if(r[0]===10) return null; // помещения кондиционеров есть в списке комнат, на плане подпись только мешает
    const px=2*r[5]*k-5, high=2*r[6]*k, fit=s=>Math.max(...words(s).map(w=>penW(w,fs)))<=px;
    const rows=s=>{ let n=1,w=0; words(s).forEach(q=>{ const l=penW(q,fs); if(w&&w+gap+l>px){ n++; w=l; } else w+=l+(w?gap:0); }); return n; };
    const can=(s,m)=>!!s&&fit(s)&&(rows(s)+m)*lh<=high, au=num(r[1])+'\u00a0м²', aw=big&&penW(au,fs)<=px+2, full=RN[r[0]], sh=RS[r[0]];
    return {r,px,au,lv:aw&&can(full,1)?0:aw&&can(sh,1)?1:can(sh,0)?2:aw&&lh<=high?3:4}; });
  const short={}; L.forEach(q=>{ if(q&&(q.lv===1||q.lv===2)) short[q.r[0]]=1; });
  return L.map(q=>{ if(!q||q.lv===4) return ''; const r=q.r, name=q.lv===3?'':q.lv===0&&!short[r[0]]?RN[r[0]]:RS[r[0]];
    return `<span class="lb" style="left:${(o.x(r[3])*k).toFixed(1)}px;top:${(o.y(r[4])*k).toFixed(1)}px;width:${Math.max(q.px+4,fs*2).toFixed(0)}px;--h:${r[0]>10?'#fff':col}">${name}${q.lv===2?'':`<i>${q.au}</i>`}</span>`; }).join('');
}
// вход: треугольник снаружи у двери, остриём внутрь. e: точка на границе квартиры и сторона, куда входят (0 вверх, 1 вправо, 2 вниз, 3 влево)
const INW=[[0,-1],[1,0],[0,1],[-1,0]];
const entry = ([x,y,c],k) => { const [a,b]=INW[c], u=Math.max(8.5,Math.min(13,16*k))/k, v=u*.62, n=q=>q.toFixed(1), tx=x-a*11, ty=y-b*11, bx=tx-a*u, by=ty-b*u; return `<path class="en" d="M${n(tx)} ${n(ty)}L${n(bx+b*v)} ${n(by+a*v)}L${n(bx-b*v)} ${n(by-a*v)}Z"/>`; };
// цвета квартир сняты с листов PDF: у каждого места на этаже свой цвет, объединённые квартиры верхних этажей зелёные
const PCOL = ['#FEEAB9','#ADDDF7','#AFD9AA','#DDB3D4','#FFAAAA','#3DAD99','#D7EBD2','#CECCE6'];
const PNUM = {U:[0,3,1,2,1,5],D:[0,3,1,2,1],S:[3,1,2,4,0],M:[7,3,2,0,1,6]};
const pcol = (bi,q) => PCOL[q.g[0]==='p'?2:PNUM[SHEET[bi]][q.n-1]];
// тот же цвет, разбавленный белым: соседние квартиры на плане этажа
const pale = c => '#'+[1,3,5].map(i=>Math.round(255-(255-parseInt(c.slice(i,i+2),16))*.4).toString(16).padStart(2,'0')).join('');
let pgN=0;
const pgrid = id => `<defs><pattern id="${id}" width="13" height="13" patternUnits="userSpaceOnUse"><path fill="#fff" d="M0 0H13V13H0Z"/><path class="pg" d="M13 0H0V13"/></pattern></defs>`; // клетка балконов и террас
function planDraw(el){
  if(!window.PLANS||!el.clientWidth) return;
  const id=el.dataset.pl, o=planOf(id||el.dataset.fl), P=o.P, pad=id?6:0; if(id&&!o.X) return;
  const B=id?[...o.X.b]:[0,0,P.w,P.h], mini='mini' in el.dataset, bare='bare' in el.dataset, en=id&&!mini&&o.X.e; // маленький план: без подписей и ссылок
  if(en){ const [x,y,c]=en, m=26; if(c===0) B[3]=Math.max(B[3],y+m); else if(c===1) B[0]=Math.min(B[0],x-m); else if(c===2) B[1]=Math.min(B[1],y-m); else B[2]=Math.max(B[2],x+m); }
  const [x0,y0,x1,y1]=B, w=x1-x0+pad*2, h=y1-y0+pad*2;
  el.style.setProperty('--ar',(w/h).toFixed(3)); // высоту места под план стили берут из его пропорций
  const W=el.clientWidth, H=el.clientHeight, key=[W,H,id||el.dataset.fl,el.dataset.on||''].join(); if(!H||el.key===key) return; el.key=key;
  const mg=mini?3:Math.round(Math.max(5,Math.min(id?26:16,W*(id?.04:.02),H*(id?.035:.03)))), k=Math.min((W-2*mg)/w,(H-2*mg)/h), gid='pg'+(++pgN); // поля листа вокруг чертежа; на невысоком листе они меньше
  if(id){
    const big='big' in el.dataset, fs=big?Math.max(12.5,Math.min(W<520?14:15,Math.round((6+9.5*k)*2)/2)):13, col=pcol(o.bi,o.X); el.style.setProperty('--lb',fs+'px'); // размер подписей идёт за масштабом чертежа, как на листах застройщика, но не мельче 12: у большой квартиры на невысоком экране названия комнат иначе не помещаются
    o.x=v=>o.mx?x1+pad-v:v-x0+pad; o.y=v=>o.my?y1+pad-v:v-y0+pad;
    el.innerHTML=`<span class="pl-in" style="width:${(w*k).toFixed(1)}px;height:${(h*k).toFixed(1)}px"><svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${pgrid(gid)}<g transform="${flip(o,w,h)}"><g transform="translate(${pad-x0} ${pad-y0})">${o.X.R.map((r,i)=>`<path class="r r${r[0]}" data-ri="${i}" style="fill:${r[0]>10?`url(#${gid})`:col}" d="${r[2]}"/>`).join('')}<path class="w" d="${o.X.W}"/><path class="l" d="${o.X.L}"/>${en?entry(en,k):''}</g></g></svg>${mini||bare?'':planLabs(o,k,fs,big,col)}</span>`;
    el.pm={k,x:o.x,y:o.y}; if(el.onpl) el.onpl(); // прогулка ставит на план точку камеры: ей нужны масштаб и перевод координат чертежа
    return;
  }
  // план этажа: каждая квартира своего цвета, как на листе этажа; на странице квартиры соседние бледнее, своя обведена. Нажатие открывает страницу квартиры
  const on=+el.dataset.on||0;
  o.x=v=>o.mx?w-v:v; o.y=v=>o.my?h-v:v;
  const F=P.F.map(q=>({q,x:byId(`${el.dataset.fl}-${q.n}`)})).filter(f=>f.x).map(f=>{ const c=pcol(o.bi,f.q), me=f.x.n===on; return {...f,me,c,fill:f.x.st==='sold'&&!mini?'#E9E6E2':(on&&!me)||(f.x.st==='hold'&&!mini)?pale(c):c}; }), wide=Math.min(W/w,H/h)>.3, mine=F.find(f=>f.me); // полные подписи с того же размера листа, что и до появления полей
  el.innerHTML=`<span class="pl-in" style="width:${(w*k).toFixed(1)}px;height:${(h*k).toFixed(1)}px"><svg viewBox="0 0 ${w} ${h}" ${mini?'aria-hidden="true"':'role="group" aria-label="План этажа"'}>${pgrid(gid)}<g transform="${flip(o,w,h)}">${F.map(({q,x,me,c,fill})=>{ const tap=!mini&&!me&&x.st!=='sold';
      return `<${tap?`a href="#flat-${x.id}" data-k="p:${x.n}" aria-label="${esc(`${roomsN(x.rooms)}, ${area(x.area)}, ${stTxt[x.st].toLowerCase()}`)}"`:'g'} class="q ${mini?'':x.st}${me?' me':''}" style="--c:${fill};--f:${c}"><path class="o" d="${q.o}"/>${q.R.filter(r=>r[0]>10).map(r=>`<path class="bk" style="fill:url(#${gid})" d="${r[2]}"/>`).join('')}<path class="w" d="${q.W}"/><path class="l" d="${q.L}"/></${tap?'a':'g'}>`; }).join('')}
      <path class="w c" d="${P.W}"/><path class="l c" d="${P.L}${P.st}${P.lift.map(b=>`M${b[0]} ${b[1]}H${b[2]}V${b[3]}H${b[0]}ZL${b[2]} ${b[3]}M${b[2]} ${b[1]}L${b[0]} ${b[3]}`).join('')}"/>${mine?`<path class="mo" d="${mine.q.o}"/>`:''}</g></svg>${mini?'':F.map(({q,x,me,fill})=>{
      const at=wide&&!me?q.t:q.u; // на телефоне подпись посередине квартиры, на большом плане в самой просторной комнате
      return `<span class="lb lf ${x.st}${me?' me':''}${wide?'':' sm'}" style="left:${(o.x(at[0])*k).toFixed(1)}px;top:${(o.y(at[1])*k).toFixed(1)}px;--h:${fill}"><b>${me?(wide?'Эта квартира':'Эта'):x.ph?'Пентхаус':`${x.rooms} комн.`}</b><i>${me?area(x.area):x.st==='free'?area(x.area):x.st==='hold'?'Бронь':'Продана'}</i></span>`; }).join('')}</span>`;
}
const planRO = 'ResizeObserver' in window ? new ResizeObserver(es=>es.forEach(e=>planDraw(e.target))) : null;
// комнаты с площадями: те же данные, что на плане. Маленькие помещения кондиционеров складываем в одну строку
const roomRows = id => { const {X}=planOf(id); if(!X) return ''; const ac=X.R.filter(r=>r[0]===10), n=ac.length;
  const L=X.R.filter(r=>r[0]!==10).map(r=>[r[0],RN[r[0]],r[1]]); if(n) L.push([10,n>1?`Помещения кондиционеров, ${n}`:RN[10],Math.round(ac.reduce((s,r)=>s+r[1],0)*100)/100]);
  return L.sort((a,b)=>a[0]-b[0]||b[2]-a[2]).map(r=>`<li><span>${r[1]}</span><b>${m2(r[2])}</b></li>`).join(''); };
// ширину подписей меряем настоящим шрифтом, но не ждём его дольше половины секунды
const penReady = () => document.fonts&&document.fonts.load ? Promise.race([document.fonts.load('300 14px Geologica').catch(()=>{}),new Promise(r=>setTimeout(r,500))]) : Promise.resolve();
function planFill(root=document){
  if(!root.querySelector('.pln,[data-rooms]')) return;
  Promise.all([planLoad(),penReady()]).then(()=>{ if(planRO&&root===document) planRO.disconnect();
    root.querySelectorAll('.pln').forEach(e=>{ planDraw(e); if(planRO) planRO.observe(e); });
    root.querySelectorAll('[data-rooms]').forEach(e=>{ e.innerHTML=roomRows(e.dataset.rooms); }); topState();
  }).catch(()=>root.querySelectorAll('.pln').forEach(e=>{ e.innerHTML='<span class="pl-no">План не загрузился. Обновите страницу.</span>'; }));
}
const pln = (x,a='') => `<span class="pln" data-pl="${x.id}" role="img" aria-label="План: ${esc(roomsN(x.rooms)+', '+area(x.area))}" ${a}></span>`;
// план с мебелью из альбома: только блоки В и З, без балконов
const planImg = L => `<img class="plan-img" src="img/plan-${L.k}.webp" width="${L.w}" height="${L.h}" alt="План квартиры с мебелью">`;
let PT='plan'; // открытая вкладка плана: остаётся той же, когда меняют этаж
// рядом с вкладками, а на телефоне под планировкой: маленький план этажа с отмеченной квартирой, нажатие открывает вкладку «План этажа»
// на вкладке «План этажа» та же плашка ведёт обратно: маленькая планировка этой квартиры
const pgo = (x,cls) => PT==='floor' ? `<button class="pgo ${cls}" data-pgo data-k="${cls}"><span class="pln pln-m" data-pl="${x.id}" data-mini></span><span class="pgo-t"><b>Планировка квартиры</b><i>${kindT(x)}</i></span>${icoA}</button>` : `<button class="pgo ${cls}" data-pgo data-k="${cls}"><span class="pln pln-m" data-fl="${BID[x.b]}-${x.floor}" data-on="${x.n}" data-mini></span><span class="pgo-t"><b>Где квартира на&nbsp;этаже</b><i>Блок ${blkQ(x.block)} ${x.floor}&nbsp;этаж</i></span>${icoA}</button>`;
let fsId=0;
const floorSeen = btn => { cancelAnimationFrame(fsId); fsId=requestAnimationFrame(()=>{ const t=$('.fp-h'), f=$('[data-pview] .pln-f'), hd=$('.top'), mb=$('.mbar'); if(!t||!f) return;
  const r=t.getBoundingClientRect(), fr=f.getBoundingClientRect(), y=hd?hd.getBoundingClientRect().bottom:0, hh=hd?hd.offsetHeight:0, mr=mb&&mb.getBoundingClientRect(), low=mr&&mr.height?mr.top:innerHeight;
  if((btn&&(r.top<y+8||r.top>innerHeight*.5))||(fr.bottom>low-8&&r.top>hh+20)) scrollTo({top:scrollY+r.top-hh-12,behavior:heroCalm()?'instant':'smooth'}); }); };
function pview(x){
  if(PT==='floor') return `<div class="pv-f"><span class="pln pln-f" data-fl="${BID[x.b]}-${x.floor}" data-on="${x.n}"></span>${gpBox(x.b)}</div><p class="small mut">Блок ${blkQ(x.block)} ${x.floor}&nbsp;этаж. Эта квартира обведена, соседние бледнее. ${FLATS.some(y=>y.b===x.b&&y.floor===x.floor&&y.n!==x.n&&y.st!=='sold')?'Нажмите на&nbsp;соседнюю, чтобы открыть её.':'Остальные квартиры этого этажа проданы.'}</p>${pgo(x,'pgo-b')}`;
  if(PT==='img'&&x.lay) return `<button class="zoomable" data-zoom-src="img/plan-${x.lay.k}.webp" aria-label="Увеличить план">${planImg(x.lay)}</button><div class="pv-r"><p class="small mut">Дизайн-проект этой планировки, мебель для примера.${MX(x.b)?` В&nbsp;блоке ${blkQ(x.block)} план зеркальный.`:''}${x.bal?` Здесь она без балкона: спальня ${num(x.lay.bed[0])}&nbsp;м², а&nbsp;в&nbsp;вашей квартире ${num(x.lay.bed[1])}&nbsp;м² и&nbsp;балкон.`:''}</p>${wgo(x)}</div>`;
  return `<button class="zoomable" data-zoom-pl="${x.id}" aria-label="Увеличить план">${pln(x,'data-big')}</button><div class="pv-r"><p class="small mut pv-n"><span><i class="en-i"></i>Вход в&nbsp;квартиру</span><span>План с&nbsp;чертежа застройщика, площади в&nbsp;м²</span></p>${wgo(x)}</div>${pgo(x,'pgo-b')}`;
}

/* ---------- заявка: главный путь сайта ---------- */
// вид заявки: price — узнать цену, show — показ, manager — вопрос из чата
const LEAD = {
  ask:{t:'Спросить менеджера', p:'Менеджер ответит на вопрос и подберёт варианты.', b:'Отправить вопрос'},
  prices:{t:'Узнать цены', p:'Менеджер пришлёт цены этих квартир и условия оплаты.', b:'Узнать цены'},
  price:{t:'Узнать цену', p:'Менеджер пришлёт цену и условия оплаты.', b:'Узнать цену'},
  show:{t:'Записаться на показ', p:'Покажем комплекс на месте или по видеосвязи.', b:'Записаться на показ'},
  manager:{t:'Оставить заявку', p:'Менеджер ответит на вопрос и подберёт варианты.', b:'Отправить заявку'}
};
const CITY_CTX = 'Шоҳ Палас Сити';
const roomsN = r => r+'\u00a0'+plural(r,'комната','комнаты','комнат');
const flatCtx = x => `${x.ph?`Пентхаус №${x.num}, ${roomsN(x.rooms)}`:`${x.rooms}-комнатная квартира №${x.num}`}, ${area(x.area)}, блок ${blkQ(x.block)} ${x.floor} этаж`;
// номер: для Таджикистана ровно 9 цифр после +992, для других стран от 10 до 15 вместе с кодом
function phoneErr(v){
  const s=v.trim(), d=s.replace(/\D/g,'');
  if(!s.startsWith('+')) return d.length===9||(d.length===12&&d.startsWith('992')) ? '' : 'Начните с кода страны, например +992';
  if(d.startsWith('992')) return d.length===12 ? '' : 'После +992 нужно 9 цифр';
  return d.length>=10&&d.length<=15 ? '' : 'Номер неполный: проверьте цифры';
}
const leadAt = (kind,ctx,id) => `data-lead="${esc(ctx)}" data-lead-kind="${kind}"${id?` data-lead-pl="${id}"`:''}`; // id: квартира, её план показываем в окне заявки
// кнопка в шапке и внизу: у проданной квартиры предлагает другую
const flatLead = x => !x ? leadAt('price',CITY_CTX) : x.st==='sold' ? leadAt('manager','Подбор вместо проданной: '+flatCtx(x),x.id) : leadAt('price',flatCtx(x),x.id);
const flatLeadT = x => x&&x.st==='sold' ? t('other') : t('price');
const flatWa = x => x.st==='sold' ? `Здравствуйте! Подберите похожую квартиру: ${roomsN(x.rooms)}, ${area(x.area)}, Шоҳ Палас Сити` : 'Здравствуйте! Интересует '+flatCtx(x).replace(/^[КП]/,c=>c.toLowerCase())+', Шоҳ Палас Сити';
function leadForm(o){ // o: id, btn, wish
  const i=o.id, via=['Звонок','WhatsApp','Telegram'], wish=[['1-комнатную','1-комнатная квартира'],['2-комнатную','2-комнатная квартира'],['3-комнатную','3-комнатная квартира'],['4–5-комнатную','4–5-комнатная квартира'],['Пентхаус','пентхаус'],['Пока выбираю','пока выбираю']];
  return `<form data-lead-submit novalidate>
    ${o.wish?`<div class="fld"><span id="${i}-wl">Что ищете</span><div class="seg seg-w" role="radiogroup" aria-labelledby="${i}-wl">${wish.map((w,k)=>`<input type="radio" name="wish" id="${i}-w${k}" value="${w[1]}"${k===5?' checked':''}><label for="${i}-w${k}">${w[0]}</label>`).join('')}</div></div>`:''}
    <div class="${o.wish?'fld-2':''}"><label class="fld"><span>Как вас зовут</span><input name="fio" autocomplete="name" aria-describedby="${i}-e1"><span class="err" id="${i}-e1" role="alert">Напишите имя</span></label>
    <label class="fld"><span>Телефон с кодом страны</span><input name="phone" type="tel" inputmode="tel" value="+992 " autocomplete="tel" aria-describedby="${i}-e2"><span class="err" id="${i}-e2" role="alert">Проверьте номер</span></label></div>
    <div class="fld"><span id="${i}-vl">Как удобнее ответить</span><div class="seg" role="radiogroup" aria-labelledby="${i}-vl">${via.map((v,k)=>`<input type="radio" name="via" id="${i}-v${k}" value="${v}"${k===0?' checked':''}><label for="${i}-v${k}">${v}</label>`).join('')}</div></div>
    <button class="btn btn-gold wide" data-lead-btn>${o.btn}</button>
    <p class="small mut form-n">Нажимая кнопку, вы соглашаетесь, что менеджер свяжется с&nbsp;вами по&nbsp;этому номеру.</p>
  </form>`;
}
const leadOk = () => `<div data-lead-ok hidden tabindex="-1"><div class="ok-ic" aria-hidden="true"><svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.2"><circle cx="32" cy="32" r="30.5"/><path d="m21 33 8 8 15-17"/></svg></div><h3>Заявка отправлена</h3><p class="mut" data-lead-sum></p><p class="mut">Менеджер ответит в рабочее время, каждый день с 10:00 до 21:00. Если хотите быстрее, напишите сами:</p>
  <div class="send"><a class="btn btn-main" data-wa href="${WA}">${ico.wa}WhatsApp</a><a class="btn btn-sub" href="${TG}">${ico.tg}Telegram</a></div>
  <p class="small mut form-n">Это прототип: заявка никуда не уходит. На сайте она попадёт в AmarCRM отдела продаж.</p></div>`;

/* ---------- шапка, подвал, нижняя панель ---------- */
const LANGS = {ru:['RU','Русский'], tg:['ТҶ','Тоҷикӣ'], en:['EN','English']};
const icoS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><circle cx="11" cy="11" r="6.6"/><path d="m16 16 4.6 4.6"/></svg>';
const icoC = '<svg class="chev" viewBox="0 0 12 8" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="m1.5 1.7 4.5 4.4 4.5-4.4"/></svg>';
const icoB = '<svg viewBox="0 0 28 12" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><path d="M28 6H2M7 1 2 6l5 5"/></svg>';
const icoP = '<svg class="arr" viewBox="0 0 28 12" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><path d="M16 6h12M22 0v12"/></svg>'; // «открыть фото»
const icoA = '<svg class="arr" viewBox="0 0 28 12" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><path d="M0 6h26M21 1l5 5-5 5"/></svg>';
const langMenu = id => `<div class="lng" data-lng><button class="lng-b" aria-haspopup="true" aria-expanded="false" aria-controls="${id}" data-lng-open><span class="vh">Язык: </span>${LANGS[lang][0]}${icoC}</button>
    <div class="lng-m" id="${id}">${Object.keys(LANGS).map(l=>`<button data-lang="${l}" aria-pressed="${l===lang}">${LANGS[l][1]}</button>`).join('')}</div></div>`;
function header(route){
  const n=t('nav'), links=[['#about',n[3]],['#projects',n[0]],['#city',n[1]],['#flats',n[2]]];
  const inFlats=/^(flats|flat-|floor-|block-|fav)/.test(route);
  const cur = r => (route===r.slice(1) || (r==='#flats' && inFlats))?' aria-current="page"':'';
  const x=route.startsWith('flat-')&&byId(route.slice(5));
  const cta = route==='fav' ? favShow() : inFlats ? topCta(x) : `<button class="btn btn-line top-cta" ${leadAt('manager',CITY_CTX)}>${t('req')}</button>`;
  const L = lang==='ru'?'':` lang="${lang}"`;
  return `<header class="top${OVER.includes(route)?' over':''}" data-top><div class="top-in">
    <a class="logo" href="#home" aria-label="Шоҳ Палас, на главную"><img class="lg-l" src="img/logo-light.webp" width="470" height="178" alt="Шоҳ Палас, ширкати сохтмонӣ"><img class="lg-d" src="img/logo-dark.webp" width="470" height="178" alt=""></a>
    <i class="v-line" aria-hidden="true"></i>
    <nav class="nav" aria-label="Разделы"${L}>${links.map(l=>`<a href="${l[0]}"${cur(l[0])}><span>${esc(l[1])}</span></a>`).join('')}</nav>
    <div class="tools"${L}>
      <button class="tool t-sx" data-sx-open aria-label="${esc(t('find'))}" title="${esc(t('find'))}">${icoS}<span>${t('find')}</span></button>
      <a class="tool t-fav${favs.length?' has':''}" href="#fav" data-favtool title="${esc(t('fav'))}" aria-label="${favs.length?`Избранное: ${flatsN(favs.length)}`:'Избранное, пока пусто'}"${favs.length||inFlats?'':' hidden'}>${ico.heart}<span>${t('fav')}</span><i data-favn>${favs.length||''}</i></a>
      ${cta}
      <a class="tool t-tel" href="tel:+${PHONE_RAW}" aria-label="${esc(t('call'))}: ${PHONE}" title="${PHONE}">${ico.phone}<span>${t('call')}</span></a>
      <a class="tool t-wa" href="${WA}${x?'?text='+encodeURIComponent(flatWa(x)):''}" aria-label="WhatsApp" title="WhatsApp">${ico.wa}<span>WhatsApp</span></a>
      <button class="tool burger" aria-label="Меню" aria-expanded="false" data-burger><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path class="b1" d="M3 8.5h18"/><path class="b2" d="M3 15.5h18"/></svg></button>
    </div></div>
    <div class="drawer" data-drawer><div class="dr-n"${L}>${[...links,['#contacts',n[4]]].map((l,i)=>`<a href="${l[0]}" style="--i:${i}"${cur(l[0])}>${esc(l[1])}</a>`).join('')}</div>
      <div class="dr-b"><a class="dr-t" href="tel:+${PHONE_RAW}">${PHONE}</a><span>Каждый день, 10:00–21:00</span><span>Душанбе, район Сино, ул. А. Каххорова, 23</span><div class="dr-l"><a href="${WA}">WhatsApp</a><a href="${TG}">Telegram</a><a href="${IG}">Instagram</a></div></div></div>
  </header>`;
}
function footer(){
  return `<footer class="foot" data-tone="dark"><div class="wrap">
    <div class="ft-a" data-r="up"><a href="#home" aria-label="Шоҳ Палас, на главную"><img src="img/logo-light.webp" width="470" height="178" alt="Шоҳ Палас, ширкати сохтмонӣ"></a></div>
    <div class="ft-c">
      <div><h4>Компания</h4><a href="#about">О компании</a><a href="#projects">Проекты</a><a href="#contacts">Контакты</a></div>
      <div><h4>Шоҳ Палас Сити</h4><a href="#city">О комплексе</a><a href="#genplan">Генплан</a><a href="#plans">Планировки</a><a href="#site">Стройка</a></div>
      <div><h4>Покупателям</h4><a href="#flats">Выбор квартиры</a><a href="#fav">Избранное</a></div>
      <div><h4>Офис продаж</h4><p>Душанбе, район Сино, ул. А. Каххорова, 23</p><p>Каждый день, <span class="nw">10:00–21:00</span></p><a class="ft-tel" href="tel:+${PHONE_RAW}">${ico.phone}<span>${PHONE}</span></a><div class="ft-m"><a href="${WA}" aria-label="WhatsApp" title="WhatsApp">${ico.wa}</a><a href="${TG}" aria-label="Telegram" title="Telegram">${ico.tg}</a><a href="${IG}" aria-label="Instagram" title="Instagram">${ico.ig}</a></div></div>
    </div>
    <div class="legal"><span>© 2026 Шоҳ Палас. Изображения Шоҳ Палас Сити и часть изображений построенных комплексов — визуализация.</span><a href="#notes">Заметки для разработки</a></div>
  </div></footer>`;
}
// в шапке на страницах квартир второе действие, «Записаться на показ»: «Узнать цену» стоит на самой странице
const topCta = x => !x||x.st!=='sold' ? `<button class="btn btn-line top-cta" ${x?leadAt('show',flatCtx(x),x.id):leadAt('show',CITY_CTX)}>${t('show')}</button>` : `<button class="btn btn-line top-cta" ${flatLead(x)}>${flatLeadT(x)}</button>`;
// нижняя панель телефона: пока «Узнать цену» видна на странице, вместо неё «Записаться на показ»
function mbar(route,ctx){
  const x=route.startsWith('flat-')&&byId(route.slice(5)), live=x&&x.st!=='sold', fv=route==='fav'?favLive().length:0, two=live||fv>0;
  const sub=live?`<small>${area(x.area)}, блок&nbsp;${blkQ(x.block)} ${x.floor}&nbsp;этаж</small>`:fv?`<small>${flatsN(fv)} в&nbsp;избранном</small>`:'';
  const price=x?flatLead(x):leadAt(fv>1?'prices':'price',ctx||CITY_CTX), show=live?leadAt('show',flatCtx(x),x.id):fv?leadAt('show',ctx):'';
  return `<div class="mbar${two?' two':''}"><button class="btn btn-gold pick" ${price}><span>${fv>1?'Узнать цены':flatLeadT(x)}${sub}</span></button>${two?`<button class="btn pick2" ${show}><span>${t('show')}${sub}</span></button>`:''}<a class="btn btn-ic" href="tel:+${PHONE_RAW}" aria-label="${esc(t('call'))}: ${PHONE}">${ico.phone}</a><a class="btn btn-ic" href="${WA}${x?'?text='+encodeURIComponent(flatWa(x)):''}" aria-label="WhatsApp">${ico.wa}</a><button class="btn btn-ic" data-ai-open aria-label="${esc(t('ask'))}">${ico.chat}</button></div>`;
}
/* поиск: слова посетителя превращаются в фильтр квартир, раздел или вопрос ассистенту */
function searchPanel(){
  return `<div class="sx" data-sx role="dialog" aria-modal="true" aria-label="Поиск по сайту"><div class="sx-in">
    <form class="sx-f" data-sx-form>${icoS}<input name="s" placeholder="3 комнаты, выше 10 этажа" aria-label="Что найти" autocomplete="off" spellcheck="false"><button type="button" class="x" data-sx-close aria-label="Закрыть поиск">${icoX}</button></form>
    <div class="sx-r" data-sx-r aria-live="polite"></div></div></div>`;
}

/* ---------- приёмы ---------- */
// снимок в нескольких размерах: браузер берёт файл под ширину места и плотность экрана. Пока он не пришёл, на его месте размытая копия шириной 12 px
const LQ={"p-shoh":"UklGRl4AAABXRUJQVlA4IFIAAACwAQCdASoLAAwAA4BaJbACdADYnJAAAP7oZQSAfKZYTTn7UWO5ry8qpSc3BLalC8SLL2qmxlyv3JKwjMwmtKTas9to/meorWEWMRJCyU5ewAAA","p-plaza":"UklGRlIAAABXRUJQVlA4IEYAAACwAQCdASoLAAwAA4BaJbACdAEOlI2wAN5ihQVVgX2zTIVA4DwIfs0XNITpB8RAfFVCiXwGR4O6lmad9H5i6yEkLHfngAAA","p-grand-front":"UklGRkAAAABXRUJQVlA4IDQAAADwAQCdASoLAAwAA4BaJYwAAluiTOwy3AAA/OGOh39smY9mGY0+7fqf4h9/icNmA61MIAAA","p-grand":"UklGRlQAAABXRUJQVlA4IEgAAADwAQCdASoLAAwAA4BaJaACdAD6IFaQVZgA9r0hbZssWat/37eouw+gZ5MM493CpGtX2ZqyFg4KZzrv2ATUOLePRkmic7FkeAA=","p-avenue":"UklGRkwAAABXRUJQVlA4IEAAAAAQAgCdASoLAAwAA4BaJZQCdAELM8K+cfoAAP7JRQQrGN7urNjV34MxaWmxe1rfolUKwabpcIKa/o6csHZggAAA","x-plaza-day":"UklGRlAAAABXRUJQVlA4IEQAAADwAQCdASoMAAcAA4BaJZgCdAD7ijZhDfAA/u/fwMIAKDVjdfX2EMRnslHFEd0RsDIpgdBy4eTW++px3UotxUTiUgAAAA==","x-plaza-1":"UklGRkwAAABXRUJQVlA4IEAAAADQAQCdASoMAAUAA4BaJaACdADc9uh6gADOKccy23U154oi3TG2op2FWHLzuMLy8VpZnXgTMv7oyuk0NRNYAAAA","x-plaza-2":"UklGRkYAAABXRUJQVlA4IDoAAADwAQCdASoMAAcAA4BaJYwCdAECpScZeNwA/BHZ6p74AZNfbiRI6jVDwmYA2DubyGsxuhWlcn9IAAAA","x-grand":"UklGRj4AAABXRUJQVlA4IDIAAADwAQCdASoMAAcAA4BaJZQC7ADcJriTiMAA/e2DE1b2uYuuAqA+HZOWxBP9hbcW7OQAAA==","x-grand-1":"UklGRjoAAABXRUJQVlA4IC4AAABwAQCdASoMAAUAA4BaJZwAAWQhMAD9uDf1EJQan3qjSOKl4BlT9RECaGAUsAAA","x-grand-2":"UklGRk4AAABXRUJQVlA4IEIAAADwAQCdASoMAAcAA4BaJQBOgCBvREFVQQAA9nS4k4SQMq0LPbkjajreW8VNPxtq/4sok6CM4oQDtLBlf2+C8degfAA=","x-grand-3":"UklGRk4AAABXRUJQVlA4IEIAAADwAQCdASoIAAwAA4BaJZgCdAD5idgOcOYA/QE3deXDCSnIK5uEI8n2NK1cQKrLzPxl6bx0A8WoT+FRBHAbQc4AAAA=","x-avenue":"UklGRjwAAABXRUJQVlA4IDAAAADQAQCdASoMAAcAA4BaJZQCdAD5deBGAAD3ResNpIr7Pi6l0mtlOwrlxfCopXtEAAA=","x-avenue-1":"UklGRj4AAABXRUJQVlA4IDIAAADQAQCdASoMAAUAA4BaJYwCdAEDbgEsAAD+4+oquTx6jU6ua/j9zJ2mtw31Vr58AgAAAA==","x-avenue-2":"UklGRjQAAABXRUJQVlA4ICgAAACwAQCdASoMAAcAA4BaJQBOgBu1gIpAAMwQUs0oJ2OvK7OlFFHVtuAA","x-avenue-3":"UklGRkQAAABXRUJQVlA4IDgAAACwAQCdASoIAAwAA4BaJQBOgCPtUGAAAP4XeGQ81HKUMVs1dgWbPrxp83xLXZfX+y65x6+twxGAAA==","r-day":"UklGRjoAAABXRUJQVlA4IC4AAADQAQCdASoMAAgAA4BaJQBOgButvMAdAAD8gA4XxtZrrdhFSyaIGunU5wIWnXAA","h-house":"UklGRkYAAABXRUJQVlA4IDoAAACwAQCdASoMAAkAA4BaJQBOgBuigULAAP6tQlJzPJqjjWI9IsEtlZK5tEJYF4YWOuiu3GbiE5A0QAAA","h-yard":"UklGRlQAAABXRUJQVlA4IEgAAADwAQCdASoMAAkAA4BaJQBOgCKxlomIWTAA/odttJjEQFiY3giBtWtvlPZRxGBmeXahTU72wkQM2gXO4HLqkQlCLvNyAuOBYAA=","h-parking":"UklGRlwAAABXRUJQVlA4IFAAAADwAQCdASoMAAkAA4BaJYgCdADcm9Y5nyAA/n6itmcp/q2afLmaqtlExcROHewOJkW39D7aNYh8T54sYa1mSGX9R0eL5k9rjCaSdDZQJ5oAAA==","h-lobby":"UklGRlQAAABXRUJQVlA4IEgAAADwAQCdASoMAAkAA4BaJagCdADdJBHhp+AA4Y3l58riNO+sdUnvTw7nMr+uBRGeLEpc4ZSAZif7iKuRq1HXqltyZOxwWx9dgAA=","h-gym":"UklGRlIAAABXRUJQVlA4IEYAAAAQAgCdASoMAAkAA4BaJQBOgMVf33PHyMpQAPjF7t8yNF2BNG1CPcMzc/k1wTeczgj16asmb+vpSQfYXPE93uUCdk/jMAAA","hw-arch":"UklGRkoAAABXRUJQVlA4ID4AAAAwAgCdASoKAAwAA4BaJQBOkERiuVt3AAYwAAD+4KJp/2REo5h7qSRnrvmIgd8YaM1kjQM2QVsp+0CmGBaAAA==","hw-yard":"UklGRkgAAABXRUJQVlA4IDwAAADQAQCdASoKAAwAA4BaJQAAS6MA7uQwAAD9m4NlaEsKhy3WNwadXGAW0NMp/BKlSV8BLHkYj/9FuFDgAAA=","hw-street":"UklGRk4AAABXRUJQVlA4IEIAAADwAQCdASoKAAwAA4BaJYgAAv+4H7EPpQAAzj6N3Q0aL8ndmlBkoGZDV8GmT/YtOUyEv16bNghUKPz76ZPxdwRlsAA=","h-mall":"UklGRkYAAABXRUJQVlA4IDoAAADQAQCdASoMAAkAA4BaJQBOgCDZaSt0AAD3eOuNH8ji8TW2glGIWo5gRNrybIgy8o/QZA9rsMIaVwAA","r-city":"UklGRj4AAABXRUJQVlA4IDIAAADQAQCdASoMAAgAA4BaJYwCdADcEUYDAADyc7b/67JujdTl5mPl7ygGLw514JtyybfgAA==","yd-1":"UklGRlAAAABXRUJQVlA4IEQAAADQAQCdASoMAAgAA4BaJQBOgCBUKJt+gAD+g7koNWbY1U0jxEpA9OGljNxLya3o7mfTCaFS8o65Xzn4r5IiMM/e8AAAAA=="};
const lqs = (n,pos) => { const st=(LQ[n]?`background-image:url(data:image/webp;base64,${LQ[n]})`:'')+(pos?`;object-position:${pos};background-position:${pos}`:''); return st?` class="lq" style="${st}"`:''; };
const shot = (n,set,sizes,alt,o={}) => `<img src="img/${n}.webp" srcset="${set.map(([t,w])=>`img/${n}${t}.webp ${w}w`).join(', ')}" sizes="${sizes}"${o.wh?` width="${o.wh[0]}" height="${o.wh[1]}"`:''} loading="lazy" decoding="async" alt="${alt||''}"${lqs(n,o.pos)}>`;
const pic = (src,alt,cls,attr) => `<figure class="pic ${cls||''}" data-r="pic"><span><img src="img/${src}.webp" loading="lazy" alt="${alt}" ${attr||''}></span></figure>`;
// выпадающий список: свой, чтобы выглядел как часть полосы подбора
const dd = (id,label,opts,cur) => { const o=opts.find(o=>o[0]===cur)||opts[0];
  return `<div class="dd" data-dd="${id}"><button type="button" class="dd-b" aria-haspopup="listbox" aria-expanded="false" id="ddb-${id}" aria-controls="ddl-${id}"><span class="dd-l">${label}</span><span class="dd-v" data-dd-v>${o[1]}</span>${icoC}</button>
    <ul class="dd-m" role="listbox" id="ddl-${id}" aria-labelledby="ddb-${id}">${opts.map(p=>`<li role="option" tabindex="-1" data-v="${p[0]}" aria-selected="${p[0]===o[0]}">${p[1]}</li>`).join('')}</ul></div>`; };
const FIND = [
  ['rooms','Комнаты',[['','Любые'],['1','1 комната'],['2','2 комнаты'],['3','3 комнаты'],['4','4 комнаты'],['5','5 комнат'],['ph','Пентхаус']]],
  ['floor','Этаж',[['','Любой'],['2-9','2–9'],['10-16','10–16'],['17-24','17–24']]]
];
const Q = {rooms:'',floor:''};
const flatsW = n => `${n} ${plural(n,'квартиру','квартиры','квартир')}`;
/* полноэкранные сцены: следующая накрывает предыдущую */
const scene = o => `<article class="scene${o.w?' sc-w':''}${o.k?' '+o.k:''}" data-tone="dark" data-p="cover"><div class="sc-bg">${o.im||`<img src="img/${o.img}.webp" loading="lazy" alt="${o.alt}"${o.pos?` style="--pos:${o.pos}"`:''}>`}</div>
    ${o.href?`<a class="sc-go" href="${o.href}" tabindex="-1" aria-hidden="true"></a>`:''}<div class="sc-in" data-r="seq"><h2>${o.h}</h2><p class="sc-p">${o.p}</p>${o.f?`<p class="sc-f">${o.f.map(x=>`<span>${x}</span>`).join('')}</p>`:''}<div class="cta">${o.a}</div>${o.x||''}</div></article>`;
const go = (href,txt,attr) => `<a class="link" href="${href}" ${attr||''}>${txt}${icoA}</a>`;

/* ---------- блоки, общие для главной и Сити ---------- */
// ассистент: одна строка, без отдельной секции
function askLine(){
  const q=['Двушка не ниже 5 этажа','3 комнаты для семьи с детьми','Живу в Москве, как купить?'];
  return `<div class="ask" data-r="up"><h3>Или опишите квартиру словами</h3>
    <div><form class="ask-f" data-ask-form><input name="q" placeholder="3 комнаты, выше 10 этажа" aria-label="Вопрос ассистенту" autocomplete="off"><button aria-label="Спросить ассистента">${icoA}</button></form>
    <div class="ask-s">${q.map(x=>`<button data-ask="${esc(x)}">${esc(x)}</button>`).join('')}</div></div></div>`;
}
function requestBlock(){
  return `<section class="req" id="request" data-tone="dark"><div class="req-bg" data-p="par"><picture><source media="(max-width:820px)" srcset="img/s-aerial-s.webp"><img src="img/s-aerial-m.webp" loading="lazy" decoding="async" alt=""></picture></div><div class="wrap">
    <div class="req-t"><h2 data-w>Узнайте цену и&nbsp;условия</h2><p data-r="up">Оставьте, пожалуйста, номер телефона. Менеджер свяжется с&nbsp;вами, пришлёт планировки с&nbsp;ценами и&nbsp;ответит на&nbsp;все вопросы. Мы на&nbsp;связи каждый день с&nbsp;10:00 до&nbsp;21:00.</p><p class="req-m" data-r="up"><span>Или напишите сами:</span><a href="${WA}">WhatsApp</a><a href="${TG}">Telegram</a><a href="${IG}">Instagram</a></p></div>
    <div class="req-c on-dark" data-lead-box data-ctx="Форма на странице" data-r="up"><div data-lead-form>${leadForm({id:'rq',btn:'Узнать цену',wish:true})}</div>${leadOk()}</div>
  </div></section>`;
}
const DONE=[ // фото, названия и адреса из Figma застройщика; последнее поле: факты с сайтов комплексов
  ['p-shoh','Shoh Palace','ул. Шириншох Шотемур, 34','',''],
  ['p-plaza','Shoh Palace Plaza','ул. Бухоро, 35','https://plaza.shohpalace.tj/','Рядом с&nbsp;зелёной зоной города. Закрытый двор, детская площадка, паркинг, потолки 3&nbsp;м.'],
  ['p-grand','Grand Shoh Palace','ул. Бухоро, 45','https://grand.shohpalace.tj/','Напротив Национального банка. 5&nbsp;блоков по&nbsp;20&nbsp;и&nbsp;22&nbsp;этажа, подземный паркинг в&nbsp;2&nbsp;уровня.'],
  ['p-avenue','Shoh Palace Avenue','ул. Шириншох Шотемур, 32','https://avenue.shohpalace.tj/','Квартиры от&nbsp;40 до&nbsp;154&nbsp;м². Во&nbsp;дворе детская и&nbsp;спортивная площадки.']
];
// главная: комплексы блоками «мозаика из четырёх снимков и текст сбоку», стороны чередуются. Первым тот, что продаётся сейчас. Первый, Shoh Palace, стоит в «Проектах».
// p: снимки по местам сетки: a сверху широкий, b сверху, c снизу узкий, d снизу самый крупный, на нём комплекс целиком (у Plaza фото башни снизу, выбор заказчика 25.12).
// снимок: [файл, ширина и высота, ширина малого файла, описание, где держать кадр]; вместо него может стоять ролик {src, alt}
const CX=[
  {city:1, e:'Строим сейчас', s:'10&nbsp;блоков по&nbsp;22–24&nbsp;этажа окружают двор с&nbsp;парком в&nbsp;1&nbsp;га. Квартиры от&nbsp;62&nbsp;м² до&nbsp;215&nbsp;м², на&nbsp;верхних этажах пентхаусы с&nbsp;террасами.',
   p:{a:['x-city-1',1200,524,700,'Шоҳ Палас Сити с воздуха на фоне гор, визуализация'],b:['x-city-2',880,533,560,'Угловой вход с улицы и гостевые парковочные места, визуализация'],c:['x-city-3',640,964,440,'Террасы пентхаусов, визуализация'],d:['x-city',1480,855,820,'Шоҳ Палас Сити целиком: дома вдоль улицы на закате, визуализация']}},
  {k:1, s:'Рядом с&nbsp;зелёной зоной города. Потолки 3&nbsp;метра, закрытый двор с&nbsp;детской и&nbsp;спортивной площадками, паркинг и&nbsp;видеонаблюдение.',
   p:{a:['x-plaza-1',1200,524,700,'Shoh Palace Plaza вечером: золотая подсветка фасада и фонари вдоль улицы, фото'],b:['x-plaza-2',880,533,560,'Подъезд №2 Shoh Palace Plaza: стена из камня, чёрная дверь, туи и фонарь, фото'],c:{src:'plaza-night',alt:'Shoh Palace Plaza вечером: фасад с подсветкой'},d:['x-plaza-day',1480,855,820,'Shoh Palace Plaza днём, вид снизу: светлый каменный фасад и скруглённая башня из синего стекла']}},
  {k:2, s:'Напротив Национального банка. 5&nbsp;блоков по&nbsp;20 и&nbsp;22&nbsp;этажа, двор с&nbsp;детской площадкой и&nbsp;подземный паркинг в&nbsp;2&nbsp;уровня.',
   p:{a:['x-grand-1',1200,524,700,'Двор Grand Shoh Palace сверху: беседки, дорожки и газоны, визуализация'],b:['x-grand-2',880,533,560,'Качели под навесом во дворе Grand Shoh Palace, визуализация'],c:['x-grand-3',640,964,440,'Grand Shoh Palace целиком, вид с угла улицы, визуализация'],d:['x-grand',1480,855,820,'Главный вход Grand Shoh Palace: колонны, скульптура и машины у входа, визуализация']}},
  {k:3, s:'Угловой дом на&nbsp;улице Шириншох Шотемур. Квартиры от&nbsp;40 до&nbsp;154&nbsp;м², во&nbsp;дворе деревья, беседки, детская и&nbsp;спортивная площадки.',
   p:{a:['x-avenue-1',1200,523,700,'Первые этажи Shoh Palace Avenue вечером: витрины и колонны, визуализация'],b:['x-avenue-2',880,533,560,'Верхние этажи Shoh Palace Avenue вечером, подсветка карнизов, визуализация'],c:['x-avenue-3',640,964,440,'Shoh Palace Avenue целиком с высоты, угол двух улиц, визуализация'],d:['x-avenue',1480,855,820,'Верх Shoh Palace Avenue днём: арочные окна и карнизы, визуализация']}}
];
const CXW={a:['57vw','40vw','36vw'],b:['57vw','30vw','26vw'],c:['38vw','28vw','18vw'],d:['100vw','70vw','45vw']}; // ширина места в сетке: телефон, планшет, компьютер
const cxPic = (g,x,o) => { if(x.src) return `<div class="cx-${g}">${clip(x)}</div>`;
  const [n,w,h,s,alt,pos]=x, z=CXW[g], u=o.city?'#city':DONE[o.k][3];
  return `<a class="cx-i cx-${g}" href="${u}"${o.city?'':' target="_blank" rel="noopener"'} tabindex="-1">${shot(n,[['-s',s],['',w]],`(max-width:600px) ${z[0]}, (max-width:900px) ${z[1]}, ${z[2]}`,alt,{wh:[w,h],pos})}</a>`; };
const cxItem = (o,i) => { const d=DONE[o.k];
  return `<article class="cx${i%2?' rev':''}" id="cx-${i}"><div class="cx-t" data-r="seq"><p class="cx-e">${o.city?o.e:'Построен, '+d[2]}</p>
      <h3>${o.city?'Shoh&nbsp;Palace City':d[1]}</h3><p class="cx-s">${o.s}</p>
      <div class="cx-go">${o.city?`<a class="btn btn-gold" href="#flats" data-all-flats>${t('pick')}</a>${go('#city','О&nbsp;комплексе')}`:`<a class="link" href="${d[3]}" target="_blank" rel="noopener">Сайт комплекса${icoA}<span class="vh">, ${d[1]}</span></a>`}</div></div>
    <div class="cx-p" data-r="cx">${'dabc'.split('').map(g=>cxPic(g,o.p[g],o)).join('')}</div></article>`; };
// ряд из четырёх комплексов перед подробными блоками: нажатие прокручивает к своему блоку
const CXD = CX.filter(o=>!o.city); // в «Реализованных объектах» только построенные, Сити ещё строится
const C4L = [{k:0,first:1},...CXD]; // в ряду первым Shoh Palace: подробного блока у него нет, нажатие ведёт в «Проекты»
const c4 = () => `<ul class="c4" data-r="cx">${C4L.map((o,j)=>{ const i=j-1, d=DONE[o.k], f=o.city?'p-city':o.k===2?'p-grand-front':d[0], n=o.city?'Shoh&nbsp;Palace City':d[1];
  if(o.first) return `<li style="--n:${j}"><a class="c4-i" href="#projects" style="text-decoration:none"><span class="c4-p">${shot(f,[['-s',460],['',760]],'(max-width:900px) 46vw, 24vw','',{wh:[760,858]})}</span><span class="c4-t"><b>${n}</b></span><i>Построен, ${d[2].replace(/, (?=\d)/,',&nbsp;').replace('ул. ','ул.&nbsp;')}</i></a></li>`;
  return `<li style="--n:${j}"><button class="c4-i" data-scroll="cx-${i}"><span class="c4-p">${shot(f,[['-s',460],['',760]],'(max-width:900px) 46vw, 24vw','',{wh:[760,858]})}</span><span class="c4-t"><b>${n}</b>${icoD}</span><i>${o.city?'Строим, квартиры в&nbsp;продаже':'Построен, '+d[2].replace(/, (?=\d)/,',&nbsp;').replace('ул. ','ул.&nbsp;')}</i></button></li>`; }).join('')}</ul>`;
const cxBlock = () => `<section class="sec dark cxs" id="done" data-tone="dark"><div class="wrap">
    <div class="hb-h"><h2 data-w>Наши реализованные объекты</h2><div class="hb-a">${go('#projects','Все проекты')}</div></div>
    ${c4()}
  </div></section>`;
// подробно о построенных комплексах: на главной после Шоҳ Палас Сити, сюда ведут нажатия в ряду
const cxMore = () => `<section class="sec dark cxs cxs-m" data-tone="dark"><div class="wrap">
    <h2 class="vh">Подробнее о построенных комплексах</h2>
    ${CXD.map(cxItem).join('')}
    <p class="small mut cx-n">Shoh&nbsp;Palace Plaza: фото и&nbsp;видео с&nbsp;места, общий вид дома показывает визуализация. Grand Shoh&nbsp;Palace и&nbsp;Shoh&nbsp;Palace Avenue: визуализации застройщика.</p>
  </div></section>`;
// комнаты: снимки из альбомов дизайн-проектов, справа фото той строки, на которую навели
const ROOMS=[['Общая комната','88a','18–38'],['Кухня-столовая','74b','11–27'],['Спальня','88b','14–34'],['Детская','121','13–27'],['Холл','74a','9–36'],['Санузел','120','1,5–5,4']]; // метры: наименьшая и наибольшая комната на чертежах
function roomsBlock(){
  const R=ROOMS.map(([n,k,a])=>{ const L=LK(k); return {n,L,i:L.gal.findIndex(g=>g===n||g===n+' 2'),a:a+'&nbsp;м²'}; });
  return `<section class="sec dark built rooms" id="interiors" data-tone="dark"><div class="wrap" data-built>
    <div class="bl-t"><h2 data-w>Дизайн квартир</h2><p class="mut" data-r="up">Интерьеры для Шоҳ&nbsp;Палас&nbsp;Сити.</p>
      <ul class="bl-l">${R.map((r,i)=>`<li data-bl="${i}"${i?'':' class="on"'} data-r="up" style="--i:${i}">${roomBtn(r.L,r.i,'rm-b',`<span class="bl-ph"><img src="img/int-${r.L.k}-${r.i+1}.webp" loading="lazy" alt=""></span><b>${r.n}</b><i>${r.a}</i>${icoP}`)}</li>`).join('')}</ul><div class="bl-a">${go('#flats','Выбрать квартиру','data-all-flats')}</div></div>
    <div class="bl-v" aria-hidden="true">${R.map((r,i)=>`<img src="img/int-${r.L.k}-${r.i+1}.webp" loading="lazy" alt=""${i?'':' class="on"'}>`).join('')}</div>
  </div></section>`;
}

/* ---------- главная: компания, как строит, проекты, офис, заявка ---------- */
// числа о компании: Figma и буклет застройщика
const NUMS=[['10+','лет работы'],['4','комплекса построено'],['10','блоков в&nbsp;новом комплексе'],['1000+','квартир в&nbsp;Шоҳ&nbsp;Палас&nbsp;Сити']];
function vHome(){
  return `<section class="hero" data-tone="dark">
    <div class="hero-media hero-v"><picture><source media="${HERO_TALL}" srcset="media/hero-open-m.webp"><img src="media/hero-open.webp" fetchpriority="high" alt="Shoh Palace Plaza в Душанбе: фасад с колоннами и синим стеклом"></picture><video data-hero-video muted loop playsinline preload="none" aria-hidden="true" tabindex="-1"></video></div>
    <div class="hero-in"><h1 data-w>Строим в&nbsp;Душанбе больше 10&nbsp;лет</h1>
      <div class="hero-s"><p>Строительная компания «Шоҳ&nbsp;Палас». Сейчас в&nbsp;продаже квартиры в&nbsp;новом комплексе «Шоҳ&nbsp;Палас&nbsp;Сити».</p>
        <div class="hero-ctl"><button class="vbtn" data-vplay aria-label="Остановить видео">${ico.pause}</button><button class="vbtn" data-vsound aria-label="Включить звук">${ico.mute}</button><span>На видео Shoh&nbsp;Palace&nbsp;Plaza</span></div></div></div>
    <div class="find" data-find role="group" aria-label="Подбор квартиры в Шоҳ Палас Сити">${FIND.map(f=>dd(f[0],f[1],f[2],Q[f[0]])).join('')}<a class="btn btn-gold" href="#flats" data-qp-go>Показать квартиры</a></div>
  </section>

  <section class="intro" id="company" data-tone="dark"><div class="say">
    <img class="say-lg" data-r="up" src="img/logo-light.webp" width="470" height="178" alt="Шоҳ Палас, ширкати сохтмонӣ">
    <h2 data-w>Лидеры коммерческой и&nbsp;жилой недвижимости в&nbsp;Душанбе</h2>
    <p class="say-p" data-r="up">4&nbsp;комплекса <span class="nw">премиум-класса</span> построены в&nbsp;центре города. Сейчас строим 5-й: Шоҳ&nbsp;Палас&nbsp;Сити.</p>
    <dl class="nums" data-r="up">${NUMS.map(x=>`<div><dd data-n>${x[0]}</dd><dt>${x[1]}</dt></div>`).join('')}</dl>
    <div class="say-a" data-r="up"><a class="btn btn-line" href="#flats" data-all-flats>${t('pick')}</a><button class="link" data-scroll="done">Наши реализованные объекты${icoD}</button></div>
  </div></section>

  ${cxBlock()}
  ${cityScene(true)}
  ${plansBlock()}
  ${cxMore()}
  ${requestBlock()}`;
}
// главная: что будет в строящемся комплексе. Отсюда заявка на показ и дорога в Instagram, где показывают стройку
const plansBlock = () => `<section class="sec pl" id="future" data-tone="light"><div class="wrap">
    <div class="hb-h"><h2 data-w>Что будет в&nbsp;комплексе</h2>
      <div><p data-r="up">Двор с&nbsp;парком в&nbsp;1&nbsp;га, подземный паркинг, фитнес-зал и&nbsp;торговый центр. Как идёт стройка, показываем в&nbsp;Instagram.</p></div></div>
    ${houseTiles(1)}
    <p class="hb-n small mut">Нажмите на&nbsp;фото, чтобы увеличить.</p>
    <div class="pl-a" data-r="up"><button class="btn btn-dark" ${leadAt('show',CITY_CTX)}>${t('show')}</button><a class="btn btn-ink" href="${IG}">Стройка в&nbsp;Instagram</a></div>
  </div></section>`;
/* фото во весь экран уменьшается и открывает соседние */
function mosaicBlock(){
  return `<section class="mos" data-tone="dark"><div class="mos-w" data-p="mos"><div class="mos-s">
    <div class="mos-i m1"><img src="img/int-88b-3.webp" loading="lazy" alt="Спальня, дизайн-проект"></div>
    <div class="mos-i m2"><img src="img/int-88b-2.webp" loading="lazy" alt="Кухня-столовая, дизайн-проект"></div>
    <div class="mos-i m3"><img src="img/l-bed.webp" loading="lazy" alt="Спальня с туалетным столиком, дизайн-проект"></div>
    <div class="mos-i m4"><img src="img/l-kitchen.webp" loading="lazy" alt="Кухня со столом, дизайн-проект"></div>
    <div class="mos-i m5"><img src="img/l-sofa.webp" loading="lazy" alt="Гостиная с диваном, дизайн-проект"></div>
    <div class="mos-l"><img src="img/l-living.webp" loading="lazy" alt="Общая комната, пара на диване, дизайн-проект"></div>
    <div class="mos-t"><h2>Какой может быть квартира</h2></div></div></div>
  </section>`;
}

/* ---------- Шоҳ Палас Сити ---------- */
const coll = (a,rev) => `<div class="coll${rev?' rev':''}${a.length===3?' c3':''}" data-r="coll"><div class="co co-l"><img src="img/${a[0][0]}.webp" loading="lazy" alt="${a[0][1]}"${a[0][2]?` style="object-position:${a[0][2]}"`:''}></div>${a.slice(1).map((x,i)=>`<div class="co co-${i+2}"><img src="img/${x[0]}.webp" loading="lazy" alt="${x[1]}"${x[2]?` style="object-position:${x[2]}"`:''}></div>`).join('')}</div>`;
// кадр из фильма о комплексе: два размера, телефон берёт меньший
// коллаж, где каждый снимок открывает свой набор в просмотре. Снимок: [файл, описание, номер в наборе]
const collGal = (k,a) => `<div class="coll" data-r="coll">${a.map((x,i)=>`<button class="co ${i?'co-'+(i+1):'co-l'}" data-gal="${k}:${x[2]}" aria-label="${x[1]}, открыть фото">${i?`<img src="img/${x[0]}.webp" loading="lazy" decoding="async" alt="${x[1]}">`:shot(x[0],[['-s',820],['',1200],['-l',1600]],'(max-width:820px) 100vw, 62vw',x[1])}</button>`).join('')}</div>`;
// спорт во дворе: ряд из 2 крупных снимков и ряд из 3, на телефоне первый во всю ширину и 4 по 2 в ряд
const spPic = (x,i) => `<figure class="sp-i${i<2?' sp-b':''}"><button data-gal="sport:${i}" aria-label="${plain(x[2])}, открыть фото"><span><img src="img/${x[3]}.webp" srcset="img/${x[3]}-s.webp ${i<2?820:600}w, img/${x[3]}.webp ${i<2?1600:1100}w" sizes="${i?(i<2?'50vw':'(max-width:700px) 50vw, 33vw'):'(max-width:700px) 100vw, 50vw'}" loading="lazy" decoding="async" alt="${x[1]}"></span></button><figcaption>${x[2]}</figcaption></figure>`;
// место под фото, которого пока нет: заказчик видит, какого материала не хватает
const needPic = (what,hint) => `<div class="need" role="note"><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><path d="M3.5 6.5h25v19h-25z"/><path d="m4 22 7-7 5 5 4-3 8 6"/><circle cx="21.5" cy="12.5" r="2"/></svg><b>Здесь нужно фото</b><span>${what}</span>${hint?`<i>${hint}</i>`:''}</div>`;
const lines = a => `<ul class="lines" data-r="seq">${a.map((x,i)=>`<li style="--i:${i}">${x}</li>`).join('')}</ul>`;
function vCity(){
  const K=kinds({rooms:'',floor:''}), some=['b1','w2','v3','p4'].map(g=>K.find(o=>o.g===g)).filter(Boolean);
  return `<section class="hero hero-c" data-tone="dark"><div class="hero-media" data-p="par"><picture><source media="(max-width:820px)" srcset="img/r-city-m.webp"><img src="img/r-city.webp" srcset="img/r-city-s.webp 1440w, img/r-city.webp 2400w" sizes="100vw" fetchpriority="high" alt="Шоҳ Палас Сити вечером: угловая башня с куполом и соседние блоки, подсветка фасадов, визуализация"></picture></div>
    <div class="hero-in"><div><div class="crumbs"><a href="#home">Шоҳ Палас</a><a href="#projects">Проекты</a><span>Шоҳ Палас Сити</span></div><h1 data-w>Шоҳ Палас Сити</h1></div>
      <div class="hero-s"><p>В&nbsp;продаже квартиры от&nbsp;62&nbsp;м² до&nbsp;215&nbsp;м². Торговый центр, паркинг и&nbsp;<span class="nw">фитнес-зал</span> — всё в&nbsp;одном комплексе.</p><div class="cta"><a class="btn btn-gold" href="#flats" data-all-flats>${t('pick')}</a></div></div></div>
    <nav class="find find-n" aria-label="На этой странице">${[['#genplan','Генплан'],['#plans','Планировки'],['#yard','Двор'],['#interiors','Дизайн квартир'],['#office','Офис продаж']].map(x=>`<a href="${x[0]}">${x[1]}${icoC}</a>`).join('')}</nav>
  </section>

  <section class="band" data-tone="dark"><dl class="nums wrap" data-r="up"><div><dd data-n>10</dd><dt>блоков</dt></div><div><dd data-n>22–24</dd><dt>этажа</dt></div><div><dd data-n>1&nbsp;га</dd><dt>парк во дворе</dt></div><div><dd data-n>3,6&nbsp;м</dd><dt>потолки</dt></div></dl></section>

  <section class="film film-w" id="film" data-tone="dark">${clip({src:'city-film',tall:'city-film-m',alt:'Шоҳ Палас Сити с высоты: дома вокруг двора с парком, кадр из фильма, визуализация',full:1})}
    <div class="film-t"><h2 data-w>Фильм о&nbsp;комплексе</h2><p>Дома, двор, холл и&nbsp;паркинг за&nbsp;2,5&nbsp;минуты.</p></div></section>

  <section class="sec" id="genplan" data-tone="light"><div class="wrap gp">
    <div class="gp-t"><h2 data-w>Генплан</h2><p class="mut" data-r="up">Нажмите на&nbsp;блок, чтобы открыть планы этажей. Цифра рядом показывает, сколько квартир свободно.</p>
      <div class="blist" data-r="seq">${BLOCKS.map((b,i)=>`<button class="brow" data-block="${i}" style="--i:${i}"><b>${b}</b><span>${FL[i]} ${plural(FL[i],'этаж','этажа','этажей')}</span><i>${freeIn(i)}</i></button>`).join('')}</div>
      ${go('#flats','Все квартиры','data-all-flats')}
    </div>
    <div class="gp-map" data-r="gp"><img src="img/genplan.jpg" width="500" height="854" alt="Генплан Шоҳ Палас Сити: блоки по периметру, в центре парк, футбольное поле и детские площадки">
      ${GP.map((g,i)=>`<button class="hot" data-block="${i}" style="left:${g[0]}%;top:${g[1]}%;width:${g[2]}%;height:${g[3]}%;--i:${i}" aria-label="Блок ${BLOCKS[i]}, свободно ${freeIn(i)}"><span>${BLOCKS[i]}<i>${freeIn(i)}</i></span></button>`).join('')}
    </div></div></section>

  ${tourBlock()}

  <section class="sec" id="plans" data-tone="light"><div class="wrap">
    <div class="pl-h"><h2 data-w>Планировки</h2>${go('#flats',`Все ${K.length} видов квартир`,'data-all-flats')}</div>
    <ul class="kg kg-4">${some.map(kcard).join('')}</ul>
    ${askLine()}
  </div></section>

  <section class="sec co-s" id="yard" data-tone="light"><div class="wrap co-w">
    ${collGal('yard',[['yd-1','Двор комплекса сверху: павильоны, аллеи, цветущие деревья и детские площадки',0],['yd-2','Аллея во дворе: дорожка, фонари и водный канал с фонтанами',1],['yd-3','Павильон во дворе: водяная завеса с цветной подсветкой',2],['yd-4','Детская площадка: деревянный домик с горкой и карусель',5]])}
    <div class="co-t"><h2 data-w>Двор</h2><p data-r="up">Парк в&nbsp;1&nbsp;га в&nbsp;середине комплекса. Блоки стоят вокруг и&nbsp;закрывают его от&nbsp;улицы.</p>${lines(['Аллеи и павильоны','Водный канал с фонтанами','Павильон с водяной завесой','Детские площадки'])}<button class="link" data-gal="yard:0">Все фото двора: ${GAL.yard.a.length}${icoA}</button></div>
  </div>
  <div class="wrap yd" id="sport"><h3 class="h-m" data-w>Спорт во&nbsp;дворе</h3>
    <div class="sp-g" data-r="up">${GAL.sport.a.slice(0,5).map(spPic).join('')}</div>
    <p class="small mut yd-n">Нажмите на&nbsp;фото, чтобы увеличить.</p></div>
  </section>

  <div class="scenes one" id="terraces">${scene({k:'sc-th-w',img:'r-terrace-top',pos:'56% 50%',alt:'Террасы пентхаусов, вид сверху',h:'Террасы',p:'Пентхаусы на&nbsp;верхних этажах, с&nbsp;21 по&nbsp;24: 3, 4 или&nbsp;5 комнат и&nbsp;террасы до&nbsp;80&nbsp;м².',a:`<a class="btn btn-line" href="#flats" data-goto-rooms="ph">Смотреть пентхаусы</a>`,x:`<ul class="sc-th" aria-label="Фото террас">${GAL.terr.a.slice(0,2).map((x,i)=>`<li><button data-gal="terr:${i}" aria-label="${plain(x[2])}, открыть фото"><img src="img/${x[3]}.webp" width="560" height="373" loading="lazy" decoding="async" alt="${x[1]}"></button></li>`).join('')}</ul><p class="sc-th-n">Нажмите на&nbsp;фото, чтобы увеличить.</p>`})}</div>

  <section class="hall dark" id="hall" data-tone="dark"><div class="wrap hall-h"><h2 data-w>Входной холл</h2><p class="mut" data-r="up">По&nbsp;проекту: стена из&nbsp;тёмного камня с&nbsp;логотипом комплекса, зона ожидания с&nbsp;диванами, лифты в&nbsp;мраморе и&nbsp;бронзе. На&nbsp;этажах тёплое дерево и&nbsp;мягкий свет.</p></div>
    <div class="hl" data-hl="0"><div class="hl-st" data-r="up">
      <button class="hl-p" data-hl-open aria-label="Открыть фото холла во весь экран"><picture class="hl-a on"><source media="(max-width:600px)" srcset="img/${GAL.hall.a[0][0]}-v.webp"><img src="img/${GAL.hall.a[0][0]}-z.webp" width="1920" height="818" loading="lazy" decoding="async" alt="${GAL.hall.a[0][1]}"></picture><picture class="hl-a"><source media="(max-width:600px)" srcset="img/${GAL.hall.a[1][0]}-v.webp"><img src="img/${GAL.hall.a[1][0]}-z.webp" width="1920" height="818" loading="lazy" decoding="async" alt=""></picture></button>
      <p class="hl-c" aria-live="polite"><b data-hl-cap>${GAL.hall.a[0][2]}</b><i data-hl-n>1&nbsp;из&nbsp;${GAL.hall.a.length}</i></p>
      <div class="hl-nav"><button class="sq" data-hl-go="-1" aria-label="Предыдущий вид холла">${icoB}</button><button class="sq" data-hl-go="1" aria-label="Следующий вид холла">${icoA}</button></div><span class="hl-bar" aria-hidden="true"><i></i></span></div>
      <ul class="wrap hl-r" aria-label="Виды холла">${GAL.hall.a.map((x,i)=>`<li><button class="hl-t${i?'':' on'}" data-hl-i="${i}" aria-pressed="${!i}" aria-label="${plain(x[2])}"><span><img src="img/${x[0]}-s.webp" width="560" height="420" loading="lazy" decoding="async" alt=""></span><b>${x[2]}</b></button></li>`).join('')}</ul></div>
  </section>

  <section class="sec ins dark" id="inside" data-tone="dark"><div class="wrap">
    <div class="hb-h"><h2 data-w>Паркинг, <span class="nw">фитнес-зал,</span> торговый центр</h2><div><p data-r="up">Всё это находится в&nbsp;самом комплексе. В&nbsp;домах скоростные лифты, охрана и&nbsp;видеонаблюдение 24/7.</p></div></div>
    <ul class="ins-l" data-r="up">${[['parking','h-parking','Подземный паркинг'],['gym','h-gym','Фитнес-зал'],['mall','h-mall','Торговый центр']].map(c=>`<li><button data-gal="${c[0]}:0" aria-label="${c[2]}: открыть ${GAL[c[0]].a.length} фото"><span class="ins-p">${shot(c[1],[['-s',560],['',1000]],'(max-width:700px) 100vw, 33vw',GAL[c[0]].a[0][1])}</span><span class="ins-t"><b>${c[2]}</b><i>${GAL[c[0]].a.length}&nbsp;фото</i></span></button></li>`).join('')}</ul>
    <p class="hb-n small mut">Нажмите на&nbsp;фото, чтобы посмотреть все.</p>
  </div></section>


  ${mosaicBlock()}
  ${roomsBlock()}

  <section class="film" id="site" data-tone="dark">${clip({src:'city-site',tall:'city-site-m',ext:'webp',alt:'Площадка Шоҳ Палас Сити ночью с высоты: котлован в огнях, вокруг город'})}
    <div class="film-t"><h2 data-w>Стройка идёт</h2><p>Шоҳ&nbsp;Палас&nbsp;Сити растёт и&nbsp;ночью: город засыпает, а&nbsp;площадка работает в&nbsp;свете прожекторов.</p></div></section>

  ${officeBlock('h2',1)}

  ${requestBlock()}`;
}

/* ---------- выбор квартиры ----------
   Карточка показывает вид квартиры: план с комнатами, метры и этажи. Фильтров два: комнаты и этаж. Нажатие сразу открывает страницу квартиры,
   блок и этаж меняются уже там. Вторая вкладка: настоящий план этажа, блок выбирают на генплане, этаж рядом. */
const RF = [['','Все'],['1','1'],['2','2'],['3','3'],['4','4'],['5','5'],['ph','Пентхаус']];
const EF = [['','Любой'],['2-9','2–9'],['10-16','10–16'],['17-24','17–24']];
const F = {rooms:'', floor:'', b:2, f:12, view:'cards'};
const rng = s => { const [a,b]=String(s).split('-'); return [+a||F1, +b||99]; };
const num = v => String(v).replace('.',',');
const fits = (x,G=F) => (!G.rooms||(G.rooms==='ph'?x.ph:x.rooms===+G.rooms)) && (!G.floor||(x.floor>=rng(G.floor)[0]&&x.floor<=rng(G.floor)[1]));
const flatsN = n => `${n} ${plural(n,'квартира','квартиры','квартир')}`;
// блок называем в кавычках и без запятой перед этажом: «Блок «В» 12 этаж» (комментарий заказчика 23.12)
const blkQ = b => `«${b}»`;
// свободные на этаже: «Свободны 3 из 6 квартир», а когда свободен весь этаж, «Свободны все 6 квартир»
const freeOf = (fr,n) => fr===n ? (n===1?'Квартира свободна':`Свободны все ${flatsN(n)}`) : `${plural(fr,'Свободна','Свободны','Свободно')} ${fr} из&nbsp;${n}&nbsp;квартир`;
const varN = n => `${n} ${plural(n,'вариант','варианта','вариантов')}`;
const icoD = '<svg width="12" height="14" viewBox="0 0 12 14" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="M6 1v11.5M1.5 8 6 12.5 10.5 8"/></svg>';
// виды квартир по порядку: число комнат, пентхаус после обычных, затем метры
const KO = Object.keys(KIND).filter(k=>!KIND[k][6]).sort((a,b)=>KIND[a][0]-KIND[b][0]||(a[0]==='p')-(b[0]==='p')||KIND[a][1]-KIND[b][1]);
// для карточки берём свободную квартиру из середины выбранных этажей
const mid = G => { const [a,b]=rng(G.floor||'3-20'); return (a+Math.min(b,24))/2; };
const bestOf = (a,G=F) => [...a].sort((p,q)=>Math.abs(p.floor-mid(G))-Math.abs(q.floor-mid(G))||p.b-q.b||p.n-q.n)[0];
const kinds = (G=F) => KO.map(g=>{ const a=FLATS.filter(x=>x.g===g&&isFree(x)&&fits(x,G)); return a.length&&{g,a,x:bestOf(a,G)}; }).filter(Boolean);
const flTxt = a => { const l=[...new Set(a.map(x=>x.floor))].sort((p,q)=>p-q); return l.length===1?`Этаж ${l[0]}`:l.length<4?`Этажи ${l.slice(0,-1).join(', ')} и&nbsp;${l[l.length-1]}`:`Этажи ${l[0]}–${l[l.length-1]}`; };
// балкон у части квартир есть только на некоторых этажах
const balTxt = a => !a.some(x=>x.bal)?'':a.every(x=>x.bal)?', с&nbsp;балконом':', часть с&nbsp;балконом';
const wcN = n => `${n}&nbsp;${plural(n,'санузел','санузла','санузлов')}`;
const kindT = x => `${x.ph?'Пентхаус':x.rooms+'-комнатная квартира'}, ${area(x.area)}`;
const kindH = x => `${x.ph?'Пентхаус':'<span class=nw>'+x.rooms+'-комнатная</span> квартира'}<br>${area(x.area)}`; // в карточках площадь стоит второй строкой, «2-комнатная» не рвётся на дефисе
// у пентхауса на 23–24 этажах три террасы, у остальных одна
const terrT = x => `${x.g==='p3'?'3&nbsp;террасы,':'терраса'} ${area(x.terr)}`;
const kcard = o => `<li><a class="kc" href="#flat-${o.x.id}" data-k="c:${o.g}">${pln(o.x)}<span class="kc-t"><b>${kindH(o.x)}</b><i>${o.x.ph?`${roomsN(o.x.rooms)}, ${wcN(o.x.wc)}<br>${flTxt(o.a)}, ${terrT(o.x)}`:`${wcN(o.x.wc)}<br>${flTxt(o.a)}${balTxt(o.a)}`}</i></span><span class="kc-go">Открыть${icoA}</span></a></li>`;
// чужая или старая ссылка не ломает страницу
function fSane(){
  if(F.view!=='floor') F.view='cards';
  if(!RF.some(o=>o[0]===F.rooms)) F.rooms='';
  if(F.floor&&!/^\d{0,2}-\d{0,2}$/.test(F.floor)) F.floor='';
  F.b=BLOCKS[+F.b]?+F.b:2; F.f=nearF(F.b,+F.f||12);
}
// с первого экрана, из поиска и по ссылкам
function flatsFrom(o={}){
  const lo=+o.fmin||'', hi=+o.fmax||'';
  Object.assign(F,{rooms:o.ph?'ph':RF.some(r=>r[0]===String(o.rooms||''))?String(o.rooms||''):'', floor:lo||hi?`${lo}-${hi}`:'', view:'cards'});
}
const floorOwn = () => { if(!F.floor||EF.some(o=>o[0]===F.floor)) return ''; const [a,b]=F.floor.split('-'); return a&&b?(a===b?a:`${a}–${b}`):a?`с\u00a0${a}`:`до\u00a0${b}`; };
const fTxt = () => [F.rooms?(F.rooms==='ph'?'пентхаус':roomsN(+F.rooms)):'', F.floor?'этаж '+(EF.find(o=>o[0]===F.floor)||['',floorOwn()])[1]:''].filter(Boolean).join(', ');

const VIEWS=[['cards','Квартиры'],['floor','План этажа']];
function vFlats(){
  fSane();
  return `<section class="nite" data-tone="dark"><div class="wrap pg flats">
    <div class="pg-h"><div><h1 class="h-m" data-w>Выбор квартиры</h1><div class="tabs vw" role="tablist" aria-label="Как смотреть квартиры">${VIEWS.map(v=>`<button role="tab" id="vt-${v[0]}" aria-controls="vres" data-view="${v[0]}" data-k="v:${v[0]}" aria-selected="${F.view===v[0]}">${v[1]}</button>`).join('')}</div></div>
      <p class="pg-s"><span data-free></span></p></div>
    <div data-results id="vres" role="tabpanel" aria-labelledby="vt-${F.view}"></div>
    ${houseBlock()}
  </div></section>`;
}
function renderResults(){
  const box=$('[data-results]'); if(!box) return;
  fSane();
  const root=$('.flats'), act=document.activeElement, key=act&&root.contains(act)&&act.dataset.k;
  const fr=FLATS.filter(isFree).length; $('[data-free]').textContent=`В комплексе ${plural(fr,'свободна','свободны','свободно')} ${flatsN(fr)}`;
  box.setAttribute('aria-labelledby','vt-'+F.view);
  document.title = F.view==='floor' ? `Блок ${blkQ(BLOCKS[F.b])} ${F.f} этаж, Шоҳ Палас Сити` : 'Выбор квартиры, Шоҳ Палас Сити';
  document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-selected',b.dataset.view===F.view));
  box.innerHTML = F.view==='floor' ? floorView() : cardsView();
  if(key){ const e=root.querySelector(`[data-k="${key}"]`); if(e&&e!==document.activeElement) e.focus({preventScroll:true}); }
  const cur=box.querySelector('.tw [aria-pressed=true]'); if(cur&&cur.parentNode.scrollWidth>cur.parentNode.clientWidth) cur.parentNode.scrollLeft=cur.offsetLeft-(cur.parentNode.clientWidth-cur.offsetWidth)/2;
  planFill(box); topState();
}
const swap = (e,h) => { if(!e) return; const d=document.createElement('div'); d.innerHTML=h; e.replaceWith(d.firstChild); };
function cardsView(){
  const K=kinds(), has=p=>{ const G={...F,...p}; return FLATS.some(x=>isFree(x)&&fits(x,G)); }, own=floorOwn();
  const chip = (f,v,txt,al) => `<button class="fb" data-f="${f}:${v}" data-k="f:${f}:${v}" aria-pressed="${F[f]===v}"${!has({[f]:v})&&F[f]!==v?' disabled':''}${al?` aria-label="${al}"`:''}>${txt}</button>`;
  return `<div class="fx">
      <div class="fx-g" role="group" aria-labelledby="fx-r"><span class="f-l" id="fx-r">Комнаты</span><div class="fch">${RF.map(o=>chip('rooms',o[0],o[1],/^\d$/.test(o[0])?roomsN(+o[0]):'')).join('')}</div></div>
      <div class="fx-g" role="group" aria-labelledby="fx-e"><span class="f-l" id="fx-e">Этаж</span><div class="fch">${EF.map(o=>chip('floor',o[0],o[1])).join('')}${own?chip('floor',F.floor,own):''}</div></div>
      <p class="fx-s"><span role="status">${K.length?varN(K.length):'Свободных нет'}</span>${F.rooms||F.floor?`<button class="lk-t" data-reset data-k="reset">Сбросить</button>`:''}</p>
    </div>
    ${K.length?`<ul class="kg">${K.map(kcard).join('')}</ul>`:`<div class="empty"><h3>Таких свободных квартир нет</h3><p class="mut">Измените этаж или число комнат либо спросите менеджера.</p><div class="cta"><button class="btn btn-ink" data-reset>Показать все</button></div></div>`}
    <div class="hp"><p><b>Не&nbsp;нашли подходящую?</b> Менеджер подберёт квартиру и&nbsp;пришлёт цены.</p><button class="btn btn-ink" ${leadAt('ask','Подбор'+(fTxt()?': '+fTxt():' квартиры')+', Шоҳ Палас Сити')}>Спросить менеджера</button></div>`;
}
// план этажа: слева блок на генплане и этаж, справа квартиры этого этажа
function floorView(){
  const bi=F.b, L=FLATS.filter(x=>x.b===bi&&x.floor===F.f), fr=L.filter(isFree).length, fl=floorsOf(bi);
  const free=f=>FLATS.some(x=>x.b===bi&&x.floor===f&&isFree(x));
  return `<div class="fv">
      <div class="fv-b" role="group" aria-label="Блок"><span class="f-l">Блок</span>${gpBox(bi,true)}<div class="fch">${BLOCKS.map((b,i)=>`<button class="fb" data-fb="${i}" data-k="b:${i}" aria-pressed="${i===bi}" aria-label="Блок ${b}">${b}</button>`).join('')}</div></div>
      <div class="fv-f"><span class="f-l">Этаж</span><div class="tw" role="group" aria-label="Этаж">${fl.map(f=>`<button data-ff="${f}" data-k="e:${f}" aria-pressed="${f===F.f}"${free(f)?'':' class="no"'} aria-label="${f} этаж">${f}</button>`).join('')}</div></div>
      <div class="fv-p"><div class="fv-t"><h2>Блок ${blkQ(BLOCKS[bi])} ${F.f}&nbsp;этаж</h2><p role="status">${fr?`${freeOf(fr,L.length)}. Нажмите на&nbsp;квартиру, чтобы открыть её.`:`${L.length===1?'Квартира на&nbsp;этом этаже занята':`Все ${flatsN(L.length)} заняты`}. Выберите другой этаж.`}</p></div>
        <span class="pln pln-f" data-fl="${BID[bi]}-${F.f}"></span></div>
    </div>`;
}
function fPick(f){ const i=f.indexOf(':'), k=f.slice(0,i), v=f.slice(i+1); F[k]=F[k]===v?'':v; renderResults(); }
// с этажа на этаж адрес меняем без новой записи в истории: «Назад» ведёт туда, откуда пришли
function floorTo(b,f){ const f0=navCopy(); Object.assign(F,{b,f,view:'floor'}); fSane(); const hh=`#floor-${BID[F.b]}-${F.f}`;
  if(location.hash!==hh){ let done=false; if(location.hash.startsWith('#floor-')){ try{ history.replaceState(history.state,'',hh); done=true; }catch(e){} } if(!done){ navF=f0; skipRoute=true; location.hash=hh; } }
  renderResults(); }
// этаж блока, с которого начинаем: ближайший к середине, где есть свободные
const floorAt = bi => (FLATS.filter(x=>x.b===bi&&isFree(x)).sort((p,q)=>Math.abs(p.floor-12)-Math.abs(q.floor-12))[0]||{floor:12}).floor;

// сердечко: квартира уходит в «Избранное», значок со счётчиком стоит в шапке
const favBtn = x => `<button class="fav" data-fav="${x.id}" aria-pressed="${favs.includes(x.id)}" aria-label="Избранное: квартира №${x.num}" title="${favs.includes(x.id)?'Убрать из избранного':'В избранное'}">${ico.heart}</button>`;
// карточка сохранённой квартиры. Ссылка занимает всю карточку, «Убрать» лежит поверх
const favCard = x => `<li><a class="kc" href="#flat-${x.id}">${pln(x)}<span class="kc-t"><b>${kindH(x)}</b><i>Блок ${blkQ(x.block)} ${x.floor}&nbsp;этаж. ${stTxt[x.st]}</i></span><span class="kc-go">Открыть${icoA}</span></a><button class="fav fav-x" data-fav="${x.id}" aria-pressed="true" aria-label="Убрать квартиру №${x.num} из избранного">Убрать</button></li>`;
// блоки на генплане: на странице квартиры подсвечен её блок, на плане этажа блок можно нажать
const gpBox = (i,pick) => `<div class="gpm"><img src="img/genplan.jpg" loading="lazy" alt="${pick?'':`Блок ${BLOCKS[i]} на генплане`}">${pick?GP.map((g,j)=>`<button data-fb="${j}" data-k="g:${j}" aria-pressed="${j===i}" aria-label="Блок ${BLOCKS[j]}" style="left:${g[0]}%;top:${g[1]}%;width:${g[2]}%;height:${g[3]}%">${BLOCKS[j]}</button>`).join(''):`<i style="left:${GP[i][0]}%;top:${GP[i][1]}%;width:${GP[i][2]}%;height:${GP[i][3]}%"></i>`}</div>`;

/* ---------- избранное: своя страница, в шапке значок со счётчиком ---------- */
const favList = () => favs.map(byId).filter(Boolean);
const favLive = () => favList().filter(x=>x.st!=='sold'); // проданные в заявку не идут
const favCtx = () => 'Избранные квартиры: '+favLive().map(x=>'№'+x.num).join(', ')+', Шоҳ Палас Сити';
const favShow = () => `<button class="btn btn-line top-cta" ${leadAt('show',favLive().length?favCtx():CITY_CTX)}>${t('show')}</button>`;
function favBody(){
  const l=favList(), live=favLive().length, sold=l.length-live;
  if(!l.length) return `<div class="empty"><h3>В&nbsp;избранном пока пусто</h3><p class="mut">Нажмите «В&nbsp;избранное» на&nbsp;странице квартиры, и&nbsp;она появится здесь. Так удобно сравнить несколько вариантов и&nbsp;узнать цены сразу на&nbsp;все.</p><div class="cta"><a class="btn btn-ink" href="#flats">К&nbsp;выбору квартир</a></div></div>`;
  return `<div class="fv-h"><p class="mut"><span role="status">${flatsN(l.length)}${sold?`, из&nbsp;них ${sold} ${plural(sold,'продана','проданы','продано')}`:''}</span>. Избранное сохраняется на&nbsp;этом устройстве.</p><div class="cta">${live?`<button class="btn btn-gold" ${leadAt(live>1?'prices':'price',favCtx())}>${live>1?'Узнать цены':t('price')}</button>`:''}<a class="link lk-s" href="#flats">Добавить ещё</a></div></div>
    <ul class="kg kg-f">${l.map(favCard).join('')}</ul>`;
}
function vFav(){
  return `<section class="nite" data-tone="dark"><div class="wrap pg favs">
    <div class="crumbs"><a href="#home">Шоҳ Палас</a><a href="#flats">Выбор квартиры</a><span>Избранное</span></div>
    <h1 class="h-m" data-w>Избранное</h1>
    <div data-favbody>${favBody()}</div>
  </div></section>`;
}
// страница избранного после нажатия на сердечко: карточка уходит, фокус остаётся рядом
function favRender(at){
  const b=$('[data-favbody]'); if(!b) return;
  b.innerHTML=favBody(); planFill(b); swap($('.mbar'),mbar('fav',favLive().length?favCtx():'')); swap($('.top-cta'),favShow());
  if(at>=0){ const h=b.querySelectorAll('.kg .fav'), e=h[Math.min(at,h.length-1)]||b.querySelector('.btn'); if(e) e.focus({preventScroll:true}); }
  topState();
}
// значок в шапке: виден на страницах квартир и везде, где в избранном что-то есть
function favTick(bump){
  const n=favs.length, on=/^#(flats|flat-|floor-|block-|fav)/.test(location.hash);
  document.querySelectorAll('[data-favtool]').forEach(a=>{ a.hidden=!n&&!on; a.classList.toggle('has',n>0); a.setAttribute('aria-label',n?`Избранное: ${flatsN(n)}`:'Избранное, пока пусто'); a.querySelector('[data-favn]').textContent=n||'';
    if(bump){ a.classList.remove('bump'); void a.offsetWidth; a.classList.add('bump'); } });
}

/* ---------- о доме: небольшой общий блок на странице квартиры, под списком квартир и на главной ---------- */
/* ---------- фото комплекса: наборы для просмотра ---------- */
// снимок набора: [файл, описание, подпись, файл плитки, сдвиг кадра в узкой плитке]. У файла 2 кадра: -z широкий для компьютера, -v высокий для телефона
const GAL={
  house:{t:'Фото комплекса',a:[
    ['g-house','Шоҳ Палас Сити вечером: угловая башня с куполом и соседние блоки, подсветка фасадов','10&nbsp;блоков по&nbsp;22&#8288;–&#8288;24&nbsp;этажа','h-house'],
    ['g-air','Двор комплекса сверху: павильоны, аллеи, цветущие деревья и детские площадки','Двор с&nbsp;парком','h-yard'],
    ['g-park2','Подземный паркинг: машины на своих местах между светлыми колоннами, стрелки на полу','Комфортная парковка для&nbsp;жителей','h-parking','26% 50%'],
    ['g-lobby','Входная зона: логотип комплекса на стене из тёмного камня, справа лестница','Входная зона','h-lobby'],
    ['g-gym1','Фитнес-зал: тренажёры, скамьи и большие окна','Фитнес-зал','h-gym'],
    ['g-mall1','Вход в торговый центр с улицы: колонны, высокие витрины, фонтан со скульптурой','Торговый центр','h-mall'],
    ['g-lifts','Лифтовый холл: 3 лифта с бронзовыми дверями и стены из светлого мрамора','Лифтовый холл'],
    ['g-play','Детская площадка: деревянный домик с горкой, карусель и качалки','Детская площадка'],
    ['g-foot','Футбольное поле во дворе, вид сверху','Футбольное поле'],
    ['g-terr2','Верхние этажи угловой башни: террасы уступами и купол','Террасы на&nbsp;верхних этажах']]},
  yard:{t:'Фото двора',a:[
    ['g-air','Двор комплекса сверху: павильоны, аллеи, цветущие деревья и детские площадки','Двор сверху','yd-1'],
    ['g-alley','Аллея во дворе: дорожка, скамьи, фонари и водный канал с фонтанами','Аллея с&nbsp;фонтанами','yd-2'],
    ['g-water','Павильон во дворе: водяная завеса с цветной подсветкой','Павильон с&nbsp;водяной завесой','yd-3'],
    ['g-red','Аллея между деревьями с красной листвой, в конце павильон с водяной завесой','Аллея к&nbsp;павильону'],
    ['g-perg','Вид на аллею из-под перголы: колонны, скамьи и растения','Пергола над аллеей'],
    ['g-play','Детская площадка: деревянный домик с горкой, карусель и качалки','Детская площадка','yd-4'],
    ['g-play2','Игровой городок: горка-труба, канатные лазалки и качалки','Игровой городок с&nbsp;горкой']]},
  sport:{t:'Спорт во дворе',a:[
    ['g-foot','Футбольное поле во дворе сверху: разметка, ворота, сетка вокруг и беговая дорожка рядом','Футбольное поле','sp-1'],
    ['g-basket','Баскетбольная площадка сверху: синее покрытие, вокруг деревья и павильоны','Баскетбольная площадка','sp-2'],
    ['g-tennis','Столы для настольного тенниса под навесом, площадка огорожена сеткой','Настольный теннис','sp-3'],
    ['g-workout','Тренажёры под открытым небом, перед ними водный канал с фонтанами','Тренажёры под открытым небом','sp-4'],
    ['g-run','Красная беговая дорожка вдоль дома и спортивной площадки','Беговая дорожка','sp-5'],
    ['g-courts','Спортивные площадки сверху: баскетбол, настольный теннис и тренажёры','Площадки сверху']]},
  terr:{t:'Фото террас',a:[
    ['g-terr2','Верхние этажи угловой башни: террасы уступами и купол','Верхние этажи с&nbsp;террасами','tr-1'],
    ['g-terr3','Верхние этажи 2 блоков: террасы с навесами и купол','Террасы соседних блоков','tr-2'],
    ['g-terr4','Терраса с диваном и балюстрадой, вид с соседнего блока','Терраса с&nbsp;диваном']]},
  hall:{t:'Входной холл',a:[
    ['g-lobby','Входной холл Шоҳ Палас Сити: логотип комплекса на стене из тёмного камня, слева проход к лифтам, справа лестница и диваны','Входная зона'],
    ['g-seat','Зона ожидания в холле: светлый диван, кресла и столики под большой картиной, по бокам растения и бра','Зона ожидания'],
    ['g-lifts','Лифтовый холл: 3 лифта с бронзовыми дверями, стены из светлого мрамора, средняя кабина открыта','Лифтовый холл'],
    ['g-floor','Холл на этаже: стены в тёплом дереве, растения в кашпо, дверь квартиры','Холл на&nbsp;этаже'],
    ['g-floor2','Коридор у квартир: ниша с растениями и консолью, рядом дверь квартиры','Коридор у&nbsp;квартир']]},
  parking:{t:'Подземный паркинг',a:[
    ['g-park2','Подземный паркинг: машины на своих местах между светлыми колоннами, стрелки на полу','Места для&nbsp;машин'],
    ['g-park1','Подземный паркинг: проезд между светлыми колоннами к стеклянным дверям, стрелка на полу, уровень B1','Проезд в&nbsp;паркинге'],
    ['g-park3','Подземный паркинг: машины у колонн вдоль проезда','Машины у&nbsp;колонн']]},
  gym:{t:'Фитнес-зал',a:[
    ['g-gym1','Фитнес-зал: тренажёры, скамьи и большие окна','Фитнес-зал'],
    ['g-gym2','Фитнес-зал: силовая рама, гири и коврики','Силовая зона'],
    ['g-gym3','Беговые дорожки у окон во всю стену','Беговые дорожки у&nbsp;окон'],
    ['g-gym4','Стеллаж с мячами, полотенцами и гирями','Инвентарь'],
    ['g-gym5','Гантели на стойке, крупный план','Гантели']]},
  mall:{t:'Торговый центр',a:[
    ['g-mall1','Вход в торговый центр с улицы: колонны, высокие витрины, фонтан со скульптурой','Вход с&nbsp;улицы'],
    ['g-mall2','Площадь перед входом: фонтан, парковочные места и бульвар с фонарями','Площадь перед входом'],
    ['g-mall4','Угол комплекса: витраж в 3 этажа и вход с колоннами','Угловой вход'],
    ['g-mall3','Первые этажи вдоль улицы: колонны, витрины и фонари','Витрины вдоль улицы']]}
};
const plain = s => s.replace(/&nbsp;/g,' ');
const houseTiles = (from=0) => `<ul class="hb-l">${GAL.house.a.slice(from,from+5).map((h,i)=>`<li><button data-gal="house:${from+i}:${from}" aria-label="${plain(h[2])}, открыть фото"><span class="hb-p">${shot(h[3],[['-s',560],['',1000]],`(max-width:820px) ${i?50:100}vw, ${from?35:26}vw`,h[1],h[4]?{pos:h[4]}:from+i?{}:{pos:'50% 0'})}</span><b>${h[2]}</b></button></li>`).join('')}</ul>`;
const houseBlock = () => `<section class="hb" aria-labelledby="hb-h"><div class="hb-h"><h2 id="hb-h">Шоҳ&nbsp;Палас&nbsp;Сити</h2>
    <div class="hb-a">${go('#city','О&nbsp;комплексе')}</div></div>
  ${houseTiles()}<p class="hb-n small mut">Внешний вид комплекса</p></section>`;
// фото набора в просмотре, со стрелками, как фото комнат. На телефоне открывается высокий кадр (-v), при повороте экрана широкий (-z)
const TALL=matchMedia('(max-width:820px) and (orientation:portrait)'); TALL.addEventListener('change',()=>{ if(zoomSet&&zoomSet[0]==='gal') galShow(zoomSet[1],zoomSet[2],zoomSet[3]); });
const galSrc = x => `img/${x[0]}-${TALL.matches?'v':'z'}.webp`;
// Снимок в просмотре. Новый файл сначала загружается в памяти и только потом встаёт на место, чтобы под новой подписью не висел прежний снимок.
// Пока файл идёт, прежний снимок приглушён, поверх тонкая линия (класс wait); при первом открытии вместо пустого экрана та же линия.
// Соседние снимки (near) подгружаются после показанного, чтобы не отнимать у него канал
let zoomTok=0, zoomPre=[];
function zoomPic(src,alt,near=[]){
  const z=$('[data-zoom]'), im=z.querySelector('.zoom-in>img'), t=++zoomTok, pre=new Image();
  const put=()=>{ if(t!==zoomTok) return; im.src=src; im.alt=alt; z.classList.remove('wait'); zoomPre=near.map(u=>{ const p=new Image(); p.src=u; return p; }); };
  pre.src=src; zoomPre=[pre];
  if(pre.complete&&pre.naturalWidth){ put(); return; }
  if(!z.classList.contains('open')){ im.removeAttribute('src'); im.alt=''; }
  z.classList.add('wait'); pre.onload=pre.onerror=put;
}
const zoomNear = (n,at) => n>2?[at(1),at(-1)]:n>1?[at(1)]:[];
function galShow(k,i,from=0){ // from: с какого снимка начинается ряд на странице; счёт и листание идут внутри него
  const G=GAL[k], z=$('[data-zoom]'), n=G.a.length-from; i=from+((i-from)%n+n)%n; zoomSet=['gal',k,i,from];
  const x=G.a[i]; zoomPic(galSrc(x),x[1],zoomNear(n,d=>galSrc(G.a[from+(i-from+d+n)%n]))); zoomBox(false);
  z.classList.add('ph'); z.classList.remove('fit'); z.setAttribute('aria-label',G.t); z.querySelector('[data-z-bar]').hidden=false;
  z.querySelector('[data-z-cap]').innerHTML=`<b>${x[2]}</b><i>Шоҳ Палас Сити, визуализация. ${i-from+1}&nbsp;из&nbsp;${n}</i>`;
}
const zoomGo = d => zoomSet && (zoomSet[0]==='gal' ? galShow(zoomSet[1],zoomSet[2]+d,zoomSet[3]) : zoomSet[0]==='ex' ? exShow(zoomSet[1],zoomSet[2]+d) : roomShow(zoomSet[0],zoomSet[1]+d));
// входной холл: большой снимок меняется по нажатию на вид в ряду, стрелками и жестом. Снимков 2 слоя: новый проявляется поверх прежнего.
// Во втором слое с самого начала лежит следующий вид, поэтому первое переключение не ждёт загрузки
function hallGo(i,rel){
  const h=$('[data-hl]'); if(!h) return; const A=GAL.hall.a, n=A.length, cur=+h.dataset.hl; i=((rel?cur+i:i)%n+n)%n; if(i===cur) return; h.dataset.hl=i;
  const on=h.querySelector('.hl-a.on'), off=h.querySelector('.hl-a:not(.on)'), im=off.querySelector('img'), x=A[i];
  const done=()=>{ if(+h.dataset.hl!==i||!off.isConnected) return; off.classList.add('on'); on.classList.remove('on'); on.querySelector('img').alt=''; };
  off.querySelector('source').srcset=`img/${x[0]}-v.webp`; im.alt=x[1]; im.src=`img/${x[0]}-z.webp`;
  (im.decode?im.decode():Promise.resolve()).then(done,done);
  h.querySelector('[data-hl-cap]').innerHTML=x[2]; h.querySelector('[data-hl-n]').innerHTML=`${i+1}&nbsp;из&nbsp;${n}`;
  h.querySelectorAll('[data-hl-i]').forEach((b,j)=>{ b.classList.toggle('on',j===i); b.setAttribute('aria-pressed',j===i); });
  const bar=h.querySelector('.hl-bar i'); if(bar){ bar.style.animation='none'; void bar.offsetWidth; bar.style.animation=''; }
}
// слайд-шоу холла: полоса внизу снимка заполняется, и вид сменяется сам. Идёт, только пока холл на экране и ничего не открыто поверх; наведение мышью ставит паузу
document.addEventListener('animationend',e=>{ if(e.target.matches&&e.target.matches('.hl-bar i')) hallGo(1,true); });
setInterval(()=>{ const s=$('.hl-st'); if(!s) return; const r=s.getBoundingClientRect(), b=document.body.classList, ok=r.bottom>innerHeight*.3&&r.top<innerHeight*.7&&!document.hidden&&!b.contains('zoom-open')&&!b.contains('menu-open')&&!b.contains('sx-open'); s.classList.toggle('run',ok); },400);
let hlX=null;
document.addEventListener('touchstart',e=>{ hlX=e.touches.length===1&&e.target.closest('.hl-st')?[e.touches[0].clientX,e.touches[0].clientY]:null; },{passive:true});
document.addEventListener('touchend',e=>{ if(!hlX) return; const t=e.changedTouches[0], dx=t.clientX-hlX[0], dy=t.clientY-hlX[1]; hlX=null; if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.5) hallGo(dx<0?1:-1,true); },{passive:true});

/* ---------- ролики внутри страниц ----------
   Файл грузится, когда ролик близко. Идёт только в кадре и без звука; звук включает посетитель,
   одновременно звучит один ролик, ушедший из кадра замолкает. */
const clip = o => `<div class="clip" data-clip="${o.src}"${o.tall?` data-clip-m="${o.tall}"`:''}${o.full?' data-film':''}><picture>${o.tall?`<source media="(max-width:820px)" srcset="media/${o.tall}.${o.ext||'jpg'}">`:''}<img src="media/${o.src}.${o.ext||'jpg'}" loading="lazy" alt="${o.alt}"></picture><video muted loop playsinline preload="none" aria-hidden="true" tabindex="-1"></video>
    <button class="cbtn c-play" data-cplay aria-label="Остановить видео">${ico.pause}</button><button class="cbtn c-snd" data-csnd aria-label="Включить звук">${ico.mute}</button>${o.full?`<button class="cbtn c-full" data-cfull aria-label="На весь экран">${ico.full}</button>`:''}</div>`;
let clipIO=[];
const clips = () => document.querySelectorAll('[data-clip]');
function clipSync(c){
  const v=c.querySelector('video'), p=c.querySelector('[data-cplay]'), s=c.querySelector('[data-csnd]'), on=c.want, snd=on&&!v.muted;
  c.classList.toggle('paused',!on); c.classList.toggle('snd',snd);
  p.innerHTML=on?ico.pause:ico.play; p.setAttribute('aria-label',on?'Остановить видео':'Включить видео');
  s.innerHTML=snd?ico.sound:ico.mute; s.setAttribute('aria-label',snd?'Выключить звук':'Включить звук');
}
function clipTick(){
  const free=!document.hidden && !document.body.classList.contains('menu-open') && !document.body.classList.contains('sx-open');
  clips().forEach(c=>{ const v=c.querySelector('video');
    if(c.want&&c.seen&&free){ clipLoad(c); if(v.paused) v.play().catch(e=>{ if(e.name==='NotAllowedError'){ c.want=false; clipSync(c); } }); }
    else if(!v.paused) v.pause(); });
}
function clipLoad(c){ const v=c.querySelector('video'); if(v.getAttribute('src')) return; v.src='media/'+(c.dataset.clipM&&matchMedia('(max-width:820px)').matches?c.dataset.clipM:c.dataset.clip)+'.mp4'; }
function clipMute(but){ clips().forEach(c=>{ const v=c.querySelector('video'); if(c!==but&&!v.muted){ v.muted=true; clipSync(c); } }); }
function clipPlay(c){ c.want=!c.want; if(!c.want) c.querySelector('video').muted=true; clipSync(c); clipTick(); }
function clipSound(c){ const v=c.querySelector('video'); if(v.muted||!c.want){ clipMute(c); if(heroSnd){ heroSnd.pause(); heroSnd=null; heroSync(); } if('film' in c.dataset&&!c.heard){ c.heard=true; try{ v.currentTime=0; }catch(e){} } v.muted=false; c.want=true; } else v.muted=true; clipSync(c); clipTick(); }
// на весь экран: сам блок ролика с кнопками. На iPhone блок раскрыть нельзя, там открывается сам ролик. Где это запрещено, кнопки нет
const fsOn = () => document.fullscreenElement||document.webkitFullscreenElement;
const fsDoc = () => 'fullscreenEnabled' in document ? document.fullscreenEnabled : 'webkitFullscreenEnabled' in document ? document.webkitFullscreenEnabled : null;
const canFull = v => { const f=fsDoc(); return f===null ? !!v.webkitEnterFullscreen : !!f; };
function clipFull(c){
  const v=c.querySelector('video'), d=document;
  if(fsOn()){ (d.exitFullscreen||d.webkitExitFullscreen).call(d); return; }
  c.want=true; clipLoad(c); clipSync(c); clipTick();
  try{ if(fsDoc()){ const p=(c.requestFullscreen||c.webkitRequestFullscreen).call(c); if(p&&p.catch) p.catch(()=>{}); } else if(v.webkitEnterFullscreen) v.webkitEnterFullscreen(); }catch(e){}
}
['fullscreenchange','webkitfullscreenchange'].forEach(n=>document.addEventListener(n,()=>document.querySelectorAll('[data-cfull]').forEach(b=>b.setAttribute('aria-label',fsOn()?'Выйти из полного экрана':'На весь экран'))));
function clipStop(){ clipIO.forEach(o=>o.disconnect()); clipIO=[]; clips().forEach(c=>{ const v=c.querySelector('video'); try{ v.pause(); v.removeAttribute('src'); v.load(); }catch(_){} }); }
function clipInit(){
  const cs=[...clips()]; if(!cs.length) return;
  const save=navigator.connection&&navigator.connection.saveData;
  cs.forEach(c=>{ const v=c.querySelector('video'); c.want=!heroCalm()&&!save; c.seen=false; v.muted=true; v.defaultMuted=true; c.querySelectorAll('[data-cfull]').forEach(b=>b.hidden=!canFull(v));
    v.addEventListener('playing',()=>v.classList.add('on'));
    v.addEventListener('error',()=>{ if(v.getAttribute('src')) c.querySelectorAll('.cbtn').forEach(b=>b.hidden=true); });
    clipSync(c); });
  if(!('IntersectionObserver' in window)){ cs.forEach(c=>{ c.want=false; c.seen=true; clipSync(c); }); return; }
  const near=new IntersectionObserver(es=>es.forEach(en=>{ if(en.isIntersecting&&en.target.want){ const v=en.target.querySelector('video'); v.preload='auto'; clipLoad(en.target); near.unobserve(en.target); } }),{rootMargin:'400px 0px'});
  const seen=new IntersectionObserver(es=>{ es.forEach(en=>{ const c=en.target; c.seen=en.isIntersecting; if(!c.seen){ c.querySelector('video').muted=true; clipSync(c); } }); clipTick(); },{threshold:.25});
  cs.forEach(c=>{ if(!('film' in c.dataset)) near.observe(c); seen.observe(c); }); clipIO=[near,seen]; // фильм о комплексе большой: заранее не грузим, загрузка начинается, когда четверть кадра на экране
}

/* ---------- фото комнат из альбомов дизайн-проектов ---------- */
// у каждой комнаты один снимок из альбома её планировки: L.gal[i] лежит в int-<планировка>-<i+1>.webp
// cap: своя подпись снимка-примера; ex: «id квартиры:номер в её наборе», тогда просмотр листает только набор этой квартиры
const roomBtn = (L,i,cls,inner,cap=L.gal[i],ex='') => `<button class="${cls}" ${ex?`data-ex="${ex}"`:`data-room="${L.k}:${i}"`} aria-label="${cap}, дизайн-проект, открыть фото">${inner}</button>`;
const roomPic = (L,i,cap=L.gal[i]) => `<span class="rm-p"><img src="img/int-${L.k}-${i+1}.webp" loading="lazy" alt="${cap}, дизайн-проект"></span>`;
let zoomSet=null;
function roomShow(k,i){
  const L=LK(k), z=$('[data-zoom]'), n=L.gal.length; i=(i+n)%n; zoomSet=[k,i];
  zoomPic(`img/int-${k}-${i+1}.webp`,`${L.gal[i]}, дизайн-проект`,zoomNear(n,d=>`img/int-${k}-${(i+d+n)%n+1}.webp`)); zoomBox(false);
  z.classList.add('ph'); z.classList.remove('fit'); z.setAttribute('aria-label','Фото комнат'); z.querySelector('[data-z-bar]').hidden=false;
  z.querySelector('[data-z-cap]').innerHTML=`<b>${L.gal[i]}</b><i>Дизайн-проект квартиры в&nbsp;блоке&nbsp;«В», визуализация. ${i+1}&nbsp;из&nbsp;${n}</i>`;
}
// снимки-примеры квартиры без своего альбома: те же 6, что на её странице, с подписями её комнат
function exShow(id,i){
  const E=exOf(byId(id)), z=$('[data-zoom]'), n=E.length, src=j=>`img/int-${E[j][0]}-${E[j][1]+1}.webp`; i=(i%n+n)%n; zoomSet=['ex',id,i];
  zoomPic(src(i),`${E[i][2].replace(/&nbsp;/g,' ')}, дизайн-проект`,zoomNear(n,d=>src((i+d+n)%n))); zoomBox(false);
  z.classList.add('ph'); z.classList.remove('fit'); z.setAttribute('aria-label','Фото комнат'); z.querySelector('[data-z-bar]').hidden=false;
  z.querySelector('[data-z-cap]').innerHTML=`<b>${E[i][2]}</b><i>Дизайн-проект квартиры в&nbsp;блоке&nbsp;«В», визуализация. ${i+1}&nbsp;из&nbsp;${n}</i>`;
}
// фото закрывает и кнопка «Назад»: открытое фото отдельная запись в истории
function zoomOn(from){ const z=$('[data-zoom]'); zoomFrom=from; z.classList.add('open'); document.body.classList.add('zoom-open'); z.scrollTo(0,0); z.querySelector('button').focus({preventScroll:true}); try{ history.pushState({...(history.state||{}),zoom:1},''); }catch(e){} }
function zoomOff(){ const z=$('[data-zoom]'); document.body.classList.remove('zoom-open'); if(!z||!z.classList.contains('open')) return false; z.classList.remove('open','wait'); zoomTok++; zoomPre=[]; if(zoomFrom&&document.contains(zoomFrom)) zoomFrom.focus({preventScroll:true}); zoomFrom=null; zoomSet=null; return true; }
function zoomClose(){ const was=zoomOff(); if(was){ try{ if(history.state&&history.state.zoom) history.back(); }catch(e){} } return was; }
addEventListener('popstate',()=>{ const s=history.state||{}; if(!s.zoom) zoomOff(); if(!s.lead) leadOff(); if(!s.wk) wkOff(); });
// листание пальцем
let zoomX=null;
document.addEventListener('touchstart',e=>{ zoomX=zoomSet&&e.touches.length===1&&e.target.closest('[data-zoom]')?[e.touches[0].clientX,e.touches[0].clientY]:null; },{passive:true});
document.addEventListener('touchend',e=>{ if(!zoomX||!zoomSet) return; const t=e.changedTouches[0], dx=t.clientX-zoomX[0], dy=t.clientY-zoomX[1]; zoomX=null; if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.5) zoomGo(dx<0?1:-1); },{passive:true});
// в просмотре либо картинка, либо план из чертежа
function zoomBox(id){ const z=$('[data-zoom]'), p=z.querySelector('.z-pl'); z.querySelector('.zoom-in>img').hidden=!!id; p.hidden=!id; p.innerHTML=id?pln(byId(id),'data-big'):''; if(id){ planFill(p); Promise.all([planLoad(),penReady()]).then(()=>requestAnimationFrame(()=>{ z.scrollLeft=(z.scrollWidth-z.clientWidth)/2; z.scrollTop=(z.scrollHeight-z.clientHeight)/2; })).catch(()=>{}); } }
function zoomPlan(id){ const z=$('[data-zoom]'); zoomSet=null; zoomBox(id); z.classList.remove('ph'); z.classList.toggle('fit',innerWidth>820); z.setAttribute('aria-label','План квартиры'); z.querySelector('[data-z-bar]').hidden=true; }


/* ---------- 3D-прогулка по квартире ----------
   Плашка «Посмотреть квартиру» открывает квартиру в 3D, по ней ходят сами: клавишами, мышью, пальцем.
   Квартира строится в браузере из того же чертежа, что и план на странице: стены, двери, окна (w3-scene.js); мебель и отделка расставляются
   по виду и размеру комнат (w3-furn.js); свет считается один раз в фоновом потоке (w3-bake.js); рисует WebGL 2 без сторонних библиотек (w3-gl.js);
   ходьба, столкновения и путь до комнаты — w3-walk.js. Эти файлы подгружаются при первом открытии прогулки.
   Здесь только окно: подпись комнаты, план с точкой, кнопки комнат, подсказка, круг для пальца. Рамка окна общая с показом кадров (wkShell).
   Если WebGL 2 в браузере нет или файлы не загрузились, открывается показ кадров. */
const W3_FILES = ['w3-scene.js','w3-furn.js','w3-bake.js','w3-gl.js','w3-walk.js'];
const W3_SEQ = [6,0,1,2,4,3,5,8,7,9,11,12]; // порядок кнопок: холл, общая, кухня, спальни, детская, гардероб, санузлы, прачечная, балкон, терраса
const W3_RNS = {0:'Общие комнаты',3:'Спальни',4:'Мастер-спальни',5:'Детские',6:'Холлы',7:'Санузлы',8:'Гардеробы',9:'Прачечные',11:'Балконы',12:'Террасы'};
let w3Wait=null, w3Yes=null, w3J=null;
const w3Can = () => { if(w3Yes!=null) return w3Yes; try{ const c=document.createElement('canvas'), g=c.getContext('webgl2'); w3Yes=!!g; const e=g&&g.getExtension('WEBGL_lose_context'); if(e) e.loseContext(); }catch(e){ w3Yes=false; } return w3Yes; };
const w3Load = () => w3Wait || (w3Wait = W3_FILES.reduce((p,f)=>p.then(()=>new Promise((ok,no)=>{ const s=document.createElement('script'); s.src=f; s.onload=ok; s.onerror=()=>{ s.remove(); no(new Error(f)); }; document.head.append(s); })),Promise.resolve()).catch(e=>{ w3Wait=null; throw e; }));
function w3Start(S){
  const x=S.x, z=S.z, o=planOf(x.id), q=s=>z.querySelector(s), X=o.X, calm=heroCalm();
  // холст каждый раз новый: у закрытой прогулки он возвращён браузеру
  const cv=document.createElement('canvas'); cv.className='w3-cv'; cv.setAttribute('data-w3-cv',''); cv.tabIndex=0;
  cv.setAttribute('aria-label','3D-вид квартиры. Идти: клавиши W, A, S, D или стрелки. Осмотреться: потянуть мышью. Комнаты можно выбрать кнопками рядом.'); q('[data-w3-cv]').replaceWith(cv);
  Object.assign(S,{w3:true,X,st:q('[data-wk-st]'),pl:q('[data-wk-pl]'),cv,ri:-2,rooms:null,G:null,dot:null,pose:null,went:false,touch:!!(window.matchMedia&&matchMedia('(pointer:coarse)').matches)});
  z.classList.add('w3'); z.classList.toggle('calm',calm); z.classList.toggle('tch',S.touch); z.classList.remove('touring');
  if(window.W3KEEP){ window.__w3=S; window.__w3all=()=>FLATS.map(f=>{ const p=planOf(f.id); return {id:f.id,sheet:Object.keys(PLANS).find(k=>PLANS[k]===p.P),n:p.X&&p.X.n,mx:p.mx,my:p.my,st:wkAlb(f)}; }); } // только для проверок: снаружи состояние окна не видно
  const ld=q('[data-w3-ld]'), lt=q('[data-w3-lt]'), pb=q('[data-w3-pb]'); ld.hidden=false; q('[data-w3-err]').hidden=true; lt.textContent='Загружаем'; pb.style.width='2%';
  q('[data-wk-sr]').setAttribute('aria-live','polite');
  q('[data-wk-tag]').innerHTML='3D-визуализация по&nbsp;планировке этой квартиры. Мебель, отделка и&nbsp;вид из&nbsp;окна для примера.';
  const ct=q('[data-w3-ct]'); ct.innerHTML=`<button class="btn btn-line" data-w3-tour aria-pressed="false" disabled>Обойти все комнаты</button><button class="btn btn-gold" ${flatLead(x)}>${flatLeadT(x)}</button>`; ct.hidden=false;
  q('[data-w3-keys]').hidden=false;
  S.pl.dataset.pl=x.id; S.pl.key=''; S.pl.onpl=w3Plan; planFill(S.pl.parentNode);
  // палец на экране с мышью: круг для ходьбы появляется при первом касании
  S.onTouch=e=>{ if(e.pointerType==='touch'&&!S.touch){ S.touch=true; z.classList.add('tch'); if(S.rooms){ q('[data-w3-joy]').hidden=false; w3Hint(S); } } }; S.st.addEventListener('pointerdown',S.onTouch);
  // рамка фокуса вокруг сцены нужна тому, кто переходит по кнопкам клавишей Tab; пока человек идёт клавишами, её нет
  S.onTab=e=>{ if(e.key==='Tab') z.classList.add('tabbed'); }; document.addEventListener('keydown',S.onTab,true);
  cv.focus({preventScroll:true});
  w3Load().then(()=>{ if(WKS!==S||!S.w3) return;
    S.W=W3.walk({canvas:cv,stage:S.st,P:o.P,X,mx:o.mx,my:o.my,style:wkAlb(x),bakeUrl:'w3-bake.js',calm,level:window.W3Q,keep:!!window.W3KEEP,maxDpr:S.touch?2:1.5,rays:S.touch?20:0,eyeH:(o.f-1)*3.9+2.6,
      blocked:()=>!!$('[data-modal].open'),
      on:{ step(t,p){ if(WKS!==S) return; lt.textContent=t; pb.style.width=Math.round(Math.max(2,p*100))+'%'; },
        ready(info){ if(WKS===S) w3Ready(S,info); }, room(i){ if(WKS===S) w3Room(S,i); }, pose(px,pz,yaw){ if(WKS===S) w3Pose(S,px,pz,yaw); },
        mode(m){ if(WKS===S) w3Mode(S,m); }, key(){ z.classList.remove('tabbed'); }, tap(sx,sy,ok){ if(WKS===S) w3Tap(S,sx,sy,ok); }, fail(code){ if(WKS===S) w3Fail(S,code); }, lost(){ if(WKS===S) w3Fail(S,'lost'); } } });
  }).catch(()=>{ if(WKS===S) w3Fail(S,'load'); });
}
function w3Hint(S){ const h=S.z.querySelector('[data-w3-hint]');
  h.innerHTML=S.touch?'<span>Круг слева: идти</span><span>Палец по&nbsp;экрану: осмотреться</span><span>Касание пола: подойти</span>'
    :'<span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> или стрелки: идти</span><span>Потяните мышью: осмотреться</span><span>Нажмите на&nbsp;пол: подойти</span>';
  h.hidden=false; requestAnimationFrame(()=>h.classList.toggle('on',!S.went)); }
function w3Ready(S,info){
  const z=S.z, q=s=>z.querySelector(s); q('[data-w3-ld]').hidden=true; S.rooms=info.rooms;
  // подписи комнат лежат стопкой в одном месте, как в показе кадров: план под ними не прыгает
  const C=[]; S.capOf=info.rooms.map(r=>{ if(r.skip) return -1; const h=`<h2>${RN[r.type]}</h2><p>${m2(r.area)}</p>`; let i=C.indexOf(h); if(i<0) i=C.push(h)-1; return i; });
  q('[data-wk-cap]').innerHTML=C.map(h=>`<div class="wk-c">${h}</div>`).join(''); S.caps=[...q('[data-wk-cap]').children];
  // кнопки: по одной на вид комнаты; если таких комнат несколько, повторное нажатие ведёт в следующую
  S.G=W3_SEQ.map(t=>({t,rs:info.rooms.filter(r=>r.type===t&&r.can).sort((a,b)=>b.area-a.area).map(r=>r.i)})).filter(g=>g.rs.length);
  q('[data-wk-rm]').innerHTML=S.G.map((g,j)=>`<button data-w3-r="${j}" aria-current="false"><span>${g.rs.length>1&&W3_RNS[g.t]||RN[g.t]}</span><i></i></button>`).join(''); S.chips=[...q('[data-wk-rm]').children];
  q('[data-w3-tour]').disabled=false; q('[data-w3-joy]').hidden=!S.touch; w3Hint(S);
  if(S.ri>=0) w3Room(S,S.ri); else w3Plan();
}
function w3Room(S,i){ S.ri=i; if(!S.rooms||i<0||!S.rooms[i]) return; const r=S.rooms[i];
  S.caps.forEach((c,j)=>c.classList.toggle('on',j===S.capOf[i]));
  S.G.forEach((g,j)=>{ const on=g.rs.includes(i), b=S.chips[j]; b.classList.toggle('on',on); b.setAttribute('aria-current',on?'true':'false');
    if(on){ const p=b.parentNode; if(p.scrollWidth>p.clientWidth) p.scrollTo({left:Math.max(0,b.offsetLeft-p.clientWidth/2+b.offsetWidth/2),behavior:S.z.classList.contains('calm')?'auto':'smooth'}); } });
  S.z.querySelector('[data-wk-sr]').textContent=`${RN[r.type]}, ${m2(r.area)}`; w3Plan(); }
// точка и конус взгляда на плане. План перерисовывается при смене размера окна, поэтому точка ставится заново
function w3Plan(){
  const S=WKS; if(!S||!S.w3) return; const pl=S.pl, sv=pl.querySelector('.pl-in svg'), pm=pl.pm; if(!sv||!pm) return;
  pl.querySelectorAll('.r').forEach(e=>{ const ri=+e.dataset.ri; e.classList.toggle('on',ri===S.ri); e.classList.toggle('go',!!(S.rooms&&S.rooms[ri]&&S.rooms[ri].can)); });
  let d=sv.querySelector('.wk-dot');
  if(!d){ const n=v=>(v/pm.k).toFixed(2);
    sv.insertAdjacentHTML('beforeend',`<defs><radialGradient id="wk-g" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="${n(56)}"><stop offset="0" stop-color="#1F1D1C" stop-opacity=".62"/><stop offset="1" stop-color="#1F1D1C" stop-opacity=".04"/></radialGradient><clipPath id="wk-c"><path/></clipPath></defs><g class="wk-dot nt${S.pose?'':' off'}"><g clip-path="url(#wk-c)"><path class="wk-m wk-cn" fill="url(#wk-g)" d="M0 0L${n(-25.4)} ${n(-49.9)}A${n(56)} ${n(56)} 0 0 1 ${n(25.4)} ${n(-49.9)}Z"/></g><circle class="wk-m" r="${n(7)}" stroke-width="${n(2)}"/></g>`);
    d=sv.querySelector('.wk-dot'); }
  S.dot=d; const r=pl.querySelector(`.r[data-ri="${S.ri}"]`), c=sv.querySelector('#wk-c path'); // конус обрезан стенами комнаты, в которой стоит зритель
  if(r&&c){ c.setAttribute('d',r.getAttribute('d')); c.setAttribute('transform',[r.parentNode.parentNode.getAttribute('transform'),r.parentNode.getAttribute('transform')].filter(Boolean).join(' ')); }
  if(S.pose) w3Pose(S,S.pose[0],S.pose[1],S.pose[2]);
}
function w3Pose(S,px,pz,yaw){ S.pose=[px,pz,yaw]; const d=S.dot, pm=S.pl.pm;
  if(d&&pm&&S.W&&d.isConnected){ const p=S.W.toPlan(px,pz), at=`translate(${pm.x(p[0]).toFixed(1)}px,${pm.y(p[1]).toFixed(1)}px)`; d.classList.remove('off');
    d.lastChild.style.transform=at; d.firstChild.firstChild.style.transform=`${at} rotate(${(yaw*180/Math.PI+90).toFixed(1)}deg)`; }
  if(!S.went&&S.W&&S.W.moved()){ S.went=true; clearTimeout(S.hintT); S.hintT=setTimeout(()=>{ if(WKS===S) S.z.querySelector('[data-w3-hint]').classList.remove('on'); },1600); } }
function w3Mode(S,m){ const b=S.z.querySelector('[data-w3-tour]'), on=m==='tour'; if(!b) return; b.setAttribute('aria-pressed',on?'true':'false'); b.textContent=on?'Остановить обход':'Обойти все комнаты'; S.z.classList.toggle('touring',on); }
function w3Tap(S,sx,sy,ok){ const r=S.z.querySelector('[data-w3-ring]'); r.style.left=sx+'px'; r.style.top=sy+'px'; r.classList.remove('on','no'); r.getBoundingClientRect(); r.classList.add(ok?'on':'no'); }
function w3Go(S,j){ const g=S.G&&S.G[j]; if(!g||!S.W) return; const i=g.rs.indexOf(S.ri); S.W.goRoom(g.rs[(i+1)%g.rs.length]); }
function w3Fail(S,code){
  if(code==='nogl'||code==='load'){ w3Drop(S); wkFrames(S); return; } // WebGL 2 не дали или файлы не загрузились: показываем кадры
  if(S.W){ S.W.destroy(); S.W=null; } const z=S.z, q=s=>z.querySelector(s), lost=code==='lost';
  q('[data-w3-ld]').hidden=true; q('[data-w3-joy]').hidden=true; q('[data-w3-hint]').hidden=true; const t=q('[data-w3-tour]'); if(t) t.disabled=true;
  const er=q('[data-w3-err]'); er.innerHTML=`<div><h3>${lost?'3D-вид остановился':'3D-прогулка не запустилась'}</h3><p>${lost?'Браузер освободил память видеокарты. Прогулку можно запустить снова.':'Похоже, этому устройству не хватило памяти. Можно попробовать ещё раз или посмотреть комнаты по&nbsp;кадрам.'}</p><div class="wk-eb"><button class="btn btn-line" data-w3-again>Запустить снова</button><button class="btn btn-line" data-w3-frames>Показать кадры комнат</button></div></div>`; er.hidden=false;
  er.querySelector('button').focus({preventScroll:true}); }
// убрать 3D из окна: при закрытии и перед показом кадров
function w3Drop(S){
  const z=S.z, q=s=>z.querySelector(s); if(S.W){ S.W.destroy(); S.W=null; } clearTimeout(S.hintT); if(S.onTouch&&S.st){ S.st.removeEventListener('pointerdown',S.onTouch); S.onTouch=null; } if(S.onTab){ document.removeEventListener('keydown',S.onTab,true); S.onTab=null; }
  z.classList.remove('w3','touring','tch','tabbed'); ['[data-w3-ld]','[data-w3-hint]','[data-w3-joy]','[data-w3-err]','[data-w3-ct]','[data-w3-keys]'].forEach(s=>{ const e=q(s); if(e) e.hidden=true; });
  const h=q('[data-w3-hint]'); if(h) h.classList.remove('on'); const sr=q('[data-wk-sr]'); if(sr) sr.setAttribute('aria-live','off');
  if(S.w3&&S.pl){ if(planRO) planRO.unobserve(S.pl); S.pl.onpl=null; S.pl.removeAttribute('data-pl'); S.pl.innerHTML=''; S.pl.key=''; }
  ['[data-wk-cap]','[data-wk-rm]'].forEach(s=>{ const e=q(s); if(e&&S.w3) e.textContent=''; });
  S.w3=false; S.dot=null; S.rooms=null; S.G=null; S.pose=null; if(w3J){ w3J=null; } }
// круг для ходьбы пальцем: вверх и вниз — идти, в стороны — поворачивать
function w3JoyMove(e){ const el=w3J.el, r=el.getBoundingClientRect(), R=r.width/2; let dx=(e.clientX-r.left-R)/(R*.72), dy=(e.clientY-r.top-R)/(R*.72); const l=Math.hypot(dx,dy); if(l>1){ dx/=l; dy/=l; }
  el.firstElementChild.style.transform=`translate(${(dx*R*.6).toFixed(1)}px,${(dy*R*.6).toFixed(1)}px)`; const dz=v=>Math.abs(v)<.14?0:v; if(WKS&&WKS.W) WKS.W.joy(dz(dx),dz(dy)); }
document.addEventListener('pointerdown',e=>{ const j=e.target.closest&&e.target.closest('[data-w3-joy]'); if(!j||!WKS||!WKS.W||w3J) return; e.preventDefault(); w3J={id:e.pointerId,el:j}; try{ j.setPointerCapture(e.pointerId); }catch(er){} j.classList.add('on'); w3JoyMove(e); });
document.addEventListener('pointermove',e=>{ if(w3J&&e.pointerId===w3J.id) w3JoyMove(e); });
const w3JoyEnd = e => { if(!w3J||e.pointerId!==w3J.id) return; w3J.el.firstElementChild.style.transform=''; w3J.el.classList.remove('on'); w3J=null; if(WKS&&WKS.W) WKS.W.joy(null); };
document.addEventListener('pointerup',w3JoyEnd); document.addEventListener('pointercancel',w3JoyEnd);

/* ---------- прогулка по квартире: показ кадров (запасной вид, когда 3D недоступно) ----------
   Кнопка «Посмотреть квартиру» под планировкой открывает показ: кадры комнат идут в порядке обхода, камера медленно идёт вперёд,
   на плане рядом отмечено, в какой комнате камера и куда она смотрит.
   Это не 3D-модель квартиры. Кадры: визуализации из альбомов дизайн-проектов квартир блока «В». Каждый кадр размечен вручную:
   точка, куда смотрит камера, линия, где стены встают на пол, высота потолка. По разметке кадр раскладывается на плоскости
   (пол, потолок, стены), и при движении камеры вперёд они расходятся как в настоящей комнате. Вбок камера не ходит: по одному кадру этого честно не сделать.
   WKA: по альбому строки [страница альбома, вид комнаты (номер в RN), площадь комнаты, если таких комнат в квартире две, иначе 0,
   место камеры в рамке комнаты (доли ширины и высоты), куда смотрит (градусы на плане: 0 вверх, 90 вправо),
   точка схода x и y (доли кадра), высота потолка над горизонтом в высотах камеры, линия пола, а если на переднем плане крупная мебель, то ещё доля обычного хода камеры]. Порядок строк и есть маршрут.
   У квартир блоков «В» и «З» альбом свой: кадры показывают именно эту планировку (в «З» она зеркальная, кадры отражены).
   У остальных квартир комнаты идут по их собственному плану, а кадры взяты для примера из альбомов блока «В»: об этом сказано в подписи. */
const WKA = {"88a":[[3,6,0,.66,.42,90,.5,.6,1.667,[[0,.885],[.06,.84],[.93,.84],[1,.885]]],[4,6,0,.9,.42,255,.52,.6,1.65,[[0,.95],[.14,.8],[.33,.8],[.35,.87],[1,.87]]],[8,0,0,.5,.25,180,.5,.62,1.509,[[-.2,.885],[1.2,.885]]],[6,0,0,.5,.7,0,.5,.62,1.086,[[-.2,.97],[1.2,.97]]],[9,0,0,.65,.7,315,.5,.6,1.152,[[0,1.044],[.42,.93],[1,1.006]]],[14,2,0,.47,.37,90,.5,.52,.975,[[-.2,.92],[1.2,.92]]],[11,2,0,.55,.15,135,.5,.55,1.212,[[0,.95],[.5,.88],[1,.93]]],[15,2,0,.93,.42,270,.5,.52,.854,[[0,1.06],[.12,.93],[.93,.93],[1,1]]],[17,3,0,.5,.8,0,.52,.64,1.393,[[0,1],[.115,.92],[.955,.92],[1,.95]]],[19,3,0,.3,.8,40,.5,.6,.833,[[0,1.1],[.62,.96],[1,1.09]]],[18,3,0,.25,.3,140,.5,.62,1.2,[[0,1.095],[1,.97]]],[22,7,0,.85,.75,270,.5,.55,1.308,[[0,1],[.15,.94],[1.2,.94]]],[23,7,0,.4,.7,20,.5,.55,1.611,[[-.2,.91],[1.2,.91]]],[26,9,0,.5,.8,0,.5,.55,1.325,[[-.2,.95],[1.2,.95]]]],"88b":[[22,6,0,.9,.72,270,.5,.6,1.471,[[.16,1],[.21,.94],[1.2,.94]]],[20,6,0,.72,.2,270,.48,.69,2.917,[[.33,1],[.42,.81],[.64,.81],[.93,1]]],[3,0,0,.55,.8,0,.5,.62,1.44,[[-.2,.87],[1.2,.87]]],[5,0,0,.25,.75,0,.5,.58,.973,[[-.2,.95],[1.2,.95]]],[7,0,0,.8,.45,250,.5,.56,1.2,[[0,.95],[.42,.86],[1,.93]]],[9,2,0,.7,.25,135,.5,.57,1.312,[[0,.935],[1,.89]]],[10,2,0,.85,.55,270,.5,.58,1.216,[[-.2,.95],[1.2,.95]]],[12,2,0,.85,.4,235,.5,.58,1.029,[[0,1.02],[.37,.93],[1,1.19]]],[13,3,0,.45,.25,180,.5,.62,1.536,[[0,.99],[.12,.9],[.93,.9],[1,.95]]],[15,3,0,.3,.25,135,.5,.62,1.192,[[0,.96],[.43,.88],[1,.98]]],[16,3,0,.55,.75,0,.5,.6,1.286,[[-.2,.95],[1.2,.95]]],[24,7,0,.85,.35,270,.5,.55,1.024,[[-.2,.96],[1.2,.96]]],[23,7,0,.5,.15,180,.5,.55,1.237,[[.145,1],[.2,.93],[1.2,.93]]],[25,9,0,.5,.3,180,.51,.5,1.068,[[.24,1],[.27,.94],[.75,.94],[.78,1]]]],"120":[[30,6,0,.5,.08,180,.5,.64,2.357,[[-.2,.86],[.215,.86],[.265,.78],[.72,.78],[.765,.815],[.935,.815],[1.2,.815]]],[31,6,0,.62,.8,350,.5,.69,2.111,[[0,.915],[.3,.87],[.58,.875],[1,.926]]],[4,0,0,.45,.8,0,.5,.62,1.926,[[0,1.055],[.19,.89],[1.2,.89]]],[10,0,0,.2,.6,80,.6,.56,2,[[.36,1],[.47,.8],[1.2,.8]],.55],[11,0,0,.45,.3,180,.5,.56,1.568,[[-.2,.93],[1.2,.93]]],[15,2,0,.58,.5,270,.5,.6,1.818,[[0,1.1],[.17,.93],[1.2,.93]]],[13,2,0,.5,.85,0,.5,.62,1.471,[[.265,1],[.29,.96],[1.2,.96]]],[14,2,0,.25,.55,90,.5,.6,1.389,[[.1,1],[.14,.96],[.82,.96],[.856,1]]],[25,5,0,.5,.2,180,.5,.62,1.633,[[-.2,.92],[1.2,.92]]],[28,5,0,.45,.35,200,.5,.53,1.871,[[-.2,.84],[.71,.84],[.82,1]]],[26,5,0,.5,.75,0,.5,.5,1.559,[[-.2,.84],[1.2,.84]]],[17,3,0,.5,.2,180,.5,.6,1.531,[[-.2,.92],[.8,.92],[1,1.13]]],[20,3,0,.75,.25,225,.5,.58,1.257,[[0,1.057],[.63,.93],[1,1.025]]],[22,3,0,.5,.75,0,.5,.5,1.444,[[-.2,.86],[1.2,.86]]],[24,8,2.83,.7,.5,270,.5,.55,1.541,[[0,1.037],[.12,.92],[.8,.92],[1,1.167]]],[37,7,4.9,.7,.4,250,.45,.48,1.957,[[0,1.07],[.27,.715],[.6,.715],[.675,.87],[1.2,.87]]],[33,7,3.63,.75,.5,270,.6,.5,1.118,[[0,1.18],[.3,.84],[.82,.84],[1,1.118]]],[38,9,0,.7,.5,270,.5,.5,1.047,[[.15,1],[.2,.93],[.82,.93],[.872,1]]]],"121":[[24,6,0,.5,.85,0,.5,.63,2.471,[[0,.843],[.1,.8],[.89,.8],[1,.848]]],[23,6,0,.62,.12,180,.5,.62,2.05,[[0,.985],[.262,.905,1],[.262,.858],[.41,.82],[.63,.838],[1,.87]]],[4,0,0,.45,.25,180,.5,.6,1.444,[[-.2,.87],[1.2,.87]]],[7,0,0,.2,.5,80,.5,.58,.714,[[0,1.03],[.4,.93],[1,1.014]]],[5,0,0,.6,.25,150,.5,.58,.973,[[0,1.167],[.42,.95],[1,1.023]]],[11,2,0,.3,.55,90,.5,.56,1.162,[[-.2,.93],[1.2,.93]]],[8,2,0,.6,.42,270,.5,.53,.775,[[0,.99],[.07,.93],[.8,.93],[1,1.18]]],[9,2,0,.62,.5,260,.5,.55,.95,[[.15,1],[.19,.95],[1.2,.95]]],[19,5,0,.5,.8,0,.5,.62,1.448,[[-.2,.91],[1.2,.91]]],[20,5,0,.6,.75,330,.5,.6,1.152,[[0,1.034],[.3,.93],[1,.983]]],[12,3,0,.5,.8,0,.5,.6,1.281,[[0,1.03],[.13,.92],[.9,.92],[1,1]]],[13,3,0,.7,.75,315,.5,.6,1.25,[[0,1.19],[.5,.88],[1,.92]]],[14,3,0,.8,.3,230,.5,.6,2,[[0,.875],[1,.816]]],[18,8,3.27,.7,.5,270,.5,.52,1.195,[[0,1.03],[.1,.93],[.83,.93],[1,1.14]]],[29,7,5.16,.25,.55,90,.5,.52,1.125,[[0,1.126],[.17,.92],[.86,.92],[1,1.076]]],[26,7,3.63,.75,.5,270,.5,.5,1.286,[[-.2,.85],[.82,.85],[1,1.047]]],[31,9,0,.7,.5,270,.51,.5,1.068,[[.24,1],[.27,.94],[.75,.94],[.78,1]]]],"74a":[[3,6,0,.8,.12,180,.55,.66,2.2,[[0,.971],[.25,.86],[.64,.86],[.672,.93],[1.2,.93]]],[4,6,0,.9,.6,270,.55,.66,1.786,[[0,.96],[.17,.89],[.52,.89],[.535,.8],[.69,.8],[1,.96]]],[8,0,0,.5,.8,0,.5,.62,1.321,[[-.2,.9],[1.2,.9]]],[7,0,0,.3,.7,60,.5,.6,1.25,[[0,1.075],[.6,.84],[1,.864]]],[9,0,0,.5,.25,180,.5,.6,.892,[[-.2,.97],[1.2,.97]]],[11,2,0,.5,.8,0,.5,.58,.974,[[-.2,.97],[1.2,.97]]],[10,2,0,.3,.7,45,.5,.57,1,[[0,1.14],[.5,.95],[1,1.04]]],[13,3,0,.5,.2,180,.5,.62,1.118,[[0,1.19],[.2,.96],[.87,.96],[1,1.08]]],[14,3,0,.35,.25,160,.5,.62,1.242,[[0,1.07],[.13,.95],[1.2,.95]]],[15,3,0,.5,.75,0,.5,.55,1.41,[[-.2,.94],[1.2,.94]]],[18,7,0,.5,.2,180,.5,.52,1.167,[[-.2,.94],[1.2,.94]]],[17,7,0,.85,.35,270,.5,.52,1.146,[[-.2,.93],[.85,.93],[1,1.106]]],[20,9,0,.5,.3,180,.5,.55,1.325,[[-.2,.95],[1.2,.95]]]],"74b":[[17,6,0,.68,.48,90,.5,.66,2,[[0,.966],[.1,.905],[.93,.905],[1,.945]]],[16,6,0,.88,.78,270,.52,.67,2.692,[[0,.975],[.28,.81],[.5,.8,1],[.5,.92],[1.2,.92]]],[3,0,0,.5,.25,180,.5,.6,1.333,[[-.2,.9],[1.2,.9]]],[8,0,0,.65,.75,330,.5,.6,1.65,[[0,.84],[.22,.8],[1,.903]]],[5,0,0,.35,.5,90,.5,.58,1.297,[[-.2,.95],[1.2,.95]]],[6,2,0,.2,.5,90,.5,.58,.919,[[.17,1],[.21,.95],[.87,.95],[.92,1]]],[7,2,0,.5,.3,180,.5,.58,1.054,[[.17,1],[.21,.95],[1.2,.95]]],[10,3,0,.5,.8,0,.5,.62,1.129,[[0,1.05],[.14,.93],[1.2,.93]]],[11,3,0,.35,.5,90,.5,.6,1.429,[[-.2,.95],[1.2,.95]]],[13,3,0,.22,.35,140,.5,.6,1.656,[[0,.757],[1,.964]]],[18,7,0,.85,.6,270,.5,.55,1.237,[[0,1.063],[.13,.93],[1.2,.93]]],[19,7,0,.6,.85,0,.5,.55,1.2,[[-.2,.95],[.75,.95],[1,1.35]]],[20,9,0,.5,.7,0,.5,.5,1.055,[[.17,1],[.2,.955],[.8,.955],[.83,1]]]]};
const WK_L=6400, WK_T=1400, WK_S=WK_L-WK_T, WK_K=.12; // жизнь кадра, наплыв на следующий и шаг между кадрами, мс; путь камеры за кадр в долях расстояния до дальней стены
const WK_RNS={0:'Общие комнаты',3:'Спальни',4:'Мастер-спальни',5:'Детские',7:'Санузлы',8:'Гардеробы'}; // подпись кнопки, под которой несколько комнат одного вида
const WK_SEQ=[6,0,1,2,4,3,5,8,7,9]; // порядок комнат у квартиры без своего альбома: холл, общая, кухня, спальни, детская, гардероб, санузлы, прачечная
let WKS=null, wkFrom=null, wkRz=0, wkX=null;
// Комната из одного кадра. Пол, потолок и каждая стена лежат на своей плоскости, камера идёт вглубь.
// a: {vx, vy — точка, куда смотрит камера (доли кадра); k — высота потолка над горизонтом в высотах камеры;
//     fl — линия, где стены встают на пол: [[x,y],…] слева направо, доли кадра; третье число 1 у точки значит,
//     что до следующей точки стены нет (ближняя стена заслоняет дальнюю)}. Без fl кадр остаётся плоским.
function wkBox(src, a, w, h){
  const f=w, vx=a.vx*w, vy=a.vy*h, el=document.createElement('div'), o=1.5;
  el.className='wk-box'; el.style.cssText=`position:absolute;left:0;top:0;width:${w}px;height:${h}px;overflow:hidden`;
  const det=m=>{ const [a,b,c,d,e,f2,g,h2,i,j,k,l,mm,n,o2,p]=m; return a*(f2*(k*p-l*o2)-g*(j*p-l*n)+h2*(j*o2-k*n))-b*(e*(k*p-l*o2)-g*(i*p-l*mm)+h2*(i*o2-k*mm))+c*(e*(j*p-l*n)-f2*(i*p-l*mm)+h2*(i*n-j*mm))-d*(e*(j*o2-k*n)-f2*(i*o2-k*mm)+g*(i*n-j*mm)); };
  // столбец оси z свободен (у плоского слоя z = 0): берём такой, чтобы матрица не вырождалась, иначе браузер не рисует слой
  const fix=m=>{ let best=m, bd=0; [[0,0,1,0],[0,0,0,1],[1,0,0,0],[0,1,0,0]].forEach(z=>{ const t=[...m.slice(0,8),...z,...m.slice(12)], s=Math.hypot(...t.slice(0,4))*Math.hypot(...t.slice(4,8))*Math.hypot(...t.slice(12)), q=Math.abs(det(t))/(s||1); if(q>bd){ bd=q; best=t; } }); return best; };
  // многоугольник обрезаем по кадру: слой занимает только свою часть картинки
  const cut=poly=>{ const E=[[p=>p[0]>=0,(p,q)=>[0,p[1]+(q[1]-p[1])*(0-p[0])/(q[0]-p[0])]],[p=>p[0]<=w,(p,q)=>[w,p[1]+(q[1]-p[1])*(w-p[0])/(q[0]-p[0])]],[p=>p[1]>=0,(p,q)=>[p[0]+(q[0]-p[0])*(0-p[1])/(q[1]-p[1]),0]],[p=>p[1]<=h,(p,q)=>[p[0]+(q[0]-p[0])*(h-p[1])/(q[1]-p[1]),h]]];
    for(const [inn,x] of E){ const r=[]; for(let i=0;i<poly.length;i++){ const p=poly[i], q=poly[(i+1)%poly.length], pi=inn(p), qi=inn(q); if(pi) r.push(p); if(pi!==qi) r.push(x(p,q)); } poly=r; if(!poly.length) break; } return poly; };
  const mk=(m,poly)=>{ let L=0, T=0, W=w, Hh=h, cp='';
    if(poly){ poly=cut(poly); if(poly.length<3) return; const xs=poly.map(p=>p[0]), ys=poly.map(p=>p[1]); L=Math.floor(Math.min(...xs)); T=Math.floor(Math.min(...ys)); W=Math.ceil(Math.max(...xs))-L; Hh=Math.ceil(Math.max(...ys))-T; if(W<1||Hh<1) return;
      cp=`;clip-path:polygon(${poly.map(p=>(p[0]-L).toFixed(1)+'px '+(p[1]-T).toFixed(1)+'px').join(',')})`; }
    const d=document.createElement('div'); d.style.cssText=`position:absolute;left:${L}px;top:${T}px;width:${W}px;height:${Hh}px;background:url("${src}") ${-L}px ${-T}px/${w}px ${h}px no-repeat;transform-origin:${(vx-L).toFixed(2)}px ${(vy-T).toFixed(2)}px`+cp; d.m=m?`matrix3d(${fix(m).map(v=>+v.toPrecision(7)).join(',')})`:''; el.append(d); };
  if(!a.fl) mk(null,null);
  else{
    const far=4*(w+h), P=a.fl.map(p=>[p[0]*w,p[1]*h]), J=a.fl.map(p=>!!p[2]), n=P.length, H=Math.min(...P.map(p=>p[1]-vy)), Hc=a.k*H, top=p=>vy-(p[1]-vy)*a.k;
    // крайние отрезки продолжаем далеко за кадр (стена идёт к камере); если отрезок поднимается к горизонту, останавливаемся заранее
    const ext=(p,q)=>{ const dx=p[0]-q[0], dy=p[1]-q[1], tx=dx<0?(q[0]+1.5*w)/-dx:dx>0?(2.5*w-q[0])/dx:1e9, ty=dy>0?(4*h-q[1])/dy:dy<0?(q[1]-vy-.5*H)/-dy:1e9, t=Math.max(1,Math.min(tx,ty)); return [q[0]+dx*t,q[1]+dy*t]; };
    P[0]=ext(P[0],P[1]); P[n-1]=ext(P[n-1],P[n-2]);
    const geo=(p,q)=>{ const u1=p[0]-vx, v1=p[1]-vy, u2=q[0]-vx, v2=q[1]-vy, X1=u1*H/v1, Z1=f*H/v1, X2=u2*H/v2, Z2=f*H/v2; let nx=Z2-Z1, nz=-(X2-X1), c=nx*X1+nz*Z1; if(c<0){ nx=-nx; nz=-nz; c=-c; } const s=1/Math.hypot(nx,nz); return {nx:nx*s,nz:nz*s,c:c*s,d:Math.min(v1,v2)}; };
    // стена, которая почти проходит через камеру, при движении вывернулась бы: её не строим, а её полоску отдаём ближней стене
    for(let i=0;i<n-1;i++){ const g=geo(P[i],P[i+1]); if(J[i] || g.c<g.nz*.4*f){ J[i]=true; if(P[i][1]<P[i+1][1]) P[i+1][0]=P[i][0]; else P[i][0]=P[i+1][0]; } }
    // у разрыва дальняя стена, пол и потолок уходят под ближнюю стену, чтобы при движении не открылась пустота
    const E=.06*w, grow=(a2,b2)=>{ const dx=a2[0]-b2[0]; if(Math.abs(dx)<1e-6) return a2; const t=E/Math.abs(dx); return [a2[0]+dx*t,a2[1]+(a2[1]-b2[1])*t]; };
    const Pf=P.map(p=>p.slice());
    for(let i=0;i<n-1;i++) if(J[i]){ const a2=P[i], b2=P[i+1];
      if(a2[1]<b2[1]){ const A=i>0?grow(a2,P[i-1]):[a2[0]+E,a2[1]], c2=P[i+2]||[b2[0]+1,b2[1]], t=(A[0]-b2[0])/((c2[0]-b2[0])||1); Pf[i]=A; Pf[i+1]=[A[0],b2[1]+(c2[1]-b2[1])*t]; }
      else{ const B=i<n-2?grow(b2,P[i+2]):[b2[0]-E,b2[1]], c2=P[i-1]||[a2[0]-1,a2[1]], t=(B[0]-a2[0])/((c2[0]-a2[0])||1); Pf[i+1]=B; Pf[i]=[B[0],a2[1]+(c2[1]-a2[1])*t]; } }
    mk([H,0,0,0, 0,H,f,1, 0,0,1,0, 0,0,-f*H,0],[...Pf.map(p=>[p[0],p[1]-o]),[P[n-1][0]+far,h+far],[P[0][0]-far,h+far]]);
    mk([Hc,0,0,0, 0,Hc,-f,-1, 0,0,1,0, 0,0,-f*Hc,0],[...Pf.map(p=>[p[0],top(p)+o]),[P[n-1][0]+far,-far],[P[0][0]-far,-far]]);
    const walls=[];
    for(let i=0;i<n-1;i++){ if(J[i]) continue; const p=P[i], q=P[i+1], g=geo(p,q);
      walls.push({i,p:p.slice(),q:q.slice(),m:[g.c,0,f*g.nx,g.nx, 0,g.c,0,0, 0,0,1,0, 0,0,f*(g.nz*f-g.c),g.nz*f],d:g.d}); }
    for(const W2 of walls){ const i=W2.i; if(i>0&&J[i-1]&&P[i][1]<P[i-1][1]) W2.p=grow(P[i],P[i+1]); if(i<n-2&&J[i+1]&&P[i+1][1]<P[i+2][1]) W2.q=grow(P[i+1],P[i]); }
    walls.sort((x,y)=>x.d-y.d).forEach(W2=>{ const p=W2.p, q=W2.q; mk(W2.m,[[p[0]-o,p[1]],[q[0]+o,q[1]],[q[0]+o,top(q)],[p[0]-o,top(p)]]); });
  }
  // камера: k — доля пути до дальней стены. У каждого слоя своё полное преобразование: общий 3D-контекст не нужен,
  // браузер не сортирует слои по глубине. Вбок камеру не двигаем: боковые стены стоят слишком близко к ней
  el.cam=k=>{ const t=`perspective(${f}px) translate3d(0,0,${(k*f).toFixed(2)}px) `; for(const d of el.children) d.style.transform=t+d.m; };
  el.cam(0); return el;
}
const wkSrc = v => `img/w-${v.k}-${String(v.p).padStart(2,'0')}.webp`;
// из какого альбома кадры: у блоков «В» и «З» свой, остальным подбираем по числу комнат и площади
const wkAlb = x => x.lay ? x.lay.k : x.rooms>2||x.ph ? '120' : x.area<80 ? '74a' : '88a';
// контур комнаты точками: в чертежах контуры записаны командами M, h, v, l
const wkPts = d => { let x=0, y=0, m; const P=[], re=/([MLHVmlhv])([^MLHVmlhvZz]*)/g;
  while(m=re.exec(d)){ const c=m[1], n=(m[2].match(/-?\d*\.?\d+/g)||[]).map(Number), rel=c>='a', two='MLml'.includes(c);
    for(let i=0;i<n.length;i+=two?2:1){ if(two){ x=(rel?x:0)+n[i]; y=(rel?y:0)+n[i+1]; } else if(c==='H'||c==='h') x=(rel?x:0)+n[i]; else y=(rel?y:0)+n[i]; P.push([x,y]); } }
  return P; };
const wkIn = (P,x,y) => { let c=false; for(let i=0,j=P.length-1;i<P.length;j=i++){ const a=P[i], b=P[j]; if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]) c=!c; } return c; };
// маршрут: список кадров {альбом, страница, номер комнаты в чертеже квартиры, свой ли альбом, строка разметки}
function wkRoute(x){
  const R=planOf(x.id).X.R, V=[];
  if(x.lay){ // свой альбом: порядок из разметки, комнату находим по виду, а при двух одинаковых по площади
    WKA[x.lay.k].forEach(row=>{ const c=R.map((r,i)=>[r,i]).filter(q=>q[0][0]===row[1]); if(!c.length) return;
      if(row[2]) c.sort((p,q)=>Math.abs(p[0][1]-row[2])-Math.abs(q[0][1]-row[2]));
      V.push({k:x.lay.k,p:row[0],ri:c[0][1],own:true,row}); });
    return V;
  }
  // пример: комнаты идут по плану квартиры, кадры берём у комнат того же вида. Сначала из одного альбома, чтобы стиль был один; вторая спальня или санузел берут соседний альбом
  const A=wkAlb(x), order=A==='120'?['120','121','88a','88b','74a','74b']:A==='74a'?['74a','74b','88a','88b','120','121']:['88a','88b','74a','74b','120','121'], G=[], seen={};
  order.forEach(k=>WKA[k].forEach(row=>{ const key=k+':'+row[1]+':'+row[2]; let g=G.find(q=>q.key===key); if(!g) G.push(g={key,k,t:row[1],rows:[],used:0}); g.rows.push(row); }));
  const take=(t,n)=>{ const c=G.filter(g=>g.t===t).sort((p,q)=>p.used-q.used); if(!c.length) return []; c[0].used++; return c[0].rows.slice(0,n).map(row=>[c[0].k,row]); };
  R.map((r,i)=>({r,i})).filter(q=>WK_SEQ.includes(q.r[0])&&!(q.r[0]===7&&q.r[1]<2.5)) // гостевой санузел меньше 2,5 м² не показываем: кадров таких комнат в альбомах нет
    .sort((p,q)=>WK_SEQ.indexOf(p.r[0])-WK_SEQ.indexOf(q.r[0])||q.r[1]-p.r[1]).forEach(({r,i})=>{
      const t=r[0], nth=seen[t]=(seen[t]||0)+1, n=t===6?(r[1]>=20?2:1):t>6?1:nth===1?2:1; // по два кадра на главные комнаты, по одному на остальные
      let got=take(t===4?3:t===1?0:t,n); if(!got.length&&t===5) got=take(3,n); if(t===1) got=[got[0],...take(2,1)].filter(Boolean);
      got.forEach(([k,row])=>V.push({k,p:row[0],ri:i,own:false,row})); });
  return V;
}
// место камеры на плане. В своей квартире точка стоит там, откуда снят кадр; в примере стоит на подписи комнаты, без направления
function wkAt(S,v){ const r=S.X.R[v.ri]; if(!v.own) return {x:r[3],y:r[4]};
  const P=wkPts(r[2]), xs=P.map(q=>q[0]), ys=P.map(q=>q[1]), x0=Math.min(...xs), y0=Math.min(...ys), d=S.mx?360-v.row[5]:v.row[5];
  let x=x0+v.row[3]*(Math.max(...xs)-x0), y=y0+v.row[4]*(Math.max(...ys)-y0);
  // у комнаты с вырезом или на этаже с другой формой комнаты место из разметки может попасть за стену: тогда точку подвигаем к середине комнаты, пока она вместе с запасом в 25 см не встанет внутрь
  const ok=(x,y)=>[[0,0],[10,0],[-10,0],[0,10],[0,-10]].every(q=>wkIn(P,x+q[0],y+q[1]));
  for(let t=1;t<=20&&!ok(x,y);t++){ x+=(r[3]-x)*t/20; y+=(r[4]-y)*t/20; }
  return {x,y,d:S.my?(540-d)%360:d}; }
const wkLoad = (S,i) => i<0||i>=S.V.length ? Promise.resolve(false) : S.pr[i]||(S.pr[i]=new Promise(ok=>{ const im=new Image(); S.im[i]=im;
  im.onload=()=>(im.decode?im.decode().catch(()=>{}):Promise.resolve()).then(()=>ok(true)); im.onerror=()=>{ S.pr[i]=null; ok(false); }; im.src=wkSrc(S.V[i]); }));
// кадр на сцене: окно по размеру видимой части, внутри комната из плоскостей
function wkMake(i,t){
  const S=WKS, v=S.V[i], im=S.im[i], SW=S.st.clientWidth, SH=S.st.clientHeight, pw=im.naturalWidth||1200, ph=im.naturalHeight||1200, a=v.row;
  // кадр вписан в сцену, но может немного обрезаться по краям: так он крупнее, а комната остаётся целой
  const sc=Math.min(Math.max(SW/pw,SH/ph),Math.min(SW/pw,SH/ph)*1.14), w=Math.round(pw*sc), h=Math.round(ph*sc), vw=Math.min(w,SW), vh=Math.min(h,SH);
  const el=document.createElement('div'); el.className='wk-v'; el.style.cssText=`left:${Math.round((SW-vw)/2)}px;top:${Math.round((SH-vh)/2)}px;width:${vw}px;height:${vh}px`;
  const box=wkBox(wkSrc(v),{vx:a[6],vy:a[7],k:a[8],fl:a[9]},w,h), flip=S.mx&&v.own; box.style.left=Math.round((vw-w)/2)+'px'; box.style.top=Math.round(Math.max(vh-h,Math.min(0,vh*.56-a[7]*h)))+'px'; // если кадр выше окна, линия взгляда встаёт чуть ниже середины: потолок обрезается раньше пола
  if(flip) box.style.transform='scaleX(-1)'; // в блоке «З» планировка зеркальная: кадр отражаем, чтобы он сходился с планом
  el.append(box); const n={i,el,box,flip,t:t||0,K:S.calm?0:WK_K*(a[10]||1),sw:SW,sh:SH}; box.cam(n.K*n.t/WK_L); return n;
}
// фон сцены: тот же кадр, сильно размытый и затемнённый. У узкого кадра поля по бокам не остаются пустыми, а смена кадров разного формата идёт без резкого края.
// Кадр уменьшаем до маленького холста, размываем и затемняем по точкам один раз, а браузер только растягивает готовую картинку:
// фильтр CSS на слое во всю сцену пересчитывался бы на каждом кадре движения
function wkAmb(n){
  const S=WKS, A=S.am, im=S.im[n.i]; if(!A||!A.length||!im) return; const c=A[S.ai=1-S.ai], g=c.getContext('2d',{willReadFrequently:true}), w=c.width, h=c.height, pw=im.naturalWidth||1, ph=im.naturalHeight||1;
  const sc=Math.max(n.sw/pw,n.sh/ph), dw=pw*sc*w/n.sw, dh=ph*sc*h/n.sh; // кадр закрывает сцену целиком, холст повторяет её пропорции
  try{
    g.setTransform(1,0,0,1,0,0); g.clearRect(0,0,w,h); if(n.flip) g.setTransform(-1,0,0,1,w,0); g.drawImage(im,(w-dw)/2,(h-dh)/2,dw,dh);
    const d=g.getImageData(0,0,w,h), a=d.data, t=new Float32Array(w*h*3), u=new Float32Array(w*h*3), r=4, q=2*r+1;
    for(let i=0,j=0;i<a.length;i+=4,j+=3){ t[j]=a[i]; t[j+1]=a[i+1]; t[j+2]=a[i+2]; }
    const blur=(s,o,dx,dy)=>{ for(let y=0;y<h;y++) for(let x=0;x<w;x++){ let R=0,G=0,B=0; for(let k=-r;k<=r;k++){ const j=(Math.min(h-1,Math.max(0,y+k*dy))*w+Math.min(w-1,Math.max(0,x+k*dx)))*3; R+=s[j]; G+=s[j+1]; B+=s[j+2]; } const i=(y*w+x)*3; o[i]=R/q; o[i+1]=G/q; o[i+2]=B/q; } };
    for(let k=0;k<3;k++){ blur(t,u,1,0); blur(u,t,0,1); } // три прохода усреднения дают мягкое размытие без квадратов
    for(let i=0,j=0;i<a.length;i+=4,j+=3){ const l=.3*t[j]+.59*t[j+1]+.11*t[j+2]; a[i]=(l+(t[j]-l)*.85)*.4; a[i+1]=(l+(t[j+1]-l)*.85)*.4; a[i+2]=(l+(t[j+2]-l)*.85)*.4; a[i+3]=255; } // чуть меньше цвета и 40 % яркости
    g.setTransform(1,0,0,1,0,0); g.putImageData(d,0,0);
  }catch(e){ return; }
  c.style.transition='none'; c.classList.remove('on'); c.parentNode.append(c); c.getBoundingClientRect(); c.style.transition=''; c.classList.add('on'); // новый фон проявляется поверх прежнего
}
// один шаг показа: ход камеры, наплыв уходящего кадра, полоска комнаты, переход к следующему кадру
function wkTick(now){
  const S=WKS; if(!S) return; S.raf=0;
  const real=Math.min(64,now-(S.last||now)); S.last=now;
  const go=S.play&&!S.done?1:0; S.sp+=Math.sign(go-S.sp)*Math.min(Math.abs(go-S.sp),real/(go?700:400)); // ход набирается и гаснет плавно: пуск и пауза без рывка
  const c=S.cur, o=S.old, dt=real*S.sp;
  if(c){ c.t=Math.min(c.t+dt,WK_L); c.box.cam(c.K*c.t/WK_L); }
  if(o){ o.t=Math.min(o.t+dt,WK_L); o.box.cam(o.K*o.t/WK_L); o.f+=real; const q=Math.min(1,o.f/o.d), e=q*q*(3-2*q);
    o.el.style.opacity=(1-e).toFixed(3); if(o.dx) o.box.style.transform=`translateX(${(-o.dx*e*2.5).toFixed(3)}%)`+(o.flip?' scaleX(-1)':'');
    if(q>=1){ o.el.remove(); S.old=null; } }
  wkBar();
  if(go&&c&&!S.old&&S.want===S.i){ if(S.i<S.V.length-1){ if(c.t>=WK_S) wkShow(S.i+1); } else if(c.t>=WK_L) wkEnd(); }
  if(WKS===S&&(S.sp>0||go||S.old)) S.raf=requestAnimationFrame(wkTick); else S.last=0;
}
const wkKick = () => { const S=WKS; if(S&&!S.raf){ S.last=0; S.raf=requestAnimationFrame(wkTick); } };
// показать кадр i: сначала картинка должна загрузиться, до этого на сцене остаётся прежний кадр
function wkShow(i,fast){
  const S=WKS; if(!S||!S.V||i<0||i>=S.V.length) return;
  const ld=S.z.querySelector('[data-wk-ld]'); S.want=i; S.bad=null; clearTimeout(S.lt);
  S.lt=setTimeout(()=>{ if(WKS===S&&S.want===i&&S.i!==i){ ld.textContent='Загружаем…'; ld.hidden=false; } },700);
  wkLoad(S,i).then(ok=>{ if(WKS!==S||S.want!==i) return; clearTimeout(S.lt);
    if(!ok){ S.want=S.i; S.bad=i; S.play=false; wkBtn(); ld.textContent='Изображение не загрузилось. Проверьте связь и запустите показ ещё раз или откройте следующий кадр.'; ld.hidden=false; return; }
    ld.hidden=true; wkSwap(i,fast); wkLoad(S,i+1); });
}
function wkSwap(i,fast){
  const S=WKS, was=S.cur, v=S.V[i]; if(S.old){ S.old.el.remove(); S.old=null; }
  const n=wkMake(i,0);
  if(was){ const pv=S.V[was.i]; let dx=0;
    // в той же комнате камера поворачивается: уходящий кадр чуть съезжает в сторону поворота
    if(v.own&&pv.own&&v.ri===pv.ri){ const d=((v.row[5]-pv.row[5])%360+540)%360-180; if(Math.abs(d)>=45) dx=(d>0?1:-1)*(S.mx?-1:1); }
    was.f=0; was.d=S.calm?220:fast?520:WK_T; was.dx=S.calm?0:dx; S.old=was; S.vs.insertBefore(n.el,was.el); }
  else{ n.el.classList.add('in'); S.vs.append(n.el); }
  S.cur=n; S.i=i; wkAmb(n); wkInfo(); wkKick();
}
// подпись, счётчик, комнаты и план под текущий кадр
function wkInfo(){
  const S=WKS, v=S.V[S.i], q=s=>S.z.querySelector(s);
  S.caps.forEach((c,j)=>c.classList.toggle('on',j===v.ci)); q('[data-wk-sr]').textContent=S.caps[v.ci].textContent;
  q('[data-wk-n]').textContent=`${S.i+1} из ${S.V.length}`;
  S.gi=S.G.findIndex(g=>S.i>=g.from&&S.i<g.from+g.n); S.bp=-1;
  S.chips.forEach((b,j)=>{ b.classList.toggle('on',j===S.gi); b.classList.toggle('was',j<S.gi); b.setAttribute('aria-current',j===S.gi?'true':'false'); });
  const b=S.chips[S.gi], row=b.parentNode; if(row.scrollWidth>row.clientWidth) row.scrollTo({left:b.offsetLeft-(row.clientWidth-b.offsetWidth)/2,behavior:S.calm?'auto':'smooth'});
  wkBar(); wkPlan();
}
// полоска под названием комнаты: сколько её кадров уже прошло
function wkBar(){ const S=WKS, c=S.cur; if(!c||S.gi==null||S.gi<0) return; const g=S.G[S.gi], q=Math.min(1,(S.i-g.from+(S.calm?1:Math.min(1,c.t/WK_S)))/g.n);
  if(Math.abs(q-S.bp)>.002){ S.bp=q; S.chips[S.gi].lastChild.style.transform=`scaleX(${q.toFixed(3)})`; } }
// план: комната текущего кадра залита в полный цвет, точка стоит на месте камеры и показывает, куда она смотрит
function wkPlan(){
  const S=WKS; if(!S||!S.V) return; const pl=S.pl, sv=pl.querySelector('.pl-in svg'), pm=pl.pm, v=S.V[S.i]; if(!sv||!pm||!v) return;
  pl.querySelectorAll('.r').forEach(e=>{ const ri=+e.dataset.ri; e.classList.toggle('on',ri===v.ri); e.classList.toggle('go',S.V.some(q=>q.ri===ri)); });
  let d=sv.querySelector('.wk-dot'); const fresh=!d;
  if(fresh){ const n=q=>(q/pm.k).toFixed(2); // точка и конус нарисованы внутри чертежа, а размеры у них в точках экрана
    sv.insertAdjacentHTML('beforeend',`<defs><radialGradient id="wk-g" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="${n(56)}"><stop offset="0" stop-color="#1F1D1C" stop-opacity=".62"/><stop offset="1" stop-color="#1F1D1C" stop-opacity=".04"/></radialGradient><clipPath id="wk-c"><path/></clipPath></defs><g class="wk-dot"><g clip-path="url(#wk-c)"><path class="wk-m wk-cn" fill="url(#wk-g)" d="M0 0L${n(-25.4)} ${n(-49.9)}A${n(56)} ${n(56)} 0 0 1 ${n(25.4)} ${n(-49.9)}Z"/></g><circle class="wk-m" r="${n(7)}" stroke-width="${n(2)}"/></g>`);
    d=sv.querySelector('.wk-dot'); }
  const cone=d.firstChild.firstChild, dot=d.lastChild, a=wkAt(S,v), put=()=>{ const at=`translate(${pm.x(a.x).toFixed(1)}px,${pm.y(a.y).toFixed(1)}px)`;
    dot.style.transform=at; d.classList.toggle('nc',a.d==null); if(a.d!=null) S.ang+=((a.d-S.ang)%360+540)%360-180; cone.style.transform=`${at} rotate(${S.ang.toFixed(1)}deg)`;
    const r=pl.querySelector(`.r[data-ri="${v.ri}"]`), c=sv.querySelector('#wk-c path'); // конус взгляда обрезан стенами своей комнаты: сквозь стену камера не смотрит
    if(r){ c.setAttribute('d',r.getAttribute('d')); c.setAttribute('transform',[r.parentNode.parentNode.getAttribute('transform'),r.parentNode.getAttribute('transform')].filter(Boolean).join(' ')); } };
  const jump=()=>{ d.classList.add('nt'); put(); d.getBoundingClientRect(); d.classList.remove('nt','off'); };
  clearTimeout(S.mt);
  if(fresh||S.calm||S.ri==null) jump(); // первый кадр и перерисованный план: точка встаёт сразу
  else if(S.ri!==v.ri){ d.classList.add('off'); S.mt=setTimeout(()=>{ if(WKS===S) jump(); },280); } // в другую комнату точка не едет сквозь стены: гаснет и появляется на новом месте
  else put(); // в той же комнате плавно переходит и поворачивается
  S.ri=v.ri;
}
function wkBtn(){ const S=WKS; if(!S) return; const on=S.play&&!S.done, b=S.z.querySelector('.wk-ct [data-wk-play]');
  b.innerHTML=on?ico.pause:ico.play; b.setAttribute('aria-label',S.done?'Пройти ещё раз':on?'Пауза':'Продолжить показ');
  S.z.classList.toggle('paused',!on); S.z.querySelector('[data-wk-sr]').setAttribute('aria-live',on?'off':'polite'); } // пока показ идёт сам, подписи вслух не читаются
function wkPlay(){ const S=WKS; if(!S||!S.V||S.calm) return; if(S.done){ wkAgain(0); return; } S.play=!S.play; wkBtn(); if(S.play&&S.i<0) wkShow(0,true); wkKick(); }
function wkEnd(){ const S=WKS; S.done=true; S.z.querySelector('[data-wk-ld]').hidden=true; S.z.querySelector('[data-wk-end]').hidden=false; wkBtn(); }
function wkAgain(i){ const S=WKS; if(!S||!S.V) return; S.done=false; S.z.querySelector('[data-wk-end]').hidden=true; if(!S.calm) S.play=true; wkBtn(); wkShow(i,true); }
function wkStep(d){ const S=WKS; if(!S||!S.V) return; if(S.done){ if(d<0) wkAgain(S.V.length-1); return; }
  const bad=S.bad, j=(bad!=null?bad:S.want>=0?S.want:S.i)+d; // после сбоя шаг считается от кадра, который не загрузился: «дальше» и «назад» его пропускают
  if(j>=S.V.length){ if(S.i===S.V.length-1||bad===S.V.length-1) wkEnd(); return; } wkShow(Math.max(0,j),true); }
function wkGo(i){ const S=WKS; if(!S||!S.V||!S.V[i]) return; if(S.done) wkAgain(i); else wkShow(i,true); }
function wkOpen(id,from){
  const x=byId(id), z=$('[data-wk]'); if(!x||!z||WKS) return;
  WKS={x,z}; wkFrom=from; z.classList.add('open'); document.body.classList.add('wk-open'); try{ history.pushState({...(history.state||{}),wk:1},''); }catch(e){}
  const ts=$('.toast'), S=WKS, ld=z.querySelector('[data-wk-ld]'); if(ts) ts.classList.remove('on');
  z.querySelector('[data-wk-f]').innerHTML=`${kindT(x)}<br>Блок ${blkQ(x.block)} ${x.floor}&nbsp;этаж`;
  // браузер умеет WebGL 2: открываем квартиру в 3D, по ней можно ходить. Иначе показ кадров, как раньше
  if(w3Can()){ z.classList.add('w3'); planLoad().then(()=>{ if(WKS===S) w3Start(S); }).catch(()=>{ if(WKS===S){ ld.textContent='План не загрузился. Закройте показ и откройте его ещё раз.'; ld.hidden=false; } }); return; }
  wkFrames(S);
}
function wkFrames(S){
  const z=S.z, ld=z.querySelector('[data-wk-ld]');
  // фокус встаёт на паузу: пробел и Enter сразу останавливают показ. Если движение в системе отключено, кнопки паузы нет, и фокус на крестике
  const calm=heroCalm(); z.classList.toggle('calm',calm); z.querySelector(calm?'[data-wk-close]':'.wk-ct [data-wk-play]').focus({preventScroll:true});
  planLoad().then(()=>{ if(WKS===S) wkStart(S); }).catch(()=>{ if(WKS===S){ ld.textContent='План не загрузился. Закройте показ и откройте его ещё раз.'; ld.hidden=false; } });
}
function wkStart(S){
  const x=S.x, z=S.z, o=planOf(x.id), V=wkRoute(x), calm=heroCalm(), q=s=>z.querySelector(s), X=o.X, G=[];
  // кнопки комнат: подряд идущие комнаты одного вида (две детские, три санузла) стоят под одной кнопкой, иначе у большой квартиры список вытесняет план
  V.forEach((v,i)=>{ const t=X.R[v.ri][0], g=G[G.length-1]; if(g&&g.t===t){ g.n++; if(!g.rs.includes(v.ri)) g.rs.push(v.ri); } else G.push({t,from:i,n:1,rs:[v.ri]}); });
  // подписи: название и площадь комнаты, под ними примечание к кадру. Подписи всего маршрута занимают одно место, поэтому план под ними не прыгает
  const C=[]; V.forEach(v=>{ const r=X.R[v.ri], note=!v.own?'Пример оформления':x.bal&&r[0]===3&&x.lay.bed?`В&nbsp;альбоме спальня без балкона, ${num(x.lay.bed[0])}&nbsp;м². В&nbsp;этой квартире ${num(x.lay.bed[1])}&nbsp;м² и&nbsp;балкон.`:'',
    h=`<h2>${RN[r[0]]}</h2><p>${m2(r[1])}</p>${note?`<p class="wk-nt">${note}</p>`:''}`; v.ci=C.indexOf(h); if(v.ci<0) v.ci=C.push(h)-1; });
  q('[data-wk-cap]').innerHTML=C.map(h=>`<div class="wk-c">${h}</div>`).join(''); S.caps=[...q('[data-wk-cap]').children];
  Object.assign(S,{X,mx:o.mx,my:o.my,V,G,i:-1,want:-1,cur:null,old:null,play:!calm,done:false,sp:0,last:0,raf:0,im:[],pr:[],calm,st:q('[data-wk-st]'),vs:q('[data-wk-vs]'),pl:q('[data-wk-pl]'),am:[...z.querySelectorAll('[data-wk-am] canvas')],ai:0,bad:null,ang:0,ri:null,gi:null,bp:-1});
  q('[data-wk-rm]').innerHTML=G.map((g,j)=>`<button data-wk-r="${j}" aria-current="false"><span>${g.rs.length>1&&WK_RNS[g.t]||RN[g.t]}</span><i></i></button>`).join('');
  S.chips=[...q('[data-wk-rm]').children];
  q('[data-wk-tag]').innerHTML=x.lay ? `Дизайн-проект этой планировки, визуализация. Мебель и&nbsp;отделка для примера.${o.mx?` В&nbsp;блоке ${blkQ(x.block)} планировка зеркальная, поэтому изображения отражены.`:''}`
    : `Для примера: дизайн-проекты квартир в&nbsp;блоке&nbsp;«В», визуализация. В&nbsp;этой квартире комнаты другой формы и&nbsp;площади.`;
  q('[data-wk-end]').innerHTML=`<div><h3>Прогулка окончена</h3><p>${x.st==='sold'?'Эта квартира продана. Менеджер подберёт похожую.':'Менеджер пришлёт цену этой квартиры и&nbsp;условия оплаты.'}</p><div class="wk-eb"><button class="btn btn-gold" ${flatLead(x)}>${flatLeadT(x)}</button><button class="btn btn-line" data-wk-again>Пройти ещё раз</button></div></div>`;
  z.classList.toggle('calm',calm); wkBtn();
  S.pl.dataset.pl=x.id; S.pl.key=''; S.pl.onpl=wkPlan; planFill(S.pl.parentNode);
  wkShow(0,true);
}
function wkOff(){
  const S=WKS; document.body.classList.remove('wk-open'); if(!S) return false; WKS=null;
  w3Drop(S); cancelAnimationFrame(S.raf); clearTimeout(S.lt); clearTimeout(S.mt); clearTimeout(wkRz);
  if(S.V){ S.vs.innerHTML=''; S.am.forEach(c=>c.classList.remove('on')); if(planRO) planRO.unobserve(S.pl); S.pl.onpl=null; S.pl.removeAttribute('data-pl'); S.pl.innerHTML=''; S.pl.key=''; S.im.forEach(im=>{ if(im) im.onload=im.onerror=null; }); }
  const z=S.z; z.classList.remove('open','paused','calm'); z.querySelector('[data-wk-end]').hidden=true; z.querySelector('[data-wk-ld]').hidden=true;
  ['[data-wk-cap]','[data-wk-sr]','[data-wk-rm]','[data-wk-tag]','[data-wk-n]','[data-wk-f]'].forEach(s=>{ z.querySelector(s).textContent=''; });
  if(wkFrom&&document.contains(wkFrom)) wkFrom.focus({preventScroll:true}); wkFrom=null; return true;
}
// показ закрывает и кнопка «Назад»: открытый показ отдельная запись в истории, как фото и окно заявки
function wkClose(){ const was=wkOff(); if(was){ try{ if(history.state&&history.state.wk) history.back(); }catch(e){} } return was; }
function wkClick(q){
  let el; if(q('[data-wk-close]')){ wkClose(); return; }
  if(WKS&&(WKS.w3||q('[data-w3-err]'))){ const S=WKS;
    if(q('[data-w3-again]')){ w3Drop(S); S.z.classList.add('w3'); w3Start(S); return; }
    if(q('[data-w3-frames]')){ w3Drop(S); wkFrames(S); return; }
    if(q('[data-w3-tour]')){ if(S.W) S.W.tour(!S.z.classList.contains('touring')); return; }
    if((el=q('[data-w3-r]'))&&S.W){ w3Go(S,+el.dataset.w3R); return; }
    if((el=q('[data-wk-pl] [data-ri]'))&&S.W){ S.W.goRoom(+el.dataset.ri); return; }
    return; }
  if(el=q('[data-wk-go]')){ wkStep(+el.dataset.wkGo); return; }
  if(q('[data-wk-play]')){ wkPlay(); return; }
  if(q('[data-wk-again]')){ wkAgain(0); return; }
  if((el=q('[data-wk-r]'))&&WKS&&WKS.G){ wkGo((WKS.G[+el.dataset.wkR]||{}).from); return; }
  if((el=q('[data-wk-pl] [data-ri]'))&&WKS&&WKS.V) wkGo(WKS.V.findIndex(v=>v.ri===+el.dataset.ri)); // комната на плане ведёт к своему первому кадру
}
// окно поменяло размер: кадр собираем заново под новую сцену с того же места
addEventListener('resize',()=>{ if(!WKS) return; clearTimeout(wkRz); wkRz=setTimeout(()=>{ const S=WKS, c=S&&S.cur; if(!c||(c.sw===S.st.clientWidth&&c.sh===S.st.clientHeight)) return;
  if(S.old){ S.old.el.remove(); S.old=null; } const n=wkMake(S.i,c.t); c.el.replaceWith(n.el); S.cur=n; wkKick(); },160); });
// страницу обновили при открытом показе, фото или окне заявки: запись в истории осталась, а окна уже нет. Снимаем её, иначе первое «Назад» ничего не делает
try{ const hs=history.state; if(hs&&(hs.wk||hs.zoom||hs.lead)) history.back(); }catch(e){}
// листание пальцем по картинке
document.addEventListener('touchstart',e=>{ wkX=WKS&&e.touches.length===1&&e.target.closest('[data-wk-st]')?[e.touches[0].clientX,e.touches[0].clientY]:null; },{passive:true});
document.addEventListener('touchend',e=>{ if(!wkX||!WKS) return; const t=e.changedTouches[0], dx=t.clientX-wkX[0], dy=t.clientY-wkX[1]; wkX=null; if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.5) wkStep(dx<0?1:-1); },{passive:true});
const wkShell = () => `<div class="wk" data-wk role="dialog" aria-modal="true" aria-label="Прогулка по квартире">
  <div class="wk-st" data-wk-st><div class="wk-am" data-wk-am aria-hidden="true"><canvas width="72" height="48"></canvas><canvas width="72" height="48"></canvas></div><div class="wk-vs" data-wk-vs></div>
    <div class="wk-z wk-zb" data-wk-go="-1"><span>${icoB}</span></div><div class="wk-z wk-zp" data-wk-play></div><div class="wk-z wk-zn" data-wk-go="1"><span>${icoA}</span></div>
    <p class="wk-ld" data-wk-ld role="status" hidden></p><div class="wk-end" data-wk-end hidden></div>
    <canvas class="w3-cv" data-w3-cv></canvas><i class="w3-ring" data-w3-ring aria-hidden="true"></i>
    <div class="w3-hint" data-w3-hint aria-hidden="true" hidden></div><div class="w3-joy" data-w3-joy aria-hidden="true" hidden><i></i></div>
    <div class="w3-ld" data-w3-ld role="status" hidden><b>Строим квартиру по&nbsp;чертежу</b><span data-w3-lt></span><span class="w3-pb"><i data-w3-pb></i></span></div>
    <div class="wk-end w3-err" data-w3-err hidden></div></div>
  <div class="wk-sd"><div class="wk-h"><span>Прогулка по квартире</span><button class="x" data-wk-close aria-label="Закрыть">${icoX}</button></div>
    <p class="wk-f" data-wk-f></p><div class="wk-cap" data-wk-cap></div><p class="vh" data-wk-sr aria-live="off"></p>
    <span class="pln wk-pl" data-wk-pl data-bare role="img" aria-label="План квартиры: комната, где сейчас камера, выделена"></span>
    <div class="wk-rm" data-wk-rm role="group" aria-label="Комнаты"></div>
    <div class="wk-ct"><button class="sq" data-wk-go="-1" aria-label="Предыдущий кадр">${icoB}</button><button class="sq" data-wk-play aria-label="Пауза">${ico.pause}</button><button class="sq" data-wk-go="1" aria-label="Следующий кадр">${icoA}</button><span data-wk-n></span></div>
    <p class="w3-keys" data-w3-keys hidden><span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> или стрелки: идти</span> <span>Потяните мышью: осмотреться</span> <span>Нажатие на&nbsp;пол: подойти</span> <span><kbd>Shift</kbd> быстрее</span></p>
    <div class="w3-ct" data-w3-ct hidden></div>
    <p class="wk-tag" data-wk-tag></p></div></div>`;
// под планировкой: плашка «Посмотреть квартиру» с кадром из того же альбома, что и прогулка
const wgo = x => `<button class="pgo wgo" data-walk="${x.id}" data-k="walk"><span class="wgo-p"><img src="img/wt-${wkAlb(x)}.webp" alt="" width="128" height="128">${ico.play}</span><span class="pgo-t"><b>Посмотреть квартиру</b><i>${w3Can()?'3D-прогулка по&nbsp;комнатам':x.lay?'Прогулка по&nbsp;комнатам':'Прогулка по&nbsp;комнатам, пример оформления'}</i></span>${icoA}</button>`;

/* ---------- страница квартиры ---------- */
const icoCal = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="square" aria-hidden="true"><path d="M4 6h16v14H4zM4 10.5h16M8.5 3.5v4M15.5 3.5v4"/></svg>';
const icoLnk = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="square" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.3l-1.2 1.2M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.2-1.2"/></svg>';
// та же квартира на других этажах блока и в других блоках: меняем адрес на месте, «Назад» ведёт к списку
const sameAt = x => FLATS.filter(y=>y.b===x.b&&y.n===x.n&&y.g===x.g&&(isFree(y)||y.id===x.id));
const nearIn = (x,b) => FLATS.filter(y=>y.b===b&&y.g===x.g&&isFree(y)).sort((p,q)=>Math.abs(p.floor-x.floor)-Math.abs(q.floor-x.floor)||Math.abs(p.n-x.n)-Math.abs(q.n-x.n))[0];
// у проданной показываем только свободные этажи, сама она в ряду не стоит
function whereBox(x){
  const sold=x.st==='sold', fl=sameAt(x).filter(y=>!sold||y.id!==x.id), bl=BLOCKS.map((b,i)=>i===x.b&&(!sold||fl.length)?x:nearIn(x,i));
  if(!fl.some(y=>y.id!==x.id)&&!bl.some((y,i)=>y&&y.id!==x.id)) return '';
  const dif=fl.some(y=>y.bal)&&fl.some(y=>!y.bal);
  const b=(y,t,on,al)=>`<button class="fb${dif&&y.bal&&t===y.floor?' bal':''}" data-to="${y.id}" data-k="to:${t}" aria-pressed="${on}" aria-label="${al}">${t}</button>`;
  return `<div class="wh"><h2>${sold?'Такая же квартира свободна':'Другой этаж или блок'}</h2>
    ${fl.length?`<div class="wh-r" role="group" aria-labelledby="wh-f"><span class="f-l" id="wh-f">Этаж</span><div><div class="fch">${fl.map(y=>b(y,y.floor,y.id===x.id,`${y.floor} этаж${dif&&y.bal?', с балконом':''}`)).join('')}</div>${dif?'<p class="small mut wh-n"><i></i>с&nbsp;балконом</p>':''}</div></div>`:''}
    <div class="wh-r" role="group" aria-labelledby="wh-b"><span class="f-l" id="wh-b">Блок</span><div class="fch">${bl.map((y,i)=>y?b(y,BLOCKS[i],i===x.b,`Блок ${BLOCKS[i]}`):'').join('')}</div></div></div>`;
}
// пример отделки: снимки из альбомов дизайн-проектов. У квартир блоков В и З свой альбом.
// У остальных 6 снимков из альбомов блока В под комнаты самой квартиры: [альбом, номер снимка, подпись].
// Подписи повторяют комнаты с чертежа этой квартиры (сверено 24.12): у 1-комнатных общая комната с кухней и нет детской,
// у 135,42 и 128,04 м² вторая спальня вместо детской, у 4-комнатных есть и спальня, и детская.
const EX = { L:['88a',0,'Общая комната'], LK:['88a',0,'Общая комната с&nbsp;кухней'], K:['120',1,'Кухня-столовая'], KZ:['120',1,'Кухонная зона'],
  M:['121',2,'Мастер-спальня'], S:['121',2,'Спальня'], S2:['120',2,'Спальня'], D:['120',3,'Детская'], W:['121',6,'Санузел'], W2:['120',5,'Второй санузел'], H:['88b',3,'Холл'] };
const EXK = { a1:'LK KZ S W W2 H', b1:'LK KZ S W W2 H', a2:'L K S W W2 H', b2:'L K S W W2 H', c2:'L K S W W2 H', a3:'L K M S2 W H', b3:'L K M S2 W H', a4:'L K M S2 D W', p4:'L K M S2 D W' };
const exOf = x => (EXK[x.g]||'L K M D W H').split(' ').map(k=>EX[k]);
const BAL2 = ['d3','d5']; // у угловых квартир на этажах с балконами их два
function vFlat(id){
  const x=byId(id);
  if(!x) return `<section class="nite" data-tone="dark"><div class="wrap pg"><div class="empty"><h3>Квартира не найдена</h3><p class="mut">Возможно, ссылка устарела.</p><div class="cta"><a class="btn btn-ink" href="#flats">К выбору квартир</a></div></div></div></section>`;
  if(PT==='img'&&!x.lay) PT='plan';
  const L=x.lay, ctx=flatCtx(x), sold=x.st==='sold', tabs=[['plan','Планировка'],...(L?[['img','С мебелью']]:[]),['floor','План этажа']];
  const K=kinds({rooms:'',floor:''}).filter(o=>o.g!==x.g), sim=K.sort((p,q)=>(q.x.rooms===x.rooms)-(p.x.rooms===x.rooms)||Math.abs(p.x.area-x.area)-Math.abs(q.x.area-x.area)).slice(0,3);
  // общая площадь на чертежах считает балкон целиком, а террасу нет
  const facts=`${x.ph?`${roomsN(x.rooms)}, ${wcN(x.wc)}. Потолки 3,6&nbsp;м.`:`Потолки 3,6&nbsp;м, ${wcN(x.wc)}.`}${x.bal?` ${BAL2.includes(x.g)?`2&nbsp;балкона, ${area(x.bal)}, входят`:`Балкон ${area(x.bal)} входит`} в&nbsp;площадь.`:''}${x.terr?` ${x.g==='p3'?`3&nbsp;террасы, ${area(x.terr)},`:`Терраса ${area(x.terr)}`} сверх площади.`:''}`;
  const wh=whereBox(x);
  return `<section class="nite" data-tone="dark"><div class="wrap pg flat-w">
    <div class="crumbs"><a href="#home">Шоҳ Палас</a><a href="#flats">Выбор квартиры</a><span>№${x.num}</span></div>
    <div class="flat">
      <div class="flat-main">
        <div class="flat-plan"><div class="fp-h"><div class="tabs" data-ptabs>${tabs.map(p=>`<button data-p="${p[0]}" data-k="pt:${p[0]}" aria-pressed="${PT===p[0]}">${p[1]}</button>`).join('')}</div>${pgo(x,'pgo-h')}</div>
          <div class="pv" data-pview>${pview(x)}</div></div>
      </div>
      <div class="flat-side">
        <div class="flat-head"><div class="fh-t"><span class="badge b-${x.st}">${stTxt[x.st]}</span><span class="fh-a"><button class="fav fav-l" data-fav="${x.id}" aria-pressed="${favs.includes(x.id)}">${ico.heart}<span>${favs.includes(x.id)?'В избранном':'В избранное'}</span></button><button class="fav" data-share aria-label="Скопировать ссылку" title="Скопировать ссылку">${icoLnk}</button></span></div>
        <h1 data-w>${kindT(x)}</h1>
        <p class="mut">Блок ${blkQ(x.block)} ${x.floor}&nbsp;этаж из&nbsp;${FL[x.b]}. ${facts}</p></div>
        <div class="price-box">${sold
          ? `<div class="p">Квартира продана</div><p>${wh?'Ниже этажи и&nbsp;блоки, где такая&nbsp;же свободна.':'Менеджер подберёт похожую.'}</p>
          <button class="btn btn-gold" ${leadAt('manager','Подбор вместо проданной: '+ctx,x.id)}>Подобрать другую</button>`
          : `<div class="p">Цена по&nbsp;запросу</div><p>${x.st==='hold'?'Квартира забронирована. Менеджер скажет, если бронь снимут, и&nbsp;назовёт цену.':'Менеджер пришлёт цену этой квартиры и&nbsp;условия оплаты.'}</p>
          <button class="btn btn-gold" ${leadAt('price',ctx,x.id)}>${t('price')}</button>`}
          <div class="acts"><a href="tel:+${PHONE_RAW}">${ico.phone}<span>${t('call')}</span></a><a href="${WA}?text=${encodeURIComponent(flatWa(x))}">${ico.wa}<span>WhatsApp</span></a>${sold?'':`<button ${leadAt('show',ctx,x.id)} aria-label="${t('show')}">${icoCal}<span>На показ</span></button>`}</div></div>
        ${wh}
      </div>
    </div>
    <div class="fr2">
      <div class="parts-box" id="rooms"><h2>Комнаты и&nbsp;площади</h2><ul class="parts" data-rooms="${x.id}"></ul></div>
      <div class="in-box"><h2>${L?'Дизайн-проект квартиры':'Как может выглядеть квартира'}</h2><div class="rm">${L?L.gal.slice(0,6).map((g,i)=>roomBtn(L,i,'rm-c',roomPic(L,i)+`<b>${g.replace(/ \d$/,'')}</b>${i===5&&L.gal.length>6?`<i>ещё&nbsp;${L.gal.length-6}&nbsp;фото</i>`:''}`)).join(''):exOf(x).map(([k,i,c],j)=>roomBtn(LK(k),i,'rm-c',roomPic(LK(k),i,c)+`<b>${c}</b>`,c,x.id+':'+j)).join('')}</div></div>
    </div>
    ${houseBlock()}
    ${sim.length?`<div class="sim-h" id="similar"><h2 class="h-m" data-w>Похожие квартиры</h2><a class="link lk-s" href="#flats" data-all-flats>Все квартиры</a></div><ul class="kg">${sim.map(kcard).join('')}</ul>`:''}
  </div></section>`;
}
// другой этаж или блок: страница та же, меняются план, метры и заявка
function flatTo(id){
  const act=document.activeElement, key=act&&act.dataset?act.dataset.k:'', m=$('main'), x=byId(id); if(!x||!m) return;
  try{ history.replaceState(history.state,'','#flat-'+id); }catch(e){ location.hash='#flat-'+id; return; }
  shown='flat-'+id; m.innerHTML=vFlat(id); m.querySelectorAll('[data-r],[data-w]').forEach(e=>{ e.removeAttribute('data-r'); e.removeAttribute('data-w'); });
  document.title=flatTitle(x); swap($('.mbar'),mbar('flat-'+id)); swap($('.top-cta'),topCta(x)); const w=$('.t-wa'); if(w) w.href=WA+'?text='+encodeURIComponent(flatWa(x));
  if(key){ const e=m.querySelector(`[data-k="${key}"]`); if(e) e.focus({preventScroll:true}); }
  m.querySelectorAll('a[href^="https:"]').forEach(a=>{ a.target='_blank'; a.rel='noopener'; });
  planFill(m); topState();
}
const flatTitle = x => `${kindT(x).replace(/\u00a0/g,' ')}, блок ${blkQ(x.block)} ${x.floor} этаж, Шоҳ Палас Сити`;

/* ---------- о компании / проекты / контакты ---------- */
// Шоҳ Палас Сити одной сценой: «О компании» и «Проекты»
const cityScene = gold => `<div class="scenes one">${scene({k:'sc-day',im:`<picture><source media="(max-width:820px)" srcset="img/r-day-m.webp">${shot('r-day',[['-s',1600],['',2560],['-l',3400]],'max(100vw, 160vh)','Шоҳ Палас Сити вечером: 5 башен вдоль улицы, купола и подсветка фасадов, визуализация',{pos:'50% 30%'})}</picture>`,href:'#city',h:'Шоҳ Палас Сити',p:'Новый комплекс <span class="nw">премиум-класса</span>: 10&nbsp;блоков по&nbsp;<span class="nw">22–24 этажа</span> вокруг парка в&nbsp;1&nbsp;га. Квартиры от&nbsp;62&nbsp;м² до&nbsp;215&nbsp;м² уже в&nbsp;продаже.',a:`<a class="btn ${gold?'btn-gold':'btn-line'}" href="#flats" data-all-flats>${t('pick')}</a>${go('#city','О комплексе')}`})}</div>`;
// офис продаж: «Контакты» и страница Шоҳ Палас Сити (с «О компании» блок убран по комментарию заказчика 23.12). Открыт ли он сейчас, считаем по времени Душанбе (UTC+5), а не по часам посетителя
const OFFICE = {open:10*60, close:21*60, utc:5};
const hm = m => String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
function officeNow(){
  const d=new Date(Date.now()+OFFICE.utc*36e5), m=d.getUTCHours()*60+d.getUTCMinutes(), on=m>=OFFICE.open&&m<OFFICE.close, left=OFFICE.close-m;
  return {m, on, t:on?(left<=60?`Открыт ещё ${left}&nbsp;мин, до&nbsp;${hm(OFFICE.close)}`:`Сейчас открыт, до&nbsp;${hm(OFFICE.close)}`):`Сейчас закрыт, откроется ${m<OFFICE.open?'сегодня':'завтра'} в&nbsp;${hm(OFFICE.open)}`,
    s:`В&nbsp;Душанбе ${hm(m)}`+(on?'':'. Оставьте заявку, менеджер позвонит, когда офис откроется.')};
}
const officeLive = () => { const o=officeNow(); return `<p class="olive${o.on?' on':''}" data-office-live data-m="${o.m}"><b><i aria-hidden="true"></i>${o.t}</b><span>${o.s}</span></p>`; };
setInterval(()=>document.querySelectorAll('[data-office-live]').forEach(e=>{ if(+e.dataset.m!==officeNow().m) swap(e,officeLive()); }),10000);
const officeBlock = (h,city) => `<section class="ct${city?' ct-c':''}" id="office" data-tone="light"><div class="ct-t"><${h} class="h-title" data-w>Офис продаж</${h}>
      ${city?'<p class="ct-l" data-r="up">Менеджер покажет планировки, назовёт цены и&nbsp;ответит на&nbsp;вопросы.</p>':''}${officeLive()}
      <a class="big-tel" href="tel:+${PHONE_RAW}">${PHONE}</a>
      <dl class="c-rows" data-r="seq"><div style="--i:0"><dt>Адрес</dt><dd>Душанбе, район Сино, ул. А. Каххорова, 23<br><a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('Душанбе, район Сино, ул. А. Каххорова, 23')}">Построить маршрут</a></dd></div><div style="--i:1"><dt>Часы работы</dt><dd>Каждый день, <span class="nw">10:00–21:00</span></dd></div><div style="--i:2"><dt>Мессенджеры</dt><dd><a href="${WA}">WhatsApp</a>, <a href="${TG}">Telegram</a>, <a href="${IG}">Instagram</a></dd></div></dl>
      <div class="cta"><button class="btn btn-dark" ${leadAt('show',CITY_CTX)}>${t('show')}</button><a class="btn btn-ink" href="${WA}">${ico.wa}WhatsApp</a></div></div>
    ${city?`<figure class="ct-ph" data-r="pic"><span><img src="img/${GAL.house.a[0][0]}-v.webp" loading="lazy" decoding="async" alt="${GAL.house.a[0][1]}"></span><figcaption>Шоҳ&nbsp;Палас&nbsp;Сити вечером</figcaption></figure>`:`<figure class="ct-ph" data-r="pic"><span><img src="img/v-wall.webp" loading="lazy" alt="Фасад Shoh Palace Plaza с колоннами"></span><figcaption>На фото Shoh Palace Plaza</figcaption></figure>`}</section>`;
// «О компании»: текст застройщика от 23.12 (слоган, пять комплексов, три правила, слова об инвестиции). К каждому правилу добавлены факты из готовых домов
const ABOUT_CX=[ // имя файлов фото (b-… рядом со списком, p-…-t в строке на телефоне), название, адрес или статус, строка из текста компании, ссылка
  ['shoh','Shoh Palace','ул.&nbsp;Шириншох Шотемур,&nbsp;34','Знаковый жилой комплекс, который задаёт высокую планку для всего бренда. Современный комфорт, выразительная архитектура и&nbsp;внимание к&nbsp;каждой детали.',''],
  ['plaza','Shoh Palace Plaza','ул.&nbsp;Бухоро,&nbsp;35','Завершённый проект, ставший визитной карточкой компании. Подтверждение красивой архитектуры и&nbsp;высокого уровня исполнения.',DONE[1][3]],
  ['avenue','Shoh Palace Avenue','ул.&nbsp;Шириншох Шотемур,&nbsp;32','Современный комплекс, который объединяет престижный городской ритм и&nbsp;атмосферу спокойного закрытого пространства.',DONE[3][3]],
  ['grand','Grand Shoh Palace','ул.&nbsp;Бухоро,&nbsp;45','Масштабный проект для ценителей просторных планировок, солидной архитектуры и&nbsp;премиального окружения.',DONE[2][3]],
  ['city','Шоҳ Палас Сити','Строится, квартиры в&nbsp;продаже','Жилой комплекс <span class="nw">премиум-класса</span> для всей семьи с&nbsp;благоустроенной территорией и&nbsp;развитой инфраструктурой.','#city']
];
// список комплексов с адресами: справа фото той строки, на которую навели; на телефоне фото стоит в самой строке
const aboutCx = () => `<section class="sec built cxl" id="complexes" data-tone="light"><div class="wrap" data-built>
    <div class="bl-t"><h2 data-w>Наши жилые комплексы</h2><p class="mut" data-r="up">4&nbsp;комплекса построены в&nbsp;центре Душанбе: к&nbsp;каждому можно подъехать и&nbsp;посмотреть. 5-й строим сейчас.</p>
      <ul class="bl-l">${ABOUT_CX.map((c,i)=>{ const inner=`<span class="bl-ph"><img src="img/p-${c[0]}-t.webp" loading="lazy" alt=""></span><b>${c[1]}</b><i>${c[2]}</i>${c[4]?icoA:'<span></span>'}<span class="bl-d">${c[3]}</span>`;
        return `<li data-bl="${i}"${i?'':' class="on"'} data-r="up" style="--i:${i}">${c[4]?`<a href="${c[4]}"${c[4][0]==='#'?'':' target="_blank" rel="noopener"'}>${inner}</a>`:`<div>${inner}</div>`}</li>`; }).join('')}</ul>
      <div class="bl-a">${go('#projects','Подробнее о&nbsp;проектах')}</div></div>
    <div class="bl-v" aria-hidden="true">${ABOUT_CX.map((c,i)=>`<img src="img/b-${c[0]}.webp" loading="lazy" alt=""${i?'':' class="on"'}>`).join('')}</div>
  </div></section>`;
// «Как мы строим»: снимок, его описание и подпись; заголовок и текст компании; факт из готовых домов.
// На компьютере снимок стоит на половину окна, а правила идут рядом: следующий снимок накрывает прежний вслед за прокруткой (motionTick, how). На телефоне снимок стоит над своим правилом
const HOW=[
  ['hw-arch','Shoh Palace Plaza снизу вверх: светлый камень, карнизы и скруглённая башня из синего стекла','Shoh&nbsp;Palace Plaza, фото','Безупречная архитектура и&nbsp;детали','В&nbsp;основе «Шоҳ&nbsp;Палас» стиль, который не&nbsp;устаревает. Выразительные фасады, дизайнерские общественные пространства и&nbsp;современные инженерные решения создают ощущение дома высокого класса с&nbsp;первого шага.','Колонны, карнизы, орнамент, купола и&nbsp;синее стекло. Потолки от&nbsp;3&nbsp;метров, в&nbsp;Grand Shoh&nbsp;Palace скоростные бесшумные лифты и&nbsp;подземный паркинг в&nbsp;2&nbsp;уровня.'],
  ['hw-yard','Двор Grand Shoh Palace вечером: беседка, фонарь, дорожки и скульптура у дома','Двор Grand Shoh&nbsp;Palace, визуализация','Атмосфера уюта и&nbsp;безопасности','Жизнь в&nbsp;комплексах «Шоҳ&nbsp;Палас» — это спокойствие на&nbsp;закрытой охраняемой территории. Продуманные зоны для отдыха и&nbsp;прогулок создают атмосферу уединённости в&nbsp;самом сердце города.','Закрытые дворы с&nbsp;детскими площадками. В&nbsp;Grand Shoh&nbsp;Palace видеонаблюдение 24/7 и&nbsp;зона воркаута, в&nbsp;Shoh&nbsp;Palace Plaza охрана и&nbsp;фонтаны у&nbsp;входа.'],
  ['hw-street','Аллея вдоль Grand Shoh Palace: фонари, деревья и широкий тротуар','Аллея у&nbsp;Grand Shoh&nbsp;Palace, визуализация','Инфраструктура и&nbsp;престиж локации','Комплексы расположены в&nbsp;востребованных районах города с&nbsp;удобной транспортной доступностью. Все ежедневные задачи решаются в&nbsp;шаговой доступности, и&nbsp;это экономит самое ценное: ваше время.','4&nbsp;готовых комплекса стоят в&nbsp;центре Душанбе, на&nbsp;улицах Бухоро и&nbsp;Шириншох Шотемур. Grand Shoh&nbsp;Palace напротив Национального банка, Shoh&nbsp;Palace Plaza рядом с&nbsp;зелёной зоной города.']
];
const howBlock = () => `<section class="how" id="approach" data-tone="light">
    <div class="how-h"><h2 data-w>Как мы строим</h2><p data-r="up">Стильная архитектура, продуманные планировки, благоустроенная территория и&nbsp;развитая инфраструктура создают комфортное пространство для всей семьи.</p></div>
    <div class="how-g" data-p="how">${HOW.map(([n,alt,cap,h,p,x],i)=>`<figure class="how-f" data-p="par" style="--i:${i}"><span>${shot(n,[['-s',800],['',1360]],'(max-width:820px) 100vw, 50vw',alt,{wh:[1360,1700]})}</span><figcaption>${cap}</figcaption></figure>
      <div class="how-t" style="--i:${i}"><div class="how-b"><h3>${h}</h3><p>${p}</p><p class="how-x"><b>В&nbsp;готовых домах.</b> ${x}</p></div></div>`).join('')}
      <div class="how-p" aria-hidden="true"><span>${HOW.map(()=>'<i></i>').join('')}</span></div></div>
    <p class="small mut how-n"><span>Прототип: год основания, сданные дома и&nbsp;метры, лицензии и&nbsp;команда появятся здесь, когда компания пришлёт данные.</span></p>
  </section>`;
function vAbout(){
  return `<section class="ab" data-tone="dark"><div class="ab-ph" data-r="pic"><span><picture><source media="(max-width:820px)" srcset="img/ab-street-m.webp"><img src="img/ab-street.webp" width="1440" height="1756" fetchpriority="high" alt="Shoh Palace Plaza вечером: золотая подсветка фасада, фонари и деревья вдоль улицы"></picture></span><i class="ab-c">Shoh&nbsp;Palace Plaza, ул.&nbsp;Бухоро,&nbsp;35</i></div>
    <div class="ab-t"><h1 data-w>Территория больших возможностей</h1><p data-r="up">Жилые комплексы <span class="nw">премиум-класса</span> «Шоҳ&nbsp;Палас» воплощают современное представление об&nbsp;уюте, красоте и&nbsp;высоком качестве жизни.</p>
      <dl class="nums" data-r="up"><div><dd data-n>10+</dd><dt>лет работы</dt></div><div><dd data-n>4</dd><dt>комплекса построено</dt></div><div><dd data-n>1000+</dd><dt>квартир строим сейчас</dt></div></dl>
      <div class="cta"><a class="btn btn-gold" href="#flats" data-all-flats>${t('pick')}</a>${go('#contacts','Офис и&nbsp;контакты')}</div></div>
  </section>

  ${aboutCx()}

  ${howBlock()}

  <section class="sec co-s dark" id="building" data-tone="dark"><div class="wrap co-w">
    ${coll([['c-pit','Площадка Шоҳ Палас Сити ночью: бетоносмесители едут по котловану, вокруг огни'],['c-crew','Рабочие в касках подают сигнал крановщику'],['c-pour','2 рабочих разравнивают бетон на арматуре'],['c-sparks','Резка арматуры, летят искры']])}
    <div class="co-t"><h2 data-w>Строим сейчас</h2><p data-r="up">5-й комплекс, Шоҳ&nbsp;Палас&nbsp;Сити. На&nbsp;кадрах ночная смена на&nbsp;площадке: котлован, арматура, бетон.</p>${lines(['10&nbsp;блоков по&nbsp;<span class="nw">22–24 этажа</span>','Больше 1000 квартир от&nbsp;62&nbsp;м² до&nbsp;215&nbsp;м²','Парк в&nbsp;1&nbsp;га во&nbsp;дворе','Торговый центр, паркинг и&nbsp;<span class="nw">фитнес-зал</span>'])}${go('#city','О&nbsp;комплексе')}
      <p class="small mut ap-n" data-r="up">Ход работ показываем в&nbsp;<a href="${IG}">Instagram</a>.</p></div>
  </div></section>

  <section class="sec stm" data-tone="light"><div class="wrap"><h2 class="stm-q" data-w>Мы строим дома, в&nbsp;которых хочется жить и&nbsp;через много лет</h2>
    <div class="cta" data-r="up"><a class="btn btn-dark" href="#flats" data-all-flats>${t('pick')}</a>${go('#city','О&nbsp;Шоҳ&nbsp;Палас&nbsp;Сити')}</div></div></section>

  ${requestBlock()}`;
}
const pjSet = n => (n==='p-shoh'?'':`srcset="img/${n}.webp 760w, img/${n}-l.webp 1200w" sizes="(max-width:820px) 100vw, 46vw" `)+lqs(n);
const vProjects = () => `<section class="wrap pg pj-h" data-tone="light"><h1 class="h-title" data-w>Проекты</h1><p data-r="up">5&nbsp;жилых комплексов <span class="nw">премиум-класса</span> в&nbsp;Душанбе. 4&nbsp;построены, в&nbsp;«Шоҳ&nbsp;Палас&nbsp;Сити» открыта продажа квартир.</p></section>
  ${cityScene(true)}
  <section class="sec" id="done" data-tone="light"><div class="wrap pj"><h2 data-w>Построенные комплексы</h2>${DONE.map(p=>`<article class="pj-i">${p[3]?`<a class="pj-ph" href="${p[3]}" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true">${pic(p[0],p[1]+', '+p[2],'',pjSet(p[0]))}</a>`:pic(p[0],p[1]+', '+p[2],'',pjSet(p[0]))}<h3>${p[1]}</h3><p>${p[2]}</p>${p[4]?`<p class="mut">${p[4]}</p>`:''}${p[3]?`<a class="link" href="${p[3]}" target="_blank" rel="noopener">Сайт комплекса${icoA}</a>`:''}</article>`).join('')}</div></section>
  ${requestBlock()}`;
const vContacts = () => `${officeBlock('h1')}
  ${requestBlock()}`;

function vNotes(){
  const n=[
    ['Что это','HTML-прототип сайта компании Шоҳ Палас с проектами, выбором квартиры и страницей Шоҳ Палас Сити для показа и согласования. Не боевой сайт: планы, комнаты и площади квартир настоящие; пока сайт не подключён к AmarCRM, все квартиры показаны свободными; формы не отправляют заявки на сервер.'],
    ['Правки 25.12: порядок блоков на главной',['Порядок по просьбе заказчика: «Наши реализованные объекты» (ряд из 4 комплексов), баннер Шоҳ Палас Сити, «Что будет в комплексе», затем подробные блоки Plaza, Grand и Avenue (функция cxMore), форма заявки. Более ранние заметки описывают прежний порядок.','Нажатие на комплекс в ряду по-прежнему прокручивает к его подробному блоку, теперь через Шоҳ Палас Сити.']],
    ['Правки 25.12: фото Shoh Palace Plaza и Grand Shoh Palace на главной',['В ряду из 4 комплексов у Grand Shoh Palace стоит присланный заказчиком вид фасада с главным входом. Файлы p-grand-front (760×858) и p-grand-front-s (460 px), только для этого места. В «Проектах» остался прежний вид с угла улицы (p-grand).','Большой снимок в блоке Shoh Palace Plaza заменён по комментарию заказчика: вместо вечерней визуализации дома стоит его дневное фото башни снизу, цвета исходника. Файлы x-plaza-day (1480×855) и x-plaza-day-s (820×474), прежний x-plaza с сайта убран.','Кадр взят по всей ширине квадратного исходника 2160×2160 от верхнего края, чтобы карниз башни не обрезался. Дом целиком теперь виден в ряду из 4 комплексов над блоками, там визуализация.','Тот же снимок в более спокойных цветах стоит на странице «О компании» в «Как мы строим» (hw-arch).']],
    ['Правки 24.12, ночь: сверка «Выбора квартиры» с чертежами, альбомами и фото',['Запрос заказчика (24.12, 22:41): пройти «Выбор квартиры», сравнить данные сайта с планировками, планами этажей и фото квартир, исправить расхождения, об остальном сообщить.','Что сверено. 1006 квартир с 32 листами блоков: число комнат, площади всех комнат, санузлы, балконы и террасы (160 мест «блок, вид этажа, место на этаже»). Место и зеркальность каждой квартиры с 3 общими планами этажей: 1432 подписи комнат легли в контуры своих комнат, чужих нет. 601 контур комнат с подписанной площадью (расхождение не больше 0,5 м²). 6 планов с мебелью и 42 фото альбомов блока «В» с подписями и местами квартир. 160 страниц квартир на 1440×900 и 390×844. Все 28 сочетаний фильтров «Выбора квартиры» (146 карточек) и 190 планов этажей. 79 запросов к ассистенту и поиску.','Исправлена ошибка в данных. У угловой 5-комнатной квартиры на этажах с балконами и выше (блоки А и К, место 1, этажи 6, 7, 11, 12, 16, 17, 18 и 21–24: 22 квартиры) в plans.js дважды повторялся прямоугольник внутри помещения кондиционера. Список комнат показывал 5 помещений кондиционеров и 8,65 м² вместо 3 и 5,19 м². Лишние записи убраны из листов D1 и D2 (D3 строится из D2). Сумма комнат теперь 211,34 м², как на листе.','Фото-примеры под комнаты квартиры. У квартир без своего альбома (все блоки, кроме В и З) блок «Как может выглядеть квартира» показывал один набор для всех, с мастер-спальней и детской даже у 1- и 2-комнатных. Теперь набор зависит от вида квартиры (таблицы EX и EXK, функция exOf). 1 комната: общая комната с кухней, кухонная зона, спальня, санузел, второй санузел, холл. 2 комнаты: общая комната, кухня-столовая, спальня, санузел, второй санузел, холл. 3 комнаты 135,42 и 128,04 м²: мастер-спальня и спальня вместо детской. 4 комнаты: мастер-спальня, спальня и детская, без холла. У остальных набор прежний. Снимков всегда 6, ряды ровные. Окно просмотра листает только эти 6 снимков с теми же подписями (функция exShow).','Подписи. Комната 22,35 м² в трёшках блоков В и З на чертежах «Спальня», в альбомах «Мастер спальня»: в фото теперь «Спальня», как на плане, в списке комнат и в 3D. Площадь террасы в карточках выбора показана с одним знаком, как на странице квартиры: 72,7, 66,4 и 80,1 м² вместо 73, 66 и 80; «3 террасы» не разрывается при переносе.','Ассистент и поиск: слова «без балкона» теперь убирают квартиры с балконом, раньше они не учитывались.','Что сошлось без правок. Число квартир по блокам: А 101, Б 88, В 114, Г 78, Д 122, Е 122, Ж 78, З 114, И 88, К 101. Комнаты и площади на всех листах. Порядок и зеркальность блоков. Привязка планов с мебелью к местам 1–6 в блоках В и З и подписи 42 фото. Названия, санузлы, этажи и балконы в карточках, счётчики и недоступные фильтры. Заголовки, адреса и подсветка на планах этажей. Ответы ассистента о площадях и этажах.','Новые расхождения в исходниках, нужен ответ застройщика. На сайте оставлено как на чертежах блоков, кроме холла из пункта 1. 1. Холл трёшек блоков В и З: на листах блоков у обеих квартир 13,55 м²; на общих планах этажей у квартиры 120,65 м² 12,97, у 122,00 м² 13,55; по контуру 12,96 и 13,6. На сайте 12,97 и 13,55: как на общих планах и по контуру. 2. У квартиры 74,00 м² на листах этажей без балконов не подписана площадь кухни-столовой; на сайте 14,65 м², как на листах с балконами, столько же даёт контур. 3. На общем плане этажей без балконов 1-комнатные квартиры блоков Д и Е подписаны 62,60 м², на листах блоков 62,42 и 62,34 (на сайте 62,42). 4. Прачечная квартиры 88,30 м²: подпись 1,65 м², по контуру 2,15, на этажах без балконов та же комната 2,14. 5. Общие планы этажей с балконами и пентхаусов начерчены повёрнутыми на 180° относительно плана без балконов; сайт это учитывает.','Как устроены карточки: не ошибки, но знать стоит. Площадь в названии карточки берётся у квартиры из середины выбранных этажей: у вида, который бывает с балконом и без, в карточке может стоять 62,6 м², а на этаже без балкона та же квартира 62,4 м². 38 квартир 122 м² (место 4 в блоках В и З) до 25.12 входили в карточку «3-комнатная квартира, 120,7 м²» и открывались только с плана этажа; теперь у них своя карточка, см. правки после независимой проверки. «Этажи 2–24» в карточке называет только крайние этажи: этажи, на которые нет листов, попадают в этот диапазон, но квартир на них на сайте нет.','Независимая проверка (ночь на 25.12): свежий проверяющий без контекста сверил 160 листов чертежей со 160 страницами квартир, все сочетания фильтров и планы этажей, около 50 запросов к поиску и ассистенту, 42 фото. Данные квартир совпали с чертежами, критичных замечаний нет. 4 важных и 5 мелких замечаний разобраны в следующем пункте.','Правки после независимой проверки. 1. Квартира 122 м² (место 4 в блоках В и З, 38 квартир) получила свою карточку: видов квартир стало 19 (в KIND у y3 убрана привязка к карточке v3). Запрос «122 м²» в поиске и у ассистента показывает её первой. 2. Поиск и ассистент понимают «до 5 этажа», «ниже 5 этажа», «7 этаж», «этаж 23», «с 5 по 9 этаж», «10 этаж и выше», «с террасой», «без террасы», номер квартиры («№3114») и числа без единиц («от 100 до 130»: до 24 читается как этаж, больше как метры). Раньше такие слова пропускались, и в ответе стояли квартиры с других этажей или без террасы (функция parseWish; настоящий ИИ получает те же условия через search_flats). 3. В ответе ассистента блок пишется как везде, «Блок «А» 23 этаж»; у пентхауса в строке есть число комнат и терраса. На запрос по номеру упрощённый подбор отвечает «Квартира №3114 свободна». На странице пентхауса число комнат стоит в строке фактов, как в карточке. 4. У трёшек блоков В и З на странице 6 фото из 9: у шестого подпись «ещё 3 фото». 5. План этажа на телефоне: площадь в подписях с одним знаком, как в карточках (было округление до целых: 148 м² при 147,6 в названии). 6. Кнопка ассистента на компьютере. На «Выборе квартиры», плане этажа, странице квартиры и в избранном она была скрыта почти всегда: под ней карточки, а кнопка прячется над текстом и кнопками. Теперь на этих страницах вместо скрытой кнопки остаётся значок 40 px у правого края окна, в поле страницы (класс mini, функция fabDodge); название появляется при наведении. На остальных страницах поведение прежнее.','Не исправлено, известно. На вкладке «С мебелью» квартиры 120,7 м² картинка из альбома подписывает комнату 22,35 м² «Мастер спальня»; в списке комнат, фото и 3D она «Спальня», как на чертеже. Текст внутри картинки застройщика не менялся. У 1-комнатных квартир фото «Общая комната с кухней» показывает общую комнату без кухни в кадре: в альбомах блока В нет комнаты, совмещённой с кухней; кухня стоит на соседнем фото «Кухонная зона».','Проверено после правок: данные и контуры заново, 160 страниц квартир и «Выбор квартиры» на 1440×900 и 390×844, набор фото на каждой из 160 страниц сверен со списком комнат этой квартиры, окно просмотра фото, 56 примеров разбора запросов, 49 вопросов ассистенту и 30 запросов в поиске, кнопка ассистента на страницах выбора на 4 размерах экрана и с клавиатуры, подписи квартир на планах этажей на телефоне (390 и 360 px), вёрстка 13 страниц на 7 размерах экрана, 3D всех 160 сочетаний квартиры и оформления, прогулка с клавиатуры и автоматический обход комнат в исправленной 5-комнатной. Не проверено: этажи блоков А, Б, В, Г заново по именам их файлов (на сайте они те же, что у парных К, И, З, Ж, чьи имена сверены); настоящие телефоны и Safari; ответы настоящего ИИ (в проверке работал упрощённый подбор).']],
    ['Правки 24.12, ночь: пометки «Визуализация» и строка об отделке',['Комментарий заказчика на странице (24.12, 22:33) к блоку «Дизайн квартир» на странице комплекса: убрать «, визуализация. Входит ли отделка в цену, скажет менеджер.». Сделано, под заголовком осталась строка «Интерьеры для Шоҳ Палас Сити.».','Перед этим заказчик сам убрал такие же пометки прямо в артефакте, правки сохранены. Слово «Визуализация» снято: на главной под плитками «Что будет в комплексе»; на странице комплекса в тексте о фильме, под снимками двора, спорта и террас, в тексте о входном холле, под плитками «Что внутри». На странице квартиры снят абзац под фото комнат (визуализация; входит ли отделка в цену, скажет менеджер). В стилях заказчиком добавлено: во «Дворе» наведение на строку списка подсвечивает и увеличивает свой снимок в коллаже (site.css, блок с пометкой «двор: наведение»).','Где пометка о визуализации осталась: в описаниях картинок (alt), в подписи окна просмотра фото («Шоҳ Палас Сити, визуализация» и «Дизайн-проект квартиры в блоке «В», визуализация»), в строке подвала, в строке под построенными комплексами на главной и в подписях 2 снимков Grand на «О компании», в подписи 3D-прогулки. Новые подписи «Визуализация» рядом с блоками не ставить: заказчик их снимает.','Ещё одна правка заказчика в артефакте (24.12, 22:36), сохранена. Адрес офиса продаж: Душанбе, район Сино, ул. А. Каххорова, 23 вместо ул. Рудаки, 66; он стоит в меню телефона, в подвале, в блоке офиса и «Контактах» (со ссылкой на маршрут) и в ответах ассистента. На странице комплекса у офиса продаж вместо места под фото стоит вид комплекса вечером с подписью «Шоҳ Палас Сити вечером». Устаревшие места в старых записях заметок поправлены.','Отделка в цене. На страницах об этом больше не сказано. Ассистент на прямой вопрос об отделке, как и раньше, отвечает, что это скажет менеджер. Сам ответ застройщика по-прежнему нужен.','Проверено: блок «Дизайн квартир» на 1440×900 и 390×844 (строка под заголовком, отступы, наведение на комнаты, кнопка «Выбрать квартиру»), страницы открываются без ошибок, заметки на компьютере и телефоне. Правки заказчика в стилях и текстах не менялись и отдельно не проверялись, кроме открытия страниц без ошибок. Не проверено: настоящие телефоны, Safari.']],
    ['Правки 24.12, поздний вечер: 3D-прогулка, детская, террасы, обход комнат',['Запрос заказчика (24.12): после правок по фото продолжить 3D-прогулку. Сделаны 4 пункта, которые оставались после первых видов.','Детская в оформлении альбома 120 м². Рисунок леса на стене был втрое темнее, чем в альбоме. Причина: у материала с рисунком без своего цвета (поле c в w3-furn.js) рисунок умножается на серый 0,6. Рисунку задан светлый цвет, стена теперь кремовая, как на изображениях альбома.','Террасы пентхаусов. Диванная группа (диван, 2 кресла, столик, ковёр) стоит на 16 из 20 террас больше 16 м², раньше стояла на 8. Если у стены дома нет ровного места нужной длины, группа встаёт отдельно: места перебираются с шагом 10 см, лучше то, где перед диваном открытый край, а проходы между всеми дверями остаются свободными. На террасе больше 40 м² сначала встаёт стол на 6 человек, потом группа. Где стены совсем мало, встаёт диван со столиком сбоку. На 4 узких террасах (2,2 м в ширину, вдоль стены одни двери) остаются 2 кресла со столиком.','Обход комнат (кнопка обхода в окне прогулки). Раньше в каждой комнате камера сразу отворачивалась от выбранного вида. Теперь она полсекунды стоит, затем за 2 секунды медленно поворачивается на 7–14°, и вид остаётся в кадре. При системной настройке «меньше движения» камера на остановке стоит на месте.','Второй вид в просторных комнатах (функция pose2 в w3-walk.js). После первого вида человек идёт на второе место: оттуда видно то главное, что в первый вид не попало, или комнату с обратной стороны. Условия: общая комната от 18 м², остальные от 22 м²; место не ближе метра от первого; взгляд не ближе 80° к первому; вид не хуже первого больше чем на 30 %; перед глазами не меньше метра. На экране компьютера второй вид есть в 284 комнатах из 524 (комнаты от 16 м² во всех 160 сочетаниях планировки и оформления): почти во всех общих комнатах и на всех больших террасах, примерно в каждой третьей спальне. На экране телефона в 234.','Повороты камеры в пути. Когда человек идёт сам (кнопка комнаты, нажатие на пол, обход), камера поворачивается плавно: разгон, не быстрее 130° в секунду, мягкая остановка. Раньше поворот начинался рывком. За мышью, пальцем и клавишами камера идёт сразу, как раньше. Если в обходе путь упёрся в препятствие, обход идёт к следующей комнате, а не останавливается.','Время. Обход 3-комнатной квартиры 120 м² занимает около 65 секунд, раньше около 55.','Проверено: 160 сочетаний планировки и оформления (постройка, мебель, проходы между дверями, сквозь вещи пройти нельзя, первый вид от входа), вторые виды на 7 формах экрана (1860 видов: место проходимо, путь от первого вида есть), окно прогулки на компьютере и телефоне, запасные показы без 3D. Не проверено: настоящие телефоны, Safari, частота кадров на настоящих устройствах.']],
    ['Правки 24.12, вечер: новые фото Шоҳ Палас Сити, входной холл, просмотр паркинга, фитнес-зала и торгового центра',['Запрос заказчика (24.12, 17:00). Из 39 новых изображений комплекса выбрать самые красивые и поставить на главной в «Что будет в комплексе» и на странице комплекса: «Двор», «Спорт во дворе», «Террасы», «Входной холл» (сделать презентабельным); дать посмотреть фитнес-зал, паркинг и торговый центр. Убрать искажения на снимках: цифры в лифтовом холле и стрелки на полу паркинга.','Откуда были искажения. 24.12 днём двор, паркинг, холл, лифты, зал и спорт заменили кадрами фильма о комплексе. Фильм сделан по рендерам, и мелкие знаки в нём плывут: цифры над лифтами, стрелки и номера мест. Теперь кадров фильма на страницах нет. Интерьеры взяты из исходных рендеров в Figma заказчика (1920 точек в ширину), двор, спорт, фасады и вход с улицы из новых изображений (4000 и 8000 точек). Рендер этажного холла с табличкой «Каартиры» (опечатка в исходнике) не использован.','Ретушь исходных рендеров. Каждый снимок просмотрен в полном размере. Мелкие огрехи нашлись и в самих рендерах, они убраны. Паркинг: 2 кривые стрелки и 2 обрывка разметки вдали, дальняя Т-образная метка, 2 смазанных номера мест, условные знаки на номерах 4 машин. Фитнес-зал: нечитаемые надписи на панелях 2 беговых дорожек. Вход с улицы: зеркальная надпись на стекле у углового входа и условная вывеска за стеклом у входа в торговый центр. Дома, интерьеры, мебель и машины не менялись. Сейчас читаются цифры 6, 1 и 7 над лифтами, большие стрелки на полу паркинга, уровень B1 и номера мест B-27 и B-28. Что и где закрашено, записано в таблице HEAL в pics24.py (исходники раунда).','Наборы фото: таблица GAL в app.js (house, yard, sport, terr, hall, parking, gym, mall). У снимка 2 файла: img/g-<имя>-z.webp, 1920 точек в ширину, для компьютера, и -v, высокий 4:5, для телефона; при повороте телефона берётся широкий. Просмотр общий с фото комнат: стрелки, клавиши ← и →, жест пальцем, «Назад» закрывает. Кнопка с data-gal="набор:номер" открывает набор с нужного снимка.','Загрузка снимка в просмотре (функция zoomPic). Новый файл сначала загружается в памяти и только потом встаёт на место, поэтому под новой подписью не остаётся прежний снимок. Пока файл идёт, прежний снимок приглушён и поверх него тонкая золотая линия; при первом открытии вместо пустого экрана та же линия. После показа подгружаются 2 соседних снимка, листание в обе стороны не ждёт. Фото комнат идут через ту же функцию. На телефоне снимок в просмотре занимает всю ширину экрана.','Главная, «Что будет в комплексе»: двор, парковка, входная зона, фитнес-зал, торговый центр. В просмотре за ними идут лифтовый холл, детская площадка, футбольное поле и террасы. На странице квартиры тот же ряд начинается с дома. Плитка парковки и первый снимок набора «Подземный паркинг» сделаны из одного рендера: на них машины, колонна и стрелка.','Страница комплекса. Первый экран: новый вечерний вид угловой башни (r-city, для телефона r-city-m). «Двор»: коллаж из 4 новых изображений, каждое открывает набор из 7. «Спорт во дворе»: футбольное поле, баскетбольная площадка, настольный теннис, тренажёры и беговая дорожка, в просмотре ещё вид площадок сверху. «Террасы» (новый якорь #terraces): под кнопкой 2 снимка верхних этажей, в наборе 3. «Входной холл» (#hall): большой снимок и ряд из 5 видов под ним (входная зона, зона ожидания, лифтовый холл, холл на этаже, коридор у квартир); вид меняется по нажатию, стрелками и жестом (функция hallGo), нажатие на большой снимок открывает его во весь экран. «Паркинг, фитнес-зал, торговый центр» (#inside): 3 карточки, каждая открывает свой набор из 3, 5 и 4 снимков. Блок «Здесь нужно фото» про торговый центр убран: на его месте виды входа с улицы. Блок «Здесь нужно фото» про офис продаж стоял до ночи 24.12: заказчик заменил его вечерним видом комплекса с подписью «Шоҳ Палас Сити вечером».','Подтвердить у застройщика. 1. На видах с колоннами, витринами и фонтаном показан вход в торговый центр: это наше прочтение рендеров, подписей у них не было. 2. Описания, взятые с рендеров. Двор: аллеи и павильоны, водный канал с фонтанами, павильон с водяной завесой, детские площадки. Спорт: футбольное поле, баскетбольная площадка, настольный теннис, тренажёры, беговая дорожка. Холл: тёмный камень, мрамор, бронза, дерево. На странице у холла стоит «По проекту». Пометку «Визуализация» у снимков заказчик убрал ночью 24.12, она осталась в подписи окна просмотра. 3. Нужны от заказчика: виды торговой галереи внутри (их нет ни в Figma, ни среди новых изображений) и крупный вид террасы в стиле новых рендеров (террасы видны только на 2 новых изображениях, оба общие планы).','Баннер комплекса на главной и «Проектах»: вместо кадра фильма с дорисованным небом новый вид 5 башен вдоль улицы (r-day), на телефоне 1 башня целиком (r-day-m). «О компании»: у Шоҳ Палас Сити в списке комплексов новый вид (b-city).','Поиск по сайту: добавлены слова «беговая», «детская», «входная зона», «зона ожидания», «коридор», «спортзал», «стоянка», «галерея». Раньше запрос «входная зона» показывал 1-комнатные квартиры: слог «одн» внутри слова читался как «одна комната» (функция parseWish). Теперь слово должно с него начинаться. Запрос из 2 букв, например «тц», поиск не разбирает.','3D-прогулка, первый вид в комнате. В комнатах от 7 м² и на террасах человек сначала видит комнату с лучшей стороны: кровать, диван или стол, окно и глубину комнаты, а не стену и не спинку мебели (функция poseBig в w3-walk.js). При наклоне взгляда до 11° стены в кадре остаются вертикальными. Проверено на всех 66 планировках в окне компьютера и телефона.','Вес. Новых и заменённых файлов 115, вместе 23 МБ, из них 17 МБ это снимки для просмотра: они загружаются, только когда человек открывает фото. Самый тяжёлый 762 КБ (g-red-z.webp). Из сборки убраны 28 прежних файлов: кадры фильма, прежние снимки спорта и холла, плитки лифтового холла и детской площадки, которые не показывал ни один ряд. У большого снимка двора 3 размера (820, 1200 и 1600 точек), телефон берёт средний.','Не проверено: настоящие телефоны, Safari, настоящая медленная сеть (загрузка фото проверена с замедлением в тестовом браузере).']],
    ['Правки 24.12, день: новые фото, баннер Шоҳ Палас Сити, «Как мы строим», скорость',['Запрос заказчика (24.12, 14:25). Главная: новые фото Plaza, Grand и Avenue из трёх архивов, только красивые; фото грузятся быстрее; вместо общего блока снова большой баннер Шоҳ Палас Сити и под ним коротко, что будет в комплексе. Страница комплекса: новый ролик в блоке «Стройка идёт». «О компании»: удачные фото вместо невзрачных, «Как мы строим» с фото и анимацией.','Откуда фото на главной. Plaza: дом целиком вечером (визуализация из архива), фото с золотой подсветкой, фото подъезда и ролик. Grand: 4 визуализации застройщика (главный вход, двор сверху, качели под навесом, дом целиком). Avenue: 4 визуализации (верх дома днём, витрины вечером, верхние этажи вечером, дом целиком с высоты). В ряду из 4 комплексов новые виды у Grand и Avenue, у Plaza прежняя дневная визуализация, теперь дом виден целиком. Детская площадка Plaza, которую 23.12 сделала нейросеть, с сайта убрана. Строка под блоками говорит, где фото, а где визуализация.','Что поправлено на снимках, сами дома не менялись. Вечерняя Plaza: соседние дома были серыми коробками без отделки, они ушли в темноту, вместо синей полосы сверху ночное небо, свет чуть теплее. Дневное фото Plaza («Как мы строим»): снят сильный фильтр, цвета спокойные. Shoh Palace: вывески чужих магазинов на первом этаже закрыты гладкими панелями. Grand: у левого края убран обрезок фонаря. Большого фото Shoh Palace нет, исходник всего 760 на 858 точек, попросить у заказчика.','Баннер Шоҳ Палас Сити (cityScene) стоит на главной после построенных комплексов и на «Проектах»: снимок комплекса (r-day, для телефона вертикальный r-day-m), название, цифры, «Выбрать квартиру» и «О комплексе». Днём это был кадр фильма с дорисованным небом, вечером 24.12 его сменил новый вид 5 башен. Затемнение слева доходит до конца названия (.sc-day), контраст названия от 3,6 до 9. Под баннером «Что будет в комплексе»: 5 плиток, нажатие открывает снимок крупно. Днём это были двор, парковка, входная зона, лифтовый холл и фитнес-зал; с вечера 24.12 двор, парковка, входная зона, фитнес-зал и торговый центр.','Двор, парковка, холл, лифты, зал и спорт днём были кадрами фильма о комплексе. Вечером 24.12 они заменены исходными рендерами и новыми изображениями: на кадрах фильма плыли цифры и стрелки, см. запись выше. Файлы h-*: без хвоста для плитки, -s для телефона; снимки для просмотра теперь лежат в наборах g-*.','«О компании». Первый экран: фото Plaza с вечерней подсветкой (ab-street, для телефона ab-street-m), это настоящее фото вместо увеличенного кадра ролика. Снимок рядом со списком комплексов на компьютере держится в окне, пока листают список. «Строим сейчас»: 4 кадра нового ролика со стройки (c-pit, c-crew, c-pour, c-sparks).','«Как мы строим» (howBlock, данные HOW, стили .how). На компьютере снимок занимает левую половину окна и стоит на месте, правила идут справа. Следующий снимок поднимается снизу и накрывает прежний, по его краю тонкая золотая линия, прежний темнеет; текст набирает яркость, когда доходит до середины окна; внизу снимка на тёмной плашке линия из 3 частей показывает, где человек находится. Всё привязано к прокрутке: назад листается так же. Считает motionTick (вид how): --t открытие снимка, --n насколько его закрыл следующий, --a яркость текста, --s заполнение линии. Включается от 1101 px в ширину и 560 px в высоту. На телефоне и планшете снимок стоит над своим правилом и раскрывается при входе в окно. При отключённом движении снимки и тексты просто стоят рядами.','Ролик «Стройка идёт» заменён на присланный 24.12 (59,6 секунды, 37 планов, идёт целиком, со знаком комплекса в начале). city-site.mp4: 1920×1080, 25 кадров, 19,1 МБ. city-site-m.mp4 для экранов до 820 px: 720×900, 11,5 МБ, в каждом плане кадр поставлен по главному месту. Права на музыку подтвердить у заказчика.','Скорость главной. Каждый снимок лежит в 2–3 размерах (srcset, функция shot), браузер берёт подходящий. Пока снимок не пришёл, на его месте размытая копия в 12 точек, она лежит прямо в коде (LQ). Видео первого экрана начинает грузиться после снимков, но не позже 4 секунд. Логотип и заставки переведены в WebP, рисунок логотипа не менялся. plans.js больше не грузится там, где планов нет.','Замер на слабой сети, 3 Мбит/с, было и стало. Первый снимок: компьютер 3,0 и 1,2 секунды, телефон 2,4 и 1,1. Вес картинок всей главной: компьютер 2,4 и 1,4 МБ, Retina 3,4 и 2,3, телефон 3,1 и 1,8. Если листать по половине экрана каждые 0,45 секунды, снимка ждали в среднем 0,65 секунды на Retina и 0,35 на телефоне, теперь 0,05 и 0,02, самый долгий 0,6 секунды. Если листать быстрее, баннер Сити на Retina приходит до 2,2 секунды, до этого на его месте размытая копия. Первый текст появляется на 0,2 секунды позже прежнего: в коде лежат размытые копии.','3D-прогулка: мебель в квартирах блоков «В» и «З» расставлена по планам «С мебелью» (кровати, диваны, столы, шкафы, кухня, санузлы стоят там же и повёрнуты так же), в блоке «З» зеркально. В квартирах остальных блоков её по-прежнему расставляют правила. Первый вид в каждой комнате сделан вечером 24.12, см. запись выше.','Не проверено: настоящие телефоны, Safari, звук нового ролика (по спектру это музыка).']],
    ['Правки 24.12: настоящая 3D-прогулка по квартире',['Запрос заказчика (24.12, 08:10): нужна 3D-прогулка, где человек сам ходит по квартире клавишами; квартиру построить по плану и по изображениям комнат, недостающее достроить, красиво и гармонично. Показ кадрами, который сделали ночью, остался запасным видом.','Что получилось. Плашка «Посмотреть квартиру» под планом открывает квартиру в 3D. Так у каждой из 1006 квартир, вместе с балконами, пентхаусами и террасами. Человек появляется у входа, видит квартиру с высоты 1,6 м и ходит куда хочет. Сквозь стены, мебель и стекло пройти нельзя, вдоль них человек скользит. Помещения для кондиционеров (1,5–2,4 м²) закрыты дверью, туда не войти.','Управление на компьютере: W, A, S, D или стрелки (влево и вправо поворачивают), Q и E тоже поворачивают, с Shift шаг быстрее. Потянуть мышью: осмотреться. Нажать на пол: подойти туда. Клавиши читаются по месту на клавиатуре (event.code), поэтому русская, таджикская и английская раскладки работают одинаково. На телефоне: круг слева, чтобы идти и поворачивать, палец по экрану, чтобы осмотреться, касание пола, чтобы подойти.','Комнаты. По кнопке комнаты и по нажатию на комнату на плане человек сам доходит до неё через двери. Если таких комнат несколько, следующее нажатие ведёт в следующую. В кухне, санузле, гардеробе и прачечной человек встаёт там, откуда видно главное: весь гарнитур, раковину, полки. «Обойти все комнаты» проводит по всей квартире; любая клавиша, поворот мышью или нажатие останавливает обход. На плане видно, где стоит человек и куда смотрит. «Узнать цену» открывает ту же заявку поверх прогулки. Закрывают крестик, Esc и «Назад» браузера.','Из чего строится квартира. Источник один с планом на странице: plans.js. Стены, проёмы, окна, балконы, скруглённые углы и отражение блоков взяты с чертежа, размеры в метрах. Файлы: w3-scene.js разбирает чертёж и строит стены, окна и двери; w3-furn.js отвечает за отделку и мебель; w3-bake.js считает свет; w3-gl.js рисует; w3-walk.js ведёт человека и камеру. Сторонних библиотек нет, вместе 265 КБ (97 КБ в сжатом виде). Они загружаются при первом открытии прогулки, на скорость страницы квартиры не влияют.','Отделка и мебель повторяют альбомы: 6 оформлений по 6 альбомам (таблица LOOK в w3-furn.js: стена за кроватью и диваном, цвет мебели, люстры, картины, шкафы, витрины и фартук кухни, камень и плитка санузлов). Полы как на изображениях: паркет ёлочкой в общей комнате, спальнях, детской и гардеробе, мрамор в холле, в кухне мрамор или паркет, смотря по альбому (таблица PAL). У квартир блоков «В» и «З» оформление их собственного альбома, у остальных подобрано по числу комнат и площади (функция wkAlb). Мебель ставится по правилам: кровать к глухой стене, диван напротив телевизора, кухня вдоль длинной стены, проходы и двери свободны. Чтобы поменять оформление, достаточно изменить строку в LOOK.','Что достроено, потому что этого нет ни на чертежах, ни в альбомах: высота дверей и окон, подоконники, рисунок дверей, карнизы и молдинги, место светильников, мебель балконов и террас, оформление пентхаусов. Высота потолка 3,6 м, как в буклете (одно число HC в начале построения в w3-scene.js); в санузлах, гардеробе и прачечной потолок ниже на 45 см.','Свет считается один раз при открытии: солнце из окон, небо, люстры, споты и свет, отражённый от стен и пола. Расчёт идёт в фоновом потоке, окно в это время не замирает и показывает ход подготовки. Солнце всегда светит в окна главной комнаты сбоку, стороны света не учитываются: их нет на чертежах.','За окном условный двор с деревьями, город и горы. Высота взгляда зависит от этажа квартиры (3,9 м на этаж). Это не настоящий вид из дома, под планом так и написано.','Зеркала. То зеркало, которое на экране крупнее, отражает комнату по-настоящему (сцена рисуется ещё раз из точки за стеклом), остальные показывают снимок комнаты. Пол отражает комнату так же. Самого человека в зеркале нет.','Плавность. Есть 4 уровня качества: если кадр в среднем дольше 34 мс, прогулка сама уменьшает размер картинки, затем убирает отражения и сглаживание (таблица QL в w3-walk.js). Когда человек стоит, картинка не перерисовывается и батарея не тратится. Если в системе отключено движение, переход в комнату происходит через затемнение, без пробега.','Когда 3D не работает. Если в браузере нет WebGL 2 или файлы не загрузились, открывается прежний показ кадрами. Если квартира не построилась или браузер забрал память видеокарты, окно говорит об этом и предлагает запустить снова или посмотреть кадры.','Время открытия на проверочной машине без видеокарты: около 4,5 секунды для квартиры 74 м², 5,5 для 147 м² и 7 для пентхауса. Повторное открытие квартиры снова строит её: готовая сцена не хранится.','Для проверок. window.W3KEEP=1 до открытия прогулки оставляет доступ к сцене (window.__w3), window.W3Q=0…3 закрепляет уровень качества.','Если застройщик закажет готовые 3D-туры, плашка может открывать их вместо wkOpen. Если остаётся эта прогулка, для новых планировок ничего рисовать не нужно: достаточно чертежа в plans.js.','Проверено: все 160 сочетаний чертежа, отражения и оформления, из которых складываются 1006 квартир: модель без ошибок и щелей, во всех комнатах есть обязательная мебель, до каждой комнаты можно дойти от входа, 22 624 перехода из случайных мест в случайные комнаты без сбоев. Окно прогулки: клавиши, мышь, нажатие на пол, кнопки комнат, план, обход, телефон, отключённое движение, устройство без 3D, сбой загрузки и построения, потеря видеопамяти: 82 проверки. Цвета камня, дерева, ткани и стен сверены с изображениями альбомов числами.','Не проверено: настоящие телефоны, Safari, плавность на устройствах с видеокартой. Проверка шла в Chrome без видеокарты.','Правки, которые заказчик внёс сам прямо на странице до 24.12, 11:28; все сохранены. Главная: блок «Наши комплексы» стал «Наши реализованные объекты», в ряду Shoh Palace, Plaza, Grand и Avenue, подробные блоки только у построенных комплексов, справа ссылка «Все проекты»; Шоҳ Палас Сити из этого блока убран. Страница комплекса: раздел «Как купить» убран вместе со ссылками на него в строке разделов, подвале и поиске. «О компании»: заключительная фраза «Мы строим дома, в которых хочется жить и через много лет».']],
    ['Правки 23.12, ночь: планировки как на чертежах застройщика, прогулка по квартире',['Запрос заказчика (23.12, 19:43): планировку и план этажа сделать такими же, как в PDF, и под планировкой добавить кнопку «Посмотреть квартиру»: плавную прогулку по квартире, собранную из изображений квартиры и её планировки.','Как понято «как в PDF»: вид листов застройщика. Белый лист, квартира залита своим цветом, стены серые, двери и окна синие, балконы и террасы в клетку, подписи жирной антиквой (Times New Roman). Названия комнат остались как на сайте («Балкон», а не «Открытый балкон»; «Детская», а не «Детская спальня»), площади без лишних нулей. Заголовок листа с красной площадью и выноска к нему не переносились: название и площадь квартиры стоят в заголовке страницы.','Подписи комнат на плане (функция planLabs). Размер один на весь план и идёт за масштабом чертежа: от 12,5 до 15 px. В комнату пишется полное название с площадью; если не помещается, короткое («С/у», «Кухня») с площадью, затем только название, затем только площадь. Комнаты одного вида на одном плане подписаны одинаково: если хоть один санузел уместился только как «С/у», так подписаны все. Площадь всегда с «м²», число без единицы не пишется.','Цвета планов сняты с листов PDF: таблица PCOL (8 цветов) и PNUM (какой цвет у какого места на этаже для листов U, D, S, M), функция pcol. Объединённые квартиры верхних этажей зелёные, как на листах. Стены #6A6A6A, двери и окна #0000FF, контур балкона #008080. Это цвета чертежей застройщика, а не интерфейса: кнопки, фон и текст сайта остались в палитре брендбука. Лист белый и на светлых, и на тёмных страницах.','План этажа: каждая квартира своего цвета, как на листе этажа. На странице квартиры своя квартира обведена тёмной линией и подписана на тёмной плашке, соседние бледнее (функция pale). Когда вернутся статусы, проданная квартира будет серой, а бронь бледной: стили для них в коде есть.','Те же планы в карточках выбора квартир, в избранном, в окне заявки, в крупном просмотре и в плашках «Где квартира на этаже» и «Планировка квартиры». Рисует их одна функция planDraw.','Плашка «Посмотреть квартиру» (функция wgo) стоит под планом на вкладках «Планировка» и «С мебелью»: кадр из альбома, название, подпись, стрелка. С 24.12 подпись «3D-прогулка по комнатам»; если 3D в браузере нет, «Прогулка по комнатам». На компьютере она справа от подписи плана и видна без прокрутки на экране высотой от 790 px, на телефоне идёт во всю ширину над плашкой этажа.','Показ кадрами. С 24.12 это запасной вид: он открывается там, где 3D-прогулка не работает. Он собран из 89 изображений 6 альбомов дизайн-проектов блока «В». Каждое изображение разложено на плоскости комнаты (пол, потолок, дальняя стена, боковые стены, выступающие шкафы и пилоны), и камера медленно идёт вперёд. Кадр живёт 6,4 секунды и за это время проходит 12 % пути до дальней стены. Через 5 секунд на него начинает наплывать следующий кадр; наплыв длится 1,4 секунды и идёт вместе с концом хода камеры, поэтому остановки между кадрами нет. Плоскости считает функция wkBox по ручной разметке каждого изображения: точка схода, высота потолка, линия пола. У кадра, где на переднем плане стоит крупная мебель, ход короче: по одному изображению такую мебель честно не сдвинуть, она растягивалась бы по полу. Числа WK_L, WK_T, WK_K стоят в начале блока.','Разметка лежит в таблице WKA: альбом → строки [номер изображения, вид комнаты, площадь для различения двух комнат одного вида, место камеры в комнате по ширине и глубине (0–1), направление взгляда в градусах (0 вверх по плану, дальше по часовой стрелке), точка схода x и y, высота потолка, линия пола и, если ход камеры короче обычного, его доля]. Файлы: img/w-<альбом>-<номер>.webp, 1600 px по длинной стороне, в среднем 175 КБ, все вместе 16 МБ. Грузится только текущий кадр и следующий. Картинки плашек: img/wt-<альбом>.webp, 128 px.','Квартиры блоков «В» и «З» идут по своему альбому: порядок кадров из разметки, на плане точка стоит там, откуда снят кадр, и показывает направление взгляда. Место и направление каждого из 89 кадров сверены с планами с мебелью из тех же альбомов: где на изображении какая стена, дверь и окно. Зеркала на изображениях обманывают, по ним направление не определяли. Если место из разметки на каком-то этаже попадает за стену (у комнаты вырез или другая форма), функция wkAt сдвигает точку внутрь комнаты с запасом 25 см. В блоке «З» планировка зеркальная, поэтому изображения отражены, об этом сказано под управлением. На этажах с балконом у 2-комнатных квартир спальня меньше, чем в альбоме: под названием комнаты стоят обе площади.','У квартир остальных блоков своих альбомов нет. Прогулка идёт по плану самой квартиры (холл, общая комната, кухня, спальни, детские, гардероб, санузлы), а кадры взяты из альбомов блока «В» у комнат того же вида: по 2 на главные комнаты, по 1 на остальные; санузлы меньше 2,5 м² пропущены. Под названием комнаты стоит «Пример оформления», внизу сказано, что комнаты этой квартиры другой формы и площади, в плашке на странице квартиры тоже «пример оформления». Точка на плане стоит в середине комнаты без направления взгляда. Террасы пентхаусов в прогулку не входят: их изображений нет.','Окно прогулки (функция wkShell, слой между поиском и окном заявки): слева кадр, справа панель: название комнаты с площадью, план, кнопки комнат, управление и счётчик кадров. Ширина панели от 340 до 560 px: на широком невысоком окне она шире, потому что кадры в альбомах квадратные и вертикальные, и лишняя ширина нужнее плану, чем полям вокруг кадра. План рисует тот же planDraw без подписей: комната текущего кадра в полном цвете, остальные бледнее. Точка и конус взгляда нарисованы внутри чертежа, конус обрезан стенами комнаты.','Фон сцены (функция wkAmb): поля вокруг узкого кадра заполняет тот же кадр, сильно размытый и затемнённый до 40 % яркости. Он уменьшается до холста 72×48 точек и размывается один раз в коде, браузер только растягивает готовую картинку. Фильтр CSS blur на слое во всю сцену пробовали: в браузере без видеокарты движение падало с 50 до 14 кадров в секунду.','Прогулка на телефоне. Вертикально: кадр сверху, его высота считается от высоты окна так, чтобы под ним уместились подпись, комнаты, план и пояснение; название комнаты и кнопки управления стоят в одной строке, счётчик кадров лежит на кадре, комнаты идут в одну строку и листаются вбок. Горизонтально и в окне ниже 520 px: кадр слева на всю высоту, справа та же панель в узком виде. Если окно совсем низкое, панель прокручивается, ничего не сжимается. На компьютере в окне ниже 700 px строка о квартире убрана, чтобы пояснение под управлением оставалось на экране.','Кнопки комнат показывают и ход показа: тонкая линия заполняется, пока идут кадры комнаты. Подряд идущие комнаты одного вида стоят под одной кнопкой («Санузлы», «Детские»), иначе у больших квартир список вытесняет план. Нажатие на комнату на плане ведёт к её первому кадру. Подписи всех кадров занимают одно место, поэтому план не сдвигается, когда меняется длина подписи.','Управление: кнопки назад, пауза, вперёд; нажатие на левую или правую часть кадра листает, на середину ставит паузу; стрелки и пробел на клавиатуре; смахивание на телефоне; Esc, крестик и «Назад» браузера закрывают показ, фокус возвращается на плашку. Открытый показ отдельная запись в истории (state.wk), как фото и окно заявки; в адрес страницы он не попадает. После последнего кадра стоит итог с кнопкой «Узнать цену» (та же заявка, что на странице квартиры, окно открывается поверх показа) и «Пройти ещё раз».','Если в системе отключено движение (prefers-reduced-motion), камера не движется, кадры сами не листаются, кнопки паузы нет. Если изображение не загрузилось, показ останавливается и говорит об этом словами; кнопки «дальше» и «назад» ведут к соседним кадрам, а пуск пробует тот же кадр ещё раз. Если страницу обновили при открытом показе, фото или окне заявки, оставшаяся от окна запись истории снимается при загрузке, и «Назад» сразу ведёт на прежнюю страницу.','Окно заявки и сообщение в WhatsApp называют квартиру по тому же правилу, что карточка и страница: «3-комнатная квартира №…, 147,6 м², блок «Д» 11 этаж» (функция flatCtx).','Если показу кадрами понадобится новая планировка: нужны изображения комнат, строка разметки на каждое и название альбома в поле lay квартиры. Исходники разметки и её проверка лежат в файлах проекта: src/r20/walk.','Проверено: 167 проверок прогулки (t-walk.js) и 8 проверок сбоя картинки и обновления страницы; каждый маршрут просмотрен по кадрам для 6 планировок блока «В», зеркального блока «З» и 4 квартир других блоков; движение камеры на каждом из 89 изображений; точка камеры стоит внутри своей комнаты во всех 356 положениях (24 квартиры блоков «В» и «З», этажи с балконом и без); окно прогулки измерено на 24 размерах окна: 11 телефонных вертикальных от 360×560 до 430×739, 4 горизонтальных, 9 компьютерных от 900×700 до 1920×1080. Логика сайта: 336 проверок на 1440×900, 336 на 1700×790, 326 на телефоне. Вёрстка на 7 ширинах.','Независимая проверка этого круга нашла 1 критичное, 5 важных и 8 мелких замечаний; исправлены все, кроме одного мелкого, которое было и раньше: на телефоне при прокрутке страницы квартиры на несколько шагов видны сразу две золотые кнопки, в тексте и в нижней панели.','Не проверено: настоящие телефоны, Safari и плавность на устройствах. Проверка шла в Chrome без видеокарты: там прогулка рисует около 46 кадров в секунду на окне 1700×790 и 60 на телефоне.']],
    ['Правки 23.12, поздний вечер: 24 комментария заказчика со страницы',['Заказчик сам изменил страницу 23.12 в 19:32: пока сайт не подключён к AmarCRM, все квартиры показаны свободными (в app.js у каждой квартиры st: free). Подписи и цвета для брони и продажи в коде остались, они понадобятся с настоящими статусами.','Вторая правка заказчика, 23.12 в 19:36: на вкладке «План этажа» плашка рядом с вкладками (на телефоне под планом) ведёт обратно к планировке: маленький план квартиры, «Планировка квартиры» и название квартиры. Обе правки сохранены; название в плашке написано теми же словами, что и везде («2-комнатная квартира, 88,3 м²»).','Название вида квартиры: «2-комнатная квартира, 74,2 м²» вместо «2 комнаты, 74,2 м²» (функции kindT и kindH). Так в карточках подбора, в избранном, в заголовке страницы квартиры и в поиске; в карточках площадь стоит второй строкой. В фильтрах и в описании пентхауса число комнат написано как раньше.','Блок называем в кавычках и без запятой перед этажом: «Блок «В» 12 этаж» (функция blkQ). Так в заголовке плана этажа, на странице квартиры, в кнопке «Где квартира на этаже», в нижней панели телефона, в избранном, в поиске, в названии вкладки браузера и в тексте заявки. Перечни блоков в ответах ассистента и в этих заметках оставлены без кавычек.','План этажа: «Свободны 3 из 6 квартир», а когда свободен весь этаж, «Свободны все 6 квартир» (функция freeOf). Над подбором вместо «Шоҳ Палас Сити. Свободны N квартир» стоит «В комплексе свободно N квартир».','Блок о комплексе под подбором и на странице квартиры: заголовок «Шоҳ Палас Сити» без слова «Дом», абзац под заголовком убран, подписи «Комфортная парковка для жителей» и «Входная зона», под фото одна строка «Внешний вид комплекса». Слова «визуализация» в этой строке больше нет: оно осталось в описаниях картинок, в просмотре фото и в подвале. На главной в блоке «Что будет в Шоҳ Палас Сити» строка под фото прежняя.','Генплан: заказчик просил буквы блоков слева снизу вверх А, Б, В, Г, Д. Так стоит с вечера 23.12. Правый ряд идёт сверху вниз Е, Ж, З, И, К: на чертежах у А и К один лист, у Д и Е другой, поэтому одинаковые дома стоят друг против друга.','Подвал: у телефона значок трубки, мессенджеры стоят тремя кнопками со значками 44×44 (WhatsApp, Telegram, Instagram), у каждой есть подпись для экранного диктора.','«О компании»: на первом экране третья цифра «1000+ квартир строим сейчас» (по чертежам в Шоҳ Палас Сити 1006 квартир). В «Как мы строим» вместо кадров из видео Plaza стоят 3 снимка из материалов заказчика: фасад Shoh Palace Avenue и двор Grand Shoh Palace (визуализации), вход в подъезд №2 Shoh Palace Plaza (фото, с плитки убрана брошенная труба). С 24.12 на их месте 3 других снимка (hw-arch, hw-yard, hw-street). Блок офиса продаж со страницы убран, ссылка «Офис и контакты» ведёт на «Контакты»; офис остаётся на «Контактах» и на странице комплекса. Заголовок «Как мы строим» едет только рядом со списком правил и больше не заезжает под фото (обёртка ap-s).','Название в кавычках там, где оно стоит в тексте: первый экран главной («Строительная компания «Шоҳ Палас»»), «О компании», вводный абзац «Проектов». Комментарий был к прежнему заголовку «Строительная компания Шоҳ Палас», которого на «О компании» больше нет. В заголовках, меню и подписях название без кавычек.','«Проекты»: новый вводный абзац и новый текст сцены Шоҳ Палас Сити. Заголовок «Построенные комплексы» оставлен: комментарий о замене на «завершённые проекты» заказчик закрыл сам.','Форма заявки: «Что ищете» в винительном падеже (1-комнатную, 2-комнатную, 3-комнатную, 4–5-комнатную, Пентхаус, Пока выбираю), в заявку уходит именительный («2-комнатная квартира»). Текст слева вежливее: «Оставьте, пожалуйста, номер телефона…».','Метраж пишем с единицей у обоих чисел: «от 62 м² до 215 м²». Первый экран страницы комплекса: «Торговый центр, паркинг и фитнес-зал — всё в одном комплексе».']],
    ['Правки 23.12, вечер: квартиры по чертежам блоков, фильм и офис на странице Шоҳ Палас Сити, «О компании»',['Чертежи. 23.12 заказчик передал 35 PDF: от 2 до 4 листов на каждый блок (обычный этаж, этаж с балконами, этажи 21–22, этажи 23–24) и 3 общих листа. Теперь у каждого блока свои этажи и свои квартиры: 1006 квартир 18 видов (было 1124 и 17). У каждой квартиры есть чертёж и место на плане этажа.','Какой чертёж у какого блока: строка SHEET и функции MX, MY в app.js. А и К: лист D. Б, Г, Ж, И: лист S. В и З: лист M. Д и Е: лист U. Блоки правого ряда (Е, Ж, З, И, К) отражены слева направо, Б и И ещё и сверху вниз. Одинаковые блоки стоят парами: А и К, Б и И, В и З, Г и Ж, Д и Е.','Этажи с квартирами: таблица FLS (какой лист на каком этаже). А и К: 3–19 и 21–24. Б и И: 3–18, 21 и 22. В и З: 2–18, 22 и 23. Г и Ж: 5–17 и 20–22. Д и Е: 2–18 и 21–24. Этажей, которых нет в чертежах, нет и на сайте: А и К 2 и 20; Б и И 2, 19 и 20; В и З 19, 20, 21 и 24; Г и Ж 2, 3, 4, 18 и 19; Д и Е 19 и 20. Ссылка на такой этаж открывает ближайший из тех, что есть (функция nearF).','Пентхаусы. На этажах 21–22 2 соседние квартиры объединены: в А, Д, Е, К это 5 комнат, 215,17 м² и терраса 72,65 м²; в Б, Г, Ж, И 4 комнаты, 173,25 м² и терраса 66,4 м². На этажах 23–24 (только А, Д, Е, К) новый вид p3: 3 комнаты, 133,57 м² и 3 террасы, вместе 80,1 м². Листы 23–24 лежат в plans.js под ключами U3 и D3, файл вырос до 220 КБ (67 КБ в сжатом виде).','Генплан. Буквы блоков есть только в названиях чертежей, на генплане их нет. Место блока подобрано по форме дома (у угловых блоков скруглён внешний угол): левый ряд снизу вверх А, Б, В, Г, Д, правый сверху вниз Е, Ж, З, И, К. Это допущение. Если у застройщика иначе, меняется только таблица GP.','Страница квартиры. Рядом с вкладками стоит кнопка «Где квартира на этаже» с маленьким планом этажа, на нём закрашена эта квартира; на телефоне кнопка стоит под планом. Она открывает вкладку «План этажа»: этаж блока целиком, квартира обведена и подписана «Эта квартира» на тёмной плашке, на компьютере рядом блок на генплане. Если все соседние квартиры этажа проданы, подпись под планом говорит об этом, иначе зовёт нажать на соседнюю. Маленький план в кнопке одной высоты у всех блоков, строка вкладок не прыгает. Маленький план рисует тот же planDraw в режиме mini: без подписей, ссылок и статусов. Подпись выбранной квартиры стоит в центре квартиры, а не самой большой комнаты, чтобы не уходить на соседнюю. На телефоне и планшете план этажа ограничен по высоте (высота экрана минус 212 px), чтобы целиком помещаться между строкой вкладок и нижней панелью. Если после нажатия на кнопку или вкладку план не помещается в кадр, страница сама подводит строку вкладок под шапку (функция floorSeen).','Площади. На сайте число с листа того этажа, на котором стоит квартира: на этажах с балконами площадь больше. Исключения там, где листы подписаны по-разному при одинаковых комнатах: взято число, которое встречается чаще и сходится с суммой комнат (в блоке Е 67,09 вместо 66,09, в блоке К 138,13 вместо 137,13), в остальных расхождениях пары Д и Е число блока Д. На листах этажей 21–24 угловые квартиры подписаны 161,05 и 229,23 м², комнаты у них те же, что на этажах с балконами: на сайте 144,26 и 212,44. Список расхождений в разделе «Нужно решение заказчика».','Номера мест на этаже теперь идут по чертежу своего блока. Поэтому ссылки на квартиры из прошлой версии ведут на другие квартиры или на «Квартира не найдена» (в блоке А на этаже 5 мест, шестого нет). Избранное из прошлой версии не подтягивается: ключ в localStorage сменён на sp-fav2.','Фильм о комплексе (#film на странице Шоҳ Палас Сити) стоит во всю ширину сразу после цифр. Исходник заказчика: 3840×1634, 2 минуты 32 секунды, со звуком. На сайте city-film.mp4 (1920×816, 29,8 МБ) и city-film-m.mp4 для экранов до 820 px (960×540, по бокам обрезан до 16:9, 13,2 МБ), первые кадры city-film.jpg и city-film-m.jpg. Ничего не вырезано. Файл большой, поэтому заранее не грузится: загрузка начинается, когда четверть кадра на экране. Идёт без звука. Кнопки: пауза, звук, «На весь экран». Первое включение звука запускает фильм с начала; со звуком заголовок и затемнение уходят с кадра (на компьютере). На iPhone весь экран открывает штатный плеер; где браузер не даёт полного экрана, кнопки нет. Фильм видели только по отдельным кадрам, звук на слух не проверяли. По спектру звука это музыка; права на неё для сайта подтверждает заказчик. Ночная съёмка «Стройка идёт» (#site) переехала ниже, перед офисом продаж.','Двор: под текстом о дворе полоса «Спорт во дворе» (#sport) с 2 кадрами из фильма: футбольное поле и баскетбольная площадка (y-foot, y-basket: 1600×800 и 820×410 для телефона; с вечера 24.12 вместо них 5 новых изображений sp-1…sp-5). Они вырезаны крупно из кадров 3840×1634; эмблема, которая стоит внизу каждого кадра фильма, в них не попала. Было подписано, что это кадры из фильма и визуализация; с ночи 24.12 под плитками осталась только строка «Нажмите на фото, чтобы увеличить». Комментариев заказчика о футбольном поле, о которых он писал 23.12, на странице нет: блок собран без них.','Места под фото (функция needPic, стили .need): рамка пунктиром со словами «Здесь нужно фото», что именно нужно и какого размера. Сначала их было 2: фото офиса продаж в блоке офиса на странице Шоҳ Палас Сити и торговый центр. С вечера 24.12 оставался 1 блок, про офис продаж: у торгового центра теперь свои снимки. Ночью 24.12 заказчик заменил и его видом комплекса вечером. Сейчас мест под фото на страницах нет, функция needPic оставлена в коде на будущее.','Офис продаж на странице Шоҳ Палас Сити (#office, перед «Как купить»): телефон, адрес с маршрутом, часы, мессенджеры, «Записаться на показ». Живая строка officeLive есть и в «Контактах», и в «О компании»: «Сейчас открыт, до 21:00», в последний час «Открыт ещё N мин», иначе «Сейчас закрыт, откроется сегодня или завтра в 10:00» и просьба оставить заявку; рядом время в Душанбе. Считается по времени Душанбе (UTC+5), а не по часам посетителя, обновляется раз в 10 секунд. Часы работы заданы в OFFICE. В рабочей версии часы и выходные дни должны приходить из AmarCRM или настроек сайта. Адрес и часы взяты с сайта Avenue, не подтверждены. В строке разделов под первым экраном комплекса теперь 6 ссылок, шестая ведёт к офису продаж.','«О компании» собрана из текста, который компания передала 23.12. Первый экран: слоган «Территория больших возможностей», первая фраза текста, цифры и кнопки. «Наши жилые комплексы» (#complexes): 5 строк с адресами и словами компании, справа фото той строки, на которую навели; на телефоне фото стоит в самой строке (компонент .built с классом cxl, данные ABOUT_CX). «Как мы строим»: 3 правила из текста, под каждым строка «В готовых домах» с фактами с сайтов комплексов, чтобы оценочные слова были чем-то подтверждены. В конце слова об инвестиции, офис и форма заявки. Смайлики из текста не перенесены. Первый экран: с 24.12 фото Plaza с вечерней подсветкой (ab-street).','Цифры пишем цифрами (комментарий заказчика 23.12): «10 блоков», «4 комплекса», «5-й», «парк в 1 га», «2 балкона». Словами остаются только устойчивые обороты.','Название комплекса и компании пишем по-таджикски, с буквой ҳ, во всех текстах, меню и подписях (комментарий заказчика 23.12). Построенные комплексы остаются латиницей, как на их сайтах и в тексте компании: Shoh Palace, Shoh Palace Plaza, Shoh Palace Avenue, Grand Shoh Palace. В английской версии Shoh Palace City. Поиск понимает оба написания.','Улица в адресах написана так, как в тексте компании: Шириншох Шотемур.','Абзац о комплексе в блоке «Наши комплексы» на главной переписан по комментарию заказчика: «10 блоков по 22–24 этажа окружают двор с парком в 1 га. Квартиры от 62 до 215 м², на верхних этажах пентхаусы с террасами.»']],
    ['Правки 23.12: вкладка в шапке',['В шапку и меню телефона вернулась вкладка «Шоҳ Палас Сити», порядок: О компании, Проекты, Шоҳ Палас Сити, Выбор квартиры. На странице комплекса подчёркнута она, а не «Проекты».','Главная, «Наши комплексы»: сначала ряд из четырёх комплексов (c4), нажатие прокручивает к подробному блоку cx-0…cx-3. Фото 760×858, для телефона 460 px.','Этажность Шоҳ Палас Сити везде 22–24: так на чертежах и рендерах. В буклете было «от 20 до 24».','Заголовок на главной по тексту Марка: «Лидеры коммерческой и жилой недвижимости в Душанбе». Слово «лидеры» застройщик должен подтвердить до запуска рекламы.']],
    ['Правки 23.12: три комментария',['«Проекты»: четыре построенных комплекса стоят вровень, ряд за рядом. Раньше правый столбец был ниже левого.','Шоҳ Палас Сити: входной холл вынесен в отдельный блок #hall, рендер во всю ширину; для телефона свой кадр r-lobby-m. В соседнем коллаже остались паркинг, лифты и фитнес-зал (вид c3 на три снимка). С вечера 24.12 в холле 5 видов с переключением, а на месте коллажа 3 карточки с наборами фото, см. запись выше.','Блок «Комнаты» называется «Дизайн квартир», так же в меню страницы и в поиске. Список «Комнаты» на странице квартиры остался: там метры каждой комнаты.','Подпись и ссылка справа от заголовка раздела стоят на одной линии с последней строкой заголовка.']],
    ['Правки 23.12: логотип',['Логотип в шапке, подвале и на вкладке прежний: картинки logo-light и logo-dark (с 24.12 в WebP без потерь, рисунок тот же). Вектор из брендбука пробовали 23.12, Марк попросил вернуть как было.']],
    ['Правки 23.12, двенадцатый круг: блоки комплексов на главной по сетке из четырёх снимков',['Блоки «Наши комплексы» собраны по сетке, которую показал заказчик: мозаика из четырёх снимков занимает 61 % ширины, рядом текст по центру высоты, стороны чередуются. Сетка: колонки 379 / 401 / 573, ряды 347 / 571, просвет 0,56 % ширины экрана. Места: a сверху широкий, b сверху, c снизу узкий, d снизу самый крупный. Порядок мест одинаковый в обоих вариантах.','На месте d у каждого комплекса дом целиком. Порядок блоков: Шоҳ Палас Сити, Plaza, Grand, Avenue. Данные в массиве CX, вёрстка cxItem и cxPic, стили .cx.','На экране 1700 мозаика 960 на 650 px, блок помещается в один экран. От 601 до 900 px мозаика во всю ширину, текст под ней. На телефоне сверху дом целиком, под ним узкий снимок слева и два справа.','Общие виды собраны из рендеров застройщика: у Сити дома с улицей совмещены с небом и горами из второго рендера; у Plaza добавлено небо справа; Grand и Avenue в исходнике вертикальные, поэтому небо, деревья и край улицы по сторонам дописаны (фон сделан нейросетью), сами дома не изменены. С 24.12 вместо них снимки из архивов заказчика, без дописанного окружения.','Каждый снимок в двух размерах WebP: крупный 1480 px, 156–233 КБ, для телефона 820 px, 57–87 КБ. Загрузка по мере прокрутки. Ролик вечернего фасада Plaza вертикальный, поэтому стоит на узком месте c: пауза по центру, звук в углу.','Спортивная площадка Plaza (k-plaza-3) на главной больше не показана: на сетке четыре места.']],
    ['Правки 23.12, одиннадцатый круг: выбор квартиры по чертежам, блоки комплексов на главной',['Зачем переделан выбор квартиры. Раньше посетитель сначала искал планировку, потом блок, этаж и номер. Теперь путь такой: увидел квартиры, поставил один или два фильтра, нажал на карточку, читает подробности на странице квартиры.','Выбор квартиры (#flats), вкладка «Квартиры». Фильтров два: комнаты и этаж. Ниже карточки: план с подписанными комнатами, «2 комнаты, 88,3 м²», санузлы, этажи и «Открыть»; нажимается вся карточка. На телефоне план слева, текст справа, на экране помещаются три карточки. Одна карточка показывает один вид квартиры, на чертежах их 18. Открывается свободная квартира этого вида, ближайшая к середине выбранных этажей (функции kinds и bestOf). Значения фильтров, для которых нет свободных квартир, гаснут. Под карточками кнопка «Спросить менеджера»: заявка уходит с выбранными фильтрами.','Страница квартиры. В первом экране план, название, блок и этаж, потолки, санузлы, балкон и «Узнать цену». Ниже «Можно выбрать другой этаж»: этажи и блоки, где такая же квартира свободна. Страница меняется на месте (функция flatTo), «Назад» ведёт к списку. Дальше комнаты с площадями (помещения кондиционеров одной строкой), фото, дом и похожие квартиры. Треугольник на плане показывает вход в квартиру. Нажатие на план открывает его крупно: на телефоне вдвое шире экрана, его двигают пальцем. Избранное включается только здесь, на карточках сердечек нет.','Вкладка «План этажа» (#floor-<блок>-<этаж>) стоит вместо шахматки: блок на генплане, этаж столбиком, справа план этажа. Каждая квартира своего цвета, как на листе этажа у застройщика (с 23.12, ночь); нажатие открывает квартиру. На телефоне блок и этаж выбирают кнопками над планом. Старые ссылки #block-<буква> ведут сюда же.','Планы взяты из PDF застройщика и переведены в линии: файл plans.js, 220 КБ, в сжатом виде 67 КБ на весь комплекс. Загружается, когда на странице есть план, или через 3,5 секунды после открытия сайта. Ключ PLANS: буква чертежа и вариант этажа. U: блоки Д и Е; S: Б, Г, Ж, И; M: В и З; D: А и К. 0 обычный этаж, 1 с балконами, 2 этажи 21–22, 3 этажи 23–24 (только U и D). Блоки правого ряда отражены слева направо, Б и И ещё и сверху вниз. Какой лист на каком этаже, записано в таблице FLS. 40 единиц равны метру. У квартиры n место на этаже, o контур, W стены, L двери и окна, e вход (точка и направление: 0 вверх, 1 вправо, 2 вниз, 3 влево), t место подписи, u то же для маленького плана, R комнаты (вид, м², контур, центр подписи, свободное место); у этажа G границы между квартирами. Рисует planDraw: ширина подписи меряется настоящим шрифтом, подпись, которая не помещается, сокращается до площади или не ставится.','План с мебелью и фото комнат из альбомов есть у квартир блоков В и З. У остальных под заголовком «Как может выглядеть квартира» 6 фото из альбомов блока В, с ночи 24.12 подобранных под комнаты самой квартиры (таблицы EX и EXK). Абзац под фото (визуализация; входит ли отделка в цену, скажет менеджер) заказчик убрал ночью 24.12, пометка осталась в подписи окна просмотра.','Подбор на первом экране главной: те же два фильтра, на кнопке число вариантов.','Главная. Вместо списка построенных комплексов, блока Plaza вблизи и сцены Сити во весь экран стоят одинаковые блоки (массив CX, функция cxBlock), сетка описана в двенадцатом круге. У Шоҳ Палас Сити кнопка «Выбрать квартиру». Первый комплекс, Shoh Palace, остался в «Проектах». Нажатие на снимок открывает сайт комплекса.','Снимки Grand и Avenue присланы заказчиком 23.12, это визуализации, под блоками так и написано.','Помощник и поиск знают новые квартиры: комнаты, метры, этаж, блок, балкон, пентхаус; показывают по одной квартире каждого вида, ближайшие по площади первыми.','Окно заявки закрывается крестиком, клавишей Esc и кнопкой «Назад»: страница квартиры при этом остаётся на месте.','Фильтры живут в памяти страницы: «Назад» их возвращает, обновление сбрасывает. На рабочем сайте писать их в адрес, чтобы список можно было переслать.']],
    ['Правки 23.12: фото Shoh Palace Plaza',['Вместо кадра с фонтанами стоит фото второго подъезда от застройщика. С плитки убрана лежавшая труба, свет и зелень чуть спокойнее. Исходник 4417×6625, 45 МБ; на сайте x-plaza-2, 880 px, и 560 px для телефона.','Спортивная площадка и детская площадка сделаны заново нейросетью: это визуализации, и текст блока так и говорит. У спортивной сохранены план настоящей (бордовое покрытие, зелёная сетка, беседка сверху, навес слева) и её разметка: в видео застройщика поле занимает около 260 точек в ширину, поэтому сам кадр довести нельзя. С 24.12 обе картинки с сайта убраны.','Каждая картинка блока лежит в двух размерах (srcset, sizes), телефон берёт меньший; загрузка по мере прокрутки.']],
    ['Правки 22–23.12, десятый круг: главная, избранное, блок о доме',['Разбор глазами покупателя. Четыре построенных дома стояли на трёх страницах подряд, «О компании» повторяла главную, на странице выбора слева стояли плитки без подписи, а страница квартиры открывалась мелкой ссылкой. Цель сайта одна: заявка в CRM или сообщение в мессенджере, поэтому каждая страница теперь ведёт к ней одним из двух путей.','Два пути на каждом экране: узнать о компании или комплексе либо выбрать квартиру. Главное действие в кадре одно, оно золотое. Второе стоит рядом кнопкой с рамкой или ссылкой со стрелкой. В шапке кнопка без заливки.','Роли страниц. Главная: коротко о компании и дорога дальше. «Проекты»: единственное место, где построенные дома описаны подробно. «О компании»: кто строит, «Как мы строим» (архитектура, качество, комфорт, у каждого слова факты из готовых домов), что строится сейчас (кадры со стройки Шоҳ Палас Сити), офис продаж, заявка.','Главная, порядок экранов: видео и подбор квартиры; компания одной фразой, 4 числа и развилка «Выбрать квартиру» и «Наши комплексы» (кнопка развилки с рамкой: золотая на этом отрезке одна, в подборе первого экрана); комплексы блоками с мозаикой снимков (двенадцатый круг); «Что будет в комплексе» (5 снимков, «Записаться на показ», «Стройка в Instagram»); заявка, рядом с формой WhatsApp, Telegram и Instagram. Блок офиса с главной убран: он стоит в «О компании», в «Контактах» и в подвале.','Избранное. Сердечко стоит на странице квартиры, с подписью «В избранное». После нажатия внизу на четыре секунды появляется сообщение со ссылкой «Открыть избранное»; оно не перехватывает нажатия по странице. Значок в шапке показывает число квартир. Страница #fav: карточки с планом, блоком и этажом, у каждой «Открыть» и «Убрать», после удаления «Вернуть» ставит квартиру на прежнее место. «Узнать цены» отправляет одной заявкой все квартиры, кроме проданных. Список хранится в браузере (localStorage, ключ sp-fav), чужие значения при загрузке отбрасываются; в рабочей версии решить, переносить ли его между устройствами.','Блок «Шоҳ Палас Сити» о доме: 5 снимков с подписями (с вечера 24.12: общий вид, двор с парком, парковка, входная зона, фитнес-зал), в просмотре ещё торговый центр, лифтовый холл, детская площадка, футбольное поле и террасы. Фото открывается на весь экран и листается стрелками и свайпом. Блок стоит на странице квартиры перед «Похожими квартирами» и под списком на странице выбора; тот же ряд на главной в экране «Что будет в Шоҳ Палас Сити». Все снимки комплекса: визуализация. Подпись об этом под рядом убрана (на странице квартиры 23.12, на главной ночью 24.12), пометка осталась в окне просмотра и в подвале. В просмотре счёт идёт внутри своего ряда («1 из 6» на главной, «1 из 7» на странице квартиры), фон просмотра непрозрачный.','Страница квартиры: «Узнать цену» видна на первом экране (проверено на 1185×700 и 1440×900), на телефоне она стоит в нижней панели. Пока золотая кнопка страницы в кадре, нижняя панель телефона показывает «Записаться на показ», чтобы золотых кнопок не было две. Панель меняется, когда кнопка страницы видна хотя бы на пятую часть (функция accentTick).','Цвета. Остались только цвета брендбука: графит, бежевый, камень, золото и нейтральные оттенки между ними. Убраны: коричневый градиент второго экрана главной, зелёные и полосатые клетки шахматки, золотой круг и блик у кнопки ассистента, золотые блики и свечение в окне ассистента, золотые сердечки (теперь цвета текста), золотая заливка блоков на генплане и на мини-карте страницы квартиры (выбранный и наведённый блок теперь светлые). Правило: золотая заливка только у одного действия в кадре; светлая заливка означает выбранное; остальное линии и текст.','Подвал: логотип и четыре колонки (Компания, Шоҳ Палас Сити, Покупателям, Офис продаж). Кнопок, слогана и списка построенных домов в подвале больше нет.','Факты для «О компании» взяты из брендбука и с сайтов комплексов (прочитаны 22.12): бизнес-класс у Grand и Plaza, премиум у Avenue, центр города, потолки от 3 м, квартиры от 40 м², лифты и двухуровневый паркинг Grand, закрытые дворы с площадками, видеонаблюдение 24/7. Фото: кадры из видео компании о Plaza и из ночной съёмки стройки. Строка «Прототип: год основания, сданные дома и метры, лицензии и команда появятся здесь…» стоит на месте будущих фактов.','Окна заявки названы по действию, которое их открыло. «Спросить менеджера» (пентхаус, другая площадь, пустой список) открывает окно с тем же названием и кнопкой «Отправить вопрос» (вид ask в LEAD). На телефоне до 600 px окно открывается во весь экран, крестик закреплён сверху справа, форма листается целиком.','Поиск по сайту понимает площадь числом («74», «88 м», «120») и вопросы о цене («цена», «стоимость», «сколько стоит»).','Шапка на 900–1239 px: заглавные 12,5 px вместо 11. На 900–999 названия разделов стоят в две строки, на 821–1023 промежутки справа плотнее. Проверено на русском, таджикском и английском с двузначным счётчиком избранного. Подвал на 360 px: номер телефона в одну строку.','Оставлено как было: числа о компании на главной считаются от нуля (правка заказчика).','Ждём от компании: год основания, сколько домов, квартир и м² сдано, лицензии и награды, команда, фото стройки и готовых дворов, планы компании и сроки сдачи Шоҳ Палас Сити для экрана «Что будет в комплексе», текст и адрес сайта для Shoh Palace (ул. Шириншох Шотемур, 34): в «Проектах» у него пока только адрес. Рассрочку на 12 месяцев (сайт Avenue) на сайт не ставили: нужно подтверждение, что она действует.']],
    ['Правки 22.12, девятый круг: тёмные страницы квартир',['Обе страницы тёмные (графит #1F1D1C, класс nite): те же переменные цвета с другими значениями. Логика акцентов: золотая заливка у одного действия, «Узнать цену»; светлая заливка у выбранного (фильтр, квартира, блок); остальное линиями и текстом.','Страница квартиры: порядок прежний, отступы меньше. Справа статус, название, четыре факта, цена и одна золотая кнопка; «Позвонить», WhatsApp и «На показ» одинаково тихие; избранное и ссылка значками.','Планы квартир: с 23.12 стоят на белом листе в цветах чертежей застройщика, см. правки 23.12, ночь.','Состояния: ничего не нашлось (сброс фильтров и вопрос менеджеру), пустое избранное, квартира в брони, продана, не найдена, план не загрузился. Загрузку, ошибку связи и устаревший статус добавить вместе с AmarCRM.']],
    ['Правки 22.12, восьмой круг: второй экран, шрифты, меньше о домах',['Второй экран главной собран по примеру Emaar: почти чёрный фон с тёплым светом в середине, всё по центру, подпись вразрядку, заголовок в одну строку, короткий абзац, числа, «Листайте дальше» с линией. Заголовок и абзац взяты из брендбука (Bringing ambitious ideas to life) и переведены.','Числа: 10+ лет, 4 построенных комплекса, 10 блоков и 1000+ квартир в Шоҳ Палас Сити. Источник: Figma и буклет застройщика.','Шрифты на всём сайте: заголовки TT Norms Pro Serif в начертании Regular вместо Light, без сжатия между буквами, крупные размеры меньше примерно на 15–20 %. Начертание Light больше не загружается.','Главная короче, о домах вместо пяти экранов три. Порядок: видео с подбором, компания и числа, «Что мы строим» (ролик и кадры готового дома), построенные комплексы одним списком, Шоҳ Палас Сити, офис продаж, заявка.','Два экрана с парами комплексов убраны: те же четыре дома стоят списком, а подробности остались в «Проектах». Блок «Комнаты» переехал на страницу Шоҳ Палас Сити вместо ряда интерьеров, который его повторял.','Ждём от компании: год основания, сколько домов, квартир и м² сдано, лицензии, фото команды и стройки. Из них на главной появится рассказ о компании подробнее.']],
    ['Правки 22.12, седьмой круг: чат ассистента',['Кнопка отправки: тёмная, с тонкой золотой рамкой и бликом. Рядом микрофон в том же виде; во время записи вместо значка идут золотые полосы.','Сказанное появляется в поле, отправляет посетитель сам. В прототипе речь распознаёт Claude (возможность dictation): в Chrome, Edge и приложении Claude на компьютере. В других браузерах кнопка предлагает написать. На рабочем сайте нужен свой сервис распознавания, таджикскую речь проверить отдельно.']],
    ['Правки 22.12, шестой круг: ролики, потолки, фото комнат',['Блок о Plaza на главной: вместо фото подъезда стоит вечерний ролик компании, коллаж собран по примеру Emaar. Ролик занимает левую колонку во всю высоту, потому что он вертикальный: так он виден без обрезки по бокам. Справа фонари, спортивная и детская площадки.','Среди преимуществ Plaza первыми стоят «Потолки 3 метра» (сказал заказчик 22.12). У Шоҳ Палас Сити везде осталось 3,6 м: так в буклете.','На странице Сити под числами новый экран «Стройка идёт»: ночная съёмка площадки из Instagram компании.','Комнаты с фото из альбомов дизайн-проектов: блок «Комнаты» на странице Шоҳ Палас Сити (наведение на строку меняет фото), фото комнат на странице квартиры. Нажатие открывает фото крупно; листают стрелки, клавиши и палец, закрывают крестик, Esc и кнопка «Назад».','Вкладка «Интерьеры» на странице квартиры убрана: те же фото теперь стоят ниже, у комнат с площадями.','Перенесены правки, внесённые прямо в артефакт 22.12 в 15:25: сайты комплексов открываются в новой вкладке, на фото комплексов и Сити можно нажимать.']],
    ['Ролики внутри страниц',['Компонент clip (функции clip, clipInit, clipTick в app.js, стили .clip). Файл грузится, когда до ролика остаётся меньше 400 px, играет без звука и только в кадре. В коллаже пауза по центру, звук в углу, как в примере Emaar; в съёмке стройки обе кнопки рядом в правом нижнем углу. Нажатие на сам ролик тоже ставит паузу.','Звук включает только посетитель. Одновременно звучит один ролик, вне кадра звук выключается. При «меньше движения» и в режиме экономии трафика ролик стоит на первом кадре с кнопкой пуска.','plaza-night.mp4: 720×1084, 24 секунды, 4 МБ. Убраны появление логотипа в начале и QR-код в конце, водяной знак внизу обрезан.','city-site: с 24.12 другой ролик, размеры в записи «Правки 24.12, день».','Звук в обоих файлах оригинальный, на слух не проверяли. Для большого экрана нужны исходники съёмки от 1920×1080.']],
    ['Правки 22.12, пятый круг: главная о компании, видео из Instagram',['Главная теперь о самой компании (нынешний состав описан в восьмом круге). Порядок тогда: видео с подбором, фраза о компании и четыре построенных дома в ряд, три числа, комплексы парами во весь экран, Plaza вблизи, Шоҳ Палас Сити одним экраном, комнаты, офис продаж, форма заявки. Вид, шрифты и анимации прежние.','Из главной убраны две сцены Сити, рендер Сити под фразой, мозаика интерьеров и ряд планировок. Планировки уже есть на странице Сити, мозаика «Какой может быть квартира» переехала туда же, перед интерьерами.','Вместо промо-видео Сити стоит ролик компании о построенном Shoh Palace Plaza. Старое видео не удалено, лежит в исходниках проекта (old-img/hero-city).','Факты о комплексах взяты с их сайтов: у Grand пять блоков по 20 и 22 этажа и двухуровневый паркинг, у Plaza закрытый двор, детская площадка и паркинг, у Avenue квартиры от 40 до 154 м², детская площадка и воркаут. У Shoh Palace своего сайта нет, поэтому стоит только адрес: нужны факты от застройщика.','Не поставили на сайт без подтверждения: «один из крупнейших застройщиков Таджикистана» (описание shohpalace.tj) и рассрочку на 12 месяцев (сайт Avenue).']],
    ['Правки 22.12, четвёртый круг: логика сайта',['Главная рассказывает о компании и её проектах, а не об одном комплексе. В шапке три раздела: «О компании», «Проекты», «Выбор квартиры». Шоҳ Палас Сити из шапки убран: его страница открывается из «Проектов», с главной, из подвала и поиска, в меню при этом подсвечены «Проекты». «Контакты» перенесены в подвал и в меню телефона, блок офиса продаж стоит и на странице «О компании».','Вид главной не менялся: те же сцены, коллажи и анимации, поменялись тексты и порядок. Нынешний состав главной описан в восьмом круге.','Числа комплекса (10 блоков, 22–24 этажа, парк 1 га, потолки 3,6 м) переехали на страницу Сити, под первый экран. На «Выборе квартиры» под заголовком подписан проект.','О компании: факты, построенные комплексы, Сити сценой, офис продаж, форма. История, лицензии, команда и фото стройки ждут материалов заказчика: на странице для них нет пустых мест.','Картинки построенных комплексов только 760 px и вертикальные, поэтому на главной они стоят списком с одним фото рядом: так каждая показана без растяжения. Для одной сцены на весь экран нужны горизонтальные фото от 2400 px.','Подбор и список сейчас работают для одного проекта. Если квартиры продаются и в других комплексах, первым фильтром добавляется «Проект», он же нужен в данных квартиры.','Перенесена правка, внесённая прямо в артефакт 22.12 в 12:30: крупная фраза на главной по центру и мельче.']],
    ['Правки 22.12, третий круг: шапка и подача как у Emaar, движение',['От emaar.com/ru взяты только приёмы: компоновка шапки, рассказ о проекте сценами во весь экран, коллажи с узкими зазорами, ритм анимаций. Картинки, логотип, шрифты и код Emaar не использовали. Цвета, логотип, орнамент и рендеры остались из брендбука и Figma застройщика.','Шапка во всю ширину: логотип, тонкая вертикаль, разделы капителью в одну или две строки; справа поиск, «Оставить заявку» в квадратной рамке, звонок, WhatsApp, язык списком. Над фото и видео прозрачная, после прокрутки тёмная или светлая, по фону раздела под ней.','Убрано всё шаблонное: карточки со скруглением и подложкой, плашки поверх фото, стекло, градиент на числах, золотые чёрточки над заголовками, кремовые панели, нумерованные шаги, ряды одинаковых плиток. Осталось два фона секций (графит #1F1D1C и бежевый #F8F4EF; подвал чуть светлее графита, #262626), прямые углы, тонкие линии, крупная антиква и большие рендеры.','Правило акцента: одна залитая золотая кнопка в кадре, она ведёт к выбору квартиры или к заявке. Кнопка в шапке всегда в рамке. На телефоне «Узнать цену» внизу золотая, пока в кадре нет золотой кнопки страницы (функция accentTick в app.js).','Порядок страницы Сити (на вечер 24.12): вечерний вид угловой башни с меню разделов, 4 числа, фильм о комплексе, генплан, 3D-обзор комплекса, планировки, двор и спорт во дворе, террасы, входной холл, паркинг с фитнес-залом и торговым центром, мозаика снимков квартир, дизайн квартир, ночная съёмка стройки, офис продаж, форма заявки.','Путь к заявке не изменился: подбор на первом экране, список, страница квартиры, «Узнать цену». Короткие входы: кнопка в шапке, «Узнать цену» у выбранной квартиры, форма на главной, Сити, «О компании» и «Контактах», нижняя панель телефона, ассистент, пустой результат фильтров, проданная квартира.','Перенесены правки, внесённые прямо в артефакт 22.12 в 11:31: язык списком, подбор во всю ширину, без подписи «Визуализация» у кнопок видео, Grand Shoh Palace перед Avenue.','Поиск в шапке понимает слова: «3 комнаты, выше 10 этажа», «блок В», «паркинг». Показывает число квартир, первые три, разделы и передаёт вопрос ассистенту.','Подбор на первом экране: «Пентхаус», «Другое число комнат», «До 74 м²», «Больше 121 м²» ведут не в пустой список, а в заявку менеджеру с этим условием.','Проекты: Сити сценой во весь экран, четыре построенных комплекса крупными изображениями с адресом и ссылкой на сайт.','Кнопка «Назад» возвращает к тем же фильтрам, виду и месту на странице (navSeen в app.js, ключ в history.state). Разделы внутри страницы Сити открываются плавной прокруткой без перерисовки.']],
    ['Нужно решение заказчика',['3D-прогулка. Подтвердить высоту потолка (в модели 3,6 м, как в буклете), высоту дверей и окон. Если у квартир блоков А, Б, Г, Д, Е, Ж, И, К и у пентхаусов есть свои дизайн-проекты, прислать их: сейчас там оформление по альбомам блока «В» для примера. Какой вид открывается из окон каждого блока, неизвестно: сейчас он условный.','Чертежи блоков. Подтвердить, где на генплане какой блок (сейчас левый ряд снизу вверх А–Д, правый сверху вниз Е–К), и число этажей в блоках. Прислать листы этажей, которых нет в PDF: А и К 2 и 20; Б и И 2, 19 и 20; В и З 19, 20, 21 и 24; Г и Ж 2, 3, 4, 18 и 19; Д и Е 19 и 20. Сейчас этих этажей в выборе квартир нет. В блоках В и З квартиры на чертежах есть до 23 этажа, а блок считаем в 24: что на последнем?','Расхождения в чертежах. На листах этажей 21–22 и 23–24 у угловых квартир подписано 161,05 и 229,23 м², а комнаты те же, что у 144,26 и 212,44 (на сайте вторые числа); обе подписи больше ровно на 16,79 м². У угловой 5-комнатной сумма комнат меньше подписи: 210,10 при 211,10 на этажах без балконов и 211,34 при 212,44 на этажах с балконами. Одинаковые блоки подписаны по-разному: в блоке Е двушка 66,09 м² (в остальных 67,09), трёшка 135,32 (в остальных 135,42), однушка 62,34 (в Д 62,42), угловая трёшка 143,34 (в Д 143,38); в блоке К 4 комнаты 137,13 (в остальных 138,13). Комнаты на этих листах подписаны одинаково, отличается только итог. На сайте вторые числа. Террасы пентхаусов: у 5 комнат 72,65 м², на выносках 71,35 и 72,35; у 4 комнат 66,4 и 62,26; у 3 комнат 3 террасы 34, 23,55 и 22,55 дают 80,1 м², а на листе стоит «+77,20». В альбомах 120,20, 120,90 и 87,84 м², на планах те же квартиры 120,65, 122,00 и 87,81.','На этажах с балконами общая площадь на чертеже включает балкон целиком (144,26 м²: комнаты 122 и балкон 21,68), террасы пентхаусов в неё не входят. Сайт так и пишет. Подтвердить, что в договоре считают так же.','В буклете квартиры от 40 до 300 м², на чертежах от 62,42 до 215,17 м². На сайте стоит «от 62 до 215 м²».','Слова «премиум-класса», «закрытая охраняемая территория» и «лидеры» взяты из текстов компании. До запуска рекламы подтвердить, что так можно писать обо всех комплексах.','Названия: компания и Шоҳ Палас Сити по-таджикски, построенные комплексы латиницей, как на их сайтах. Нужно ли и их писать по-таджикски?','Материалы для страницы «О компании»: год основания, сколько домов, квартир и м² сдано, лицензии и награды, команда, фото стройки и готовых дворов. Действует ли рассрочка на 12 месяцев с сайта Avenue и есть ли она в Шоҳ Палас Сити.','Высота потолков Шоҳ Палас Сити: в буклете 3,6 м, заказчик назвал 3 метра для Шоҳ Палас. Сейчас 3 м стоит у построенного Plaza, 3,6 м у Сити.','Месяц и год ночной съёмки стройки: с датой экран «Стройка идёт» убедительнее и не устареет незаметно.','Продаются ли ещё квартиры в Plaza, Avenue и Grand. Сейчас сайт говорит, что в продаже один комплекс, Шоҳ Палас Сити. Если продают и там, в подборе первым появится поле «Проект», а у построенных комплексов кнопка заявки.','Какой телефон ставить: +992 380 88 88 88 (буклет, стоит сейчас) или +992 000 40 20 40 (сайты комплексов).','Фото офиса продаж: на странице Шоҳ Палас Сити с ночи 24.12 стоит вид комплекса вечером, в «Контактах» рядом с адресом фасад Plaza с подписью. Снимка самого офиса нет. Фото торгового центра: с вечера 24.12 на странице комплекса стоят виды входа с улицы, видов галереи внутри нет.','Адрес офиса продаж заказчик поставил сам ночью 24.12: Душанбе, район Сино, ул. А. Каххорова, 23 (до этого стоял адрес с сайта Avenue, ул. Рудаки, 66). Часы (каждый день 10:00–21:00) взяты с сайта Avenue: от них считается строка «Сейчас открыт». Подтвердить часы и сказать, есть ли выходные.','Горизонтальная версия ролика или исходники съёмки от 1920×1080. Ролик из Instagram вертикальный, 720×1280.']],
    ['Анимации: что и как движется',['Первый показ: шапка собирается слева направо, видео чуть отъезжает, слова заголовка поднимаются из-под строки, затем подбор. Переход между страницами: графитовая шторка снизу вверх.','Появление при прокрутке (атрибуты data-r, data-w, data-n, один раз на элемент): фото открывается занавесом, коллаж расходится из первого фото, строки списков идут по очереди, линии рисуются, числа досчитываются, блоки на генплане загораются друг за другом.','Привязка к прокрутке (data-p, в стиль пишется переменная --p от 0 до 1): сцены накрывают друг друга, интерьер из кадра во весь экран сжимается в мозаику, фото слегка сдвигаются.','Наведение и фокус: у кнопки проявляется вторая рамка, у ссылки перерисовывается линия и сдвигается стрелка, в списках построенных комплексов и комнат меняется фото, блок подсвечивается сразу в списке и на генплане.','Длительности: 0,3 с у мелких откликов, 0,9 с у текста и окон, 1,5 с у фото; кривая cubic-bezier(.19,.72,.16,1). Двигаются transform, opacity и clip-path; у мелочей ещё отступ строки в списке комплексов и линия под ссылкой.','При системной настройке «меньше движения» всё сразу стоит в конечном виде, видео не запускается. Без JavaScript-наблюдателя контент тоже виден: скрытые начальные состояния действуют только под классом .mo на html.']],
    ['Первый экран и видео',['Ролик компании из Instagram о построенном Shoh Palace Plaza (49 секунд, вертикальный 720×1280, со звуком) стоит фоном первого экрана главной. На весь широкий экран его пришлось бы растянуть почти в три раза, поэтому на компьютере идут три кадра рядом, каждый в своём размере. На телефоне и на высоких экранах один кадр на весь экран.','Взяты фасады, фонтаны и вход в подъезд. Не вошли заставка с логотипом, QR-код в конце, детская площадка и склейки с эффектами; вечерний фасад Plaza стоит ниже, в блоке «Наши комплексы». Ход замедлен в 1,25 раза, синий цвет стекла немного приглушён, водяной знак внизу обрезан. Круг длится 18 секунд на компьютере и 20 на телефоне.','Запускается без звука. Кнопка звука включает оригинальную дорожку ролика целиком, отдельным файлом: он загружается только по нажатию. Дорожку на слух не проверяли. Вес: 7 МБ для компьютера, 3,3 МБ для телефона, звук 0,4 МБ. Исходный файл не менялся.','Пока видео грузится, виден его первый кадр. При системной настройке «меньше движения» видео само не запускается; кадр остаётся и тогда, когда видео не загрузилось. Видео и звук останавливаются вне экрана, под меню и в свёрнутой вкладке.','Подбор квартиры стоит полосой под видео во всю ширину: комнаты, этаж и число подходящих вариантов в кнопке. На телефоне первый экран занимает ровно высоту окна, золотая кнопка видна без прокрутки.']],
    ['Материалы',['Figma застройщика, копия с доступом (открыта 22.12): рендеры дома, двора, холлов, паркинга, фитнес-зала, изображения построенных комплексов, генплан, буклет, брендбук. Файл только читали, ничего в нём не меняли.','Рендеры взяты из исходников Figma в самом крупном доступном размере: дом, двор, торговый центр, террасы и вид сверху 1680–2400 px, холлы и паркинг 1400–1680 px, построенные комплексы 760 px. С вечера 24.12 холлы, паркинг и фитнес-зал взяты из тех же исходников заново, 1920 px, а двор, спорт, фасады и вход с улицы из 39 новых изображений заказчика, 4000 и 8000 px. Интерьеры квартир и мозаика «Какой может быть квартира» из альбомов и Figma.','Три PDF с планами этажей Шоҳ Палас Сити и снимки Grand и Avenue: переданы заказчиком 23.12 утром. Вечером 23.12 переданы 35 PDF с чертежами каждого блока, фильм о комплексе (3840×1634, 2 минуты 32 секунды) и текст для страницы «О компании».','24.12 переданы 3 архива с видами Plaza, Grand и Avenue (фото, визуализации, PDF с фасадами) и новый ролик со стройки Шоҳ Палас Сити (1920×1080, 59,6 секунды).','Шесть альбомов дизайн-проектов блока В: 74,00 м² (два зеркальных), 87,84 м² (два зеркальных), 120,20 и 120,90 м². Из них планы, площади помещений, интерьеры, 89 изображений показа кадрами и образцы отделки и мебели для 3D-прогулки.','Ролик о Shoh Palace Plaza из Instagram компании, передан заказчиком 22.12: съёмка построенного дома. Из него же кадры двора и фасад у офиса продаж.','Вечерний ролик о Plaza и ночная съёмка площадки Сити: из Instagram компании, переданы заказчиком 22.12.','Картинки построенных комплексов (Plaza, Avenue, Grand) в Figma похожи на рендеры, а не на съёмку. Для сайта лучше настоящие фотографии: это главное доказательство для покупателя. У офиса продаж в «Контактах» стоит фасад Plaza, на странице комплекса вид Шоҳ Палас Сити вечером, а не сам офис: нужно фото офиса.']],
    ['Что настоящее, а что пример',['Настоящее: планы, число комнат и площади всех квартир (32 PDF с чертежами блоков и три общих листа от 23.12), интерьеры (альбомы блоков В и З); 10 блоков, 22–24 этажа, парк 1 га, потолки 3,6 м, торговый центр, подземный паркинг, фитнес-зал, охрана и видеонаблюдение 24/7, скоростные лифты, пентхаусы с террасами, больше 1000 квартир, «более 10 лет в строительстве» и четыре построенных комплекса (буклет и Figma застройщика).','Пример: номера квартир. Статусов пока нет: до подключения AmarCRM все квартиры показаны свободными. Источник в рабочей версии: AmarCRM.','3D-прогулка: стены, двери, окна, балконы и размеры комнат построены по чертежу этой квартиры. Мебель, отделка, свет, высота дверей и окон и вид из окна для примера, по альбомам дизайн-проектов блока «В»; так и подписано под планом.','Из названий чертежей: на каких этажах какой лист (таблица FLS). Балконы на этажах 6, 7, 11, 12, 16, 17 и 18; у Б и И 17-й без балконов, у В и З с балконами ещё 22 и 23. Снято с фасадов на рендерах, в документах этого нет: сколько этажей в каждом блоке (24 у А, В, Д, Е, З, К и 22 у Б, Г, Ж, И).','Небольшие комнаты без названия на планах Б, Г, Ж, И подписаны как санузлы по аналогии с соседними.','Расхождения в альбомах: в 120,90 м² холл на плане подписан 13,55 м², в таблице 12,97 м² (на сайте у этой квартиры 13,55, как на чертеже); в 87,84 м² сумма помещений даёт 87,82; в зеркальном альбоме 74,00 м² помещение кондиционера 1,58 м² в таблице и 1,57 на плане (на сайте 1,58, как на чертеже). Комната 22,35 м² в альбомах 120,20 и 120,90 названа мастер-спальней, на чертежах спальней (на сайте «Спальня»). Проверить у застройщика.','Не подтверждено, стоит как предложение: шаги покупки и показ по видеосвязи. Про покупку из другой страны сайт обещает только рассказ менеджера. Входит ли отделка в цену, неизвестно. С ночи 24.12 на страницах об этом не сказано, ассистент на прямой вопрос отвечает, что это скажет менеджер.','Буквы блоков А–К стоят в названиях чертежей, на генплане букв нет. Порядок блоков по кругу (А, Б, В, Г, Д в одном ряду и К, И, З, Ж, Е в другом, напротив) сверен 24.12 с общими планами этажей: у каждого блока свой лист и своя зеркальность, они сошлись. Допущением остаётся одно: какой стороной общий план ложится на картинку генплана (сейчас левый ряд снизу вверх А–Д). Подтвердить.','Адрес комплекса Сити неизвестен, карты нет. Адрес офиса продаж с ночи 24.12 поставлен заказчиком: район Сино, ул. А. Каххорова, 23. Часы 10:00–21:00 взяты с сайта Avenue, подтвердить. Адрес самого Avenue в Figma: ул. Шириншох Шотемур, 32, он и стоит на карточке, подтвердить.','Телефон +992 380 88 88 88 стоит в буклете и на свежем баннере с генпланом; на других баннерах Сити и на сайтах проектов +992 000 40 20 40. Какой оставить?','Telegram t.me/shohpalace и Instagram @shohpalace: ник Telegram не подтверждён.','В одном баннере есть детский сад, в буклете его нет: на сайт не поставили.','Политики конфиденциальности нет: нужен текст.']],
    ['Решения заказчика',['Языки RU / ТҶ / EN. В прототипе переводятся меню и главные кнопки; остальные тексты пока на русском, таджикский вычитывает носитель.','Заголовки антиквой TT Norms Pro Serif, текст и кнопки на Geologica из брендбука.','Компоновка шапки, подача проектов и анимации как у Emaar, цвета и материалы по брендбуку и Figma застройщика; видео на первом экране главной.','3D-обзор комплекса подключён с amar.tj. Он встраивается только на адресах, разрешённых на стороне amar.tj (сейчас shohpalace-ctiy.vercel.app).','Заявки с форм и от ассистента уходят в AmarCRM отдела продаж. WhatsApp и Telegram остаются кнопками связи.','Цены «по запросу».','Красную ленту из баннеров не используем: это реклама к запуску.','Тема: тёмные и светлые секции, без переключателя.']],
    ['Типографика',['Файлы TT Norms Pro Serif, присланные 22.12, это пробная версия (Trial): в описании шрифта написано «только для оценки, не для коммерческого и личного использования». В закрытом прототипе она показывает вид, на рабочий сайт её ставить нельзя: нужны веб-лицензия TypeType и файлы woff2. Если шрифт не загрузится, встанет близкая открытая антиква Source Serif 4.','Начертания: антиква Regular 400 для всех заголовков и чисел; Geologica Light 300 для текста и Regular 400 для кнопок, подписей и выбранного.','Размеры заданы ролями в site.css (переменные --fs-*). Золото #E1B760 не используется как цвет текста на светлом фоне: только линия, заливка кнопки и подчёркивание ссылки.']],
    ['Для разработки',['Маршруты: #home, #city (якоря #film, #genplan, #tour, #plans, #interiors, #yard, #sport, #terraces, #hall, #inside, #site, #office), #flats, #floor-<блок>-<этаж>, #flat-<блок>-<этаж>-<номер>, #fav, #projects, #about (якоря #complexes, #approach, #building), #contacts, #notes.','Данные квартиры: id, блок, этаж, место на этаже, вид (таблица KIND), комнаты, площадь, балкон, терраса, санузлы, статус (free / hold / sold), цена или null. Чертёж и площади комнат берутся из plans.js по блоку, этажу и месту.','Избранное хранится в localStorage (ключ sp-fav2), у него свой маршрут #fav и счётчик в шапке.','Заявка в AmarCRM: имя, телефон с кодом страны (для +992 ровно 9 цифр после кода, для других стран от 10 до 15 цифр вместе с кодом; 9 цифр без кода считаем номером Таджикистана), как ответить (звонок / WhatsApp / Telegram), что ищет (1-комнатная квартира / 2-комнатная квартира / 3-комнатная квартира / 4–5-комнатная квартира / пентхаус / пока выбираю) или выбранная квартира, вид заявки (узнать цену / показ / вопрос из чата), страница-источник и метки рекламы (utm).','Ассистент: Claude через сервер застройщика, инструмент search_flats по тем же данным, заявка → лид в AmarCRM с источником и текстом диалога. В прототипе работает через Claude артефакта или простым подбором без ИИ.','Видео первого экрана: тег video с muted, loop и playsinline, заставка обязательна, файл запрашивается после первой отрисовки страницы. Файлы: media/hero.mp4, media/hero-m.mp4, media/hero-open.webp и media/hero-open-m.webp (первые кадры), media/hero-sound.mp3 (звук), media/plaza-night и media/city-site (ролики внутри страниц, у каждого первый кадр картинкой), media/city-film и media/city-film-m (фильм о комплексе, первые кадры .jpg). Вертикальный файл берётся при отношении сторон окна до 4:5.','Шапка по ширине: от 1840 px у поиска, звонка и WhatsApp есть подписи; от 1600 подписи у поиска и звонка; 900–1599 только иконки, «Поиск» подписан от 1400; до 899 разделы под кнопкой меню; до 820 заявка, звонок и WhatsApp переезжают в нижнюю панель. Сердечко избранного со счётчиком стоит после поиска на всех ширинах; подпись «Избранное» у него от 1600 px.','Кнопка ассистента на компьютере: пока она закрывала бы подбор, форму, кнопки заявки или текст у правого края, она скрыта и появляется при прокрутке.','Не сделано в прототипе, нужно в рабочей версии: проверка на настоящих iPhone и Android (автозапуск видео, размытие в Safari), переводы страниц.','Боевой сайт: статическая сборка (Astro), готовый HTML у каждой квартиры для поисковиков.']]
  ];
  return `<div class="wrap" style="padding:40px 0 80px"><div class="crumbs"><a href="#home">Шоҳ Палас</a><span>Заметки для разработки</span></div><h1 class="h-title" style="margin:12px 0 28px">Заметки для разработки · 24.12</h1>
    ${n.map(s=>`<div class="notes"><h3>${s[0]}</h3>${Array.isArray(s[1])?`<ul>${s[1].map(i=>`<li>${i.replace(/</g,'&lt;')}</li>`).join('')}</ul>`:`<p>${s[1]}</p>`}</div>`).join('')}</div>`;
}

/* ---------- ассистент ---------- */
const icoMic = '<svg class="mc" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="square" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M9 21h6"/></svg>';
const avIco = m => `<span class="av live ${m}" aria-hidden="true"><svg viewBox="0 0 24 24"><g class="eo"><circle cx="8.4" cy="12" r="2.9"/><circle class="pu" cx="9.3" cy="11" r=".9"/></g><g class="eo"><circle cx="15.6" cy="12" r="2.9"/><circle class="pu" cx="16.5" cy="11" r=".9"/></g><path class="ej" d="M5.6 13.2q2.8-3.4 5.6 0M12.8 13.2q2.8-3.4 5.6 0"/><path class="eb" d="M5.6 8.2 10.2 6.9M18.4 8.2 13.8 6.9"/></svg></span>`;
const avMood = (d,m) => { const a=d&&d.querySelector('.av'); if(a) a.className='av live '+m; };
function aiPanel(){
  return `<button class="ai-fab" data-ai-open aria-label="${t('ask')}"><span class="d"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path class="s1" d="M10.5 2.5c.55 4.6 3.05 7.1 7.5 7.6-4.45.5-6.95 3-7.5 7.6-.55-4.6-3.05-7.1-7.5-7.6 4.45-.5 6.95-3 7.5-7.6Z"/><path class="s2" d="M18.5 14c.22 1.75 1.15 2.68 2.9 2.9-1.75.22-2.68 1.15-2.9 2.9-.22-1.75-1.15-2.68-2.9-2.9 1.75-.22 2.68-1.15 2.9-2.9Z"/><circle class="s3" cx="19" cy="5" r="1.1"/></svg></span><span class="lbl">${t('ask')}</span></button>
  <div class="ai" role="dialog" aria-label="Ассистент Шоҳ Палас" data-ai>
    <div class="ai-h"><div><b>Ассистент</b><small>Подберёт квартиру и ответит на вопросы, днём и ночью</small></div><button class="x" data-ai-close aria-label="Закрыть">${icoX}</button></div>
    <div class="ai-body" data-ai-body><div class="msg bot">${avIco('hi')}<span class="mt">Здравствуйте! Помогу подобрать квартиру в Шоҳ Палас Сити и записаться на показ. Сколько комнат нужно и на каком этаже?</span></div></div>
    <div class="ai-f"><div class="ai-quick">${['2 комнаты, не ниже 5 этажа','3 комнаты для семьи','Живу в Москве, как купить?','Записаться на показ'].map(q=>`<button data-aq="${q}">${q}</button>`).join('')}</div>
      <form data-ai-form><input name="m" placeholder="Напишите вопрос" aria-label="Сообщение" autocomplete="off"><button type="button" class="ai-mic" data-mic aria-pressed="false" aria-label="Сказать голосом" title="Сказать голосом">${icoMic}<span class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span></button><button class="ai-send" aria-label="Отправить" title="Отправить">${icoA}</button></form><p class="ai-n" data-mic-n role="status"></p></div>
  </div>`;
}
let chat=[]; let sample=null; let busy=false;
if(window.claude && typeof window.claude.use==='function'){ window.claude.use('sample').then(s=>{sample=s;}).catch(()=>{}); }
// голосовой ввод: слова появляются в поле, отправляет их сам посетитель
let dict=null, dictWait=true, micOn=false, micLive=false, micNo=false, micBase='';
const micIn = () => $('[data-ai-form] input');
const micNote = s => { const n=$('[data-mic-n]'); if(n) n.textContent=s; };
const micPut = s => { const i=micIn(); if(i){ i.value=s; i.scrollLeft=i.scrollWidth; } };
const micJoin = s => (micBase&&!/\s$/.test(micBase)?micBase+' ':micBase)+s.trim();
function micShow(on){
  micOn=on; const b=$('[data-mic]'), i=micIn(); if(!b||!i) return;
  b.classList.toggle('on',on); b.setAttribute('aria-pressed',on);
  const l=on?'Остановить запись':'Сказать голосом'; b.setAttribute('aria-label',l); b.title=l;
  i.placeholder=on?'Говорите…':'Напишите вопрос';
}
if(window.claude && typeof window.claude.use==='function'){ window.claude.use('dictation').then(d=>{ dict=d; dictWait=false; if(!d) return;
  d.onPartial(({text})=>{ if(micLive) micPut(micJoin(text)); });
  d.onFinal(({text})=>{ if(micLive){ micBase=micJoin(text); micPut(micBase); } });
  d.onState(({state})=>micShow(state==='listening'&&micLive));
}).catch(()=>{ dictWait=false; }); } else dictWait=false;
function micStart(){
  if(!dict||micNo){ micNote(dictWait?'Микрофон подключается. Нажмите ещё раз через пару секунд.':micNo?'Доступ к микрофону закрыт. Напишите вопрос.':'Здесь голосовой ввод не работает. Напишите вопрос или нажмите микрофон на клавиатуре телефона.'); micIn().focus(); return; }
  micNote(''); micBase=micIn().value; micLive=true;
  dict.start().catch(e=>{ micLive=false; micShow(false); const c=e?[e.code,e.reason,e.name,e.message].join(' '):'';
    if(/not_granted/.test(c)) micNo=true;
    micNote(micNo?'Доступ к микрофону закрыт. Напишите вопрос.':/dismissed/.test(c)?'':'Не удалось включить микрофон. Попробуйте ещё раз или напишите вопрос.'); });
}
// ждём последние слова, но не дольше полутора секунд
const micStop = () => !micOn||!dict ? Promise.resolve() : Promise.race([Promise.resolve(dict.stop()).catch(()=>{}),new Promise(r=>setTimeout(r,1500))]).then(()=>micShow(false));
function micDrop(){ micLive=false; micStop(); }
let aiFrom=null;
function aiOpen(q){
  if(!$('[data-ai]').classList.contains('open')) aiFrom=document.activeElement;
  const a=$('[data-ai]'); a.classList.add('open'); $('.ai-fab').style.display='none';
  setTimeout(()=>{ if(a.classList.contains('open')) a.querySelector('input').focus({preventScroll:true}); },50);
  if(q) aiSend(q);
}
function aiClose(){ const a=$('[data-ai]'); if(!a.classList.contains('open')) return; a.classList.remove('open'); micDrop(); const fab=$('.ai-fab'); fab.style.display=''; fab.classList.remove('away'); const back=aiFrom&&aiFrom!==document.body&&document.contains(aiFrom)?aiFrom:fab; aiFrom=null; back.focus({preventScroll:true}); }
function addMsg(cls,text,mood){ const d=document.createElement('div'); d.className='msg '+cls;
  if(cls==='bot'){ document.querySelectorAll('.av.live').forEach(a=>a.classList.remove('live')); d.innerHTML=avIco(mood||'calm'); const s=document.createElement('span'); s.className='mt'; s.textContent=text; d.appendChild(s); } else d.textContent=text; $('[data-ai-body]').appendChild(d); scrollChat(); return d; }
// из найденного показываем по одной квартире каждого вида, с этажа из середины
const oneEach = l => { const f=[...new Set(l.map(x=>x.floor))].sort((a,b)=>a-b), c=f[f.length>>1]; return KO.map(g=>l.filter(x=>x.g===g).sort((p,q)=>Math.abs(p.floor-c)-Math.abs(q.floor-c)||p.b-q.b)[0]).filter(Boolean); };
function addCards(list){
  if(!list.length) return;
  const w=document.createElement('div'); w.className='ai-cards';
  list.slice(0,4).forEach(x=>{ const a=document.createElement('a'); a.className='ai-card'; a.href='#flat-'+x.id; a.dataset.aiCard='1';
    const b=document.createElement('b'); b.textContent=kindT(x);
    const s=document.createElement('span'); s.textContent=((x.ph?roomsN(x.rooms)+', ':'')+wcN(x.wc)+(x.bal?', балкон':'')+(x.terr?', '+terrT(x):'')+'. Блок '+blkQ(x.block)+' '+x.floor+' этаж').replace(/&nbsp;/g,'\u00a0'); a.append(b,s); w.appendChild(a); });
  $('[data-ai-body]').appendChild(w); scrollChat();
}
const scrollChat=()=>{ const b=$('[data-ai-body]'); b.scrollTop=b.scrollHeight; };
// условия из речи посетителя: комнаты, метры, этаж, блок, пентхаус
const wishFits = (x,p) => isFree(x) && (!p.rooms||x.rooms===+p.rooms) && (!(p.ph||p.penthouse)||x.ph) && (!p.min_floor||x.floor>=+p.min_floor) && (!p.max_floor||x.floor<=+p.max_floor) &&
  (!p.min_area||x.area>=+p.min_area) && (!p.max_area||x.area<=+p.max_area) && (!p.block||x.block===String(p.block).toUpperCase()) && (!p.balcony||x.bal>0) && (!(p.nobal||p.no_balcony)||!x.bal) && (!(p.terr||p.terrace)||x.terr>0) && (!p.noterr||!x.terr) && (!(p.num||p.number)||x.num===+(p.num||p.number));
const searchFlats = p => { const l=oneEach(FLATS.filter(x=>wishFits(x,p))); return p.near?l.sort((a,b)=>Math.abs(a.area-p.near)-Math.abs(b.area-p.near)):l; };
const KTXT = [1,2,3,4,5].map(r=>`${r}-комнатные ${KO.filter(k=>KIND[k][0]===r&&k[0]!=='p').map(k=>area(KIND[k][1])).join(', ')}`).join('; ')+`; пентхаусы на этажах с 21: ${['p3','p4','p5'].map(k=>`${KIND[k][0]} комнаты ${area(KIND[k][1])}, террасы ${area(KIND[k][5])}`).join('; ').replace('5 комнаты','5 комнат')}`;
const FACTS = `Шоҳ Палас строит жилые комплексы в Душанбе больше 10 лет. Построены: ${DONE.map(p=>p[1]+' ('+p[2]+')'+(p[4]?': '+p[4].replace(/&nbsp;/g,' '):'.')).join(' ')} Сейчас в продаже Шоҳ Палас Сити. Шоҳ Палас Сити: 10 блоков (А–К) по периметру, от 22 до 24 этажей, больше 1000 квартир площадью от 62 до 215 м². Во дворе парк 1 га: аллеи, вода, футбольное и баскетбольное поле, детские площадки. Потолки 3,6 м. Торговый центр, скоростные лифты, подземный паркинг, фитнес-зал, охрана и видеонаблюдение 24/7, пентхаусы с открытыми террасами на верхних этажах. Квартиры по чертежам застройщика: ${KTXT}. Квартиры начинаются со 2 этажа в блоках В, Д, Е и З, с 3 этажа в блоках А, Б, И и К, с 5 этажа в блоках Г и Ж. На части этажей у квартир есть балконы: их площадь входит в общую. Террасы пентхаусов считаются сверх общей площади. Есть дизайн-проекты интерьеров квартир блоков В и З; входит ли отделка в цену, уточняет менеджер. Цены: только по запросу у менеджера, не называй цифр. Адрес самого комплекса на сайте пока не указан. Адрес офиса продаж: Душанбе, район Сино, ул. А. Каххорова, 23, каждый день 10:00–21:00, телефон ${PHONE}. Покупка из-за рубежа: порядок и условия оплаты объясняет менеджер, не обещай, что всё проходит удалённо. Рассрочка: не подтверждена, не обещай. На странице каждой квартиры есть 3D-прогулка: кнопка «Посмотреть квартиру» под планировкой, по комнатам можно ходить самому, мебель и отделка в ней для примера. Весь комплекс можно осмотреть в 3D на странице Шоҳ Палас Сити. Компания называет свои дома жилыми комплексами премиум-класса; территории закрытые и охраняемые. Больше 10 лет в строительстве, построены 4 комплекса: Shoh Palace (ул. Шириншох Шотемур, 34), Shoh Palace Plaza (ул. Бухоро, 35), Shoh Palace Avenue (ул. Шириншох Шотемур, 32), Grand Shoh Palace (ул. Бухоро, 45).`;
async function aiSend(text){
  if(busy||!text.trim()) return;
  addMsg('me',text); chat.push({role:'user',content:text});
  if(/на показ|записат|перезвон|позвон|связаться|менеджер|заявк/i.test(text)){ addMsg('bot','Оставьте имя и телефон, менеджер свяжется в рабочее время. Можно сразу написать в WhatsApp.','joy'); openLead('Запрос из чата: '+text, /показ|посмотр/i.test(text)?'show':'manager'); return; }
  if(!sample){ fallback(text); return; }
  busy=true; const d=addMsg('bot','…','think');
  let found=[];
  try{
    const hist=chat.slice(-9,-1).map(m=>(m.role==='user'?'Посетитель: ':'Ассистент: ')+m.content).join('\n');
    const r=await sample(`Ты ассистент отдела продаж застройщика Шоҳ Палас на сайте. Отвечай кратко (2–4 предложения), простым языком, на языке вопроса (русский, таджикский или английский). Факты: ${FACTS} Для подбора квартир вызывай search_flats; карточки квартир сайт покажет сам, не перечисляй их все текстом. Не выдумывай цены, скидки, сроки сдачи и условия ипотеки. Если вопрос сложный, предложи записаться на показ или связаться с менеджером.${hist?'\n\nДиалог до этого:\n'+hist:''}\n\nВопрос посетителя: ${text}`,
      {modelTier:'default', onText:({text})=>{ d.lastChild.textContent=text; scrollChat(); },
       tools:[{name:'search_flats',description:'Ищет свободные квартиры Шоҳ Палас Сити. Все параметры необязательны.',inputSchema:{type:'object',properties:{rooms:{type:'number'},penthouse:{type:'boolean'},balcony:{type:'boolean'},no_balcony:{type:'boolean'},terrace:{type:'boolean'},number:{type:'number',description:'номер квартиры'},min_floor:{type:'number'},max_floor:{type:'number'},min_area:{type:'number'},max_area:{type:'number'},block:{type:'string'}}},
         execute:(p)=>{ found=searchFlats(p||{}); return found.map(x=>({id:x.id,number:x.num,rooms:x.rooms,area:x.area,block:x.block,floor:x.floor,balcony:x.bal||0,terrace:x.terr||0,penthouse:x.ph})); }}]});
    d.lastChild.textContent=r.text||d.lastChild.textContent; chat.push({role:'assistant',content:d.lastChild.textContent}); avMood(d,found.length?'joy':'calm');
    addCards(found);
  }catch(e){ d.remove(); fallback(text); }
  busy=false;
}
let aiNoted=false;
const aiNote = () => { if(!aiNoted){ addMsg('note','В прототипе работает упрощённый подбор. На сайте ответит ИИ.'); aiNoted=true; } };
const CANNED = [
  [/компани|застройщик|что (вы )?(уже )?построил|построенн|друг(ие|ой) (проект|комплекс)|какие проект|grand|plaza|avenue/i,`Шоҳ Палас строит в Душанбе больше 10 лет. Построены ${DONE.map(p=>p[1]).join(', ')}: их адреса в разделе «Проекты», можно приехать и посмотреть. Сейчас в продаже Шоҳ Палас Сити.`],
  [/срок|когда (сда|постро|готов|заселе)|сдач/i,'Срок сдачи назовёт менеджер: на сайте его пока нет. Оставьте телефон или напишите в WhatsApp.'],
  [/студи/i,'Студий на чертежах нет. Самая маленькая квартира 62,42 м²: спальня и общая комната с кухней.'],
  [/(где|адрес|располож|наход|район).{0,30}(комплекс|сити|дом|стро)|(комплекс|сити|дом|стро).{0,30}(где|адрес|располож|наход|район)/i,`Точный адрес комплекса назовёт менеджер, на сайте его пока нет. Встретиться можно в офисе продаж: Душанбе, район Сино, ул. А. Каххорова, 23, каждый день с 10:00 до 21:00. Телефон ${PHONE}.`],
  [/двор|парк(?!инг|ов)|площадк|поле|футбол|баскетбол|алле/i,'Во дворе парк в 1 га, футбольное и баскетбольное поле, детские площадки и аллеи. Блоки стоят по периметру.'],
  [/лифт/i,'В блоках скоростные лифты. Сколько лифтов в каждом блоке, уточнит менеджер.'],
  [/торгов|магазин|(^|\s)тц(\s|$)/i,'В комплексе свой торговый центр. Что в нём откроется, расскажет менеджер.'],
  [/охран|безопас/i,'Охрана и видеонаблюдение работают круглосуточно.'],
  [/потол/i,'В Шоҳ Палас Сити потолки 3,6 м, в построенном Shoh Palace Plaza 3 м.'],
  [/паркинг|парковк|машин/i,'В комплексе подземный паркинг. Про места и цены расскажет менеджер.'],
  [/фитнес|спортзал|тренаж/i,'В комплексе есть фитнес-зал с тренажёрами.'],
  [/этажност|сколько этаж/i,'В блоках от 22 до 24 этажей.'],
  [/рассроч|ипотек|кредит/i,'Условия оплаты называет менеджер. Про рассрочку и ипотеку для Шоҳ Палас Сити данных на сайте пока нет.'],
  [/цен|стоим|стоит|почём|price/i,'Цены называет менеджер: они зависят от блока, этажа и условий оплаты. Оставьте телефон или напишите в WhatsApp.'],
  [/адрес|где наход|офис|как добрат/i,`Офис продаж: Душанбе, район Сино, ул. А. Каххорова, 23, каждый день с 10:00 до 21:00. Телефон ${PHONE}.`],
  [/3d|3д|обзор|(^|[^а-яё])тур|прогулк/i,'По любой квартире можно пройти в 3D: откройте её страницу и нажмите «Посмотреть квартиру» под планировкой. Весь комплекс можно осмотреть в 3D на странице Шоҳ Палас Сити.'],
  [/отделк|ремонт|интерьер|дизайн/i,'Для квартир блоков В и З есть дизайн-проекты, фото стоят на страницах квартир. Входит ли отделка в цену, скажет менеджер.']
];
// «двушка не ниже 5 этажа» → {rooms:2,min_floor:5}
function parseWish(text){
  const p={};
  // номер квартиры: «№3114», «квартира 3114», «номер 3114» или одно число из 4–5 цифр
  const nm=text.match(/(?:№|номер[а-яё]*|квартир[а-яё]*)\s*(\d{4,5})(?!\d)/i), bareNum=/^\s*(\d{4,5})\s*$/.exec(text);
  if(nm||(bareNum&&FLATS.some(x=>x.num===+bareNum[1]))){ p.num=+(nm||bareNum)[1]; return p; }
  const m=text.match(/(?:^|[^\d.,])(\d)\s*-?\s*(?:к(?![а-яё])|комн|x|х)/i)||text.match(/(?:^|[^а-яё])(одн|двух|двуш|две\s+комн|трех|трёх|треш|трёш|три\s+комн|четыр)/i);
  const map={одн:1,'две':2,'три':3,двух:2,двуш:2,трех:3,трёх:3,треш:3,трёш:3,четыр:4};
  if(m) p.rooms= isNaN(+m[1])? map[m[1].toLowerCase().split(/\s/)[0]] : +m[1];
  if(/пентх/i.test(text)) p.ph=true;
  if(/без балкон/i.test(text)) p.nobal=true; else if(/балкон/i.test(text)) p.balcony=true;
  if(/без террас/i.test(text)) p.noterr=true; else if(/террас/i.test(text)) p.terr=true;
  // сначала метры, чтобы «от 80 м²» не стало этажом
  const M='(\\d+(?:[.,]\\d+)?)\\s*(?:м²|м2|кв\\.?\\s*м\\.?|кв(?![а-яё])|квадрат[а-яё]*|метр[а-яё]*|м(?![а-яё]))', num=v=>+v.replace(',','.');
  let src=text.replace(new RegExp('от\\s*(\\d+(?:[.,]\\d+)?)\\s*(?:м²|м2)?\\s*до\\s*'+M,'i'),(_,a,b)=>{ p.min_area=num(a); p.max_area=num(b); return ' '; }).replace(new RegExp('(?:от|больше|не меньше)\\s*'+M,'i'),(_,n)=>{ p.min_area=num(n); return ' '; }).replace(new RegExp('(?:до|меньше|не больше)\\s*'+M,'i'),(_,n)=>{ p.max_area=num(n); return ' '; });
  src=src.replace(new RegExp(M,'i'),(_,n)=>{ if(!p.min_area&&!p.max_area){ p.near=num(n); p.min_area=p.near-5; p.max_area=p.near+5; } return ' '; });
  // этажи: каждое найденное условие вынимаем из строки, чтобы его число не прочиталось второй раз
  const cut=(re,fn)=>{ src=src.replace(re,(...a)=>{ fn(...a.slice(1)); return ' '; }); };
  const O='(?:\\s*-?(?:го|ый|ой|й|ом|ем|м)(?![а-яё]))?', FW='\\s*этаж[а-яё]*';
  cut(new RegExp('(?:^|[^\\d.,])(\\d{1,2})'+O+FW+'\\s*и\\s*выше','i'),n=>{ p.min_floor=+n; });
  cut(new RegExp('(?:^|[^\\d.,])(\\d{1,2})'+O+FW+'\\s*и\\s*ниже','i'),n=>{ p.max_floor=+n; });
  cut(new RegExp('(?:^|[^а-яё])(?:со?|от)\\s*(\\d{1,2})'+O+'\\s*(?:по|до)\\s*(\\d{1,2})'+O+FW,'i'),(a,b)=>{ p.min_floor=+a; p.max_floor=+b; });
  cut(new RegExp('(?:^|[^\\d.,])(\\d{1,2})\\s*[-–—]\\s*(\\d{1,2})'+FW,'i'),(a,b)=>{ p.min_floor=+a; p.max_floor=+b; });
  cut(new RegExp('не выше\\s*(\\d{1,2})'+O+'(?:'+FW+')?','i'),n=>{ p.max_floor=+n; });
  cut(new RegExp('не ниже\\s*(\\d{1,2})'+O+'(?:'+FW+')?','i'),n=>{ p.min_floor=+n; });
  cut(new RegExp('выше\\s*(\\d{1,2})'+O+'(?:'+FW+')?','i'),n=>{ p.min_floor=+n+1; });
  cut(new RegExp('ниже\\s*(\\d{1,2})'+O+'(?:'+FW+')?','i'),n=>{ p.max_floor=+n-1; });
  cut(new RegExp('(?:^|[^а-яё])(?:до|по)\\s*(\\d{1,2})'+O+FW,'i'),n=>{ p.max_floor=+n; });
  cut(new RegExp('(?:^|[^а-яё])(?:от|со?)\\s*(\\d{1,2})'+O+FW,'i'),n=>{ p.min_floor=+n; });
  if(!p.min_floor&&!p.max_floor){ // один этаж: «7 этаж», «на 7-м этаже», «этаж 7». «24 этажа» и «5 этажей» говорят о числе этажей, это не условие
    cut(new RegExp('(?:^|[^\\d.,])(\\d{1,2})'+O+'\\s*этаже?(?![а-яё])','i'),n=>{ p.min_floor=p.max_floor=+n; });
    if(!p.min_floor) cut(/этаж[а-яё]*\s*№?\s*(\d{1,2})(?![\d.,])/i,n=>{ p.min_floor=p.max_floor=+n; });
  }
  // числа без единиц: до 24 читаем как этаж, больше как метры
  cut(/(?:^|[^а-яё])от\s*(\d{1,3})\s*до\s*(\d{1,3})(?![\d.,])/i,(a,b)=>{ if(+b<=24){ if(!p.min_floor&&!p.max_floor){ p.min_floor=+a; p.max_floor=+b; } } else if(!p.min_area&&!p.max_area){ p.min_area=+a; p.max_area=+b; } });
  cut(/(?:^|[^а-яё])от\s*(\d{1,3})(?![\d.,])/i,n=>{ if(+n<=24){ if(!p.min_floor) p.min_floor=+n; } else if(!p.min_area) p.min_area=+n; });
  cut(/(?:^|[^а-яё])до\s*(\d{1,3})(?![\d.,])/i,n=>{ if(+n<=24){ if(!p.max_floor) p.max_floor=+n; } else if(!p.max_area) p.max_area=+n; });
  const bl=text.match(/блок[еа]?\s*[«"„“]?\s*([А-ЕЖЗИК])(?![а-яё])/i); if(bl) p.block=bl[1].toUpperCase();
  return p;
}
function fallback(text){
  const p=parseWish(text);
  if(p.rooms>5){ addMsg('bot','В комплексе квартиры от 1 до 5 комнат. Самая большая, пентхаус на 5 комнат, 215,2 м² и терраса 72,7 м².','sad'); aiNote(); return; }
  const asked = p.balcony||p.nobal||p.terr||p.noterr||p.num||p.ph||p.rooms||p.min_floor||p.max_floor||p.block||p.min_area||p.max_area;
  const list = asked? searchFlats(p) : [];
  const c=CANNED.find(c=>c[0].test(text));
  if(/москв|росси|за рубеж|из-за|abroad|living in/i.test(text)) addMsg('bot','Менеджер расскажет, как посмотреть и купить квартиру из другой страны. Оставьте телефон с кодом страны, и он свяжется в удобное вам время.');
  else if(asked && list.length){ addMsg('bot',p.num?'Квартира №'+p.num+' свободна. Цену назовёт менеджер:':list.length===1?'Вот свободный вариант. Цену назовёт менеджер:':'Вот свободные варианты. Цену назовёт менеджер:','joy'); addCards(list); }
  else if(asked) addMsg('bot',p.num?'Квартиры №'+p.num+' среди свободных на сайте нет. Оставьте телефон: менеджер подберёт похожие варианты.':'На сайте таких свободных квартир нет. Попробуйте другую площадь или этаж, либо оставьте телефон: менеджер подберёт варианты.','sad');
  else if(c) addMsg('bot',c[1]);
  else addMsg('bot','Подскажите, сколько комнат нужно и на каком этаже. Могу также рассказать о дворе, лифтах, торговом центре и офисе продаж.');
  aiNote();
}

/* ---------- окно заявки ---------- */
function leadModal(){
  return `<div class="modal" data-modal role="dialog" aria-modal="true" aria-labelledby="lead-h"><div class="dlg" data-lead-box data-ctx="">
    <button class="x" data-modal-close aria-label="Закрыть">${icoX}</button>
    <div data-lead-form><h3 id="lead-h">Узнать цену</h3><p class="mut" data-lead-p></p>
      <div class="lead-c" data-lead-row><span class="pln" data-lead-img data-mini hidden></span><span data-lead-ctx></span></div>
      ${leadForm({id:'md',btn:'Узнать цену'})}</div>
    ${leadOk()}
  </div></div>`;
}
let leadFrom=null;
function leadOff(){ const m=$('[data-modal]'); if(!m||!m.classList.contains('open')) return false; m.classList.remove('open'); document.body.classList.remove('modal-open'); if(leadFrom&&document.contains(leadFrom)) leadFrom.focus({preventScroll:true}); leadFrom=null; return true; }
function closeLead(){ const was=leadOff(); if(was){ try{ if(history.state&&history.state.lead) history.back(); }catch(e){} } return was; }
function openLead(ctx,kind,id){
  const m=$('[data-modal]'), k=LEAD[kind]||LEAD.price; if(!m.classList.contains('open')){ leadFrom=document.activeElement; try{ history.pushState({...(history.state||{}),lead:1},''); }catch(e){} }
  const ts=$('.toast'); if(ts) ts.classList.remove('on'); // сообщение об избранном не ложится на форму
  m.classList.add('open'); document.body.classList.add('modal-open');
  $('#lead-h').textContent=k.t; $('[data-lead-p]').textContent=k.p; m.querySelector('[data-lead-btn]').textContent=k.b;
  m.querySelector('[data-lead-form]').hidden=false; m.querySelector('[data-lead-ok]').hidden=true;
  $('[data-lead-ctx]').textContent=(ctx||CITY_CTX).replace(/(\d) этаж/g,'$1\u00a0этаж').replace(/ блок «/g,' блок\u00a0«');
  const im=$('[data-lead-img]'); im.hidden=!id; if(id){ im.dataset.pl=id; planFill(im.parentNode); }
  const box=m.querySelector('[data-lead-box]'); box.dataset.ctx=ctx||''; box.dataset.kind=k.t;
  m.querySelectorAll('.fld.bad').forEach(f=>f.classList.remove('bad'));
  setTimeout(()=>m.querySelector('[name=fio]').focus(),30);
}

/* ---------- роутер ---------- */
let uiLang=null, skipRoute=false, shown='';
// смена страницы: тёмная штора уходит вверх с уже готовой страницы
function curtain(){ const c=$('[data-curtain]'); if(!c||heroCalm()) return; c.classList.remove('go'); void c.offsetWidth; c.classList.add('go'); }
const CITY_ANCHORS=['film','site','genplan','tour','plans','interiors','yard','sport','terraces','hall','inside','office','city-buy'];
/* ---------- назад и вперёд: возвращаем фильтры, вид и место на странице ---------- */
const navSeen={}; let navKey=0, navY=0, navF=null;
const navCopy = () => ({...F});
try{ history.scrollRestoration='manual'; }catch(e){}
addEventListener('scroll',()=>{ navY=scrollY; },{passive:true});
const navState = () => { try{ return history.state&&history.state.spk; }catch(e){ return 0; } };
const navMark = () => { navKey=Date.now()+Math.random(); try{ history.replaceState({...(history.state||{}),spk:navKey},''); }catch(e){} };
function navTurn(h){
  if(navKey) navSeen[navKey]={y:navY,F:navF||navCopy()};
  navF=null; const k=navState(), s=k&&k!==navKey?navSeen[k]:null;
  if(k) navKey=k; else navMark();
  if(s && h==='flats') Object.assign(F,s.F);
  return s;
}
// внутри страницы комплекса не перерисовываем, а едем к разделу
function cityMove(h,back){
  document.body.classList.remove('menu-open','sx-open'); const d=$('[data-drawer]'); if(d) d.classList.remove('open'); const s=$('[data-sx]'); if(s) s.classList.remove('open'); const b=$('[data-burger]'); if(b) b.setAttribute('aria-expanded','false');
  const how=heroCalm()?'instant':'smooth';
  if(back) scrollTo({top:back.y,behavior:how}); else if(h==='city') scrollTo({top:0,behavior:how}); else { const el=document.getElementById(h); if(el) el.scrollIntoView({behavior:how,block:'start'}); }
  shown=h; topState();
}
function route(){
  if(skipRoute){ skipRoute=false; navTurn(location.hash.slice(1)); return; }
  let h=(location.hash||'#home').slice(1);
  const back=navTurn(h), isCity=h==='city'||CITY_ANCHORS.includes(h);
  if(isCity && route.page==='city' && uiLang===lang && $('#yard')){ cityMove(h,back); return; }
  const app=$('#app');
  let html='', r=h;
  if(h==='home'||h==='') html=vHome();
  else if(h==='city'||CITY_ANCHORS.includes(h)) { html=vCity(); r='city'; }
  else if(h==='flats'){ F.view='cards'; html=vFlats(); }
  else if(h==='fav') html=vFav();
  else if(/^(floor|block)-/.test(h)){ const [,b,f]=h.split('-'), i=BID.indexOf(b); F.view='floor'; F.b=i<0?2:i; F.f=+f||floorAt(F.b); html=vFlats(); }
  else if(h.startsWith('flat-')) html=vFlat(h.slice(5));
  else if(h==='about') html=vAbout();
  else if(h==='projects') html=vProjects();
  else if(h==='contacts') html=vContacts();
  else if(h==='notes') html=vNotes();
  else { html=vHome(); r='home'; }
  let page=$('#page');
  if(!page || uiLang!==lang){ app.innerHTML=`<div id="page"></div>`+aiPanel()+leadModal()+searchPanel()+wkShell()+`<div class="curtain" data-curtain aria-hidden="true"></div><div class="zoom" data-zoom role="dialog" aria-modal="true" aria-label="План квартиры"><button class="x" data-zoom-close aria-label="Закрыть">${icoX}</button><div class="zoom-in"><img alt=""><div class="z-pl" hidden></div></div><div class="z-bar" data-z-bar hidden><button class="sq" data-z-go="-1" aria-label="Предыдущее фото">${icoB}</button><p data-z-cap aria-live="polite"></p><button class="sq" data-z-go="1" aria-label="Следующее фото">${icoA}</button></div></div>`; page=$('#page'); uiLang=lang; chat=[]; aiNoted=false; }
  const fx=h.startsWith('flat-')&&byId(h.slice(5));
  document.title = (fx ? flatTitle(fx) : {city:'Шоҳ Палас Сити',flats:'Выбор квартиры, Шоҳ Палас Сити',fav:'Избранное, Шоҳ Палас Сити',about:'О компании Шоҳ Палас',projects:'Проекты Шоҳ Палас',contacts:'Контакты Шоҳ Палас',notes:'Заметки для разработки'}[r] || 'Шоҳ Палас, строительная компания в Душанбе');
  heroStop(); { const ts=$('.toast'); if(ts) ts.classList.remove('on'); }
  document.documentElement.classList.toggle('nt',/^(flats|floor-|block-|flat-|fav)/.test(r));
  page.innerHTML = `<div class="proto-bar"><span>Прототип<span class="hide-m"> для согласования</span> · <span class="hide-m">номера и </span>статусы<span class="hide-m"> квартир</span> для примера</span><a href="#notes">Что настоящее</a></div>` + header(r) + `<main>${html}</main>` + footer() + mbar(r, r==='fav'&&favLive().length?favCtx():'');
  zoomOff(); wkOff(); document.body.classList.remove('menu-open','modal-open','sx-open'); const so=$('[data-sx]'); if(so) so.classList.remove('open'); const mo=$('[data-modal]'); if(mo) mo.classList.remove('open'); leadFrom=null;
  document.documentElement.lang = 'ru'; // тексты страниц пока на русском, переведены только меню и кнопки
  if($('[data-results]')) renderResults(); else if($('#page .pln, #page [data-rooms]')) planFill();
  // чертежи подгружаем заранее, когда страница уже стоит: переход к квартирам без ожидания
  if(!route.pre&&!(navigator.connection&&navigator.connection.saveData)){ route.pre=1; setTimeout(()=>planLoad().catch(()=>{}),3500); }
  qpUpdate(); builtInit(); clipInit(); tourInit();
  if(shown && shown!==h && !CITY_ANCHORS.includes(h)) curtain(); shown=h;
  heroInit(); motionInit();
  route.page=r; document.documentElement.classList.toggle('sm',r==='city'&&!heroCalm());
  if(back&&back.y){ window.scrollTo({top:back.y,left:0,behavior:'instant'}); } else if(CITY_ANCHORS.includes(h)){ const el=document.getElementById(h); el&&el.scrollIntoView({behavior:'instant',block:'start'}); } else window.scrollTo({top:0,left:0,behavior:'instant'});
  document.querySelectorAll('a[href^="https:"]').forEach(a=>{ a.target='_blank'; a.rel='noopener'; });
  toneTick(); topState(); accentTick(); if(!heroCalm()&&r!=='notes'){ const tp=$('.top'); if(!route.once){ route.once=1; tp.classList.add('first'); setTimeout(()=>tp.classList.remove('first'),2200); } }
}
/* ---------- шапка поверх первого экрана и видео ---------- */
// кнопка ассистента не закрывает текст, поля и кнопки: пока они под ней, она скрыта.
// На страницах выбора квартиры под ней почти всегда карточки или план, и кнопки не было видно почти нигде:
// там вместо полной кнопки остаётся значок у края окна, в поле страницы. Он прячется, только если под ним самим текст или кнопка
const FAB_SEL='.tour-v.on *,.btn,.link,button,input,select,label,p,li,h1,h2,h3,h4,dt,dd,td,.kc *,.pln-f *,.ft-c a,.legal *,.find *,figcaption';
const FAB_MINI='.btn,.link,button,input,select,label,p,h1,h2,h3,h4,dt,dd,td,.parts li,.kc-t,.kc-t *,.kc-go,.kc-go *,.pln-f *,.ft-c a,.legal *,.find *,figcaption';
const fabHit = (fab,a,sel) => { for(let i=0;i<5;i++) for(let k=0;k<5;k++) if(document.elementsFromPoint(a.left+a.width*(-.1+i*.3),a.top+a.height*(-.1+k*.3)).some(e=>!fab.contains(e)&&e.closest('#page')&&e.matches(sel))) return true; return false; };
const fabDodge = () => {
  const fab=$('.ai-fab'); if(!fab||innerWidth<=820) return;
  const a=fab.getBoundingClientRect(); if(!a.width) return;
  if(!fab.classList.contains('mini')) fab.dataset.w=Math.round(a.width);
  const keep=fab.matches(':focus-visible'), pick=/^#(flats|flat-|floor-|block-|fav)/.test(location.hash), w=+fab.dataset.w||a.width, vw=document.documentElement.clientWidth, vh=innerHeight;
  // место полной кнопки считаем от окна: сама кнопка сдвинута, пока скрыта или сжата
  const hit=fabHit(fab,{left:vw-28-w,top:vh-80,width:w,height:52},FAB_SEL);
  if(!hit||!pick){ fab.classList.remove('mini'); fab.classList.toggle('away',hit&&!keep); return; }
  fab.classList.add('mini'); fab.classList.toggle('away',fabHit(fab,{left:vw-42,top:vh-68,width:40,height:40},FAB_MINI)&&!keep);
};
// акцент: одна золотая кнопка на экране. Пока в кадре есть золотая кнопка страницы, кнопка шапки и нижней панели контурная
const accentTick = () => {
  const mb=$('.mbar'), low=innerWidth<=820&&mb?mb.getBoundingClientRect().top:innerHeight, top=($('.top')||mb).getBoundingClientRect().bottom;
  const busy=[...document.querySelectorAll('main .btn-gold')].some(b=>{ const r=b.getBoundingClientRect(); return r.width>0 && r.bottom>top+6 && r.top<low-6; });
  document.body.classList.toggle('accent-in-page', busy);
};
let accentRaf=0;
function toneTick(){
  const tp=$('.top'); if(!tp) return;
  const y=tp.getBoundingClientRect().bottom+1, over=tp.classList.contains('over');
  let tone='light'; document.querySelectorAll('#page [data-tone]').forEach(s=>{ const r=s.getBoundingClientRect(); if(r.top<=y && r.bottom>y) tone=s.dataset.tone; });
  // у открытых сцен внутри главной тон берётся у самой верхней
  const clear = over && window.scrollY<48;
  tp.classList.toggle('clear',clear); tp.classList.toggle('lite',tone==='light'&&!clear&&!document.body.classList.contains('menu-open'));
}
const topState = () => { if(!accentRaf) accentRaf=requestAnimationFrame(()=>{ accentRaf=0; toneTick(); fabDodge(); accentTick(); }); };
addEventListener('scroll', topState, {passive:true});
addEventListener('resize', topState); document.addEventListener('transitionend', topState); document.addEventListener('animationend', topState);
if(document.fonts && document.fonts.ready) document.fonts.ready.then(topState);
let heroIO=null, heroWant=true, heroSeen=true;
// на высоких экранах вертикальное видео, на широких три кадра рядом
const HERO_TALL='(max-aspect-ratio: 4/5)';
let heroSnd=null; // звук ролика: отдельный файл, грузится по нажатию
const heroCalm = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
function heroStop(){
  clipStop();
  if(heroIO){ heroIO.disconnect(); heroIO=null; }
  if(heroSnd){ heroSnd.pause(); heroSnd=null; }
  const v=$('[data-hero-video]'); if(v){ try{ v.pause(); v.removeAttribute('src'); v.load(); }catch(_){} }
}
function heroSync(){
  const v=$('[data-hero-video]'); if(!v) return;
  const pb=$('[data-vplay]'), sb=$('[data-vsound]');
  if(pb){ pb.innerHTML=v.paused?ico.play:ico.pause; pb.setAttribute('aria-label', v.paused?'Включить видео':'Остановить видео'); }
  const on=heroSnd&&!v.paused; if(sb){ sb.innerHTML=on?ico.sound:ico.mute; sb.setAttribute('aria-label', on?'Выключить звук':'Включить звук'); }
}
function heroSound(){
  const v=$('[data-hero-video]'); if(!v) return;
  if(heroSnd&&!v.paused){ heroSnd.pause(); heroSnd=null; heroSync(); return; }
  if(!heroSnd){ heroSnd=new Audio('media/hero-sound.mp3'); heroSnd.loop=true; clipMute();
    heroSnd.addEventListener('error',()=>{ heroSnd=null; heroSync(); }); }
  heroWant=true; heroTick(); heroSync();
}
// видео идёт, только когда его хотят видеть: не на паузе, первый экран в кадре, вкладка открыта, меню закрыто
function heroTick(){
  clipTick();
  const v=$('[data-hero-video]'); if(!v || !v.getAttribute('src')) return;
  const go = heroWant && heroSeen && !document.hidden && !document.body.classList.contains('menu-open') && !document.body.classList.contains('sx-open');
  if(go){ if(v.paused) v.play().catch(()=>{}); } else if(!v.paused) v.pause();
  if(heroSnd){ if(go){ if(heroSnd.paused) heroSnd.play().catch(()=>{}); } else heroSnd.pause(); }
}
function heroFail(){ document.querySelectorAll('.hero-ctl .vbtn').forEach(b=>b.hidden=true); }
function heroInit(){
  const v=$('[data-hero-video]'); if(!v) return;
  heroWant = !heroCalm(); heroSeen = true;
  v.muted=true; v.defaultMuted=true;
  ['play','pause'].forEach(ev=>v.addEventListener(ev,heroSync));
  v.addEventListener('playing',()=>v.classList.add('on'));
  v.addEventListener('error',heroFail);
  heroSync();
  // файл видео запрашиваем, когда заставка и шрифты уже пришли, чтобы он не отнимал у них сеть; ждём не дольше 4 секунд
  const start=()=>{ if(!document.contains(v)||v.getAttribute('src')) return; v.src = matchMedia(HERO_TALL).matches ? 'media/hero-m.mp4' : 'media/hero.mp4'; heroTick(); heroSync(); };
  if(document.readyState==='complete') requestAnimationFrame(()=>setTimeout(start,0)); else { addEventListener('load',start,{once:true}); setTimeout(start,4000); }
  if('IntersectionObserver' in window){
    heroIO=new IntersectionObserver(es=>es.forEach(en=>{ heroSeen=en.isIntersecting; heroTick(); }),{threshold:.2});
    heroIO.observe(v);
  }
}
document.addEventListener('visibilitychange', heroTick);
function qpUpdate(){
  const n=$('[data-qp-go]'); if(!n) return;
  const c=kinds({rooms:Q.rooms,floor:Q.floor}).length;
  n.textContent = c ? `Показать ${varN(c)}` : 'Смотреть все квартиры';
  FIND.forEach(f=>{ const d=$(`[data-dd="${f[0]}"]`); if(!d) return; const o=f[2].find(o=>o[0]===Q[f[0]])||f[2][0]; d.querySelector('[data-dd-v]').textContent=o[1]; d.classList.toggle('set',!!o[0]); d.querySelectorAll('[role=option]').forEach(li=>li.setAttribute('aria-selected',li.dataset.v===o[0])); });
}
function qpSet(k,v){
  Q[k]=v;
  qpUpdate();
}
function ddClose(back){ const d=$('.dd.open'); if(!d) return false; d.classList.remove('open'); const b=d.querySelector('.dd-b'); b.setAttribute('aria-expanded','false'); if(back) b.focus(); return true; }
function ddOpen(d){ ddClose(); d.classList.add('open'); d.querySelector('.dd-b').setAttribute('aria-expanded','true'); const o=d.querySelector('[aria-selected=true]')||d.querySelector('[role=option]'); const m=d.querySelector('.dd-m');
  // список не заходит под шапку: места сверху мало, значит открывается вниз
  const br=d.querySelector('.dd-b').getBoundingClientRect(), up=br.top-$('.top').getBoundingClientRect().bottom-8, low=innerHeight-(innerWidth<=820?68:0)-br.bottom-8, dn=up<Math.min(m.scrollHeight,200)&&low>up;
  d.classList.toggle('dn',dn); m.style.maxHeight=Math.max(140,Math.min(420,dn?low:up))+'px';
  m.scrollTop=Math.max(0,o.offsetTop-m.clientHeight/2); o.focus({preventScroll:true}); }
function lngClose(back){ const l=$('.lng.open'); if(!l) return false; l.classList.remove('open'); const b=l.querySelector('[data-lng-open]'); b.setAttribute('aria-expanded','false'); if(back) b.focus(); return true; }
/* ---------- поиск ---------- */
let sxFrom=null;
const SX_PAGES=[['#city','Шоҳ Палас Сити','шох шоҳ палас сити комплекс жк'],['#film','Фильм о комплексе','фильм видео ролик обзор визуализац'],['#site','Стройка','стройка строительство площадка съёмка котлован ночь'],['#sport','Спорт во дворе','спорт футбол баскетбол теннис тренаж бег бегов дорожк поле'],['#genplan','Генплан и блоки','генплан блок корпус карта план комплекса'],['#plans','Планировки','планировк площад комнат'],['#floor-v-12','Планы этажей','план этаж шахматк'],['#yard','Двор и парк','двор парк площадк дет детск аллея фонтан павильон'],['#hall','Входной холл','холл вход входн зон ожидан коридор парадн подъезд лобби ресепшен лифт'],['#terraces','Террасы','террас пентхаус балкон'],['#inside','Паркинг, фитнес-зал, торговый центр','паркинг парковк стоянк фитнес зал спортзал тренаж охран торгов магазин галере'],['#interiors','Дизайн квартир','комнат интерьер отделк ремонт дизайн спальн кухн детск санузел'],['#projects','Проекты','проект построен готов grand plaza avenue palace'],['#about','О компании','компани застройщик строител опыт кто премиум территори возможност архитектур безопасн инфраструктур инвестиц'],['#contacts','Офис продаж','контакт адрес офис телефон часы где'],['#fav','Избранное','избранн сердечк лайк сохранен отложен']];
const sxFacts = (x,p) => { const a=[p.num?'№'+x.num:'', x.ph?roomsN(x.rooms):'', p.balcony&&x.bal?'балкон '+area(x.bal):'', p.terr&&x.terr?terrT(x):''].filter(Boolean); return a.length?a.join(', ')+', блок':'Блок'; };
function sxRender(){
  const box=$('[data-sx-r]'), v=$('[data-sx] input').value.trim(); let h='';
  if(!v) h=`<div class="sx-g"><h3>Часто ищут</h3>${['2 комнаты','3 комнаты','Выше 10 этажа','Блок В'].map(s=>`<button class="sx-i" data-sx-q="${s}">${s}</button>`).join('')}</div><div class="sx-g"><h3>Разделы</h3>${['#about','#projects','#city','#plans','#contacts'].map(h=>SX_PAGES.find(p=>p[0]===h)).map(p=>`<a class="sx-i" href="${p[0]}">${p[1]}</a>`).join('')}</div>`;
  else {
    const p=parseWish(v), low=v.toLowerCase(), bare=/^(\d{2,3})(?:[.,]\d+)?\s*(?:м²?|м2|кв\.?\s*м\.?|метр[а-я]*)?$/i.exec(v); if(bare&&!Object.keys(p).length&&+bare[1]>=30){ p.near=+bare[1]; p.min_area=p.near-1.5; p.max_area=p.near+1.5; } const asked=Object.keys(p).length;
    const one=asked?searchFlats(p):[], wide=!p.min_area&&!p.max_area&&!p.block&&!p.balcony&&!p.nobal&&!p.terr&&!p.noterr&&!p.num; // метры, балкон и блок уточняют список здесь, на странице выбора их нет
    const qs=low.split(/\s+/).filter(q=>q.length>2), hit=(s,q)=>s[2].split(' ').some(w=>w.startsWith(q.slice(0,6))||(q.startsWith(w)&&q.length-w.length<3));
    const pages=low.length>2?SX_PAGES.map(s=>[s,s[1].toLowerCase().includes(low)?9:qs.filter(q=>hit(s,q)).length]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]).map(x=>x[0]):[]; // сначала разделы, где нашлось больше слов запроса
    if(asked) h+=`<div class="sx-g"><h3>Квартиры</h3>${one.length?`${one.slice(0,wide?3:8).map(x=>`<a class="sx-i sx-f1" href="#flat-${x.id}">${kindT(x)}<i>${sxFacts(x,p)} ${blkQ(x.block)} ${x.floor} этаж</i></a>`).join('')}${wide?`<button class="sx-i" data-sx-flats='${JSON.stringify(p)}'>Показать ${varN(one.length)}</button>`:''}${p.block?`<a class="sx-i" href="#floor-${BID[BLOCKS.indexOf(p.block)]}-${p.min_floor||floorAt(BLOCKS.indexOf(p.block))}">Планы этажей, блок ${blkQ(p.block)}</a>`:''}`:`<p>Таких свободных квартир нет. Менеджер проверит и&nbsp;подберёт.</p><button class="sx-i" ${leadAt('manager','Подбор: '+v)}>${t('req')}</button>`}</div>`;
    if(/(^|\s)цен[аыуе]|стоимост|сколько стоит|прайс|поч[её]м/i.test(v)) h+=`<div class="sx-g"><h3>Цена</h3><p>Цена по запросу: менеджер пришлёт цену и условия оплаты.</p><button class="sx-i" ${leadAt('price',CITY_CTX)}>${t('price')}</button></div>`;
    h+=`<div class="sx-g"><h3>${pages.length?'Разделы и помощь':'Помощь'}</h3>${pages.slice(0,4).map(s=>`<a class="sx-i" href="${s[0]}">${s[1]}</a>`).join('')}<button class="sx-i" data-ask="${esc(v)}">Спросить ассистента<i>${esc(v)}</i></button></div>`;
  }
  box.innerHTML=h;
}
function sxOpen(){ const s=$('[data-sx]'); sxFrom=document.activeElement; closeDrawer(); s.classList.add('open'); document.body.classList.add('sx-open'); const i=s.querySelector('input'); i.value=''; sxRender(); i.focus({preventScroll:true}); heroTick(); }
function sxClose(){ const s=$('[data-sx]'); if(!s||!s.classList.contains('open')) return false; s.classList.remove('open'); document.body.classList.remove('sx-open'); if(sxFrom&&document.contains(sxFrom)) sxFrom.focus({preventScroll:true}); sxFrom=null; heroTick(); return true; }
function closeDrawer(){ const d=$('[data-drawer]'); if(!d||!d.classList.contains('open')) return false; d.classList.remove('open'); document.body.classList.remove('menu-open'); toneTick(); const b=$('[data-burger]'); if(b){ b.setAttribute('aria-expanded','false'); b.focus(); } heroTick(); return true; }
let zoomFrom=null;
let toastT;
function toast(s,act){ // act: продолжение рядом с текстом, ссылка «Открыть избранное» или «Вернуть»
  let el=$('.toast'); if(!el){ el=document.createElement('div'); el.className='toast'; el.setAttribute('role','status'); document.body.appendChild(el); }
  el.textContent=s; el.classList.toggle('act',!!act);
  if(act){ const b=document.createElement(act.href?'a':'button'); b.textContent=act.t; if(act.href) b.href=act.href; else { b.type='button'; b.dataset.fav=act.fav; if(act.at!=null) b.dataset.favAt=act.at; } el.appendChild(b); }
  el.classList.add('on'); clearTimeout(toastT); toastT=setTimeout(()=>el.classList.remove('on'),act?4200:2200);
}

/* ---------- события ---------- */
document.addEventListener('click', e=>{
  const q=s=>e.target.closest(s);
  let el;
  if(!q('.dd')) ddClose(); if(!q('.lng')) lngClose();
  if(el=q('[data-lang]')){ lang=el.dataset.lang; try{localStorage.setItem('sp-lang',lang);}catch(_){} route(); if(lang!=='ru') toast(lang==='tg'?'Тексты страниц переведём следующим шагом':'Page texts will be translated next'); return; }
  if(el=q('[data-vplay]')){ const v=$('[data-hero-video]'); if(v){ heroWant=v.paused; heroTick(); } return; }
  if(el=q('[data-vsound]')){ heroSound(); return; }
  if(el=q('[data-burger]')){ const d=$('[data-drawer]'); const o=d.classList.toggle('open'); el.setAttribute('aria-expanded',o); document.body.classList.toggle('menu-open',o); toneTick(); heroTick(); return; }
  if(el=q('[data-cfull]')){ clipFull(el.closest('[data-clip]')); return; }
  if(el=q('[data-cplay]')){ clipPlay(el.closest('[data-clip]')); return; }
  if(el=q('[data-csnd]')){ clipSound(el.closest('[data-clip]')); return; }
  if(el=q('[data-clip]')){ clipPlay(el); return; }
  if(q('[data-tour-go]')){ tourSet(true); return; }
  if(q('[data-tour-x]')){ tourSet(false,true); return; }
  if(el=q('[data-walk]')){ wkOpen(el.dataset.walk,el); return; }
  if(q('[data-wk]')&&!q('[data-lead]')){ wkClick(q); return; }
  if(el=q('[data-z-go]')){ zoomGo(+el.dataset.zGo); return; }
  if(el=q('[data-hl-i]')){ hallGo(+el.dataset.hlI); return; }
  if(el=q('[data-hl-go]')){ hallGo(+el.dataset.hlGo,true); return; }
  if(el=q('[data-hl-open]')){ galShow('hall',+el.closest('[data-hl]').dataset.hl); zoomOn(el); return; }
  if(el=q('[data-gal]')){ const [k,i,f]=el.dataset.gal.split(':'); galShow(k,+i||0,+f||0); zoomOn(el); return; }
  if(el=q('[data-ex]')){ const [id,i]=el.dataset.ex.split(':'); exShow(id,+i); zoomOn(el); return; }
  if(el=q('[data-room]')){ const [k,i]=el.dataset.room.split(':'); roomShow(k,+i); zoomOn(el); return; }
  if(el=q('[data-zoom-pl]')){ zoomPlan(el.dataset.zoomPl); zoomOn(el); return; }
  if(el=q('[data-zoom-src]')){ const z=$('[data-zoom]'); zoomPlan(); const im=z.querySelector('img'); im.src=el.dataset.zoomSrc; im.alt='План квартиры с мебелью'; zoomOn(el); return; }
  if(!zoomSet&&q('[data-zoom] img')){ $('[data-zoom]').classList.toggle('fit'); return; }
  if(q('[data-zoom-close]')||e.target.matches('[data-zoom],.zoom-in')){ zoomClose(); return; }
  if(q('[data-ai-card]')){ if(innerWidth<=820) aiClose(); return; }
  if(el=q('[data-fav]')){ e.preventDefault(); const id=el.dataset.fav, x=byId(id), add=!favs.includes(id), page=$('[data-favbody]'), at=page?[...page.querySelectorAll('.kg .fav')].indexOf(el):-1, was=favs.indexOf(id), back=el.dataset.favAt;
    if(add){ if(back!=null) favs.splice(Math.min(+back,favs.length),0,id); else favs=[...favs,id]; } else favs=favs.filter(i=>i!==id);
    saveFav();
    document.querySelectorAll(`[data-fav="${id}"]`).forEach(b=>{ if(b.closest('.toast')||b.classList.contains('fav-x')) return; b.setAttribute('aria-pressed',add); if(b.title) b.title=add?'Убрать из избранного':'В избранное'; const s=b.querySelector('span'); if(s) s.textContent=add?'В избранном':'В избранное'; });
    favTick(true);
    const nm=x?`Квартира №${x.num}`:'Квартира';
    if(page){ favRender(add?-1:at); if(add){ const a=page.querySelector(`.kc[href="#flat-${id}"]`); if(a) a.focus({preventScroll:true}); } toast(add?`${nm} снова в избранном`:`${nm} убрана из избранного`, add?null:{t:'Вернуть',fav:id,at:was}); }
    else toast(add?`${nm} в избранном`:`${nm} убрана из избранного`, add?{t:'Открыть избранное',href:'#fav'}:null);
    return; }
  if(el=q('[data-dd] [role=option]')){ const d=el.closest('.dd'); qpSet(d.dataset.dd,el.dataset.v); ddClose(true); return; }
  if(el=q('.dd-b')){ const d=el.closest('.dd'); d.classList.contains('open')?ddClose(true):ddOpen(d); return; }
  if(el=q('[data-lng-open]')){ const l=el.closest('.lng'), o=!l.classList.contains('open'); l.classList.toggle('open',o); el.setAttribute('aria-expanded',o); return; }
  if(q('[data-sx-open]')){ sxOpen(); return; }
  if(q('[data-sx-close]')||e.target.matches('[data-sx]')){ sxClose(); return; }
  if(el=q('[data-sx-q]')){ const i=$('[data-sx] input'); i.value=el.dataset.sxQ; sxRender(); i.focus(); return; }
  if(el=q('[data-sx-flats]')){ const p=JSON.parse(el.dataset.sxFlats); flatsFrom({rooms:p.rooms,ph:p.ph,fmin:p.min_floor,fmax:p.max_floor}); sxClose(); if(location.hash==='#flats') route(); else location.hash='#flats'; return; }
  if(q('[data-qp-go]')){ const f=Q.floor.split('-'); if(!kinds({rooms:Q.rooms,floor:Q.floor}).length) Q.rooms=Q.floor=''; flatsFrom({rooms:Q.rooms, ph:Q.rooms==='ph', fmin:Q.floor&&f[0], fmax:Q.floor&&f[1]}); return; }
  if(q('[data-all-flats]')){ flatsFrom(); return; }
  if(el=q('[data-goto-rooms]')){ const r=el.dataset.gotoRooms; flatsFrom({rooms:r, ph:r==='ph'}); if(location.hash==='#flats'){ e.preventDefault(); route(); } return; }
  if(el=q('[data-block]')){ const i=+el.dataset.block; location.hash=`#floor-${BID[i]}-${floorAt(i)}`; return; }
  if(el=q('[data-f]')){ fPick(el.dataset.f); return; }
  if(el=q('[data-fb]')){ floorTo(+el.dataset.fb,F.f); return; }
  if(el=q('[data-ff]')){ floorTo(F.b,+el.dataset.ff); return; }
  if(el=q('[data-to]')){ flatTo(el.dataset.to); return; }
  if(el=q('[data-view]')){ const v=el.dataset.view; if(v===F.view) return; if(v==='floor'){ floorTo(F.b,F.f); return; } const f0=navCopy(); F.view='cards'; if(location.hash!=='#flats'){ navF=f0; skipRoute=true; location.hash='#flats'; } renderResults(); return; }
  if(q('[data-reset]')){ F.rooms=F.floor=''; renderResults(); const fb=$('.fb[data-f="rooms:"]'); if(fb) fb.focus({preventScroll:true}); return; }
  if(el=q('[data-pgo]')){ const fl=PT!=='floor', b=$(`[data-ptabs] [data-p="${fl?'floor':'plan'}"]`); if(b){ b.click(); b.focus({preventScroll:true}); if(fl) floorSeen(true); } return; } // кнопка под планом: после смены вкладки план этажа должен оказаться в кадре
  if(el=q('[data-ptabs] button')){ const x=byId(location.hash.slice(6)); PT=el.dataset.p; document.querySelectorAll('[data-ptabs] button').forEach(c=>c.setAttribute('aria-pressed',c===el)); const pg=$('.pgo-h'); if(pg&&x){ pg.outerHTML=pgo(x,'pgo-h'); const h=$('.fp-h'); if(h) planFill(h); } const v=$('[data-pview]'); v.innerHTML=pview(x); planFill(v); if(PT==='floor') floorSeen(); return; }

  if(el=q('[data-share]')){ navigator.clipboard&&navigator.clipboard.writeText(location.href).then(()=>toast('Ссылка скопирована'),()=>toast(location.href)); return; }
  if(el=q('[data-ai-open]')){ aiOpen(el.dataset.aiCtx? 'Расскажите про '+el.dataset.aiCtx : ''); return; }
  if(el=q('[data-ai-close]')){ aiClose(); return; }
  if(q('[data-mic]')){ micOn?micStop():micStart(); return; }
  if(el=q('[data-aq]')){ micDrop(); aiSend(el.dataset.aq); return; }
  if(el=q('[data-ask]')){ sxClose(); aiOpen(el.dataset.ask); return; }
  if(el=q('[data-lead]')){ sxClose(); openLead(el.dataset.lead, el.dataset.leadKind, el.dataset.leadPl); return; }
  if(el=q('[data-modal-close]')||(e.target.matches('[data-modal]')&&e.target)){ closeLead(); return; }
  if(el=q('[data-scroll]')){ e.preventDefault(); document.getElementById(el.dataset.scroll).scrollIntoView(); return; }
  if(q('[data-sx] a')) sxClose();
  const same=q('a[href^="#"]');
  if(q('[data-drawer] a')) closeDrawer();
  if(same && same.getAttribute('href')===(location.hash||'#home')){ e.preventDefault(); const h=same.hash.slice(1); if(CITY_ANCHORS.includes(h)) document.getElementById(h).scrollIntoView(); else scrollTo({top:0}); }
});
document.addEventListener('input', e=>{
  if(e.target.closest('[data-sx]')){ sxRender(); return; }
  const id=e.target.id, bad=e.target.closest('.fld.bad');
  if(bad && (e.target.name==='phone' ? !phoneErr(e.target.value) : e.target.value.trim())){ bad.classList.remove('bad'); e.target.setAttribute('aria-invalid','false'); }
});
document.addEventListener('keydown', e=>{
  if(WKS&&!WKS.w3&&!$('[data-modal].open')){ if(e.key==='ArrowLeft'||e.key==='ArrowRight'){ e.preventDefault(); wkStep(e.key==='ArrowLeft'?-1:1); return; }
    if(e.key===' '&&!(e.target.closest&&e.target.closest('button,a,input'))){ e.preventDefault(); wkPlay(); return; } }
  const tab=e.target.closest&&e.target.closest('[role=tab]');
  if(tab&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){ const v=[...tab.parentNode.children], n=v[(v.indexOf(tab)+(e.key==='ArrowRight'?1:v.length-1))%v.length]; e.preventDefault(); n.focus(); n.click(); return; }
  const opt=e.target.closest&&e.target.closest('[role=option]');
  if(opt){ const all=[...opt.parentNode.children], i=all.indexOf(opt), k={ArrowDown:i+1,ArrowUp:i-1,Home:0,End:all.length-1}[e.key];
    if(k!==undefined){ e.preventDefault(); (all[k]||opt).focus({preventScroll:false}); return; } if(e.key==='Enter'||e.key===' '){ e.preventDefault(); opt.click(); return; } if(e.key==='Tab') ddClose(); }
  if(e.target.matches&&e.target.matches('.dd-b')&&(e.key==='ArrowDown'||e.key==='ArrowUp')){ e.preventDefault(); ddOpen(e.target.closest('.dd')); return; }
  if(e.key==='Escape'){ if(ddClose(true)||lngClose(true)||sxClose()) return; if(zoomClose()) return; if(closeLead()) return; if(wkClose()) return; if(closeDrawer()) return; aiClose(); }
  if(zoomSet&&$('[data-zoom].open')&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){ zoomGo(e.key==='ArrowLeft'?-1:1); return; }
  if(e.key==='Tab'){ const m=$('[data-zoom].open')||$('[data-modal].open')||$('[data-wk].open')||$('[data-sx].open'); if(m){ const f=[...m.querySelectorAll('button,a[href],input')].filter(x=>!x.closest('[hidden]')); if(f.length){ const a=document.activeElement, first=f[0], last=f[f.length-1];
    if(!m.contains(a)){ e.preventDefault(); first.focus(); } else if(e.shiftKey && a===first){ e.preventDefault(); last.focus(); } else if(!e.shiftKey && a===last){ e.preventDefault(); first.focus(); } } } }
});
document.addEventListener('input', e=>{ if(micLive&&e.target===micIn()) micBase=e.target.value; });
document.addEventListener('submit', e=>{
  e.preventDefault();
  const f=e.target;
  if(f.matches('[data-ai-form]')){ micStop().then(()=>{ micLive=false; micNote(''); const v=f.m.value; f.m.value=''; aiSend(v); }); return; }
  if(f.matches('[data-sx-form]')){ const first=$('[data-sx-r] .sx-i'); if(first&&f.s.value.trim()) first.click(); return; }
  if(f.matches('[data-ask-form]')){ const v=f.q.value; f.q.value=''; aiOpen(v); }
  if(f.matches('[data-lead-submit]')){
    const box=f.closest('[data-lead-box]'), n=f.elements.fio, p=f.elements.phone;
    const badN=!n.value.trim(), err=phoneErr(p.value), badP=!!err;
    if(err) p.closest('.fld').querySelector('.err').textContent=err;
    [[n,badN],[p,badP]].forEach(([i,bad])=>{ i.closest('.fld').classList.toggle('bad',bad); i.setAttribute('aria-invalid',String(bad)); });
    if(badN||badP){ (badN?n:p).focus(); return; }
    const wish=f.elements.wish?f.elements.wish.value:'', via=f.elements.via.value, ctx=box.dataset.ctx;
    const about = wish ? CITY_CTX+', '+wish : ctx;
    box.querySelector('[data-lead-sum]').textContent=`${n.value.trim()}, ${p.value.trim()}. ${about?about+'. ':''}Ответить: ${via}.`;
    box.querySelector('[data-wa]').href=WA+'?text='+encodeURIComponent(`Здравствуйте! Меня зовут ${n.value.trim()}. ${box.dataset.kind||'Узнать цену'}: ${about||CITY_CTX}. Ответить: ${via}.`);
    box.querySelector('[data-lead-form]').hidden=true; const ok=box.querySelector('[data-lead-ok]'); ok.hidden=false; ok.focus({preventScroll:true});
    f.reset(); p.value='+992 '; accentTick();
  }
});
/* ---------- движение ----------
   data-r  — появление при входе в кадр (pic: занавес, seq: по очереди, up: подъём, coll: коллаж раскрывается из первого фото, line: линия)
   data-w  — слова заголовка поднимаются из-под строки
   data-p  — привязка к прокрутке: в стиль пишется --p
   data-n  — счёт числа
   При «меньше движения» всё сразу стоит в конечном виде. */
let moIO=null, moP=[], moRaf=0;
function splitWords(el,cls){
  if(el.dataset.split) return; el.dataset.split='1';
  let n=0;
  const walk=node=>{ [...node.childNodes].forEach(c=>{
    if(c.nodeType===3){ const f=document.createDocumentFragment(); c.textContent.split(/( +)/).forEach(w=>{ if(!w) return; if(/^ +$/.test(w)){ f.append(' '); return; }
        const o=document.createElement('span'); o.className=cls; if(cls==='w'){ const i=document.createElement('span'); i.textContent=w; i.style.setProperty('--i',n); o.append(i); } else o.textContent=w; n++; f.append(o); }); c.replaceWith(f); }
    else walk(c); }); };
  walk(el);
}
function countUp(el){
  const src=el.dataset.src||el.innerHTML, nums=[...src.matchAll(/\d+(?:,\d+)?/g)]; if(!nums.length) return;
  if(!el.style.minWidth) el.style.minWidth=el.getBoundingClientRect().width+'px';
  const t0=performance.now()+350, D=2200; // ждём, пока строка проявится, и считаем заметно
  const step=now=>{ if(!document.contains(el)) return; const k=Math.max(0,Math.min(1,(now-t0)/D)), e=1-Math.pow(1-k,3);
    if(k>=1){ el.innerHTML=src; el.style.minWidth=''; return; }
    el.innerHTML=src.replace(/\d+(?:,\d+)?/g,m=>{ const f=m.includes(','), v=parseFloat(m.replace(',','.'))*e; return f? v.toFixed(1).replace('.',',') : Math.round(v); });
    requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
function motionInit(){
  const calm=heroCalm() || !('IntersectionObserver' in window);
  document.documentElement.classList.toggle('mo', !calm);
  if(moIO){ moIO.disconnect(); moIO=null; }
  document.querySelectorAll('[data-w]').forEach(e=>splitWords(e,'w'));
  const rs=[...document.querySelectorAll('#page [data-r],#page [data-w],#page [data-n]')];
  moP = calm ? [] : [...document.querySelectorAll('#page [data-p]')];
  if(calm){ rs.forEach(e=>e.classList.add('in')); return; }
  moIO=new IntersectionObserver(es=>es.forEach(en=>{ if(!en.isIntersecting) return; const e=en.target; moIO.unobserve(e); e.classList.add('in'); if(e.matches('[data-n]')) countUp(e); }),{threshold:.12,rootMargin:'0px 0px -7% 0px'});
  // числа до входа в кадр стоят на нуле, иначе счёт не виден
  document.querySelectorAll('#page [data-n]').forEach(e=>{ if(e.dataset.src) return; e.dataset.src=e.innerHTML; e.style.minWidth=e.getBoundingClientRect().width+'px'; e.innerHTML=e.innerHTML.replace(/\d+(?:,\d+)?/g,'0'); });
  rs.forEach(e=>moIO.observe(e));
  motionTick();
}
const clamp01 = v => v<0?0:v>1?1:v;
const howWide = matchMedia('(min-width:1101px) and (min-height:560px)');
function motionTick(){
  moRaf=0; const H=innerHeight;
  moP.forEach(e=>{
    const r=e.getBoundingClientRect(), k=e.dataset.p; if(r.bottom<-H || r.top>2*H) return;
    else if(k==='rise') e.style.setProperty('--p', clamp01((H-r.top)/(H*.9)).toFixed(4));
    else if(k==='par') e.style.setProperty('--p', Math.max(-1,Math.min(1,(r.top+r.height/2-H/2)/((H+r.height)/2))).toFixed(4));
    else if(k==='cover'){ const nx=e.nextElementSibling; if(nx) e.style.setProperty('--p', clamp01(1-nx.getBoundingClientRect().top/H).toFixed(4)); }
    else if(k==='how'){ if(!howWide.matches) return; // «Как мы строим»: t — насколько открылся снимок, n — насколько его закрыл следующий, a — яркость текста, s — пройденная часть правила
      const T=[...e.querySelectorAll('.how-t')], F=e.querySelectorAll('.how-f'), S=e.querySelectorAll('.how-p i'), y=T.map(x=>x.getBoundingClientRect().top), h=F[0].offsetHeight, o=y.map((v,i)=>i?clamp01((H*.88-v)/(H*.7)):1);
      const cut=[H-h-y[0],...y.slice(1).map(v=>H*.53-v),H-r.bottom]; // границы частей линии: снимок встал под шапку, следующий открыт наполовину, конец блока
      T.forEach((x,i)=>{ F[i].style.setProperty('--t',o[i].toFixed(4)); F[i].style.setProperty('--n',(o[i+1]||0).toFixed(4)); x.style.setProperty('--a',clamp01(1.6-Math.abs(y[i]+x.offsetHeight/2-H/2)/H*2.4).toFixed(3)); S[i].style.setProperty('--s',clamp01(cut[i]/(cut[i]-cut[i+1])).toFixed(4)); }); }
    else if(k==='mos'){ const s=e.firstElementChild, len=e.dataset.len?+e.dataset.len:(parseFloat(getComputedStyle(e).getPropertyValue('--run'))||1)*H; s.style.setProperty('--p', clamp01((-r.top)/len).toFixed(4)); }
  });
}
const moKick = () => { if(!moRaf && moP.length) moRaf=requestAnimationFrame(motionTick); };
addEventListener('scroll', moKick, {passive:true});
addEventListener('resize', moKick);

/* ---------- 3D-обзор комплекса ----------
   Модель встроена с amar.tj фреймом. На каких адресах сайта он откроется, решает сервер amar.tj (заголовок frame-ancestors):
   новый адрес сайта добавляют там, здесь менять ничего не нужно.
   Модель забирает себе колесо мыши и касания, поэтому до нажатия её закрывает слой с кнопкой: страница прокручивается как обычно. */
const TOUR_URL='https://amar.tj/embed/3d/shoh-palace-city';
const tourBlock = () => `<section class="tour" id="tour" data-tone="dark">
    <div class="tour-h wrap"><h2 data-w>3D-обзор комплекса</h2><p data-r="up">Облетите дома со&nbsp;всех сторон и&nbsp;посмотрите на&nbsp;них днём и&nbsp;вечером.</p><button class="btn btn-line tour-x" data-tour-x aria-label="Закончить осмотр">${icoX}<span>Закончить осмотр</span></button></div>
    <div class="tour-v" data-tour><div class="tour-bg" data-p="par"><picture><source media="(max-width:820px)" srcset="img/s-aerial-s.webp"><img src="img/s-aerial.webp" loading="lazy" decoding="async" alt=""></picture></div>
      <iframe src="${TOUR_URL}" title="3D-обзор Шоҳ Палас Сити" loading="lazy" allow="fullscreen" inert></iframe>
      <button class="tour-go" data-tour-go><span class="dial" aria-hidden="true"><svg viewBox="0 0 160 160"><circle cx="80" cy="80" r="78"/><circle class="d2" cx="80" cy="80" r="66"/></svg><b>360°</b></span><span class="btn btn-line">Осмотреть комплекс</span></button></div></section>`;
let tourIO=null;
function tourSet(on,back){ const v=$('[data-tour]'), f=v&&v.querySelector('iframe'); if(!f||v.classList.contains('on')===on) return;
  v.classList.toggle('on',on); v.closest('.tour').classList.toggle('live',on); f.inert=!on;
  if(on) f.focus({preventScroll:true}); else if(back) v.querySelector('[data-tour-go]').focus({preventScroll:true});
  topState(); }
function tourInit(){ if(tourIO){ tourIO.disconnect(); tourIO=null; } const v=$('[data-tour]'), f=v&&v.querySelector('iframe'); if(!f) return;
  f.addEventListener('load',()=>v.classList.add('ready'));
  // обзор ушёл из кадра: слой с кнопкой возвращается, при обратной прокрутке страница не застревает на модели
  if('IntersectionObserver' in window){ tourIO=new IntersectionObserver(es=>{ if(!es[es.length-1].isIntersecting&&!document.fullscreenElement) tourSet(false); }); tourIO.observe(v); } }

// фото построенных комплексов готовы до наведения
function builtInit(){ const v=$('.bl-v'); if(!v||!('IntersectionObserver' in window)) return; const o=new IntersectionObserver(es=>{ if(es.some(e=>e.isIntersecting)){ v.querySelectorAll('img').forEach(i=>i.loading='eager'); o.disconnect(); } },{rootMargin:'900px 0px'}); o.observe(v); }
/* ---------- слайдеры ---------- */
/* построенные комплексы: наведение или фокус меняет фото */
const builtShow = e => { const li=e.target.closest&&e.target.closest('[data-bl]'); if(!li||li.classList.contains('on')) return; const w=li.closest('[data-built]'), i=+li.dataset.bl; w.querySelectorAll('[data-bl]').forEach(x=>x.classList.toggle('on',x===li)); w.querySelectorAll('.bl-v img').forEach((m,k)=>{ m.classList.toggle('was',m.classList.contains('on')); m.classList.toggle('on',k===i); }); };
document.addEventListener('mouseover',builtShow); document.addEventListener('focusin',builtShow);
// генплан: блок в списке и на плане подсвечиваются вместе
const gpHover = on => e => { const b=e.target.closest&&e.target.closest('.gp [data-block]'); if(!b) return; document.querySelectorAll(`.gp [data-block="${b.dataset.block}"]`).forEach(x=>x.classList.toggle('on',on)); };
document.addEventListener('mouseover',gpHover(true)); document.addEventListener('mouseout',gpHover(false)); document.addEventListener('focusin',gpHover(true)); document.addEventListener('focusout',gpHover(false));
window.addEventListener('hashchange', route);
// экспорт страницы: отдаём все квартиры, а не только показанные
addEventListener('claude:export', e=>{ try{ if($('[data-results]')) e.detail.setRows('[data-results]', FLATS.map(x=>({'№':x.num,'Комнат':x.rooms,'Площадь, м²':String(x.area).replace('.',','),'Блок':x.block,'Этаж':x.floor,'Статус':stTxt[x.st],'Цена':'по запросу'}))); }catch(_){} });
route();
// новая версия страницы перезагружает её у всех: возвращаем фильтры
try{ const hot=window.claude&&window.claude.hot; if(hot){ hot.snapshot&&hot.snapshot(()=>({F:{...F},Q:{...Q}})); hot.ready&&hot.ready(d=>{ if(d&&d.F){ Object.assign(F,d.F); if(d.Q) FIND.forEach(f=>{ if(f[2].some(o=>o[0]===d.Q[f[0]])) Q[f[0]]=d.Q[f[0]]; }); route(); } }); } }catch(_){}
}
