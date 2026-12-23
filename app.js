/* Шох Палас — прототип сайта. Данные квартир — пример, до подключения AmarCRM. */
{
const PHONE = '+992 380 88 88 88';
const PHONE_RAW = '992380888888';
const WA = 'https://wa.me/' + PHONE_RAW;
const TG = 'https://t.me/shohpalace'; // ник Telegram отдела продаж уточнить
const IG = 'https://instagram.com/shohpalace';
// Режим прототипа включает строка <meta id="sp-proto"> в index.html: плашка «Прототип», заметки, пробный шрифт, запрет индексации.
// Для публичного сайта удалите ту строку в index.html, здесь менять ничего не нужно.
const PROTO = !!document.getElementById('sp-proto');
document.documentElement.classList.toggle('proto', PROTO);
// Адрес приёма заявок: Formspree, вебхук CRM или своя серверная функция; принимает POST с JSON.
// Пусто: заявки не отправляются, в публичном режиме форма передаёт их в WhatsApp.
// Ключи и токены сюда не вписывать: этот файл может прочитать любой посетитель.
const LEAD_URL = '';
const UTM = (()=>{ const o={}; try{ const s=new URLSearchParams(location.search); ['utm_source','utm_medium','utm_campaign','utm_content','utm_term'].forEach(k=>{ const v=s.get(k); if(v) o[k]=v.slice(0,200); }); }catch(e){} return o; })();

/* ---------- языки: интерфейс ---------- */
const T = {
  ru:{nav:['Проекты','Шох Палас Сити','Выбор квартиры','О компании','Контакты'],pick:'Выбрать квартиру',call:'Позвонить',ask:'Спросить ассистента',show:'Записаться на показ',price:'Узнать цену',other:'Подобрать другую',req:'Оставить заявку',find:'Поиск',fav:'Избранное'},
  tg:{nav:['Лоиҳаҳо','Шоҳ Палас Сити','Интихоби хона','Дар бораи ширкат','Тамос'],pick:'Интихоби хона',call:'Занг задан',ask:'Пурсидан аз ёрдамчӣ',show:'Сабт барои тамошо',price:'Нархро донистан',other:'Хонаи дигар ёфтан',req:'Дархост гузоштан',find:'Ҷустуҷӯ',fav:'Писандидаҳо'},
  en:{nav:['Projects','Shoh Palace City','Apartments','About','Contacts'],pick:'Choose an apartment',call:'Call',ask:'Ask the assistant',show:'Book a viewing',price:'Get the price',other:'Find another',req:'Leave a request',find:'Search',fav:'Saved'}
};
let lang = 'ru';
try{ lang = localStorage.getItem('sp-lang') || 'ru'; }catch(e){}
if(!T[lang]) lang='ru'; // чужое или старое значение не ломает страницу
const t = k => (T[lang]||T.ru)[k];

/* ---------- данные ---------- */
const BLOCKS = ['А','Б','В','Г','Д','Е','Ж','З','И','К'];
const BID = ['a','b','v','g','d','e','zh','z','i','k'];
const FL = [22,20,24,20,22,22,20,24,20,22]; // пример: по брошюре от 20 до 24 этажей, по блокам уточнить
// Планировки настоящие: альбомы дизайн-проектов блока В (общая площадь и площади помещений как в альбомах)
const P74 = [['Общая комната',19.27],['Кухня-столовая',14.66],['Спальня',21.75],['Холл',11.15],['Санузел',3.65],['Прачечная',1.95],['Помещение кондиционера',1.57]];
const P88 = [['Общая комната',22.52],['Кухня-столовая',20.66],['Спальня',21.56],['Холл',13.31],['Санузел',3.73],['Прачечная',2.14],['Помещение кондиционера',3.9]];
const P120 = (wc,gd) => [['Общая комната',21.4],['Кухня-столовая',23.62],['Мастер-спальня',22.35],['Детская',21.78],['Холл',12.97],['Санузел 1',3.63],['Санузел 2',wc],['Гардероб',gd],['Прачечная',2.09],['Помещение кондиционера',4.63]];
const G5 = ['Общая комната','Кухня-столовая','Спальня','Холл','Санузел','Прачечная'];
const G6 = ['Общая комната','Кухня-столовая','Мастер-спальня','Детская','Холл','Санузел 1','Санузел 2','Гардероб','Прачечная'];
const LAY = [ // порядок квартир на этаже — пример
  {k:'74a', rooms:2, area:74,    w:1353, h:892,  parts:P74, gal:G5},
  {k:'88a', rooms:2, area:87.84, w:1378, h:1160, parts:P88, gal:G5},
  {k:'120', rooms:3, area:120.2, w:997,  h:1178, parts:P120(4.9,2.83), gal:G6},
  {k:'121', rooms:3, area:120.9, w:1025, h:1210, parts:P120(5.16,3.27), gal:G6},
  {k:'88b', rooms:2, area:87.84, w:1378, h:1155, parts:P88, gal:G5},
  {k:'74b', rooms:2, area:74,    w:1378, h:923,  parts:P74, gal:G5}
];
const LK = k => LAY.find(l=>l.k===k);
// координаты блоков на генплане, % от картинки (по брошюре, проверить)
const GP = [
  [4,6,34,14],[4,20.5,34,14.5],[4,40,34,18],[4,63,34,15.5],[4,79,34,14],
  [62,6,34,14],[62,20.5,34,14.5],[62,40,34,18],[62,63,34,15.5],[62,79,34,14]
];
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const FLATS = []; // шахматка — пример до подключения AmarCRM
BLOCKS.forEach((b,bi)=>{
  for(let f=2; f<=FL[bi]; f++) LAY.forEach((L,pi)=>FLATS.push(mk(bi,f,pi+1,L)));
});
FLATS.filter(x=>x.area===74&&x.st==='free').slice(-7).forEach(x=>{ x.st='hold'; }); // иначе в примере у 74 и 87,84 м² одинаковое число свободных
function mk(bi,f,n,L){
  const r = rnd();
  const st = r<0.52?'free': r<0.62?'hold':'sold';
  return {id:BID[bi]+'-'+f+'-'+n, b:bi, block:BLOCKS[bi], floor:f, n, rooms:L.rooms, area:L.area, lay:L, st,
    num:(bi+1)*1000 + f*10 + n};
}
const byId = id => FLATS.find(x=>x.id===id);
const freeIn = bi => FLATS.filter(x=>x.b===bi && x.st==='free').length;

/* ---------- избранное ---------- */
let favs = [];
try{ const v=JSON.parse(localStorage.getItem('sp-fav')||'[]'); if(Array.isArray(v)) favs=[...new Set(v.filter(i=>typeof i==='string'&&byId(i)))]; }catch(e){} // чужое или старое значение не ломает страницу
const saveFav = () => { try{ localStorage.setItem('sp-fav', JSON.stringify(favs)); }catch(e){} };

/* ---------- утилиты ---------- */
const OVER = ['home','city','about']; // первый экран под прозрачной шапкой
const icoX = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="m5 5 14 14M19 5 5 19"/></svg>';
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const roomsTxt = r => r===1?'1-комнатная': r+'-комнатная';
const roomsShort = r => r+'-комн.';
const area = a => String(a).replace('.',',')+' м²';
const m2 = area; // без хвостовых нулей, как в заголовках
const stTxt = {free:'Свободна',hold:'Бронь',sold:'Продана'};
const plural = (n,a,b,c) => { const m=n%10, h=n%100; return m===1&&h!==11?a: m>=2&&m<=4&&(h<12||h>14)?b:c; };
const ico = {
  phone:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M21.97 18.33c0 .36-.08.73-.25 1.09-.17.36-.39.7-.68 1.02-.49.54-1.03.93-1.64 1.18-.6.25-1.25.38-1.95.38-1.02 0-2.11-.24-3.26-.73a17.6 17.6 0 0 1-3.44-1.98 28.75 28.75 0 0 1-3.28-2.8 28.42 28.42 0 0 1-2.79-3.27c-.82-1.14-1.48-2.28-1.96-3.41C2.24 8.67 2 7.58 2 6.54c0-.68.12-1.33.36-1.93.24-.61.62-1.17 1.15-1.67C4.15 2.31 4.85 2 5.59 2c.28 0 .56.06.81.18.26.12.49.3.67.56l2.32 3.27c.18.25.31.48.4.7.09.21.14.42.14.61 0 .24-.07.48-.21.71-.13.23-.32.47-.56.71l-.76.79c-.11.11-.16.24-.16.4 0 .08.01.15.03.23.03.08.06.14.08.2.18.33.49.76.93 1.28.45.52.93 1.05 1.45 1.58.54.53 1.06 1.02 1.59 1.47.52.44.95.74 1.29.92.05.02.11.05.18.08.08.03.16.04.25.04.17 0 .3-.06.41-.17l.76-.75c.25-.25.49-.44.72-.56.23-.14.46-.21.71-.21.19 0 .39.04.61.13.22.09.45.22.7.39l3.31 2.35c.26.18.44.39.55.64.1.25.16.5.16.78Z"/></svg>',
  wa:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.5 14.4c-.3-.1-1.7-.8-2-.9-.3-.1-.5-.1-.7.1-.2.3-.8.9-.9 1.1-.2.2-.3.2-.6.1-.3-.1-1.2-.4-2.3-1.4-.9-.8-1.4-1.7-1.6-2-.2-.3 0-.5.1-.6l.4-.5c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.4s1 2.8 1.2 3c.1.2 2 3.1 4.9 4.3.7.3 1.2.5 1.6.6.7.2 1.3.2 1.8.1.6-.1 1.7-.7 1.9-1.4.2-.7.2-1.2.2-1.4-.1-.1-.3-.2-.6-.3ZM12 21.8c-1.8 0-3.5-.5-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4A9.8 9.8 0 1 1 12 21.8Zm8.4-18.2A11.8 11.8 0 0 0 1.8 17.8L.1 24l6.3-1.7A11.8 11.8 0 0 0 24 12c0-3.2-1.2-6.1-3.6-8.4Z"/></svg>',
  tg:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M21.9 4.3 18.7 19.4c-.2 1-.9 1.3-1.8.8l-4.8-3.6-2.3 2.2c-.3.3-.5.5-1 .5l.3-4.9 8.9-8c.4-.3-.1-.5-.6-.2L6.4 13.1l-4.7-1.5c-1-.3-1-1 .2-1.5L20.5 3c.9-.3 1.6.2 1.4 1.3Z"/></svg>',
  chat:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M8.5 19H8c-4 0-6-1-6-6V8c0-4 2-6 6-6h8c4 0 6 2 6 6v5c0 4-2 6-6 6h-.5c-.31 0-.61.15-.8.4l-1.5 2c-.66.88-1.74.88-2.4 0l-1.5-2c-.16-.22-.53-.4-.8-.4Z"/><path d="M16 11h.01M12 11h.01M8 11h.01" stroke-width="2" stroke-linecap="round"/></svg>',
  spark:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 3v3M12 18v3M3 12h3M18 12h3M6 6l2 2M16 16l2 2M6 18l2-2M16 8l2-2"/><circle cx="12" cy="12" r="3"/></svg>',
  heart:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M12.6 20.8c-.3.1-.9.1-1.2 0C8.8 19.9 3 16.2 3 9.9 3 7.1 5.2 4.9 8 4.9c1.6 0 3.1.8 4 2 .9-1.2 2.4-2 4-2 2.8 0 5 2.2 5 5 0 6.3-5.8 10-8.4 10.9Z"/></svg>',
  cube:'<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3"><path d="m3.2 7.4 8.8 5.1 8.7-5.1M12 21.6v-9.1"/><path d="M9.9 2.5 4.6 5.4C3.4 6.1 2.4 7.8 2.4 9.2v5.6c0 1.4 1 3.1 2.2 3.8l5.3 3c1.2.6 3 .6 4.2 0l5.3-3c1.2-.7 2.2-2.4 2.2-3.8V9.2c0-1.4-1-3.1-2.2-3.8l-5.3-2.9c-1.2-.7-3-.7-4.2 0Z"/></svg>',
  check:'<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  play:'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8.5 5.6v12.8L19 12 8.5 5.6Z"/></svg>',
  pause:'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7.5 5.5h3v13h-3zM13.5 5.5h3v13h-3z"/></svg>',
  sound:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5l5 4v-13l-5 4H4Z"/><path d="M16 9.2a4.2 4.2 0 0 1 0 5.6M18.6 6.6a7.8 7.8 0 0 1 0 10.8"/></svg>',
  mute:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5l5 4v-13l-5 4H4Z"/><path d="m16.5 9.5 5 5M21.5 9.5l-5 5"/></svg>'
};

/* ---------- планировка (альбом застройщика) и схема этажа (пример) ---------- */
const planImg = (L, small) => `<img class="plan-img" src="img/plan-${L.k}${small?'-s':''}.webp" width="${L.w}" height="${L.h}" ${small?'loading="lazy" ':''}alt="План квартиры с мебелью: ${roomsTxt(L.rooms)}, ${area(L.area)}">`;
function floorSVG(fl){
  const cells=[[4,4,124,64],[128,4,124,64],[252,4,144,64],[252,82,144,64],[128,82,124,64],[4,82,124,64]];
  return `<svg viewBox="0 0 400 150" role="img" aria-label="Схема этажа, квартира ${fl.n} из 6">${cells.map((c,i)=>{ const on=i+1===fl.n; return `<rect x="${c[0]}" y="${c[1]}" width="${c[2]}" height="${c[3]}" fill="${on?'#F8F4EF':'none'}" stroke="#8F8781" stroke-width=".7"/><text x="${c[0]+c[2]/2}" y="${c[1]+c[3]/2}" dominant-baseline="central" text-anchor="middle" fill="${on?'#1F1D1C':'#C3BBB5'}" font-family="Geologica">${String(LAY[i].area).replace('.',',')} м²</text>`; }).join('')}</svg>`;
}
function pview(x,mode){
  const L=x.lay;
  if(mode==='floor') return floorSVG(x)+`<p class="small mut">Этаж ${x.floor}, блок ${x.block}. Ваша квартира выделена светлым. Схема упрощённая.</p>`;
  return `<button class="zoomable" data-zoom-src="img/plan-${L.k}.webp" aria-label="Увеличить план">${planImg(L)}</button><p class="small mut">Нажмите на&nbsp;план, чтобы увеличить</p>`;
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
const CITY_CTX = 'Шох Палас Сити';
const roomsN = r => r+'\u00a0'+plural(r,'комната','комнаты','комнат');
const flatCtx = x => `Квартира №${x.num}, ${roomsN(x.rooms)}, ${area(x.area)}, блок ${x.block}, ${x.floor} этаж`;
const layCtx = L => `Планировка ${roomsN(L.rooms)}, ${area(L.area)}`;
// номер: для Таджикистана ровно 9 цифр после +992, для других стран от 10 до 15 вместе с кодом
function phoneErr(v){
  const s=v.trim(), d=s.replace(/\D/g,'');
  if(!s.startsWith('+')) return d.length===9||(d.length===12&&d.startsWith('992')) ? '' : 'Начните с кода страны, например +992';
  if(d.startsWith('992')) return d.length===12 ? '' : 'После +992 нужно 9 цифр';
  return d.length>=10&&d.length<=15 ? '' : 'Номер неполный: проверьте цифры';
}
const leadAt = (kind,ctx,lay) => `data-lead="${esc(ctx)}" data-lead-kind="${kind}"${lay?` data-lead-lay="${lay}"`:''}`;
// кнопка в шапке и внизу: у проданной квартиры предлагает другую
const flatLead = x => !x ? leadAt('price',CITY_CTX) : x.st==='sold' ? leadAt('manager','Подбор вместо проданной: '+flatCtx(x),x.lay.k) : leadAt('price',flatCtx(x),x.lay.k);
const flatLeadT = x => x&&x.st==='sold' ? t('other') : t('price');
const flatWa = x => x.st==='sold' ? `Здравствуйте! Подберите похожую квартиру: ${roomsN(x.rooms)}, ${area(x.area)}, Шох Палас Сити` : 'Здравствуйте! Интересует '+flatCtx(x).replace(/^К/,'к')+', Шох Палас Сити';
function leadForm(o){ // o: id, btn, wish
  const i=o.id, via=['Звонок','WhatsApp','Telegram'], wish=['2 комнаты','3 комнаты','Пентхаус','Пока выбираю'];
  return `<form data-lead-submit novalidate>
    ${o.wish?`<div class="fld"><span id="${i}-wl">Что ищете</span><div class="seg seg-w" role="radiogroup" aria-labelledby="${i}-wl">${wish.map((w,k)=>`<input type="radio" name="wish" id="${i}-w${k}" value="${w}"${k===3?' checked':''}><label for="${i}-w${k}">${w}</label>`).join('')}</div></div>`:''}
    <div class="${o.wish?'fld-2':''}"><label class="fld"><span>Как вас зовут</span><input name="fio" autocomplete="name" aria-describedby="${i}-e1"><span class="err" id="${i}-e1" role="alert"></span></label>
    <label class="fld"><span>Телефон с кодом страны</span><input name="phone" type="tel" inputmode="tel" value="+992 " autocomplete="tel" aria-describedby="${i}-e2"><span class="err" id="${i}-e2" role="alert"></span></label></div>
    <div class="fld"><span id="${i}-vl">Как удобнее ответить</span><div class="seg" role="radiogroup" aria-labelledby="${i}-vl">${via.map((v,k)=>`<input type="radio" name="via" id="${i}-v${k}" value="${v}"${k===0?' checked':''}><label for="${i}-v${k}">${v}</label>`).join('')}</div></div>
    <div class="vh" aria-hidden="true"><input name="sp_extra" tabindex="-1" autocomplete="off"></div>
    <button class="btn btn-gold wide" data-lead-btn>${o.btn}</button>
    <p class="lead-err" data-lead-err role="alert" hidden></p>
    <p class="small mut form-n">Нажимая кнопку, вы соглашаетесь, что менеджер свяжется с&nbsp;вами по&nbsp;этому номеру.</p>
  </form>`;
}
// без LEAD_URL публичный сайт не делает вид, что заявка ушла: её отправляет сам посетитель через WhatsApp
const leadHand = () => !LEAD_URL && !PROTO;
const leadOk = () => `<div data-lead-ok hidden tabindex="-1">${leadHand()?'':`<div class="ok-ic" aria-hidden="true"><svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.2"><circle cx="32" cy="32" r="30.5"/><path d="m21 33 8 8 15-17"/></svg></div>`}<h3>${leadHand()?'Осталось отправить':'Заявка отправлена'}</h3><p class="mut" data-lead-sum></p><p class="mut">${leadHand()?'Нажмите WhatsApp: сообщение с вашими данными уже готово. Менеджер ответит в рабочее время, каждый день с 10:00 до 21:00.':'Менеджер ответит в рабочее время, каждый день с 10:00 до 21:00. Если хотите быстрее, напишите сами:'}</p>
  <div class="send"><a class="btn btn-main" data-wa href="${WA}">${ico.wa}WhatsApp</a><a class="btn btn-sub" href="${TG}">${ico.tg}Telegram</a></div>
  ${PROTO&&!LEAD_URL?'<p class="small mut form-n">Это прототип: заявка никуда не уходит. На сайте она попадёт в AmarCRM отдела продаж.</p>':''}</div>`;
// заявка: проверка, отправка на LEAD_URL (если задан), экран результата. Текст ошибки появляется в поле только после проверки
const leadErr = (i,msg) => { const fl=i.closest('.fld'); if(!fl) return; fl.classList.toggle('bad',!!msg); i.setAttribute('aria-invalid',String(!!msg)); const er=fl.querySelector('.err'); if(er) er.textContent=msg||''; };
const phoneE164 = v => { const d=v.replace(/\D/g,''); return '+'+(d.length===9?'992'+d:d); };
async function leadSend(d){
  const ac=typeof AbortController==='function'?new AbortController():null, tm=ac?setTimeout(()=>ac.abort(),12000):0;
  try{ const r=await fetch(LEAD_URL,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(d),signal:ac?ac.signal:undefined}); return r.ok; }
  catch(e){ return false; }
  finally{ clearTimeout(tm); }
}
async function leadSubmit(f){
  if(f.dataset.busy) return;
  const box=f.closest('[data-lead-box]'), n=f.elements.fio, p=f.elements.phone, btn=f.querySelector('[data-lead-btn]'), fail=f.querySelector('[data-lead-err]');
  const errN=n.value.trim()?'':'Напишите имя', errP=phoneErr(p.value);
  leadErr(n,errN); leadErr(p,errP);
  if(errN||errP){ (errN?n:p).focus(); return; }
  const name=n.value.trim(), phone=p.value.trim(), wish=f.elements.wish?f.elements.wish.value:'', via=f.elements.via.value, kind=box.dataset.kind||'Узнать цену';
  const about = wish ? CITY_CTX+', '+wish.toLowerCase() : box.dataset.ctx;
  const wa = WA+'?text='+encodeURIComponent(`Здравствуйте! Меня зовут ${name}. ${kind}: ${about||CITY_CTX}. Ответить: ${via}.`);
  const bot = f.elements.sp_extra && f.elements.sp_extra.value; // поле-ловушка: человек его не видит, бот заполняет; имя такое, чтобы автозаполнение его не трогало
  if(LEAD_URL && !bot){
    const label=btn.textContent; f.dataset.busy='1'; btn.disabled=true; btn.textContent='Отправляем…'; if(fail) fail.hidden=true;
    const sent=await leadSend({name, phone, phone_e164:phoneE164(phone), via, wish, ctx:about||CITY_CTX, kind, page:location.hash||'#home', lang, utm:UTM, sent_at:new Date().toISOString()});
    delete f.dataset.busy; btn.disabled=false; btn.textContent=label;
    if(!sent){ if(fail){ fail.textContent='Не удалось отправить заявку. Проверьте интернет и попробуйте ещё раз или '; const a=document.createElement('a'); a.href=wa; a.target='_blank'; a.rel='noopener'; a.textContent='напишите в WhatsApp'; fail.append(a,'.'); fail.hidden=false; } return; }
  }
  box.querySelector('[data-lead-sum]').textContent=`${name}, ${phone}. ${about?about+'. ':''}Ответить: ${via}.`;
  box.querySelector('[data-wa]').href=wa;
  box.querySelector('[data-lead-form]').hidden=true; const ok=box.querySelector('[data-lead-ok]'); ok.hidden=false; ok.focus({preventScroll:true});
  f.reset(); p.value='+992 '; accentTick();
}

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
  const n=t('nav'), links=[['#about',n[3]],['#projects',n[0]],['#flats',n[2]]];
  const inFlats=/^(flats|flat-|block-|fav)/.test(route);
  const cur = r => (route===r.slice(1) || (r==='#flats' && inFlats) || (r==='#projects' && route==='city'))?' aria-current="page"':'';
  const x=route.startsWith('flat-')&&byId(route.slice(5));
  const cta = route==='fav' ? favShow() : inFlats ? topCta(x) : `<button class="btn btn-line top-cta" ${leadAt('manager',CITY_CTX)}>${t('req')}</button>`;
  const L = lang==='ru'?'':` lang="${lang}"`;
  return `<header class="top${OVER.includes(route)?' over':''}" data-top><div class="top-in">
    <a class="logo" href="#home" aria-label="Шоҳ Палас, на главную"><img class="lg-l" src="img/logo-light.png" width="470" height="178" alt="Шоҳ Палас, ширкати сохтмонӣ"><img class="lg-d" src="img/logo-dark.png" width="470" height="178" alt=""></a>
    <i class="v-line" aria-hidden="true"></i>
    <nav class="nav" aria-label="Разделы"${L}>${links.map(l=>`<a href="${l[0]}"${cur(l[0])}><span>${esc(l[1])}</span></a>`).join('')}</nav>
    <div class="tools"${L}>
      <button class="tool t-sx" data-sx-open aria-label="${esc(t('find'))}" title="${esc(t('find'))}">${icoS}<span>${t('find')}</span></button>
      <a class="tool t-fav${favs.length?' has':''}" href="#fav" data-favtool title="${esc(t('fav'))}" aria-label="${favs.length?`Избранное: ${flatsN(favs.length)}`:'Избранное, пока пусто'}"${favs.length||inFlats?'':' hidden'}>${ico.heart}<span>${t('fav')}</span><i data-favn>${favs.length||''}</i></a>
      ${cta}
      <a class="tool t-tel" href="tel:+${PHONE_RAW}" aria-label="${esc(t('call'))}: ${PHONE}" title="${PHONE}">${ico.phone}<span>${t('call')}</span></a>
      <a class="tool t-wa" href="${WA}${x?'?text='+encodeURIComponent(flatWa(x)):''}" aria-label="WhatsApp" title="WhatsApp">${ico.wa}<span>WhatsApp</span></a>
      <i class="v-line" aria-hidden="true"></i>
      ${langMenu('lng-t')}
      <button class="tool burger" aria-label="Меню" aria-expanded="false" data-burger><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path class="b1" d="M3 8.5h18"/><path class="b2" d="M3 15.5h18"/></svg></button>
    </div></div>
    <div class="drawer" data-drawer><div class="dr-n"${L}>${[...links,['#contacts',n[4]]].map((l,i)=>`<a href="${l[0]}" style="--i:${i}"${cur(l[0])}>${esc(l[1])}</a>`).join('')}</div>
      <div class="dr-b"><a class="dr-t" href="tel:+${PHONE_RAW}">${PHONE}</a><span>Каждый день, 10:00–21:00</span><span>Душанбе, ул. Рудаки, 66</span><div class="dr-l"><a href="${WA}">WhatsApp</a><a href="${TG}">Telegram</a><a href="${IG}">Instagram</a></div></div></div>
  </header>`;
}
function footer(){
  return `<footer class="foot" data-tone="dark"><div class="wrap">
    <div class="ft-a" data-r="up"><a href="#home" aria-label="Шоҳ Палас, на главную"><img src="img/logo-light.png" width="470" height="178" alt="Шоҳ Палас, ширкати сохтмонӣ"></a></div>
    <div class="ft-c">
      <div><h4>Компания</h4><a href="#about">О компании</a><a href="#projects">Проекты</a><a href="#contacts">Контакты</a></div>
      <div><h4>Шох Палас Сити</h4><a href="#city">О комплексе</a><a href="#genplan">Генплан</a><a href="#plans">Планировки</a><a href="#site">Стройка</a></div>
      <div><h4>Покупателям</h4><a href="#flats">Выбор квартиры</a><a href="#fav">Избранное</a><a href="#city-buy">Как купить</a></div>
      <div><h4>Офис продаж</h4><p>Душанбе, ул. Рудаки, 66</p><p>Каждый день, <span class="nw">10:00–21:00</span></p><a href="tel:+${PHONE_RAW}">${PHONE}</a><div class="ft-m"><a href="${WA}">WhatsApp</a><a href="${TG}">Telegram</a><a href="${IG}">Instagram</a></div></div>
    </div>
    <div class="legal"><span>© ${new Date().getFullYear()} Шоҳ Палас. Изображения Шох Палас Сити и часть изображений построенных комплексов — визуализация.</span>${PROTO?'<a href="#notes">Заметки для разработки</a>':''}</div>
  </div></footer>`;
}
// в шапке на страницах квартир второе действие, «Записаться на показ»: «Узнать цену» стоит на самой странице. L: выбранная планировка
const topCta = (x,ctx,L) => (x&&x.st!=='sold')||(!x&&L) ? `<button class="btn btn-line top-cta" ${leadAt('show',x?flatCtx(x):ctx,x?x.lay.k:L.k)}>${t('show')}</button>` : `<button class="btn btn-line top-cta" ${x?flatLead(x):leadAt('price',ctx||CITY_CTX)}>${flatLeadT(x)}</button>`;
// нижняя панель телефона: пока «Узнать цену» видна на странице, вместо неё «Записаться на показ»
function mbar(route,ctx,L){
  const x=route.startsWith('flat-')&&byId(route.slice(5)), live=x&&x.st!=='sold', fv=route==='fav'?favLive().length:0, two=live||!!L||fv>0;
  const sub=live?`<small>${area(x.area)}, блок&nbsp;${x.block}, ${x.floor}&nbsp;этаж</small>`:L?`<small>${roomsN(L.rooms)}, ${area(L.area)}</small>`:fv?`<small>${flatsN(fv)} в&nbsp;избранном</small>`:'';
  const price=x?flatLead(x):leadAt(fv>1?'prices':'price',ctx||CITY_CTX,L?L.k:''), show=live?leadAt('show',flatCtx(x),x.lay.k):L?leadAt('show',ctx,L.k):fv?leadAt('show',ctx):'';
  return `<div class="mbar${two?' two':''}"><button class="btn btn-gold pick" ${price}><span>${fv>1?'Узнать цены':flatLeadT(x)}${sub}</span></button>${two?`<button class="btn pick2" ${show}><span>${t('show')}${sub}</span></button>`:''}<a class="btn btn-ic" href="tel:+${PHONE_RAW}" aria-label="${esc(t('call'))}: ${PHONE}">${ico.phone}</a><a class="btn btn-ic" href="${WA}${x?'?text='+encodeURIComponent(flatWa(x)):''}" aria-label="WhatsApp">${ico.wa}</a><button class="btn btn-ic" data-ai-open aria-label="${esc(t('ask'))}">${ico.chat}</button></div>`;
}
/* поиск: слова посетителя превращаются в фильтр квартир, раздел или вопрос ассистенту */
function searchPanel(){
  return `<div class="sx" data-sx role="dialog" aria-modal="true" aria-label="Поиск по сайту"><div class="sx-in">
    <form class="sx-f" data-sx-form>${icoS}<input name="s" placeholder="3 комнаты, выше 10 этажа" aria-label="Что найти" autocomplete="off" spellcheck="false"><button type="button" class="x" data-sx-close aria-label="Закрыть поиск">${icoX}</button></form>
    <div class="sx-r" data-sx-r aria-live="polite"></div></div></div>`;
}

/* ---------- приёмы ---------- */
const pic = (src,alt,cls,attr) => `<figure class="pic ${cls||''}" data-r="pic"><span><img src="img/${src}.webp" loading="lazy" alt="${alt}" ${attr||''}></span></figure>`;
// выпадающий список: свой, чтобы выглядел как часть полосы подбора
const dd = (id,label,opts,cur) => { const o=opts.find(o=>o[0]===cur)||opts[0];
  return `<div class="dd" data-dd="${id}"><button type="button" class="dd-b" aria-haspopup="listbox" aria-expanded="false" id="ddb-${id}" aria-controls="ddl-${id}"><span class="dd-l">${label}</span><span class="dd-v" data-dd-v>${o[1]}</span>${icoC}</button>
    <ul class="dd-m" role="listbox" id="ddl-${id}" aria-labelledby="ddb-${id}">${opts.map(p=>`<li role="option" tabindex="-1" data-v="${p[0]}" aria-selected="${p[0]===o[0]}">${p[1]}</li>`).join('')}</ul></div>`; };
const FIND = [
  ['rooms','Комнаты',[['','Любые'],['2','2 комнаты'],['3','3 комнаты'],['ph','Пентхаус'],['x','Другое число комнат']]],
  ['area','Площадь',[['','Любая'],['74','74 м²'],['87.84','87,84 м²'],['120','120–121 м²'],['lt','До 74 м²'],['gt','Больше 121 м²']]],
  ['floor','Этаж',[['','Любой'],['2-7','2–7'],['8-14','8–14'],['15-24','15 и выше']]],
  ['block','Блок',[['','Любой'],...BLOCKS.map((b,i)=>[String(i),'Блок '+b])]]
];
const Q = {block:'',rooms:'',area:'',floor:''};
const qArea = {'74':[74,74],'87.84':[87.84,87.84],'120':[120.2,120.9]};
const qFits = x => !qAsk() && (Q.block===''||x.b===+Q.block) && (!Q.rooms||x.rooms===+Q.rooms) && (!Q.area||(x.area>=qArea[Q.area][0]&&x.area<=qArea[Q.area][1])) && (!Q.floor||(x.floor>=+Q.floor.split('-')[0]&&x.floor<=+Q.floor.split('-')[1]));
// таких квартир на сайте пока нет: вместо списка заявка менеджеру
const qAsk = () => ['ph','x'].includes(Q.rooms)||['lt','gt'].includes(Q.area);
const qWish = () => 'Подбор: '+FIND.filter(f=>Q[f[0]]).map(f=>(f[0]==='rooms'?'':f[1].toLowerCase()+' ')+f[2].find(o=>o[0]===Q[f[0]])[1].toLowerCase().replace(/^блок (.)$/,(m,b)=>b.toUpperCase())).join(', ')+', Шох Палас Сити';
const freeN = () => FLATS.filter(x=>x.st==='free').length;
const flatsW = n => `${n} ${plural(n,'квартиру','квартиры','квартир')}`;
/* полноэкранные сцены: следующая накрывает предыдущую */
const scene = o => `<article class="scene${o.w?' sc-w':''}" data-tone="dark" data-p="cover"><div class="sc-bg"><img src="img/${o.img}.webp" loading="lazy" alt="${o.alt}"${o.pos?` style="--pos:${o.pos}"`:''}></div>
    ${o.href?`<a class="sc-go" href="${o.href}" tabindex="-1" aria-hidden="true"></a>`:''}<div class="sc-in" data-r="seq"><h2>${o.h}</h2><p class="sc-p">${o.p}</p>${o.f?`<p class="sc-f">${o.f.map(x=>`<span>${x}</span>`).join('')}</p>`:''}<div class="cta">${o.a}</div></div></article>`;
const go = (href,txt,attr) => `<a class="link" href="${href}" ${attr||''}>${txt}${icoA}</a>`;

/* ---------- блоки, общие для главной и Сити ---------- */
// ассистент: одна строка, без отдельной секции
function askLine(){
  const q=['Двушка не ниже 5 этажа','Три комнаты для семьи с детьми','Живу в Москве, как купить?'];
  return `<div class="ask" data-r="up"><h3>Или опишите квартиру словами</h3>
    <div><form class="ask-f" data-ask-form><input name="q" placeholder="3 комнаты, выше 10 этажа" aria-label="Вопрос ассистенту" autocomplete="off"><button aria-label="Спросить ассистента">${icoA}</button></form>
    <div class="ask-s">${q.map(x=>`<button data-ask="${esc(x)}">${esc(x)}</button>`).join('')}</div></div></div>`;
}
function requestBlock(){
  return `<section class="req" id="request" data-tone="dark"><div class="req-bg" data-p="par"><img src="img/s-aerial.webp" loading="lazy" alt=""></div><div class="wrap">
    <div class="req-t"><h2 data-w>Узнайте цену и&nbsp;условия</h2><p data-r="up">Оставьте телефон: менеджер пришлёт планировки с&nbsp;ценами и&nbsp;ответит на&nbsp;вопросы. Каждый день с&nbsp;10:00 до&nbsp;21:00.</p><p class="req-m" data-r="up"><span>Или напишите сами:</span><a href="${WA}">WhatsApp</a><a href="${TG}">Telegram</a><a href="${IG}">Instagram</a></p></div>
    <div class="req-c on-dark" data-lead-box data-ctx="Форма на странице" data-r="up"><div data-lead-form>${leadForm({id:'rq',btn:'Узнать цену',wish:true})}</div>${leadOk()}</div>
  </div></section>`;
}
const DONE=[ // фото, названия и адреса из Figma застройщика; последнее поле: факты с сайтов комплексов
  ['p-shoh','Shoh Palace','ул. Шириншох Шохтемур, 34','',''],
  ['p-plaza','Shoh Palace Plaza','ул. Бухоро, 35','https://plaza.shohpalace.tj/','Рядом с&nbsp;зелёной зоной города. Закрытый двор, детская площадка, паркинг, потолки 3&nbsp;м.'],
  ['p-grand','Grand Shoh Palace','ул. Бухоро, 45','https://grand.shohpalace.tj/','Напротив Национального банка. Пять блоков по&nbsp;20&nbsp;и&nbsp;22&nbsp;этажа, двухуровневый подземный паркинг.'],
  ['p-avenue','Shoh Palace Avenue','ул. Шириншох Шохтемур, 32','https://avenue.shohpalace.tj/','Квартиры от&nbsp;40 до&nbsp;154&nbsp;м². Во&nbsp;дворе детская и&nbsp;спортивная площадки.']
];
// двор и вход Plaza: вечерний ролик застройщика и кадры из его дневного видео
const yardBlock = () => `<section class="sec co-s dark" id="yards" data-tone="dark"><div class="wrap co-w">
    <div class="cv" data-r="cv">${clip({src:'plaza-night',alt:'Shoh Palace Plaza вечером: фасад с подсветкой'})}${[['v-lamp','Фонари и фонтаны у стены дома','50% 60%'],['v-court','Спортивная площадка сверху','50% 42%'],['v-play','Детская площадка во дворе Shoh Palace Plaza','50% 70%']].map(x=>`<div class="cv-i"><img src="img/${x[0]}.webp" loading="lazy" alt="${x[1]}" style="object-position:${x[2]}"></div>`).join('')}</div>
    <div class="co-t"><h2 data-w>Shoh&nbsp;Palace Plaza вблизи</h2><p data-r="up">Готовый дом на&nbsp;улице Бухоро,&nbsp;35. На&nbsp;кадрах фасад вечером, двор и&nbsp;площадки.</p>${lines(['Потолки 3&nbsp;метра','Закрытый двор','Фонтаны у подъездов','Детская и спортивная площадки','Паркинг и видеонаблюдение'])}${go('#about','О&nbsp;компании')}</div>
  </div></section>`;
// комнаты: снимки из альбомов дизайн-проектов, справа фото той строки, на которую навели
const ROOMS=[['Общая комната','88a'],['Кухня-столовая','74b'],['Спальня','88b'],['Детская','121'],['Холл','74a'],['Санузел','120']];
function roomsBlock(){
  const R=ROOMS.map(([n,k])=>{ const L=LK(k), v=LAY.flatMap(l=>l.parts.filter(p=>p[0].replace(/ \d$/,'').replace('Мастер-спальня','Спальня')===n).map(p=>p[1]<10?Math.round(p[1]*10)/10:Math.round(p[1]))), lo=Math.min(...v), hi=Math.max(...v), f=x=>String(x).replace('.',','); return {n,L,i:L.gal.findIndex(g=>g===n||g===n+' 2'),a:lo===hi?`${f(lo)}&nbsp;м²`:`${f(lo)}–${f(hi)}&nbsp;м²`}; });
  return `<section class="sec dark built rooms" id="interiors" data-tone="dark"><div class="wrap" data-built>
    <div class="bl-t"><h2 data-w>Комнаты</h2><p class="mut" data-r="up">Дизайн-проекты квартир Шох&nbsp;Палас&nbsp;Сити, визуализация. Входит&nbsp;ли отделка в&nbsp;цену, скажет менеджер.</p>
      <ul class="bl-l">${R.map((r,i)=>`<li data-bl="${i}"${i?'':' class="on"'} data-r="up" style="--i:${i}">${roomBtn(r.L,r.i,'rm-b',`<span class="bl-ph"><img src="img/int-${r.L.k}-${r.i+1}.webp" loading="lazy" alt=""></span><b>${r.n}</b><i>${r.a}</i>${icoP}`)}</li>`).join('')}</ul><div class="bl-a">${go('#flats','Выбрать квартиру','data-all-flats')}</div></div>
    <div class="bl-v" aria-hidden="true">${R.map((r,i)=>`<img src="img/int-${r.L.k}-${r.i+1}.webp" loading="lazy" alt=""${i?'':' class="on"'}>`).join('')}</div>
  </div></section>`;
}
function doneBlock({cls,last,all}={}){ // last: первый комплекс уходит в конец, если его фото уже стоит выше; cls: тёмный вариант
  const D=last?[...DONE.slice(1),DONE[0]]:DONE;
  return `<section class="sec built ${cls||''}" id="done" data-tone="${cls?'dark':'light'}"><div class="wrap" data-built>
    <div class="bl-t"><h2 data-w>Построенные комплексы</h2><p class="mut" data-r="up">Два на&nbsp;улице Бухоро и&nbsp;два на&nbsp;улице Шириншох Шохтемур. К&nbsp;каждому можно подъехать и&nbsp;посмотреть.</p>
      <ul class="bl-l">${D.map((p,i)=>{ const b=`<span class="bl-ph"><img src="img/${p[0]}.webp" loading="lazy" alt=""></span><b>${p[1]}</b><i>${p[2]}</i>${p[3]?icoA:''}`; return `<li data-bl="${i}"${i?'':' class="on"'} data-r="up" style="--i:${i}">${p[3]?`<a href="${p[3]}" target="_blank" rel="noopener">${b}<span class="vh">, сайт проекта</span></a>`:`<div>${b}</div>`}</li>`; }).join('')}</ul>${all?`<div class="bl-a">${go('#projects','Все проекты')}</div>`:''}</div>
    <div class="bl-v" aria-hidden="true">${D.map((p,i)=>`<img src="img/${p[0]}.webp" loading="lazy" alt=""${i?'':' class="on"'}>`).join('')}</div>
  </div></section>`;
}

/* ---------- главная: компания, как строит, проекты, офис, заявка ---------- */
// числа о компании: Figma и буклет застройщика
const NUMS=[['10+','лет работы'],['4','комплекса построено'],['10','блоков в&nbsp;новом комплексе'],['1000+','квартир в&nbsp;Шох&nbsp;Палас&nbsp;Сити']];
function vHome(){
  return `<section class="hero" data-tone="dark">
    <div class="hero-media hero-v"><picture><source media="${HERO_TALL}" srcset="media/hero-open-m.jpg"><img src="media/hero-open.jpg" alt="Shoh Palace Plaza в Душанбе: фасад с колоннами и синим стеклом"></picture><video data-hero-video muted loop playsinline preload="none" aria-hidden="true" tabindex="-1"></video></div>
    <div class="hero-in"><h1 data-w>Строим в&nbsp;Душанбе больше десяти лет</h1>
      <div class="hero-s"><p>Строительная компания Шоҳ&nbsp;Палас. Сейчас в&nbsp;продаже квартиры в&nbsp;новом комплексе Шох&nbsp;Палас&nbsp;Сити.</p>
        <div class="hero-ctl"><button class="vbtn" data-vplay aria-label="Остановить видео">${ico.pause}</button><button class="vbtn" data-vsound aria-label="Включить звук">${ico.mute}</button><span>На видео Shoh&nbsp;Palace&nbsp;Plaza</span></div></div></div>
    <div class="find" data-find role="group" aria-label="Подбор квартиры в Шох Палас Сити">${FIND.map(f=>dd(f[0],f[1],f[2],Q[f[0]])).join('')}<a class="btn btn-gold" href="#flats" data-qp-go>Показать квартиры</a></div>
  </section>

  <section class="intro" id="company" data-tone="dark"><div class="say">
    <p class="say-l" data-r="up">О&nbsp;компании</p>
    <h2 data-w>Жилые комплексы <span class="nw">бизнес- и&nbsp;премиум-класса</span></h2>
    <p class="say-p" data-r="up">Четыре уже построены в&nbsp;центре Душанбе. Пятый, Шох&nbsp;Палас&nbsp;Сити, строим сейчас.</p>
    <dl class="nums" data-r="up">${NUMS.map(x=>`<div><dd data-n>${x[0]}</dd><dt>${x[1]}</dt></div>`).join('')}</dl>
    <div class="say-a" data-r="up"><a class="btn btn-line" href="#flats" data-all-flats>${t('pick')}</a><button class="link" data-scroll="done">Что мы построили${icoD}</button></div>
  </div></section>

  ${doneBlock({all:true})}
  ${yardBlock()}
  ${cityScene(true)}
  ${plansBlock()}
  ${requestBlock()}`;
}
// главная: что будет в строящемся комплексе. Отсюда заявка на показ и дорога в Instagram, где показывают стройку
const plansBlock = () => `<section class="sec pl" id="future" data-tone="light"><div class="wrap">
    <div class="hb-h"><h2 data-w>Что будет в&nbsp;комплексе</h2>
      <div><p data-r="up">Двор с&nbsp;парком на&nbsp;гектар, подземный паркинг, фитнес-зал и&nbsp;торговый центр. Как идёт стройка, показываем в&nbsp;Instagram.</p></div></div>
    ${houseTiles(1)}
    <p class="hb-n small mut">Изображения комплекса: визуализация. Нажмите на&nbsp;фото, чтобы увеличить.</p>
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

/* ---------- Шох Палас Сити ---------- */
const coll = (a,rev) => `<div class="coll${rev?' rev':''}" data-r="coll"><div class="co co-l"><img src="img/${a[0][0]}.webp" loading="lazy" alt="${a[0][1]}"${a[0][2]?` style="object-position:${a[0][2]}"`:''}></div>${a.slice(1).map((x,i)=>`<div class="co co-${i+2}"><img src="img/${x[0]}.webp" loading="lazy" alt="${x[1]}"${x[2]?` style="object-position:${x[2]}"`:''}></div>`).join('')}</div>`;
const lines = a => `<ul class="lines" data-r="seq">${a.map((x,i)=>`<li style="--i:${i}">${x}</li>`).join('')}</ul>`;
function vCity(){
  const types=[['74a','74 м²'],['88a','87,84 м²'],['120','120,2 м²'],['121','120,9 м²']];
  return `<section class="hero hero-c" data-tone="dark"><div class="hero-media" data-p="par"><img src="img/r-sunset.webp" alt="Шох Палас Сити на закате: дома с куполами на фоне гор, визуализация"></div>
    <div class="hero-in"><div><div class="crumbs"><a href="#home">Шоҳ Палас</a><a href="#projects">Проекты</a><span>Шох Палас Сити</span></div><h1 data-w>Шох Палас Сити</h1></div>
      <div class="hero-s"><p>В&nbsp;продаже квартиры от&nbsp;40 до&nbsp;300&nbsp;м². Торговый центр, паркинг и&nbsp;<span class="nw">фитнес-зал</span> в&nbsp;одном комплексе.</p><div class="cta"><a class="btn btn-gold" href="#flats" data-all-flats>${t('pick')}</a></div></div></div>
    <nav class="find find-n" aria-label="На этой странице">${[['#genplan','Генплан'],['#plans','Планировки'],['#yard','Двор'],['#interiors','Комнаты'],['#city-buy','Как купить']].map(x=>`<a href="${x[0]}">${x[1]}${icoC}</a>`).join('')}</nav>
  </section>

  <section class="band" data-tone="dark"><dl class="nums wrap" data-r="up"><div><dd data-n>10</dd><dt>блоков</dt></div><div><dd data-n>20–24</dd><dt>этажа</dt></div><div><dd data-n>1&nbsp;га</dd><dt>парк во дворе</dt></div><div><dd data-n>3,6&nbsp;м</dd><dt>потолки</dt></div></dl></section>

  <section class="film" id="site" data-tone="dark">${clip({src:'city-site',tall:'city-site-m',alt:'Площадка Шох Палас Сити ночью: котлован в огнях, вокруг город'})}
    <div class="film-t"><h2 data-w>Стройка идёт</h2><p>Ночная съёмка с&nbsp;площадки: котлован, арматура, бетон.</p></div></section>

  <section class="sec" id="genplan" data-tone="light"><div class="wrap gp">
    <div class="gp-t"><h2 data-w>Начните с&nbsp;блока</h2><p class="mut" data-r="up">Рядом с буквой число свободных квартир. Нажмите на&nbsp;блок, чтобы открыть его шахматку.</p>
      <div class="blist" data-r="seq">${BLOCKS.map((b,i)=>`<button class="brow" data-block="${i}" style="--i:${i}"><b>${b}</b><span>${FL[i]} ${plural(FL[i],'этаж','этажа','этажей')}</span><i>${freeIn(i)}</i></button>`).join('')}</div>
      ${go('#flats','Все квартиры с фильтрами','data-all-flats')}
    </div>
    <div class="gp-map" data-r="gp"><img src="img/genplan.jpg" width="500" height="854" alt="Генплан Шох Палас Сити: блоки по периметру, в центре парк, футбольное поле и детские площадки">
      ${GP.map((g,i)=>`<button class="hot" data-block="${i}" style="left:${g[0]}%;top:${g[1]}%;width:${g[2]}%;height:${g[3]}%;--i:${i}" aria-label="Блок ${BLOCKS[i]}, свободно ${freeIn(i)}"><span>${BLOCKS[i]}<i>${freeIn(i)}</i></span></button>`).join('')}
    </div></div></section>

  <section class="tour" id="tour" data-tone="dark"><div class="tour-bg" data-p="par"><img src="img/s-aerial.webp" loading="lazy" alt="Шох Палас Сити сверху, визуализация"></div>
    <div class="tour-in" data-r="up"><div class="dial" aria-hidden="true"><svg viewBox="0 0 160 160"><circle cx="80" cy="80" r="78"/><circle class="d2" cx="80" cy="80" r="66"/></svg><b>360°</b></div><h2>3D-обзор скоро</h2><p>Здесь можно будет облететь комплекс и открыть квартиры прямо на фасаде.</p></div></section>

  <section class="sec" id="plans" data-tone="light"><div class="wrap">
    <div class="pl-h"><h2 data-w>Планировки</h2><div class="tx" role="group" aria-label="Площадь" data-types>${types.map((x,i)=>`<button class="chip" data-t="${x[0]}" aria-pressed="${i===1}">${x[1]}</button>`).join('')}</div></div>
    <div class="types" data-type-view></div>
    ${askLine()}
  </div></section>

  <section class="sec co-s" id="yard" data-tone="light"><div class="wrap co-w">
    ${coll([['s-yard','Двор комплекса вечером: павильоны, деревья и площадки'],['r-play','Детская площадка с горками'],['r-alley','Аллея с деревьями и фонарями'],['r-foot','Футбольное поле во дворе']])}
    <div class="co-t"><h2 data-w>Двор</h2><p data-r="up">Гектар зелени в середине комплекса. Блоки стоят вокруг и&nbsp;закрывают его от&nbsp;улицы.</p>${lines(['Аллеи и павильоны','Водный канал','Детские площадки','Футбольное и баскетбольное поле'])}</div>
  </div></section>

  <div class="scenes one">${scene({img:'r-terrace-top',pos:'56% 50%',alt:'Террасы пентхаусов, вид сверху',h:'Террасы',p:'Пентхаусы занимают верхние этажи. Планировки и цены покажет менеджер.',a:`<button class="btn btn-line" ${leadAt('price','Пентхаус с террасой, Шох Палас Сити')}>Узнать о пентхаусах</button>`})}</div>

  <section class="sec co-s dark" id="inside" data-tone="dark"><div class="wrap co-w rev">
    <div class="co-t"><h2 data-w>Холлы, лифты, паркинг</h2>${lines(['Скоростные лифты','Подземный паркинг','Фитнес-зал','Торговый центр в комплексе','Охрана и видеонаблюдение 24/7'])}</div>
    ${coll([['r-lobby','Входной холл с логотипом Шох Палас Сити'],['r-lifts','Лифтовый холл'],['r-gym','Фитнес-зал с тренажёрами'],['r-parking','Подземный паркинг']],true)}
  </div></section>

  ${mosaicBlock()}
  ${roomsBlock()}

  <section class="sec" id="city-buy" data-tone="light"><div class="wrap">
    <div class="buy-h"><h2 data-w>Как купить</h2><p class="mut" data-r="up">Живёте в другой стране? Менеджер расскажет, как купить удалённо.</p></div>
    <ol class="buy" data-r="line">${[['Выбор','Квартира на сайте, у ассистента или в офисе продаж.'],['Показ','На месте или по видеосвязи.'],['Бронь','Менеджер закрепляет квартиру за вами.'],['Договор','Подписание и оплата. Условия назовёт менеджер.'],['Ключи','Передача квартиры после сдачи блока.']].map((x,i)=>`<li style="--i:${i}"><h3>${x[0]}</h3><p>${x[1]}</p></li>`).join('')}</ol>
  </div></section>
  ${requestBlock()}`;
}
function typeView(k){
  const L=LK(k);
  const free = FLATS.filter(x=>x.area===L.area && x.st==='free').length;
  const mirror = LAY.some(l=>l!==L && l.area===L.area);
  return `<div class="plan"><button class="zoomable" data-zoom-src="img/plan-${L.k}.webp" aria-label="Увеличить план">${planImg(L)}</button></div>
    <div class="info"><h3>${roomsTxt(L.rooms)}, ${area(L.area)}</h3>
      <p class="mut">${plural(free,'Свободна','Свободны','Свободно')} ${free} ${plural(free,'квартира','квартиры','квартир')}${mirror?', есть зеркальный вариант':''}. Цена по запросу.</p>
      <ul class="parts pr-l">${partRows(L)}</ul>
      <div class="cta"><button class="btn btn-gold" ${leadAt('price',layCtx(L),k)}>${t('price')}</button><a class="link" href="#flats" data-goto-rooms="${L.rooms}" data-goto-area="${L.area}">Смотреть квартиры${icoA}</a></div>
    </div>`;
}

/* ---------- выбор квартиры ----------
   Сверху поиск одним блоком: планировка (сгруппированы по числу комнат), блок и этаж. Под ним результат: слева план, справа квартиры.
   Строка списка открывает страницу квартиры. Золотая кнопка в кадре одна: «Узнать цену» по выбранной планировке. */
const FN = 8, FSTEP = 16; // строк сразу и по нажатию «Показать ещё»
const F0 = {block:'all', fmin:'', fmax:''};
const F = {...F0, a:0, view:'cards', chessB:0, more:FN, gp:false};
const fClear = () => Object.assign(F,F0,{more:FN});
// этажи: те же диапазоны, что в подборе на первом экране
const FE = FIND.find(f=>f[0]==='floor')[2].slice(1).map(o=>[o[1],...o[0].split('-')]);
const AREAS = [...new Set(LAY.map(l=>l.area))].sort((a,b)=>a-b);
const layOf = a => LAY.find(l=>l.area===a);
const num = v => String(v).replace('.',',');
const fits = (x,G=F) => (G.block==='all'||x.b===+G.block) && (G.fmin===''||x.floor>=+G.fmin) && (G.fmax===''||x.floor<=+G.fmax);
const fN = () => (F.block!=='all'?1:0)+(F.fmin!==''||F.fmax!==''?1:0);
const fIs = o => String(F.fmin)===String(o[1]) && String(F.fmax)===String(o[2]);
// диапазон этажей из поиска или с первого экрана, которого нет среди кнопок, показываем отдельной кнопкой
const fOwn = () => (F.fmin!==''||F.fmax!=='') && !FE.some(fIs);
const fTxt = () => { const a=F.fmin, b=F.fmax; return a===''?'до '+b : b===''?'от '+a : String(a)===String(b)?String(a) : a+'–'+b; };
const flatsN = n => `${n} ${plural(n,'квартира','квартиры','квартир')}`;
const freeW = n => plural(n,'свободна','свободны','свободно');
const cap1 = s => s.charAt(0).toUpperCase()+s.slice(1);
const icoD = '<svg width="12" height="14" viewBox="0 0 12 14" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="M6 1v11.5M1.5 8 6 12.5 10.5 8"/></svg>';
// квартиры одной планировки: свободные, затем в брони, по блокам и этажам; проданные видны только в шахматке
const layFlats = (a,G=F) => FLATS.filter(x=>x.area===a&&x.st!=='sold'&&fits(x,G)).sort((p,q)=> p.st===q.st ? p.b-q.b||p.floor-q.floor||p.n-q.n : (p.st==='free'?-1:1));
// после старой версии страницы или чужой ссылки состояние может быть неполным
function fSane(){
  if(F.view!=='chess') F.view='cards';
  if(!AREAS.includes(F.a)) F.a=0;
  if(F.block!=='all'&&!BLOCKS[+F.block]) F.block='all';
  F.block=String(F.block); F.fmin=String(F.fmin==null?'':F.fmin); F.fmax=String(F.fmax==null?'':F.fmax);
  F.chessB=BLOCKS[+F.chessB]?+F.chessB:0; F.more=Math.max(FN,+F.more||FN);
}
// с первого экрана, из поиска и по ссылкам: комнаты и площадь выбирают планировку, блок и этаж становятся фильтрами
function flatsFrom(o={}){
  const v=k=>o[k]==null?'':String(o[k]);
  Object.assign(F,{block:v('block')===''?'all':v('block'), fmin:v('fmin'), fmax:v('fmax'), view:'cards', more:FN, gp:false});
  const ok=AREAS.filter(a=>(!o.rooms||layOf(a).rooms===+o.rooms)&&(v('amin')===''||a>=+o.amin)&&(v('amax')===''||a<=+o.amax));
  // комнаты или площадь оставили две планировки: открываем ту, где свободных квартир больше, вторая стоит ссылкой над списком.
  // Без такого условия открывается первая планировка со свободными квартирами
  const fr = a => FLATS.filter(x=>x.area===a&&x.st==='free'&&fits(x)).length;
  F.a = (ok.length<AREAS.length ? ok.map(a=>[a,fr(a)]).sort((p,q)=>q[1]-p[1]).map(p=>p[0])[0] : ok.find(fr)) || ok[0] || 0;
}
const filtTxt = () => { const o=[]; if(F.block!=='all') o.push('блок '+BLOCKS[+F.block]); if(F.fmin!==''||F.fmax!==''){ const e=FE.find(fIs); o.push('этаж '+(e?e[0]:fTxt())); } return o.join(', '); };
// что уходит в заявку: планировка и выбранные блок и этаж
const layLead = L => layCtx(L)+(fN()?', '+filtTxt():'')+', Шох Палас Сити';

const VIEWS=[['cards','Планировки'],['chess','Шахматка']];
function vFlats(){
  fSane();
  return `<section class="nite" data-tone="dark"><div class="wrap pg flats" data-v="${F.view}">
    <div class="pg-h"><div><h1 class="h-m" data-w>Выбор квартиры</h1><p class="pg-s"><a href="#city">Шох Палас Сити</a>. <span data-free></span></p></div>
      <div class="tabs vw" role="tablist" aria-label="Как смотреть квартиры">${VIEWS.map(v=>`<button role="tab" id="vt-${v[0]}" aria-controls="vres" data-view="${v[0]}" data-k="v:${v[0]}" aria-selected="${F.view===v[0]}">${v[1]}</button>`).join('')}</div></div>
    <div data-results id="vres" role="tabpanel" aria-labelledby="vt-${F.view}"></div>
    ${askLine()}
    ${houseBlock()}
  </div></section>`;
}
function renderResults(){
  const box=$('[data-results]'); if(!box) return;
  fSane();
  const root=$('.flats'), act=document.activeElement, key=act&&root.contains(act)&&act.dataset.k;
  root.dataset.v=F.view; box.setAttribute('aria-labelledby','vt-'+F.view);
  document.title = F.view==='chess' ? `Блок ${BLOCKS[F.chessB]}, шахматка, Шох Палас Сити` : 'Выбор квартиры, Шох Палас Сити';
  document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-selected',b.dataset.view===F.view));
  const fr=freeN(); $('[data-free]').textContent=`${plural(fr,'Свободна','Свободны','Свободно')} ${flatsN(fr)}`;
  let L=null, ctx='';
  if(F.view==='chess') box.innerHTML=chess(); else { const v=pickView(); L=v.L; ctx=v.ctx; box.innerHTML=v.html; }
  barTo(L,ctx);
  if(key){ const e=root.querySelector(`[data-k="${key}"]`); if(e&&e!==document.activeElement) e.focus({preventScroll:true}); }
  topState();
}
// кнопка в шапке и нижняя панель телефона говорят о той же планировке и тех же фильтрах, что и страница
const extLinks = r => r.querySelectorAll('a[href^="https:"]').forEach(a=>{ a.target='_blank'; a.rel='noopener'; }); // внешние ссылки в новой вкладке
const swap = (e,h) => { if(!e) return; const d=document.createElement('div'); d.innerHTML=h; const n=d.firstElementChild; e.replaceWith(n); extLinks(n); };
function barTo(L,c){
  const ctx = L ? c : 'Блок '+BLOCKS[F.chessB]+', Шох Палас Сити';
  swap($('.mbar'),mbar('flats',ctx,L)); swap($('.top-cta'),topCta(null,ctx,L));
}

// сердечко: квартира уходит в «Избранное», значок со счётчиком стоит в шапке
const favBtn = x => `<button class="fav" data-fav="${x.id}" aria-pressed="${favs.includes(x.id)}" aria-label="Избранное: квартира №${x.num}" title="${favs.includes(x.id)?'Убрать из избранного':'В избранное'}">${ico.heart}</button>`;
// строка квартиры: вся строка ведёт на её страницу
const row = x => `<li class="fr"><a href="#flat-${x.id}" data-k="r:${x.id}"><span class="fr-t"><b>Блок ${x.block}, ${x.floor}&nbsp;этаж<i> из&nbsp;${FL[x.b]}</i></b><span class="fr-n"><span><i>Квартира </i>№${x.num}${/b$/.test(x.lay.k)?',':''}</span>${/b$/.test(x.lay.k)?'<span>зеркальная</span>':''}${x.st==='hold'?'<span class="badge b-hold">Бронь</span>':''}</span></span><span class="fr-go">Открыть${icoA}</span></a>${favBtn(x)}</li>`;
function pickView(){
  const T=AREAS.map(a=>{ const all=layFlats(a); return {a,L:layOf(a),all,fr:all.filter(x=>x.st==='free').length}; });
  const cur=T.find(o=>o.a===F.a)||T.find(o=>o.fr)||T[0]; F.a=cur.a;
  const L=cur.L, list=cur.all, n=fN(), bl=F.block==='all'?-1:+F.block, sum=T.reduce((s,o)=>s+o.fr,0);
  // планировки по числу комнат: у группы видно, сколько квартир свободно на все её планировки
  const G=[...new Set(T.map(o=>o.L.rooms))].sort((a,b)=>a-b).map(r=>{ const t=T.filter(o=>o.L.rooms===r); return {r,t,fr:t.reduce((s,o)=>s+o.fr,0)}; });
  const has = p => { const X={...F,...p}; return FLATS.some(x=>x.st==='free'&&fits(x,X)); };
  const b = (key,txt,on,dis,al) => `<button class="fb" data-f="${key}" data-k="f:${key}" aria-pressed="${on}"${dis&&!on?' disabled':''}${al?` aria-label="${al}"`:''}>${txt}</button>`;
  const cnt = o => o.fr ? `свободно ${o.fr}` : o.all.length ? 'только бронь' : 'нет свободных';
  const tile = o => `<button class="pt" data-lay="${o.a}" data-k="l:${o.a}" aria-pressed="${o===cur}" aria-label="${roomsN(o.L.rooms)}, ${area(o.a)}, ${cnt(o)}"><span class="pt-i"><img src="img/plan-${o.L.k}-s.webp" alt=""></span><span class="pt-t"><b>${area(o.a)}</b><i>${cnt(o)}</i></span></button>`;
  const shown=list.slice(0,F.more), rest=list.length-shown.length;
  // над списком: вторая планировка с тем же числом комнат (приход «3 комнаты» обещает квартиры обеих); под списком: шахматка выбранного блока
  const sib=T.filter(o=>o!==cur&&o.L.rooms===L.rooms&&o.all.length).map(o=>`<button class="lk-t" data-lay="${o.a}" data-k="s:${o.a}">Ещё планировка на&nbsp;${roomsN(L.rooms)}: ${area(o.a)}${o.fr?`, свободно ${o.fr}`:''}</button>`);
  const tail=bl>=0?[`<a class="link lk-s" href="#block-${BID[bl]}" data-k="chess">Шахматка блока ${BLOCKS[bl]}</a>`]:[];
  const hold=list.length-cur.fr;
  const found = !list.length ? 'Квартир нет' : !cur.fr ? `Свободных нет, в&nbsp;брони ${hold}` : `Свободно <b>${cur.fr}</b>${hold?`, в&nbsp;брони ${hold}`:''}`;
  // пустой список: в заявку уходит только планировка, без условий, под которые ничего нет
  const ctx = list.length ? layLead(L) : layCtx(L)+', Шох Палас Сити';
  return {L,ctx,html:`<div class="sr">
    <div class="lt"><span class="f-l" id="lt-l">Выберите планировку</span>
      <div class="lt-r" role="group" aria-labelledby="lt-l">${G.map(g=>`<div class="lt-g"><p class="lt-c"><b>${roomsN(g.r)}</b><span>${g.fr?`свободно ${g.fr}`:'свободных нет'}</span></p><div class="lt-t">${g.t.map(tile).join('')}</div></div>`).join('')}
        <button class="pt-o" data-k="o" ${leadAt('ask','Подбор: другая площадь или пентхаус, Шох Палас Сити')}><span>Есть квартиры от&nbsp;40 до&nbsp;300&nbsp;м² и&nbsp;пентхаусы</span><b>Спросить о&nbsp;другой площади</b></button></div></div>
    <div class="ff">
      <div class="fg fg-b" role="group" aria-label="Блок"><div class="fg-h"><span class="f-l">Блок</span><button class="lk-t" data-gp data-k="gp" aria-expanded="${F.gp}" aria-controls="ff-gp">${F.gp?'Скрыть генплан':'Где какой блок'}</button></div>
        <div class="fch">${b('block:all','Все',bl<0)}${BLOCKS.map((nm,i)=>b('block:'+i,nm,bl===i,!has({block:String(i)}),'Блок '+nm)).join('')}</div>
        <div class="ff-gp" id="ff-gp"${F.gp?'':' hidden'}>${gpBox(bl,true)}<p class="small mut">Блоки стоят по&nbsp;периметру, в&nbsp;середине двор с&nbsp;парком. Нажмите на&nbsp;блок на&nbsp;плане, и&nbsp;останутся только его квартиры.</p></div></div>
      <div class="fg fg-f" role="group" aria-label="Этаж"><div class="fg-h"><span class="f-l">Этаж</span></div>
        <div class="fch">${b('floor:all','Все',F.fmin===''&&F.fmax==='')}${FE.map((o,i)=>b('floor:'+i,o[0],fIs(o),!has({fmin:String(o[1]),fmax:String(o[2])}))).join('')}${fOwn()?b('floor:x',fTxt(),true):''}</div></div>
      <p class="ff-s" role="status">${n?`<span>${cap1(filtTxt())}: ${sum?`${freeW(sum)} <b>${flatsN(sum)}</b>`:'свободных квартир нет'}</span><button class="lk-t" data-reset data-k="reset">Сбросить блок и&nbsp;этаж</button>`:''}</p>
    </div></div>
  <div class="pk">
    <div class="pk-p">
      <div class="pk-b"><div><h2>${roomsN(L.rooms)}, ${area(L.area)}</h2><p class="pk-c">Цена по&nbsp;запросу. Менеджер пришлёт цену и&nbsp;условия оплаты.</p></div>
        <button class="btn btn-gold" data-k="price" ${leadAt('price',ctx,L.k)}>${t('price')}</button>
        ${list.length?`<button class="lk-t pk-j" data-scroll="units" data-k="j">${cur.fr?`Смотреть ${flatsW(cur.fr)}`:'Смотреть квартиры в&nbsp;брони'}${icoD}</button>`:''}</div>
      <div class="pk-pl"><button class="zoomable" data-k="z" data-zoom-src="img/plan-${L.k}.webp" aria-label="Увеличить план ${area(L.area)}">${planImg(L)}</button></div>
      <div class="pk-r">${L.gal.slice(0,6).map((g,i)=>roomBtn(L,i,'rm-c',roomPic(L,i)+`<b>${g}</b><i>${roomArea(L,g)}</i>`)).join('')}</div></div>
    <div class="pk-u" id="units"><div class="pk-h"><h3>Квартиры с&nbsp;этой планировкой</h3><span data-found role="status">${found}</span></div>
      ${sib.length?`<p class="pk-o">${sib.join('')}</p>`:''}
      ${list.length ? `<ul class="fr-l">${shown.map(row).join('')}</ul>
        ${rest>0?`<div class="more"><button class="btn btn-ink" data-more data-k="more">Показать ещё ${Math.min(FSTEP,rest)}</button><span>Показано ${shown.length} из&nbsp;${list.length}</span></div>`:''}
        ${tail.length?`<p class="pk-x">${tail.join('')}</p>`:''}`
      : `<div class="fr-e"><p>С&nbsp;этой планировкой нет квартир по&nbsp;условиям: ${filtTxt()}. Измените блок или&nbsp;этаж либо выберите другую планировку.</p><div class="cta"><button class="btn btn-ink" data-reset data-k="reset2">Сбросить блок и&nbsp;этаж</button><button class="link lk-s" data-k="ask" ${leadAt('ask','Подбор: '+layLead(L).replace('Планировка ',''))}>Спросить менеджера</button></div></div>`}
    </div></div>`};
}
function fPick(f){
  const [k,v]=f.split(':');
  if(k==='block'){ if(F.view==='chess'){ if(v!=='all'){ const f0=navCopy(); chessTo(+v,f0); } return; } F.block = v==='all'||String(F.block)===v ? 'all' : v; }
  else { const off=v==='all'||v==='x'||fIs(FE[+v]); F.fmin=off?'':String(FE[+v][1]); F.fmax=off?'':String(FE[+v][2]); }
  F.more=FN; renderResults();
}
const mainRooms = L => L.gal.filter(n=>/комната|Кухня|пальня|Детская/.test(n));
// карточка квартиры: избранное и похожие квартиры. Ссылка занимает всю карточку, сердечко лежит поверх
function card(x,cmp){
  const fv = cmp===true ? `<button class="fav fav-x" data-fav="${x.id}" aria-pressed="true" aria-label="Убрать квартиру №${x.num} из избранного">Убрать</button>` : favBtn(x);
  return `<article class="fl"><a class="fl-a" href="#flat-${x.id}"><div class="pl">${planImg(x.lay,true)}</div>
    <div class="fl-t"><div class="t">${area(x.area)}</div><div class="m">${roomsN(x.rooms)}, блок&nbsp;${x.block}, ${x.floor}&nbsp;этаж</div><div class="fl-n"><span>Квартира №${x.num}</span><span class="badge b-${x.st}">${stTxt[x.st]}</span></div>${cmp===true?`<ul class="fl-c">${mainRooms(x.lay).map(n=>`<li><span>${n}</span><b>${roomArea(x.lay,n)}</b></li>`).join('')}</ul>`:''}</div></a>
    <div class="fl-b"><span class="fr-go fl-go" aria-hidden="true">Открыть${icoA}</span>${fv}</div></article>`;
}
// блоки на генплане: на странице квартиры подсвечен её блок, в выборе по блоку можно нажать
const gpBox = (i,pick) => `<div class="gpm"><img src="img/genplan.jpg" loading="lazy" alt="${pick?'':`Блок ${BLOCKS[i]} на генплане`}">${pick?GP.map((g,j)=>`<button data-f="block:${j}" data-k="g:${j}" aria-pressed="${j===i}" aria-label="Блок ${BLOCKS[j]}, свободно ${freeIn(j)}" style="left:${g[0]}%;top:${g[1]}%;width:${g[2]}%;height:${g[3]}%">${BLOCKS[j]}</button>`).join(''):`<i style="left:${GP[i][0]}%;top:${GP[i][1]}%;width:${GP[i][2]}%;height:${GP[i][3]}%"></i>`}</div>`;
// вид «Шахматка»: весь блок по этажам, рядом генплан
function chess(){
  const bi=F.chessB, fr=freeIn(bi);
  let rows='';
  for(let f=FL[bi]; f>=2; f--){
    const fl=FLATS.filter(x=>x.b===bi&&x.floor===f);
    rows+=`<div class="ch-row"><div class="ch-fl">${f}</div>${fl.map(x=>`<button class="cell ${x.st}" ${x.st==='sold'?'disabled':''} data-go="${x.id}" aria-label="${f} этаж, ${roomsN(x.rooms)}, ${area(x.area)}, ${stTxt[x.st]}"><b>${num(x.area)}</b><i>${x.rooms}<span> комн.</span></i></button>`).join('')}</div>`;
  }
  rows+=`<div class="ch-row"><div class="ch-fl">1</div><div class="cell com">Первый этаж, без квартир</div></div>`;
  return `<div class="ch-top"><div class="fg fg-b" role="group" aria-label="Блок"><span class="f-l">Блок</span><div class="fch">${BLOCKS.map((nm,i)=>`<button class="fb" data-f="block:${i}" data-k="f:block:${i}" aria-pressed="${i===bi}" aria-label="Блок ${nm}">${nm}</button>`).join('')}</div></div>
      <p class="ch-sum" role="status">${FL[bi]} ${plural(FL[bi],'этаж','этажа','этажей')}, ${freeW(fr)} <b>${flatsN(fr)}</b></p></div>
    <div class="ch-w"><div><div class="legend"><span><i class="free"></i>Свободна</span><span><i class="hold"></i>Бронь</span><span><i class="sold"></i>Продана</span></div><p class="ch-n small mut">В&nbsp;клетке площадь квартиры в&nbsp;м². Нажмите на&nbsp;свободную, и&nbsp;откроется её страница.</p><div class="chess">${rows}</div></div>
    <aside class="ch-s"><h2>Блок ${BLOCKS[bi]}</h2><p class="mut">Блок можно выбрать и&nbsp;на&nbsp;генплане.</p>${gpBox(bi,true)}</aside></div>`;
}
// из блока в блок адрес меняем без новой записи в истории: «Назад» ведёт туда, откуда пришли в шахматку
function chessTo(i,f0){ F.chessB=i; const hh='#block-'+BID[i];
  if(location.hash!==hh){ let done=false; if(location.hash.startsWith('#block-')){ try{ history.replaceState(history.state,'',hh); done=true; }catch(e){} } if(!done){ navF=f0; skipRoute=true; location.hash=hh; } }
  renderResults(); }

/* ---------- избранное: своя страница, в шапке значок со счётчиком ---------- */
const favList = () => favs.map(byId).filter(Boolean);
const favLive = () => favList().filter(x=>x.st!=='sold'); // проданные в заявку не идут
const favCtx = () => 'Избранные квартиры: '+favLive().map(x=>'№'+x.num).join(', ')+', Шох Палас Сити';
const favShow = () => `<button class="btn btn-line top-cta" ${leadAt('show',favLive().length?favCtx():CITY_CTX)}>${t('show')}</button>`;
function favBody(){
  const l=favList(), live=favLive().length, sold=l.length-live;
  if(!l.length) return `<div class="empty"><h3>В&nbsp;избранном пока пусто</h3><p class="mut">Нажмите на&nbsp;сердечко у&nbsp;квартиры, и&nbsp;она появится здесь. Так удобно сравнить несколько вариантов и&nbsp;узнать цены сразу на&nbsp;все.</p><div class="cta"><a class="btn btn-ink" href="#flats">К&nbsp;выбору квартир</a></div></div>`;
  return `<div class="fv-h"><p class="mut"><span role="status">${flatsN(l.length)}${sold?`, из&nbsp;них ${sold} ${plural(sold,'продана','проданы','продано')}`:''}</span>. Избранное сохраняется на&nbsp;этом устройстве.</p><div class="cta">${live?`<button class="btn btn-gold" ${leadAt(live>1?'prices':'price',favCtx())}>${live>1?'Узнать цены':t('price')}</button>`:''}<a class="link lk-s" href="#flats">Добавить ещё</a></div></div>
    <div class="fl-grid">${l.map(x=>card(x,true)).join('')}</div>`;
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
  b.innerHTML=favBody(); swap($('.mbar'),mbar('fav',favLive().length?favCtx():'')); swap($('.top-cta'),favShow());
  if(at>=0){ const h=b.querySelectorAll('.fl .fav'), e=h[Math.min(at,h.length-1)]||b.querySelector('.btn'); if(e) e.focus({preventScroll:true}); }
  topState();
}
// значок в шапке: виден на страницах квартир и везде, где в избранном что-то есть
function favTick(bump){
  const n=favs.length, on=/^#(flats|flat-|block-|fav)/.test(location.hash);
  document.querySelectorAll('[data-favtool]').forEach(a=>{ a.hidden=!n&&!on; a.classList.toggle('has',n>0); a.setAttribute('aria-label',n?`Избранное: ${flatsN(n)}`:'Избранное, пока пусто'); a.querySelector('[data-favn]').textContent=n||'';
    if(bump){ a.classList.remove('bump'); void a.offsetWidth; a.classList.add('bump'); } });
}

/* ---------- о доме: небольшой общий блок на странице квартиры, под списком квартир и на главной ---------- */
const HOUSE=[['r-sunset','Шох Палас Сити на закате, визуализация','Десять блоков по&nbsp;20–24 этажа'],['s-yard','Двор комплекса вечером: павильоны, деревья и площадки','Двор с&nbsp;парком'],['r-parking','Подземный паркинг','Подземный паркинг'],['r-lobby','Входной холл с логотипом Шох Палас Сити','Входной холл'],['r-lifts','Лифтовый холл','Лифтовый холл'],['r-gym','Фитнес-зал с тренажёрами','Фитнес-зал'],['r-play','Детская площадка с горками','Детская площадка']];
const houseTiles = (from=0) => `<ul class="hb-l">${HOUSE.slice(from,from+5).map((h,i)=>`<li><button data-house="${from+i}" data-from="${from}" aria-label="${h[2].replace(/&nbsp;/g,' ')}, открыть фото"><span class="hb-p"><img src="img/${h[0]}.webp" loading="lazy" alt="${h[1]}"></span><b>${h[2]}</b></button></li>`).join('')}</ul>`;
const houseBlock = () => `<section class="hb" aria-labelledby="hb-h"><div class="hb-h"><h2 id="hb-h">Дом: Шох&nbsp;Палас&nbsp;Сити</h2>
    <div><p>Десять блоков вокруг двора с&nbsp;парком на&nbsp;гектар. В&nbsp;комплексе подземный паркинг, фитнес-зал и&nbsp;торговый центр.</p>${go('#city','О&nbsp;комплексе')}</div></div>
  ${houseTiles()}<p class="hb-n small mut">Изображения комплекса: визуализация. Нажмите на&nbsp;фото, чтобы увеличить.</p></section>`;
// фото комплекса в просмотре, со стрелками, как фото комнат
function houseShow(i,from=0){ // from: с какого снимка начинается ряд на странице; счёт и листание идут внутри него
  const z=$('[data-zoom]'), n=HOUSE.length-from, im=z.querySelector('img'); i=from+((i-from)%n+n)%n; zoomSet=['house',i,from];
  im.src=`img/${HOUSE[i][0]}.webp`; im.alt=HOUSE[i][1];
  z.classList.add('ph'); z.classList.remove('fit'); z.setAttribute('aria-label','Фото комплекса'); z.querySelector('[data-z-bar]').hidden=false;
  z.querySelector('[data-z-cap]').innerHTML=`<b>${HOUSE[i][2]}</b><i>Шох Палас Сити, визуализация. ${i-from+1}&nbsp;из&nbsp;${n}</i>`;
}
const zoomGo = d => zoomSet && (zoomSet[0]==='house' ? houseShow(zoomSet[1]+d,zoomSet[2]) : roomShow(zoomSet[0],zoomSet[1]+d));

/* ---------- ролики внутри страниц ----------
   Файл грузится, когда ролик близко. Идёт только в кадре и без звука; звук включает посетитель,
   одновременно звучит один ролик, ушедший из кадра замолкает. */
const clip = o => `<div class="clip" data-clip="${o.src}"${o.tall?` data-clip-m="${o.tall}"`:''}><picture>${o.tall?`<source media="(max-width:820px)" srcset="media/${o.tall}.jpg">`:''}<img src="media/${o.src}.jpg" loading="lazy" alt="${o.alt}"></picture><video muted loop playsinline preload="none" aria-hidden="true" tabindex="-1"></video>
    <button class="cbtn c-play" data-cplay aria-label="Остановить видео">${ico.pause}</button><button class="cbtn c-snd" data-csnd aria-label="Включить звук">${ico.mute}</button></div>`;
let clipIO=[];
const clips = () => document.querySelectorAll('[data-clip]');
function clipSync(c){
  const v=c.querySelector('video'), p=c.querySelector('[data-cplay]'), s=c.querySelector('[data-csnd]'), on=c.want, snd=on&&!v.muted;
  c.classList.toggle('paused',!on);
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
function clipSound(c){ const v=c.querySelector('video'); if(v.muted||!c.want){ clipMute(c); if(heroSnd){ heroSnd.pause(); heroSnd=null; heroSync(); } v.muted=false; c.want=true; } else v.muted=true; clipSync(c); clipTick(); }
function clipStop(){ clipIO.forEach(o=>o.disconnect()); clipIO=[]; clips().forEach(c=>{ const v=c.querySelector('video'); try{ v.pause(); v.removeAttribute('src'); v.load(); }catch(_){} }); }
function clipInit(){
  const cs=[...clips()]; if(!cs.length) return;
  const save=navigator.connection&&navigator.connection.saveData;
  cs.forEach(c=>{ const v=c.querySelector('video'); c.want=!heroCalm()&&!save; c.seen=false; v.muted=true; v.defaultMuted=true;
    v.addEventListener('playing',()=>v.classList.add('on'));
    v.addEventListener('error',()=>{ if(v.getAttribute('src')) c.querySelectorAll('.cbtn').forEach(b=>b.hidden=true); });
    clipSync(c); });
  if(!('IntersectionObserver' in window)){ cs.forEach(c=>{ c.want=false; c.seen=true; clipSync(c); }); return; }
  const near=new IntersectionObserver(es=>es.forEach(en=>{ if(en.isIntersecting&&en.target.want){ const v=en.target.querySelector('video'); v.preload='auto'; clipLoad(en.target); near.unobserve(en.target); } }),{rootMargin:'400px 0px'});
  const seen=new IntersectionObserver(es=>{ es.forEach(en=>{ const c=en.target; c.seen=en.isIntersecting; if(!c.seen){ c.querySelector('video').muted=true; clipSync(c); } }); clipTick(); },{threshold:.25});
  cs.forEach(c=>{ near.observe(c); seen.observe(c); }); clipIO=[near,seen];
}

/* ---------- фото комнат из альбомов дизайн-проектов ---------- */
// у каждой комнаты один снимок из альбома её планировки: L.gal[i] лежит в int-<планировка>-<i+1>.webp
const roomArea = (L,n) => m2(L.parts.find(p=>p[0]===n)[1]);
const roomBtn = (L,i,cls,inner) => `<button class="${cls}" data-room="${L.k}:${i}" aria-label="${L.gal[i]}, ${roomArea(L,L.gal[i]).replace('&nbsp;',' ')}, открыть фото">${inner}</button>`;
const roomPic = (L,i) => `<span class="rm-p"><img src="img/int-${L.k}-${i+1}.webp" loading="lazy" alt="${L.gal[i]}, дизайн-проект квартиры ${area(L.area)}"></span>`;
const roomRest = L => L.parts.filter(p=>!L.gal.includes(p[0]));
// строки помещений: у комнат с фото снимок слева
const partRows = L => L.gal.map((n,i)=>`<li>${roomBtn(L,i,'pr',roomPic(L,i)+`<span>${n}</span><b>${roomArea(L,n)}</b>`)}</li>`).join('')+roomRest(L).map(p=>`<li><span>${p[0]}</span><b>${m2(p[1])}</b></li>`).join('');
let zoomSet=null;
function roomShow(k,i){
  const L=LK(k), z=$('[data-zoom]'), n=L.gal.length, im=z.querySelector('img'); i=(i+n)%n; zoomSet=[k,i];
  im.src=`img/int-${k}-${i+1}.webp`; im.alt=`${L.gal[i]}, дизайн-проект квартиры ${area(L.area)}`;
  z.classList.add('ph'); z.classList.remove('fit'); z.setAttribute('aria-label','Фото комнат'); z.querySelector('[data-z-bar]').hidden=false;
  z.querySelector('[data-z-cap]').innerHTML=`<b>${L.gal[i]}, ${roomArea(L,L.gal[i])}</b><i>${roomsTxt(L.rooms)}, ${area(L.area)}. Дизайн-проект, визуализация. ${i+1}&nbsp;из&nbsp;${n}</i>`;
}
// фото закрывает и кнопка «Назад»: открытое фото отдельная запись в истории
function zoomOn(from){ const z=$('[data-zoom]'); zoomFrom=from; z.classList.add('open'); document.body.classList.add('zoom-open'); z.scrollTo(0,0); z.querySelector('button').focus({preventScroll:true}); try{ history.pushState({...(history.state||{}),zoom:1},''); }catch(e){} }
function zoomOff(){ const z=$('[data-zoom]'); document.body.classList.remove('zoom-open'); if(!z||!z.classList.contains('open')) return false; z.classList.remove('open'); if(zoomFrom&&document.contains(zoomFrom)) zoomFrom.focus({preventScroll:true}); zoomFrom=null; zoomSet=null; return true; }
function zoomClose(){ const was=zoomOff(); if(was){ try{ if(history.state&&history.state.zoom) history.back(); }catch(e){} } return was; }
addEventListener('popstate',()=>{ if(!(history.state&&history.state.zoom)) zoomOff(); });
// листание пальцем
let zoomX=null;
document.addEventListener('touchstart',e=>{ zoomX=zoomSet&&e.touches.length===1&&e.target.closest('[data-zoom]')?[e.touches[0].clientX,e.touches[0].clientY]:null; },{passive:true});
document.addEventListener('touchend',e=>{ if(!zoomX||!zoomSet) return; const t=e.changedTouches[0], dx=t.clientX-zoomX[0], dy=t.clientY-zoomX[1]; zoomX=null; if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.5) zoomGo(dx<0?1:-1); },{passive:true});
function zoomPlan(){ const z=$('[data-zoom]'); zoomSet=null; z.classList.remove('ph'); z.classList.toggle('fit',innerWidth>820); z.setAttribute('aria-label','План квартиры'); z.querySelector('[data-z-bar]').hidden=true; }

/* ---------- страница квартиры ---------- */
const icoCal = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="square" aria-hidden="true"><path d="M4 6h16v14H4zM4 10.5h16M8.5 3.5v4M15.5 3.5v4"/></svg>';
const icoLnk = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="square" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.3l-1.2 1.2M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.2-1.2"/></svg>';
function vFlat(id){
  const x=byId(id);
  if(!x) return `<section class="nite" data-tone="dark"><div class="wrap pg"><div class="empty"><h1>Квартира не найдена</h1><p class="mut">Возможно, ссылка устарела.</p><div class="cta"><a class="btn btn-ink" href="#flats">К выбору квартир</a></div></div></div></section>`;
  const L=x.lay, ctx=flatCtx(x), sold=x.st==='sold';
  const near=FLATS.filter(y=>y.rooms===x.rooms&&y.id!==x.id&&y.st==='free').sort((a,b)=>(b.area===x.area)-(a.area===x.area)||(b.b===x.b)-(a.b===x.b)||Math.abs(a.floor-x.floor)-Math.abs(b.floor-x.floor));
  const same=near.filter(y=>y.area===x.area).slice(0,2), sim=[...same,...near.filter(y=>y.area!==x.area).slice(0,4-same.length)];
  const wc=L.parts.filter(p=>p[0].startsWith('Санузел')).length;
  return `<section class="nite" data-tone="dark"><div class="wrap pg flat-w">
    <div class="crumbs"><a href="#home">Шоҳ Палас</a><a href="#flats">Выбор квартиры</a><span>№${x.num}</span></div>
    <div class="flat">
      <div class="flat-main">
        <div class="flat-plan"><div class="fp-h"><div class="tabs" data-ptabs><button data-pv="plan" aria-pressed="true">Планировка</button><button data-pv="floor" aria-pressed="false">План этажа</button></div></div>
          <div class="pv" data-pview>${pview(x,'plan')}</div></div>
        <div class="parts-box" id="rooms"><h2>Комнаты</h2><div class="rm" data-r="seq">${L.gal.map((n,i)=>roomBtn(L,i,'rm-c" style="--i:'+i%3,roomPic(L,i)+`<b>${n}</b><i>${roomArea(L,n)}</i>`)).join('')}</div>${roomRest(L).length?`<ul class="parts">${roomRest(L).map(p=>`<li><span>${p[0]}</span><b>${m2(p[1])}</b></li>`).join('')}</ul>`:''}<p class="small mut">Фото из&nbsp;альбома дизайн-проекта этой планировки, визуализация. Входит&nbsp;ли отделка в&nbsp;цену, скажет менеджер.</p></div>
        <div class="minimap">${gpBox(x.b)}<div><h2>Блок ${x.block} на&nbsp;генплане</h2><p class="mut">Блок стоит по&nbsp;периметру комплекса, двор с&nbsp;парком внутри. Соседние этажи видны в&nbsp;шахматке.</p>${go('#block-'+BID[x.b],'Шахматка блока')}</div></div>
      </div>
      <div class="flat-side">
        <div class="flat-head"><div class="fh-t"><span class="badge b-${x.st}">${stTxt[x.st]}</span><span class="fh-a"><button class="fav fav-l" data-fav="${x.id}" aria-pressed="${favs.includes(x.id)}">${ico.heart}<span>${favs.includes(x.id)?'В избранном':'В избранное'}</span></button><button class="fav" data-share aria-label="Скопировать ссылку" title="Скопировать ссылку">${icoLnk}</button></span></div>
        <h1 data-w>${roomsN(x.rooms)}, ${area(x.area)}</h1>
        <p class="mut"><a href="#city">Шох Палас Сити</a>, квартира №${x.num}</p></div>
        <dl class="spec">${[['Блок',x.block],['Этаж',`${x.floor} из ${FL[x.b]}`],['Потолки','3,6&nbsp;м'],[wc>1?'Санузлы':'Санузел',wc]].map(s=>`<div><dt>${s[0]}</dt><dd>${s[1]}</dd></div>`).join('')}</dl>
        <div class="price-box">${sold
          ? `<div class="p">Квартира продана</div><p>Покажем похожие свободные или подберём другой вариант.</p>
          ${sim.length?`<button class="btn btn-gold" data-scroll="similar">Похожие квартиры</button>`:`<button class="btn btn-gold" ${leadAt('manager','Подбор вместо проданной: '+ctx,L.k)}>Подобрать другую</button>`}`
          : `<div class="p">Цена по&nbsp;запросу</div><p>${x.st==='hold'?'Квартира в&nbsp;брони. Менеджер скажет, когда бронь снимут, и&nbsp;назовёт цену.':'Менеджер пришлёт цену этой квартиры и&nbsp;условия оплаты.'}</p>
          <button class="btn btn-gold" ${leadAt('price',ctx,L.k)}>${t('price')}</button>`}
          <div class="acts"><a href="tel:+${PHONE_RAW}">${ico.phone}<span>${t('call')}</span></a><a href="${WA}?text=${encodeURIComponent(flatWa(x))}">${ico.wa}<span>WhatsApp</span></a>${sold?`<button ${leadAt('manager','Подбор вместо проданной: '+ctx,L.k)} >${ico.chat}<span>Подобрать другую</span></button>`:`<button ${leadAt('show',ctx,L.k)} aria-label="${t('show')}">${icoCal}<span>На показ</span></button>`}</div></div>
      </div>
    </div>
    ${houseBlock()}
    ${sim.length?`<div class="sim-h" id="similar"><h2 class="h-m" data-w>Похожие квартиры</h2><a class="link lk-s" href="#flats" data-goto-rooms="${x.rooms}">Планировки на&nbsp;${roomsN(x.rooms)}</a></div><div class="fl-grid sim">${sim.map(card).join('')}</div>`:''}
  </div></section>`;
}

/* ---------- о компании / проекты / контакты ---------- */
// Шох Палас Сити одной сценой: «О компании» и «Проекты»
const cityScene = gold => `<div class="scenes one">${scene({img:'r-sunset',pos:'60% 30%',alt:'Шох Палас Сити на закате, визуализация',href:'#city',h:'Шох Палас Сити',p:'Строим сейчас, квартиры уже в&nbsp;продаже. Десять блоков по&nbsp;<span class="nw">20–24 этажа</span>, квартиры от&nbsp;40 до&nbsp;300&nbsp;м².',a:`<a class="btn ${gold?'btn-gold':'btn-line'}" href="#flats" data-all-flats>${t('pick')}</a>${go('#city','О комплексе')}`})}</div>`;
// офис продаж: страница «Контакты» и блок в «О компании»
const officeBlock = h => `<section class="ct" id="office" data-tone="light"><div class="ct-t"><${h} class="h-title" data-w>Офис продаж</${h}>
      <a class="big-tel" href="tel:+${PHONE_RAW}">${PHONE}</a>
      <dl class="c-rows" data-r="seq"><div style="--i:0"><dt>Адрес</dt><dd>Душанбе, ул. Рудаки, 66<br><a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('Душанбе, ул. Рудаки, 66')}">Построить маршрут</a></dd></div><div style="--i:1"><dt>Часы работы</dt><dd>Каждый день, <span class="nw">10:00–21:00</span></dd></div><div style="--i:2"><dt>Мессенджеры</dt><dd><a href="${WA}">WhatsApp</a>, <a href="${TG}">Telegram</a>, <a href="${IG}">Instagram</a></dd></div></dl>
      <div class="cta"><button class="btn btn-dark" ${leadAt('show',CITY_CTX)}>${t('show')}</button><a class="btn btn-ink" href="${WA}">${ico.wa}WhatsApp</a></div></div>
    <figure class="ct-ph" data-r="pic"><span><img src="img/v-wall.webp" loading="lazy" alt="Фасад Shoh Palace Plaza с колоннами"></span><figcaption>На фото Shoh Palace Plaza</figcaption></figure></section>`;
// «О компании»: кто строит, на чём держится подход, что строится сейчас. Построенные дома подробно стоят только в «Проектах»
function vAbout(){
  const base=[
    ['Архитектура','Колонны, карнизы, орнамент, купола и&nbsp;синее стекло. Построенные дома стоят в&nbsp;центре Душанбе, на&nbsp;улицах Бухоро и&nbsp;Шириншох Шохтемур.'],
    ['Качество','Потолки от&nbsp;3&nbsp;метров. В&nbsp;Grand Shoh&nbsp;Palace скоростные бесшумные лифты и&nbsp;подземный паркинг в&nbsp;два уровня.'],
    ['Комфорт','Закрытые дворы и&nbsp;детские площадки. В&nbsp;Grand Shoh&nbsp;Palace есть зона воркаута и&nbsp;видеонаблюдение 24/7, в&nbsp;Shoh&nbsp;Palace Plaza охрана и&nbsp;фонтаны у&nbsp;входа.']
  ];
  return `<section class="ab" data-tone="dark"><div class="ab-ph" data-r="pic"><span><img src="img/p-shoh-real.webp" alt="Построенный комплекс Shoh Palace в Душанбе"></span></div>
    <div class="ab-t"><h1 data-w>Строительная компания Шоҳ&nbsp;Палас</h1><p data-r="up">Больше десяти лет строим в&nbsp;Душанбе жилые комплексы бизнес- и&nbsp;премиум-класса. Четыре построены, пятый, Шох&nbsp;Палас&nbsp;Сити, строится.</p>
      <dl class="nums" data-r="up"><div><dd data-n>10+</dd><dt>лет работы</dt></div><div><dd data-n>4</dd><dt>комплекса построено</dt></div></dl>
      <div class="cta"><a class="btn btn-gold" href="#flats" data-all-flats>${t('pick')}</a><button class="link" data-scroll="office">Офис и&nbsp;контакты${icoA}</button></div></div>
  </section>

  <section class="sec ap" id="approach" data-tone="light"><div class="wrap">
    <div class="ap-t"><h2 data-w>Как мы строим</h2>
      <p data-r="up">Так построены четыре готовых комплекса. К&nbsp;каждому можно подъехать и&nbsp;посмотреть.</p>${go('#projects','Проекты компании')}</div>
    <ul class="ap-l" data-r="seq">${base.map((x,i)=>`<li style="--i:${i}"><h3>${x[0]}</h3><p>${x[1]}</p></li>`).join('')}</ul>
    ${PROTO?'<p class="small mut ap-w">Прототип: год основания, сданные дома и&nbsp;метры, лицензии и&nbsp;команда появятся здесь, когда компания пришлёт данные.</p>':''}
    <figure class="ap-f"><div class="ap-ph">${pic('v-sign','Купол Shoh Palace Plaza: синее стекло и золотая вывеска с названием дома')}${pic('v-facade','Фасад Shoh Palace Plaza: карнизы, пилястры и орнамент под окнами')}${pic('v-entry','Вход в подъезд Shoh Palace Plaza, перед ним фонтаны')}</div>
      <figcaption>Shoh&nbsp;Palace Plaza, ул.&nbsp;Бухоро,&nbsp;35. Кадры из&nbsp;видео компании.</figcaption></figure>
  </div></section>

  <section class="sec co-s dark" id="building" data-tone="dark"><div class="wrap co-w">
    ${coll([['c-pit','Площадка Шох Палас Сити ночью сверху: котлован, бетононасосы и миксеры'],['c-crew','Двое рабочих в касках подают сигнал крановщику','62% 40%'],['c-pour','Рабочий направляет лоток с бетоном','30% 50%'],['c-sparks','Резка арматуры, летят искры']])}
    <div class="co-t"><h2 data-w>Строим сейчас</h2><p data-r="up">Пятый комплекс, Шох&nbsp;Палас&nbsp;Сити. На&nbsp;кадрах ночная смена на&nbsp;площадке: котлован, арматура, бетон.</p>${lines(['Десять блоков по&nbsp;<span class="nw">20–24 этажа</span>','Больше 1000 квартир от&nbsp;40 до&nbsp;300&nbsp;м²','Парк на&nbsp;гектар во&nbsp;дворе','Торговый центр, паркинг и&nbsp;<span class="nw">фитнес-зал</span>'])}${go('#city','О&nbsp;комплексе')}
      <p class="small mut ap-n" data-r="up">Ход работ показываем в&nbsp;<a href="${IG}">Instagram</a>.</p></div>
  </div></section>

  ${officeBlock('h2')}
  ${requestBlock()}`;
}
const vProjects = () => `<section class="wrap pg pj-h" data-tone="light"><h1 class="h-title" data-w>Проекты</h1><p data-r="up">Шох Палас Сити сейчас в&nbsp;продаже. Ещё четыре комплекса построены, к&nbsp;ним можно подъехать и&nbsp;посмотреть.</p></section>
  ${cityScene(true)}
  <section class="sec" id="done" data-tone="light"><div class="wrap pj"><h2 data-w>Построенные комплексы</h2>${DONE.map(p=>`<article class="pj-i">${pic(p[0],p[1]+', '+p[2])}<h3>${p[1]}</h3><p>${p[2]}</p>${p[4]?`<p class="mut">${p[4]}</p>`:''}${p[3]?`<a class="link" href="${p[3]}" target="_blank" rel="noopener">Сайт комплекса${icoA}</a>`:''}</article>`).join('')}</div></section>
  ${requestBlock()}`;
const vContacts = () => `${officeBlock('h1')}
  ${requestBlock()}`;

// заметки для разработки лежат в notes.js: файл грузится, только когда #notes открывают в режиме прототипа
let notesSt=''; // '' — не грузили, 'wait' — грузится, 'none' — файла нет
function vNotes(){
  const n=window.SP_NOTES;
  if(!Array.isArray(n)){
    if(!notesSt){ notesSt='wait'; const s=document.createElement('script'); s.src='notes.js'; s.onload=()=>{ notesSt=Array.isArray(window.SP_NOTES)?'':'none'; if(location.hash==='#notes') route(); }; s.onerror=()=>{ notesSt='none'; if(location.hash==='#notes') route(); }; document.head.appendChild(s); }
    return `<div class="wrap" style="padding:40px 0 80px"><p class="mut">${notesSt==='none'?'Заметок в этой версии нет.':'Загружаем заметки…'}</p></div>`;
  }
  return `<div class="wrap" style="padding:40px 0 80px"><div class="crumbs"><a href="#home">Шоҳ Палас</a><span>Заметки для разработки</span></div><h1 class="h-title" style="margin:12px 0 28px">Заметки для разработки · 22.12</h1>
    ${n.map(s=>`<div class="notes"><h3>${s[0]}</h3>${Array.isArray(s[1])?`<ul>${s[1].map(i=>`<li>${i.replace(/</g,'&lt;')}</li>`).join('')}</ul>`:`<p>${s[1]}</p>`}</div>`).join('')}</div>`;
}

/* ---------- ассистент ---------- */
const icoMic = '<svg class="mc" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="square" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M9 21h6"/></svg>';
const avIco = m => `<span class="av live ${m}" aria-hidden="true"><svg viewBox="0 0 24 24"><g class="eo"><circle cx="8.4" cy="12" r="2.9"/><circle class="pu" cx="9.3" cy="11" r=".9"/></g><g class="eo"><circle cx="15.6" cy="12" r="2.9"/><circle class="pu" cx="16.5" cy="11" r=".9"/></g><path class="ej" d="M5.6 13.2q2.8-3.4 5.6 0M12.8 13.2q2.8-3.4 5.6 0"/><path class="eb" d="M5.6 8.2 10.2 6.9M18.4 8.2 13.8 6.9"/></svg></span>`;
const avMood = (d,m) => { const a=d&&d.querySelector('.av'); if(a) a.className='av live '+m; };
const HAS_CLAUDE = !!(window.claude && typeof window.claude.use==='function'); // ИИ и голосовой ввод есть только в среде Claude
function aiPanel(){
  return `<button class="ai-fab" data-ai-open aria-label="${t('ask')}"><span class="d"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path class="s1" d="M10.5 2.5c.55 4.6 3.05 7.1 7.5 7.6-4.45.5-6.95 3-7.5 7.6-.55-4.6-3.05-7.1-7.5-7.6 4.45-.5 6.95-3 7.5-7.6Z"/><path class="s2" d="M18.5 14c.22 1.75 1.15 2.68 2.9 2.9-1.75.22-2.68 1.15-2.9 2.9-.22-1.75-1.15-2.68-2.9-2.9 1.75-.22 2.68-1.15 2.9-2.9Z"/><circle class="s3" cx="19" cy="5" r="1.1"/></svg></span><span class="lbl">${t('ask')}</span></button>
  <div class="ai" role="dialog" aria-label="Ассистент Шоҳ Палас" data-ai>
    <div class="ai-h"><div><b>Ассистент</b><small>Подберёт квартиру и ответит на вопросы, днём и ночью</small></div><button class="x" data-ai-close aria-label="Закрыть">${icoX}</button></div>
    <div class="ai-body" data-ai-body><div class="msg bot">${avIco('hi')}<span class="mt">Здравствуйте! Помогу подобрать квартиру в Шох Палас Сити и записаться на показ. Сколько комнат нужно и на каком этаже?</span></div></div>
    <div class="ai-f"><div class="ai-quick">${['2 комнаты, не ниже 5 этажа','3 комнаты для семьи','Живу в Москве, как купить?','Записаться на показ'].map(q=>`<button data-aq="${q}">${q}</button>`).join('')}</div>
      <form data-ai-form><input name="m" placeholder="Напишите вопрос" aria-label="Сообщение" autocomplete="off">${HAS_CLAUDE?`<button type="button" class="ai-mic" data-mic aria-pressed="false" aria-label="Сказать голосом" title="Сказать голосом">${icoMic}<span class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span></button>`:''}<button class="ai-send" aria-label="Отправить" title="Отправить">${icoA}</button></form><p class="ai-n" data-mic-n role="status"></p></div>
  </div>`;
}
let chat=[]; let sample=null; let busy=false;
if(HAS_CLAUDE){ window.claude.use('sample').then(s=>{sample=s;}).catch(()=>{}); }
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
if(HAS_CLAUDE){ window.claude.use('dictation').then(d=>{ dict=d; dictWait=false; if(!d) return;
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
// одинаковые квартиры одного этажа не повторяем
const uniqF = l => l.filter((x,i)=>l.findIndex(y=>y.area===x.area&&y.b===x.b&&y.floor===x.floor)===i);
function addCards(list){
  if(!list.length) return; list=uniqF(list);
  const w=document.createElement('div'); w.className='ai-cards';
  list.slice(0,4).forEach(x=>{ const a=document.createElement('a'); a.className='ai-card'; a.href='#flat-'+x.id; a.dataset.aiCard='1';
    const b=document.createElement('b'); b.textContent=roomsShort(x.rooms)+', '+area(x.area);
    const s=document.createElement('span'); s.textContent='Блок '+x.block+', '+x.floor+' этаж'; a.append(b,s); w.appendChild(a); });
  $('[data-ai-body]').appendChild(w); scrollChat();
}
const scrollChat=()=>{ const b=$('[data-ai-body]'); b.scrollTop=b.scrollHeight; };
function searchFlats(p){
  return FLATS.filter(x=>x.st==='free' &&
    (!p.rooms || x.rooms===+p.rooms) &&
    (!p.min_floor || x.floor>=+p.min_floor) && (!p.max_floor || x.floor<=+p.max_floor) &&
    (!p.min_area || x.area>=+p.min_area) && (!p.max_area || x.area<=+p.max_area) &&
    (!p.block || x.block===String(p.block).toUpperCase())).slice(0,6);
}
const FACTS = `Шоҳ Палас строит жилые комплексы в Душанбе больше 10 лет. Построены: ${DONE.map(p=>p[1]+' ('+p[2]+')'+(p[4]?': '+p[4].replace(/&nbsp;/g,' '):'.')).join(' ')} Сейчас в продаже Шох Палас Сити. Шох Палас Сити: 10 блоков (А–К) по периметру, от 20 до 24 этажей, больше 1000 квартир площадью от 40 до 300 м². Во дворе парк 1 га: аллеи, вода, футбольное и баскетбольное поле, детские площадки. Потолки 3,6 м. Торговый центр, скоростные лифты, подземный паркинг, фитнес-зал, охрана и видеонаблюдение 24/7, пентхаусы с открытыми террасами на верхних этажах. Планировки на сайте (блок В): 2-комнатные 74 и 87,84 м², 3-комнатные 120,2 и 120,9 м²; в каждой общая комната, кухня-столовая, прачечная и отдельное помещение для кондиционера. Других планировок на сайте пока нет: про них скажет менеджер. Есть дизайн-проекты интерьеров; входит ли отделка в цену, уточняет менеджер. Цены: только по запросу у менеджера, не называй цифр. Адрес самого комплекса на сайте пока не указан. Адрес офиса продаж: Душанбе, ул. Рудаки, 66, каждый день 10:00–21:00, телефон ${PHONE}. Покупка из-за рубежа: порядок и условия оплаты объясняет менеджер, не обещай, что всё проходит удалённо. Рассрочка: не подтверждена, не обещай. 3D-обзор скоро появится. Компания больше 10 лет в строительстве, построены четыре комплекса: Shoh Palace (ул. Шириншох Шохтемур, 34), Shoh Palace Plaza (ул. Бухоро, 35), Shoh Palace Avenue (ул. Шириншох Шохтемур, 32), Grand Shoh Palace (ул. Бухоро, 45).`;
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
       tools:[{name:'search_flats',description:'Ищет свободные квартиры Шох Палас Сити. Все параметры необязательны.',inputSchema:{type:'object',properties:{rooms:{type:'number'},min_floor:{type:'number'},max_floor:{type:'number'},min_area:{type:'number'},max_area:{type:'number'},block:{type:'string'}}},
         execute:(p)=>{ found=searchFlats(p||{}); return found.map(x=>({id:x.id,rooms:x.rooms,area:x.area,block:x.block,floor:x.floor})); }}]});
    d.lastChild.textContent=r.text||d.lastChild.textContent; chat.push({role:'assistant',content:d.lastChild.textContent}); avMood(d,found.length?'joy':'calm');
    addCards(found);
  }catch(e){ d.remove(); fallback(text); }
  busy=false;
}
let aiNoted=false;
const aiNote = () => { if(!aiNoted&&PROTO){ addMsg('note','В прототипе работает упрощённый подбор. На сайте ответит ИИ.'); aiNoted=true; } };
const CANNED = [
  [/компани|застройщик|что (вы )?(уже )?построил|построенн|друг(ие|ой) (проект|комплекс)|какие проект|grand|plaza|avenue/i,`Шоҳ Палас строит в Душанбе больше десяти лет. Построены ${DONE.map(p=>p[1]).join(', ')}: их адреса в разделе «Проекты», можно приехать и посмотреть. Сейчас в продаже Шох Палас Сити.`],
  [/срок|когда (сда|постро|готов|заселе)|сдач/i,'Срок сдачи назовёт менеджер: на сайте его пока нет. Оставьте телефон или напишите в WhatsApp.'],
  [/пентхаус|студи|однуш|четыр[её]хкомн|4.?комн/i,'На сайте пока планировки на 2 и 3 комнаты. Пентхаусы и другие площади, от 40 до 300 м², покажет менеджер. Оставьте телефон или напишите в WhatsApp.'],
  [/(где|адрес|располож|наход|район).{0,30}(комплекс|сити|дом|стро)|(комплекс|сити|дом|стро).{0,30}(где|адрес|располож|наход|район)/i,`Точный адрес комплекса назовёт менеджер, на сайте его пока нет. Встретиться можно в офисе продаж: Душанбе, ул. Рудаки, 66, каждый день с 10:00 до 21:00. Телефон ${PHONE}.`],
  [/двор|парк(?!инг|ов)|площадк|поле|футбол|баскетбол|алле/i,'Во дворе парк на 1 гектар, футбольное и баскетбольное поле, детские площадки и аллеи. Блоки стоят по периметру.'],
  [/лифт/i,'В блоках скоростные лифты. Сколько лифтов в каждом блоке, уточнит менеджер.'],
  [/торгов|магазин|(^|\s)тц(\s|$)/i,'В комплексе свой торговый центр. Что в нём откроется, расскажет менеджер.'],
  [/охран|безопас/i,'Охрана и видеонаблюдение работают круглосуточно.'],
  [/потол/i,'В Шох Палас Сити потолки 3,6 м, в построенном Shoh Palace Plaza 3 м.'],
  [/паркинг|парковк|машин/i,'В комплексе подземный паркинг. Про места и цены расскажет менеджер.'],
  [/фитнес|спортзал|тренаж/i,'В комплексе есть фитнес-зал с тренажёрами.'],
  [/этажност|сколько этаж/i,'В блоках от 20 до 24 этажей.'],
  [/рассроч|ипотек|кредит/i,'Условия оплаты называет менеджер. Про рассрочку и ипотеку для Шох Палас Сити данных на сайте пока нет.'],
  [/цен|стоим|стоит|почём|price/i,'Цены называет менеджер: они зависят от блока, этажа и условий оплаты. Оставьте телефон или напишите в WhatsApp.'],
  [/адрес|где наход|офис|как добрат/i,`Офис продаж: Душанбе, ул. Рудаки, 66, каждый день с 10:00 до 21:00. Телефон ${PHONE}.`],
  [/3d|обзор|тур/i,'3D-обзор комплекса скоро появится. Пока можно выбрать блок на генплане.'],
  [/отделк|ремонт|интерьер|дизайн/i,'Для планировок блока В есть дизайн-проекты интерьеров, они показаны на странице квартиры. Входит ли отделка в цену, скажет менеджер.']
];
// «двушка не ниже 5 этажа» → {rooms:2,min_floor:5}
function parseWish(text){
  const p={}; const m=text.match(/(?:^|[^\d.,])(\d)\s*-?\s*(?:к(?![а-яё])|комн|x|х)/i)||text.match(/(одн|двух|двуш|две\s+комн|трех|трёх|треш|трёш|три\s+комн|четыр)/i);
  const map={одн:1,'две':2,'три':3,двух:2,двуш:2,трех:3,трёх:3,треш:3,трёш:3,четыр:4};
  if(m) p.rooms= isNaN(+m[1])? map[m[1].toLowerCase().split(/\s/)[0]] : +m[1];
  if(/пентх/i.test(text)) p.rooms=5;
  // сначала метры, чтобы «от 80 м²» не стало этажом
  const M='(\\d+(?:[.,]\\d+)?)\\s*(?:м²|м2|кв|квадрат|метр|м(?![а-яё]))', num=v=>+v.replace(',','.');
  let src=text.replace(new RegExp('от\\s*(\\d+(?:[.,]\\d+)?)\\s*(?:м²|м2)?\\s*до\\s*'+M,'i'),(_,a,b)=>{ p.min_area=num(a); p.max_area=num(b); return ' '; }).replace(new RegExp('(?:от|больше|не меньше)\\s*'+M,'i'),(_,n)=>{ p.min_area=num(n); return ' '; }).replace(new RegExp('(?:до|меньше|не больше)\\s*'+M,'i'),(_,n)=>{ p.max_area=num(n); return ' '; });
  src=src.replace(new RegExp(M,'i'),(_,n)=>{ if(!p.min_area&&!p.max_area){ p.min_area=num(n)-5; p.max_area=num(n)+5; } return ' '; });
  let rest=src.replace(/не выше\s*(\d+)/i,(_,n)=>{ p.max_floor=+n; return ''; });
  let fl=rest.match(/(?:не ниже|от)\s*(\d+)/i); if(fl) p.min_floor=+fl[1];
  fl=rest.match(/выше\s*(\d+)/i); if(fl) p.min_floor=+fl[1]+1;
  fl=rest.match(/на\s*(\d+)\s*(?:-?о?м\s*)?этаж/i); if(fl) p.min_floor=p.max_floor=+fl[1];
  const bl=text.match(/блок[еа]?\s*([А-ЕЖЗИК])(?![а-яё])/i); if(bl) p.block=bl[1].toUpperCase();
  return p;
}
function fallback(text){
  const p=parseWish(text);
  if(p.rooms && ![2,3].includes(p.rooms)){ addMsg('bot','Сейчас на сайте планировки блока В: 2 комнаты (74 и 87,84 м²) и 3 комнаты (120,2 и 120,9 м²). Про другие варианты и пентхаусы расскажет менеджер: оставьте телефон или напишите в WhatsApp.','sad'); aiNote(); return; }
  const asked = p.rooms||p.min_floor||p.max_floor||p.block||p.min_area||p.max_area;
  const list = asked? searchFlats(p) : [];
  const c=CANNED.find(c=>c[0].test(text));
  if(/москв|росси|за рубеж|из-за|abroad|living in/i.test(text)) addMsg('bot','Менеджер расскажет, как посмотреть и купить квартиру из другой страны. Оставьте телефон с кодом страны, и он свяжется в удобное вам время.');
  else if(asked && list.length){ addMsg('bot','Вот свободные варианты. Цену назовёт менеджер:','joy'); addCards(list); }
  else if(asked) addMsg('bot','На сайте таких свободных квартир нет. Попробуйте другую площадь или этаж, либо оставьте телефон: менеджер подберёт варианты.','sad');
  else if(c) addMsg('bot',c[1]);
  else addMsg('bot','Подскажите, сколько комнат нужно и на каком этаже. Могу также рассказать о дворе, лифтах, торговом центре и офисе продаж.');
  aiNote();
}

/* ---------- окно заявки ---------- */
function leadModal(){
  return `<div class="modal" data-modal role="dialog" aria-modal="true" aria-labelledby="lead-h"><div class="dlg" data-lead-box data-ctx="">
    <button class="x" data-modal-close aria-label="Закрыть">${icoX}</button>
    <div data-lead-form><h3 id="lead-h">Узнать цену</h3><p class="mut" data-lead-p></p>
      <div class="lead-c" data-lead-row><img alt="" data-lead-img hidden><span data-lead-ctx></span></div>
      ${leadForm({id:'md',btn:'Узнать цену'})}</div>
    ${leadOk()}
  </div></div>`;
}
let leadFrom=null;
function closeLead(){ const m=$('[data-modal]'); if(!m||!m.classList.contains('open')) return false; m.classList.remove('open'); document.body.classList.remove('modal-open'); if(leadFrom&&document.contains(leadFrom)) leadFrom.focus(); leadFrom=null; return true; }
function openLead(ctx,kind,lay){
  const m=$('[data-modal]'), k=LEAD[kind]||LEAD.price; if(!m.classList.contains('open')) leadFrom=document.activeElement;
  m.classList.add('open'); document.body.classList.add('modal-open');
  $('#lead-h').textContent=k.t; $('[data-lead-p]').textContent=k.p; m.querySelector('[data-lead-btn]').textContent=k.b;
  m.querySelector('[data-lead-form]').hidden=false; m.querySelector('[data-lead-ok]').hidden=true;
  $('[data-lead-ctx]').textContent=(ctx||CITY_CTX).replace(/(\d) этаж/g,'$1\u00a0этаж');
  const im=$('[data-lead-img]'); im.hidden=!lay; if(lay) im.src=`img/plan-${lay}-s.webp`;
  const box=m.querySelector('[data-lead-box]'); box.dataset.ctx=ctx||''; box.dataset.kind=k.t;
  m.querySelectorAll('input[name=fio],input[name=phone]').forEach(i=>leadErr(i,'')); const fe=m.querySelector('[data-lead-err]'); if(fe) fe.hidden=true;
  setTimeout(()=>m.querySelector('[name=fio]').focus(),30);
}

/* ---------- роутер ---------- */
let uiLang=null, skipRoute=false, shown='';
// смена страницы: тёмная штора уходит вверх с уже готовой страницы
function curtain(){ const c=$('[data-curtain]'); if(!c||heroCalm()) return; c.classList.remove('go'); void c.offsetWidth; c.classList.add('go'); }
const CITY_ANCHORS=['site','genplan','tour','plans','interiors','yard','inside','city-buy'];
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
  if(s && (h==='flats'||h.startsWith('block-'))) Object.assign(F,s.F);
  return s;
}
// внутри страницы комплекса не перерисовываем, а едем к разделу
function cityMove(h,back){
  document.body.classList.remove('menu-open','sx-open'); const d=$('[data-drawer]'); if(d) d.classList.remove('open'); const s=$('[data-sx]'); if(s) s.classList.remove('open'); const b=$('[data-burger]'); if(b) b.setAttribute('aria-expanded','false');
  const how=heroCalm()?'instant':'smooth';
  if(back) scrollTo({top:back.y,behavior:how}); else if(h==='city') scrollTo({top:0,behavior:how}); else { const el=document.getElementById(h); if(el) el.scrollIntoView({behavior:how,block:'start'}); }
  shown=h; topState();
}
// ошибка отрисовки не оставляет посетителя с пустым экраном: если страница не успела появиться, показываем, как связаться
let routeDrawn=false;
function route(){
  routeDrawn=false;
  try{ routeIn(); }
  catch(e){ try{ console.error(e); }catch(_){} if(!routeDrawn) routeFail(); }
}
function routeFail(){
  const app=$('#app'); if(!app) return;
  document.documentElement.classList.remove('nt'); document.body.classList.remove('menu-open','modal-open','sx-open','zoom-open');
  uiLang=null; route.page='';
  app.innerHTML=`<div class="wrap pg fail" data-fail><h1 class="h-m">Страница не открылась</h1><p class="mut">Обновите страницу. Если не поможет, позвоните или напишите нам: отвечаем каждый день с&nbsp;10:00 до&nbsp;21:00.</p><div class="cta"><a class="btn btn-ink" href="tel:+${PHONE_RAW}">${PHONE}</a><a class="link" href="${WA}" target="_blank" rel="noopener">WhatsApp${icoA}</a><a class="link" href="./">Обновить страницу${icoA}</a></div></div>`;
}
function routeIn(){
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
  else if(h.startsWith('block-')){ const i=BID.indexOf(h.slice(6)); F.view='chess'; F.chessB=i<0?0:i; html=vFlats(); }
  else if(h.startsWith('flat-')) html=vFlat(h.slice(5));
  else if(h==='about') html=vAbout();
  else if(h==='projects') html=vProjects();
  else if(h==='contacts') html=vContacts();
  else if(h==='notes'&&PROTO) html=vNotes();
  else { html=vHome(); r='home'; }
  let page=$('#page');
  if(!page || uiLang!==lang){ app.innerHTML=`<div id="page"></div>`+aiPanel()+leadModal()+searchPanel()+`<div class="curtain" data-curtain aria-hidden="true"></div><div class="zoom" data-zoom role="dialog" aria-modal="true" aria-label="План квартиры"><button class="x" data-zoom-close aria-label="Закрыть">${icoX}</button><div class="zoom-in"><img alt=""></div><div class="z-bar" data-z-bar hidden><button class="sq" data-z-go="-1" aria-label="Предыдущее фото">${icoB}</button><p data-z-cap aria-live="polite"></p><button class="sq" data-z-go="1" aria-label="Следующее фото">${icoA}</button></div></div>`; page=$('#page'); uiLang=lang; chat=[]; aiNoted=false; }
  const fx=h.startsWith('flat-')&&byId(h.slice(5));
  document.title = (fx ? `${roomsTxt(fx.rooms)}, ${area(fx.area)}, блок ${fx.block}, Шох Палас Сити` : {city:'Шох Палас Сити',flats:'Выбор квартиры, Шох Палас Сити',fav:'Избранное, Шох Палас Сити',about:'О компании Шоҳ Палас',projects:'Проекты Шоҳ Палас',contacts:'Контакты Шоҳ Палас',notes:'Заметки для разработки'}[r] || (h.startsWith('block-')?`Блок ${BLOCKS[F.chessB]}, шахматка, Шох Палас Сити`:'Шоҳ Палас, строительная компания в Душанбе'));
  heroStop(); { const ts=$('.toast'); if(ts) ts.classList.remove('on'); }
  document.documentElement.classList.toggle('nt',/^(flats|block-|flat-|fav)/.test(r));
  page.innerHTML = (PROTO?`<div class="proto-bar"><span>Прототип<span class="hide-m"> для согласования</span> · квартиры<span class="hide-m"> и статусы</span> для примера</span><a href="#notes">Что настоящее</a></div>`:'') + header(r) + `<main>${html}</main>` + footer() + mbar(r, r==='fav'&&favLive().length?favCtx():''); routeDrawn=true;
  zoomOff(); document.body.classList.remove('menu-open','modal-open','sx-open'); const so=$('[data-sx]'); if(so) so.classList.remove('open'); const mo=$('[data-modal]'); if(mo) mo.classList.remove('open'); leadFrom=null;
  document.documentElement.lang = 'ru'; // тексты страниц пока на русском, переведены только меню и кнопки
  if(r==='city'){ const tv=$('[data-type-view]'); if(tv) tv.innerHTML=typeView('88a'); }
  if($('[data-results]')) renderResults();
  qpUpdate(); builtInit(); clipInit();
  if(shown && shown!==h && !CITY_ANCHORS.includes(h)) curtain(); shown=h;
  heroInit(); motionInit();
  route.page=r; document.documentElement.classList.toggle('sm',r==='city'&&!heroCalm());
  if(back&&back.y){ window.scrollTo({top:back.y,left:0,behavior:'instant'}); } else if(CITY_ANCHORS.includes(h)){ const el=document.getElementById(h); el&&el.scrollIntoView({behavior:'instant',block:'start'}); } else window.scrollTo({top:0,left:0,behavior:'instant'});
  extLinks(document);
  toneTick(); topState(); accentTick(); if(!heroCalm()&&r!=='notes'){ const tp=$('.top'); if(!route.once){ route.once=1; tp.classList.add('first'); setTimeout(()=>tp.classList.remove('first'),2200); } }
}
/* ---------- шапка поверх первого экрана и видео ---------- */
// кнопка ассистента не закрывает текст, поля и кнопки: пока они под ней, она скрыта
const fabDodge = () => {
  const fab=$('.ai-fab'); if(!fab||innerWidth<=820) return;
  const a=fab.getBoundingClientRect(); if(!a.width) return;
  const pts=[]; for(let i=0;i<5;i++) for(let k=0;k<5;k++) pts.push([-.1+i*.3,-.1+k*.3]);
  const hit=pts.some(p=>document.elementsFromPoint(a.left+a.width*p[0],a.top+a.height*p[1]).some(e=>!fab.contains(e)&&e.closest('#page')&&e.matches('.btn,.link,button,input,select,label,p,li,h1,h2,h3,h4,dt,dd,td,.fl *,.fr *,.pt *,.ft-c a,.legal *,.find *,figcaption')));
  fab.classList.toggle('away', hit && !fab.matches(':focus-visible'));
};
// акцент: одна золотая кнопка на экране. Пока в кадре есть золотая кнопка страницы, кнопка шапки и нижней панели контурная
const accentTick = () => {
  const low = innerHeight-(innerWidth<=820?68:0);
  const busy=[...document.querySelectorAll('main .btn-gold')].some(b=>{ const r=b.getBoundingClientRect(); return r.width>0 && r.bottom>72+r.height*.2 && r.top<low-r.height*.2; });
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
  heroWant = !heroCalm() && !(navigator.connection&&navigator.connection.saveData); heroSeen = true; // при экономии трафика видео само не запускается
  v.muted=true; v.defaultMuted=true;
  ['play','pause'].forEach(ev=>v.addEventListener(ev,heroSync));
  v.addEventListener('playing',()=>v.classList.add('on'));
  v.addEventListener('error',heroFail);
  heroSync();
  // файл видео запрашиваем после первой отрисовки страницы, чтобы он не мешал тексту и заставке
  const start=()=>{ if(!document.contains(v)) return; v.src = matchMedia(HERO_TALL).matches ? 'media/hero-m.mp4' : 'media/hero.mp4'; heroTick(); heroSync(); };
  requestAnimationFrame(()=>setTimeout(start,0));
  if('IntersectionObserver' in window){
    heroIO=new IntersectionObserver(es=>es.forEach(en=>{ heroSeen=en.isIntersecting; heroTick(); }),{threshold:.2});
    heroIO.observe(v);
  }
}
document.addEventListener('visibilitychange', heroTick);
function qpUpdate(){
  const n=$('[data-qp-go]'); if(!n) return;
  const c=FLATS.filter(x=>x.st==='free'&&qFits(x)).length;
  n.textContent= qAsk() ? 'Спросить менеджера' : c ? `Показать ${flatsW(c)}` : 'Смотреть все квартиры';
  FIND.forEach(f=>{ const d=$(`[data-dd="${f[0]}"]`); if(!d) return; const o=f[2].find(o=>o[0]===Q[f[0]])||f[2][0]; d.querySelector('[data-dd-v]').textContent=o[1]; d.classList.toggle('set',!!o[0]); d.querySelectorAll('[role=option]').forEach(li=>li.setAttribute('aria-selected',li.dataset.v===o[0])); });
}
function qpSet(k,v){
  Q[k]=v;
  // комнаты и площадь связаны: у трёхкомнатных своя площадь
  if(k==='area'&&v) Q.rooms = {'120':'3','74':'2','87.84':'2'}[v]||(['2','3'].includes(Q.rooms)?'':Q.rooms);
  if(k==='rooms'&&v&&Q.area&&({'2':['74','87.84'],'3':['120']}[v]||['lt','gt']).indexOf(Q.area)<0) Q.area='';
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
const SX_PAGES=[['#city','Шох Палас Сити','шох палас сити комплекс жк'],['#site','Стройка','стройка строительство площадка съёмка видео котлован'],['#genplan','Генплан и блоки','генплан блок корпус карта план комплекса'],['#plans','Планировки','планировк площад комнат'],['#yard','Двор и парк','двор парк площадк футбол баскетбол дет аллея'],['#inside','Холлы, лифты, паркинг, фитнес','холл лифт паркинг парковк фитнес зал охран торгов'],['#interiors','Комнаты','комнат интерьер отделк ремонт дизайн спальн кухн детск санузел'],['#city-buy','Как купить','купить покупк ипотек рассроч оплат договор бронь'],['#projects','Проекты','проект построен готов grand plaza avenue palace'],['#about','О компании','компани застройщик строител опыт кто'],['#contacts','Офис продаж','контакт адрес офис телефон часы где'],['#fav','Избранное','избранн сердечк лайк сохранен отложен']];
function sxRender(){
  const box=$('[data-sx-r]'), v=$('[data-sx] input').value.trim(); let h='';
  if(!v) h=`<div class="sx-g"><h3>Часто ищут</h3>${['2 комнаты','3 комнаты','Выше 10 этажа','Блок В'].map(s=>`<button class="sx-i" data-sx-q="${s}">${s}</button>`).join('')}</div><div class="sx-g"><h3>Разделы</h3>${['#about','#projects','#city','#plans','#city-buy','#contacts'].map(h=>SX_PAGES.find(p=>p[0]===h)).map(p=>`<a class="sx-i" href="${p[0]}">${p[1]}</a>`).join('')}</div>`;
  else {
    const p=parseWish(v), low=v.toLowerCase(), bare=/^(\d{2,3})(?:[.,]\d+)?\s*(?:м²?|м2|кв\.?\s*м\.?|метр[а-я]*)?$/i.exec(v); if(bare&&!Object.keys(p).length&&+bare[1]>=30){ p.min_area=+bare[1]-1.5; p.max_area=+bare[1]+1.5; } const asked=Object.keys(p).length;
    const all=asked?FLATS.filter(x=>x.st==='free'&&(!p.rooms||x.rooms===p.rooms)&&(!p.min_floor||x.floor>=p.min_floor)&&(!p.max_floor||x.floor<=p.max_floor)&&(!p.min_area||x.area>=p.min_area)&&(!p.max_area||x.area<=p.max_area)&&(!p.block||x.block===p.block)):[];
    const pages=SX_PAGES.filter(s=>low.length>2&&(s[1].toLowerCase().includes(low)||s[2].split(' ').some(w=>low.split(/\s+/).some(q=>q.length>2&&(w.startsWith(q.slice(0,6))||(q.startsWith(w)&&q.length-w.length<3))))));
    if(asked) h+=`<div class="sx-g"><h3>Квартиры</h3>${all.length?`<button class="sx-i" data-sx-flats='${JSON.stringify(p)}'>Показать ${flatsW(all.length)}</button>${uniqF(all).slice(0,3).map(x=>`<a class="sx-i sx-f1" href="#flat-${x.id}">${roomsShort(x.rooms)}, ${area(x.area)}<i>Блок ${x.block}, ${x.floor} этаж</i></a>`).join('')}`:`<p>На сайте таких пока нет. Менеджер проверит и подберёт.</p><button class="sx-i" ${leadAt('manager','Подбор: '+v)}>${t('req')}</button>`}</div>`;
    if(!asked&&/пентхаус|студи|однуш|1.?комн/i.test(v)) h+=`<div class="sx-g"><h3>Квартиры</h3><p>На сайте таких пока нет. Менеджер проверит и подберёт.</p><button class="sx-i" ${leadAt('manager','Подбор: '+v)}>${t('req')}</button></div>`;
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
  if(el=q('[data-cplay]')){ clipPlay(el.closest('[data-clip]')); return; }
  if(el=q('[data-csnd]')){ clipSound(el.closest('[data-clip]')); return; }
  if(el=q('[data-clip]')){ clipPlay(el); return; }
  if(el=q('[data-z-go]')){ zoomGo(+el.dataset.zGo); return; }
  if(el=q('[data-house]')){ houseShow(+el.dataset.house,+el.dataset.from||0); zoomOn(el); return; }
  if(el=q('[data-room]')){ const [k,i]=el.dataset.room.split(':'); roomShow(k,+i); zoomOn(el); return; }
  if(el=q('[data-zoom-src]')){ const z=$('[data-zoom]'); zoomPlan(); const im=z.querySelector('img'); im.src=el.dataset.zoomSrc; im.alt=el.querySelector('img').alt; zoomOn(el); return; }
  if(!zoomSet&&q('[data-zoom] img')){ $('[data-zoom]').classList.toggle('fit'); return; }
  if(q('[data-zoom-close]')||e.target.matches('[data-zoom],.zoom-in')){ zoomClose(); return; }
  if(q('[data-ai-card]')){ if(innerWidth<=820) aiClose(); return; }
  if(el=q('[data-fav]')){ e.preventDefault(); const id=el.dataset.fav, x=byId(id), add=!favs.includes(id), page=$('[data-favbody]'), at=page?[...page.querySelectorAll('.fl .fav')].indexOf(el):-1, was=favs.indexOf(id), back=el.dataset.favAt;
    if(add){ if(back!=null) favs.splice(Math.min(+back,favs.length),0,id); else favs=[...favs,id]; } else favs=favs.filter(i=>i!==id);
    saveFav();
    document.querySelectorAll(`[data-fav="${id}"]`).forEach(b=>{ if(b.closest('.toast')||b.classList.contains('fav-x')) return; b.setAttribute('aria-pressed',add); if(b.title) b.title=add?'Убрать из избранного':'В избранное'; const s=b.querySelector('span'); if(s) s.textContent=add?'В избранном':'В избранное'; });
    favTick(true);
    const nm=x?`Квартира №${x.num}`:'Квартира';
    if(page){ favRender(add?-1:at); if(add){ const a=page.querySelector(`.fl-a[href="#flat-${id}"]`); if(a) a.focus({preventScroll:true}); } toast(add?`${nm} снова в избранном`:`${nm} убрана из избранного`, add?null:{t:'Вернуть',fav:id,at:was}); }
    else toast(add?`${nm} в избранном`:`${nm} убрана из избранного`, add?{t:'Открыть избранное',href:'#fav'}:null);
    return; }
  if(el=q('[data-dd] [role=option]')){ const d=el.closest('.dd'); qpSet(d.dataset.dd,el.dataset.v); ddClose(true); return; }
  if(el=q('.dd-b')){ const d=el.closest('.dd'); d.classList.contains('open')?ddClose(true):ddOpen(d); return; }
  if(el=q('[data-lng-open]')){ const l=el.closest('.lng'), o=!l.classList.contains('open'); l.classList.toggle('open',o); el.setAttribute('aria-expanded',o); return; }
  if(q('[data-sx-open]')){ sxOpen(); return; }
  if(q('[data-sx-close]')||e.target.matches('[data-sx]')){ sxClose(); return; }
  if(el=q('[data-sx-q]')){ const i=$('[data-sx] input'); i.value=el.dataset.sxQ; sxRender(); i.focus(); return; }
  if(el=q('[data-sx-flats]')){ const p=JSON.parse(el.dataset.sxFlats); flatsFrom({rooms:p.rooms,amin:p.min_area,amax:p.max_area,fmin:p.min_floor,fmax:p.max_floor,block:p.block?BLOCKS.indexOf(p.block):''}); sxClose(); if(location.hash==='#flats') route(); else location.hash='#flats'; return; }
  if(el=q('[data-qp-go]')){ if(qAsk()){ e.preventDefault(); openLead(qWish(),'ask'); return; } const none=!FLATS.some(x=>x.st==='free'&&qFits(x)); if(none) Object.keys(Q).forEach(k=>Q[k]=''); const a=Q.area?qArea[Q.area]:['',''], f=Q.floor?Q.floor.split('-'):['','']; flatsFrom({rooms:Q.rooms, amin:a[0], amax:a[1], fmin:f[0], fmax:f[1], block:Q.block}); return; }
  if(q('[data-all-flats]')){ flatsFrom(); return; }
  if(el=q('[data-goto-rooms]')){ const a=el.dataset.gotoArea||''; flatsFrom({rooms:el.dataset.gotoRooms, amin:a, amax:a}); if(location.hash==='#flats'){ e.preventDefault(); route(); } return; }
  if(el=q('[data-block]')){ location.hash='#block-'+BID[+el.dataset.block]; return; }
  if(el=q('[data-types] .chip')){ document.querySelectorAll('[data-types] .chip').forEach(c=>c.setAttribute('aria-pressed',c===el)); $('[data-type-view]').innerHTML=typeView(el.dataset.t); return; }
  if(el=q('[data-f]')){ fPick(el.dataset.f); return; }
  if(el=q('[data-lay]')){ const far=!el.classList.contains('pt'); F.a=+el.dataset.lay; F.more=FN; renderResults(); if(far){ const t=$('.pt[aria-pressed=true]'); if(t){ t.focus({preventScroll:true}); $('.lt').scrollIntoView(); } } return; }
  if(q('[data-gp]')){ F.gp=!F.gp; renderResults(); return; }
  if(el=q('[data-view]')){ const v=el.dataset.view; if(v===F.view) return; const f0=navCopy(); F.view=v; if(v==='chess'){ chessTo(F.block==='all'?F.chessB:+F.block,f0); return; } if(F.block!=='all') F.block=String(F.chessB); if(location.hash!=='#flats'){ navF=f0; skipRoute=true; location.hash='#flats'; } renderResults(); return; }
  if(q('[data-reset]')){ fClear(); renderResults(); const fb=$('.fb[data-f="block:all"]'); if(fb) fb.focus({preventScroll:true}); return; }
  if(q('[data-more]')){ const n=F.more; F.more+=FSTEP; renderResults(); const a=document.querySelectorAll('.fr a')[n]; if(a) a.focus({preventScroll:true}); return; }
  if(el=q('[data-go]')){ if(!el.disabled) location.hash='#flat-'+el.dataset.go; return; }
  if(el=q('[data-ptabs] button')){ const x=byId(location.hash.slice(6)); document.querySelectorAll('[data-ptabs] button').forEach(c=>c.setAttribute('aria-pressed',c===el)); $('[data-pview]').innerHTML=pview(x,el.dataset.pv); return; }

  if(el=q('[data-share]')){ const u=location.href; // на телефоне системное «Поделиться», иначе копирование; без доступа к буферу адрес в сообщении
    if(navigator.share&&matchMedia('(pointer:coarse)').matches) navigator.share({title:document.title,url:u}).catch(er=>{ if(!er||er.name!=='AbortError') toast(u); });
    else if(navigator.clipboard&&navigator.clipboard.writeText) navigator.clipboard.writeText(u).then(()=>toast('Ссылка скопирована'),()=>toast(u));
    else toast(u);
    return; }
  if(el=q('[data-ai-open]')){ aiOpen(el.dataset.aiCtx? 'Расскажите про '+el.dataset.aiCtx : ''); return; }
  if(el=q('[data-ai-close]')){ aiClose(); return; }
  if(q('[data-mic]')){ micOn?micStop():micStart(); return; }
  if(el=q('[data-aq]')){ micDrop(); aiSend(el.dataset.aq); return; }
  if(el=q('[data-ask]')){ sxClose(); aiOpen(el.dataset.ask); return; }
  if(el=q('[data-lead]')){ sxClose(); openLead(el.dataset.lead, el.dataset.leadKind, el.dataset.leadLay); return; }
  if(el=q('[data-modal-close]')||(e.target.matches('[data-modal]')&&e.target)){ closeLead(); return; }
  if(el=q('[data-scroll]')){ e.preventDefault(); document.getElementById(el.dataset.scroll).scrollIntoView(); return; }
  if(q('[data-sx] a')) sxClose();
  const same=q('a[href^="#"]');
  if(q('[data-drawer] a')) closeDrawer();
  if(same && same.getAttribute('href')===(location.hash||'#home')){ e.preventDefault(); const h=same.hash.slice(1); if(CITY_ANCHORS.includes(h)) document.getElementById(h).scrollIntoView(); else scrollTo({top:0}); }
});
document.addEventListener('input', e=>{
  if(e.target.closest('[data-sx]')){ sxRender(); return; }
  const bad=e.target.closest('.fld.bad');
  if(bad && (e.target.name==='phone' ? !phoneErr(e.target.value) : e.target.value.trim())) leadErr(e.target,'');
});
document.addEventListener('keydown', e=>{
  const tab=e.target.closest&&e.target.closest('[role=tab]');
  if(tab&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){ const v=[...tab.parentNode.children], n=v[(v.indexOf(tab)+(e.key==='ArrowRight'?1:v.length-1))%v.length]; e.preventDefault(); n.focus(); n.click(); return; }
  const opt=e.target.closest&&e.target.closest('[role=option]');
  if(opt){ const all=[...opt.parentNode.children], i=all.indexOf(opt), k={ArrowDown:i+1,ArrowUp:i-1,Home:0,End:all.length-1}[e.key];
    if(k!==undefined){ e.preventDefault(); (all[k]||opt).focus({preventScroll:false}); return; } if(e.key==='Enter'||e.key===' '){ e.preventDefault(); opt.click(); return; } if(e.key==='Tab') ddClose(); }
  if(e.target.matches&&e.target.matches('.dd-b')&&(e.key==='ArrowDown'||e.key==='ArrowUp')){ e.preventDefault(); ddOpen(e.target.closest('.dd')); return; }
  if(e.key==='Escape'){ if(ddClose(true)||lngClose(true)||sxClose()) return; if(zoomClose()) return; if(closeLead()) return; if(closeDrawer()) return; aiClose(); }
  if(zoomSet&&$('[data-zoom].open')&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){ zoomGo(e.key==='ArrowLeft'?-1:1); return; }
  if(e.key==='Tab'){ const m=$('[data-zoom].open')||$('[data-modal].open')||$('[data-sx].open'); if(m){ const f=[...m.querySelectorAll('button,a[href],input')].filter(x=>!x.closest('[hidden]')); if(f.length){ const a=document.activeElement, first=f[0], last=f[f.length-1];
    if(!m.contains(a)){ e.preventDefault(); first.focus(); } else if(e.shiftKey && a===first){ e.preventDefault(); last.focus(); } else if(!e.shiftKey && a===last){ e.preventDefault(); first.focus(); } } } }
});
document.addEventListener('input', e=>{ if(micLive&&e.target===micIn()) micBase=e.target.value; });
document.addEventListener('submit', e=>{
  e.preventDefault();
  const f=e.target;
  if(f.matches('[data-ai-form]')){ micStop().then(()=>{ micLive=false; micNote(''); const v=f.m.value; f.m.value=''; aiSend(v); }); return; }
  if(f.matches('[data-sx-form]')){ const first=$('[data-sx-r] .sx-i'); if(first&&f.s.value.trim()) first.click(); return; }
  if(f.matches('[data-ask-form]')){ const v=f.q.value; f.q.value=''; aiOpen(v); }
  if(f.matches('[data-lead-submit]')) leadSubmit(f);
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
function motionTick(){
  moRaf=0; const H=innerHeight;
  moP.forEach(e=>{
    const r=e.getBoundingClientRect(), k=e.dataset.p; if(r.bottom<-H || r.top>2*H) return;
    else if(k==='rise') e.style.setProperty('--p', clamp01((H-r.top)/(H*.9)).toFixed(4));
    else if(k==='par') e.style.setProperty('--p', Math.max(-1,Math.min(1,(r.top+r.height/2-H/2)/((H+r.height)/2))).toFixed(4));
    else if(k==='cover'){ const nx=e.nextElementSibling; if(nx) e.style.setProperty('--p', clamp01(1-nx.getBoundingClientRect().top/H).toFixed(4)); }
    else if(k==='mos'){ const s=e.firstElementChild, len=e.dataset.len?+e.dataset.len:(parseFloat(getComputedStyle(e).getPropertyValue('--run'))||1)*H; s.style.setProperty('--p', clamp01((-r.top)/len).toFixed(4)); }
  });
}
const moKick = () => { if(!moRaf && moP.length) moRaf=requestAnimationFrame(motionTick); };
addEventListener('scroll', moKick, {passive:true});
addEventListener('resize', moKick);

// фото построенных комплексов готовы до наведения
let builtIO=null; // прошлый наблюдатель отключается при смене страницы, чтобы не держать старые узлы
function builtInit(){ if(builtIO){ builtIO.disconnect(); builtIO=null; } const v=$('.bl-v'); if(!v||!('IntersectionObserver' in window)) return; const o=builtIO=new IntersectionObserver(es=>{ if(es.some(e=>e.isIntersecting)){ v.querySelectorAll('img').forEach(i=>i.loading='eager'); o.disconnect(); builtIO=null; } },{rootMargin:'900px 0px'}); o.observe(v); }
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
try{ const hot=window.claude&&window.claude.hot; if(hot){ hot.snapshot&&hot.snapshot(()=>({F:{...F},Q:{...Q}})); hot.ready&&hot.ready(d=>{ if(d&&d.F){ Object.assign(F,d.F); if(d.Q) Object.assign(Q,d.Q); route(); } }); } }catch(_){}
}
