'use strict';
const $=id=>document.getElementById(id);
const paths={
undo:'M9 5 3 11l6 6M3 11h11q7 0 7 8',redo:'m15 5 6 6-6 6m6-6H10q-7 0-7 8',
gear:'M4 8h16M4 16h16M9 5v6m6 2v6',
help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2l-2 2v1m0 3h.1',
right:'M4 12h16m-7-7 7 7-7 7',up:'M12 20V4m-7 7 7-7 7 7',
lock:'M6 10h12v10H6zM8 10V7a4 4 0 0 1 8 0v3m-4 4v2',
mic:'M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5 10a7 7 0 0 0 14 0m-7 7v4m-3 0h6',
spark:'M10 3q0 9 9 9-9 0-9 9 0-9-9-9 9 0 9-9zm9-2v6m-3-3h6m-2 13v4m-2-2h4',
todo:'M20 11v8q0 2-2 2H5q-2 0-2-2V6q0-2 2-2h10M8 11l4 4L22 4',
timer:'M20 14a8 8 0 1 1-16 0 8 8 0 1 1 16 0M9 2h6m-3 8v4l3 1m3-7 2-2',
weather:'M8 20a5 5 0 1 1 2-10 6 6 0 0 1 11 5q0 5-6 5zM4 10a5 5 0 0 1 10-2',
note:'M4 3h16v12l-6 6H4zM14 21v-6h6M8 8h8m-8 4h4',
clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
countdown:'M3 6h18v15H3zM7 3v6m10-6v6M3 11h18m-13 5h3',
water:'M12 2Q4 11 4 14a8 8 0 1 0 16 0q0-3-8-12ZM8 14q0 3 3 4',
chart:'M4 20V9m7 11V4m7 16v-7',
edit:'m4 16 13-13 4 4-13 13-5 1zM14 6l4 4',
trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15m-8 4v7m4-7v7',
x:'m6 6 12 12M6 18 18 6',resize:'M6 18 18 6m-5 13 6-6',plus:'M12 4v16M4 12h16',minus:'M4 12h16',
reset:'M4 11a8 8 0 1 1 2 7M4 5v6h6'
};
function icon(k){return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>'}
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
function node(tag,cls='',text){
  const el=document.createElement(tag);el.className=cls;
  if(text!==undefined)el.textContent=text;
  return el;
}
function btn(text,action,cls='',symbol){
  const b=node('button',cls,text);b.type='button';b.onclick=action;
  if(symbol){b.title=text;b.innerHTML=icon(symbol)}
  return b;
}
const board=$('board'),modal=$('modal'),panel=$('panel'),request=$('request');
const pad=n=>String(n).padStart(2,'0'), copy=structuredClone;
let user,uid,cards=[],past=[],future=[],editing=null,apiKey='',toastTimer,drag,epoch=0;
const get=id=>cards.find(c=>c.id===id);
function tell(text){
  clearTimeout(toastTimer);$('toast').textContent=text;$('toast').hidden=false;
  toastTimer=setTimeout(()=>$('toast').hidden=true,3600);
}
function popup(title){
  $('toast').hidden=true;panel.replaceChildren(node('h2','',title));
  if(!modal.open)modal.showModal();
}
function actions(...buttons){const div=node('div','tools');div.append(...buttons);panel.append(div)}
$('close').onclick=()=>modal.close();
function warn(msg){let w=$('warning');if(!w){w=node('p');w.id='warning';panel.append(w)}w.textContent=msg}
function recover(raw){
  const arr=JSON.parse(raw||'[]');
  if(!Array.isArray(arr)||arr.some(c=>!c||typeof c.id!=='string'||!['x','y','w','h'].every(k=>Number.isInteger(c[k])&&c[k]>=0&&c[k]<200000)||c.w<1||c.h<1||c.x+c.w>12||!Engine.validate(c.data)))throw Error();
  return arr;
}
function login(name,id){
  const saved=recover(localStorage.getItem('ilmek:board:'+id));
  sessionStorage.setItem('ilmek:session',JSON.stringify([name,id]));
  user=name;uid=id;cards=saved;epoch++;
  $('gate').reset();$('login').hidden=true;$('studio').hidden=$('tools').hidden=false;
  $('profile').textContent=name.slice(0,2).toLocaleUpperCase('tr');$('crumb').textContent='Tuvalim';
  render();
}
$('gate').onsubmit=async e=>{
  e.preventDefault();
  const name=$('name').value.trim(),pin=$('pin').value;
  if(!name)return;
  $('enter').disabled=true;
  try{
    const enc=new TextEncoder(), key='ilmek:user:'+name.toLocaleLowerCase('tr');
    const salt=localStorage.getItem(key)||crypto.randomUUID();
    const secret=await crypto.subtle.importKey('raw',enc.encode(pin),'PBKDF2',false,['deriveBits']);
    const bytes=await crypto.subtle.deriveBits({name:'PBKDF2',salt:enc.encode(salt),iterations:210000,hash:'SHA-256'},secret,256);
    const id=btoa(String.fromCharCode(...new Uint8Array(bytes)));
    const saved=localStorage.getItem(key+':check');
    if(saved&&saved!==id){tell('PIN yanlış. Bu kullanıcı için belirlediğin PIN’i gir.');return}
    localStorage.setItem(key,salt);localStorage.setItem(key+':check',id);login(name,id);
  }catch{tell('Giriş yapılamadı. Tarayıcı depolama iznini ve HTTPS bağlantını kontrol et.')}
  finally{$('enter').disabled=false}
};
$('profile').onclick=()=>{
  popup(user);panel.append(node('p','',cards.length+' sabit kutu · Bu tarayıcıda kayıtlı'));
  actions(btn('Oturumu kapat',()=>{sessionStorage.removeItem('ilmek:session');location.reload()},'primary'));
};
function save(next,kind='push',refresh=true){
  try{
    for(const c of next)Engine.validate(c.data);
    localStorage.setItem('ilmek:board:'+uid,JSON.stringify(next));
  }catch{tell('Kaydedilemedi. Depolama alanını ve kutu içeriğini kontrol et.');return false}
  if(kind==='undo'){future.push(cards);past.pop()}
  else{past.push(cards);if(past.length>40)past.shift();if(kind==='redo')future.pop();else future=[]}
  cards=next;$('undo').disabled=!past.length;$('redo').disabled=!future.length;
  if(refresh)render();
  return true;
}
function modify(id,f,refresh=true){
  const next=copy(cards),c=next.find(x=>x.id===id);
  if(c){f(c.data,c);return save(next,'push',refresh)}
}
$('undo').onclick=()=>past.length&&save(past.at(-1),'undo');
$('redo').onclick=()=>future.length&&save(future.at(-1),'redo');
function edit(id){
  editing=id;
  $('editing').hidden=!id;
  $('editing').firstElementChild.textContent=id?'Düzenleniyor · '+get(id).data.title:'';
  request.value='';request.placeholder=id?'Neyi değiştirelim?':'Tuvaline ne ekleyelim?';
  request.focus({preventScroll:true});
}
$('editing').lastElementChild.onclick=()=>edit(null);
function remove(id){
  popup('Kutuyu silelim mi?');panel.append(node('p','',get(id).data.title+' tuvalinden kaldırılacak.'));
  actions(btn('Vazgeç',()=>modal.close(),'secondary'),btn('Sil',()=>{if(save(cards.filter(c=>c.id!==id)))modal.close()},'primary danger'));
}
// Logical coordinates stay constant across viewport sizes. A compact view stacks cards.
const overlap=(a,b)=>a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.h&&b.y<a.y+a.h;
function place(data){
  const c={data,id:crypto.randomUUID(),x:0,y:0,w:4,h:10};
  for(let y=0;;y++)for(let x=0;x<=8;x+=4){
    Object.assign(c,{x,y});if(cards.every(a=>!overlap(c,a)))return c;
  }
}
const unit=()=> (board.clientWidth+20)/12;
function pos(el,c){
  Object.assign(el.style,{left:c.x*unit()+'px',top:c.y*26+'px',width:c.w*unit()-20+'px',height:c.h*26-20+'px'});
}
function layout(){
  let bottom=0;
  const compact=board.clientWidth<880;
  for(const c of [...cards].sort((a,b)=>a.y-b.y||a.x-b.x)){
    const el=document.getElementById(c.id);if(!el)continue;
    pos(el,compact?{...c,y:bottom,w:12,x:0}:c);
    bottom=compact?bottom+c.h:Math.max(bottom,c.y+c.h);
  }
  board.style.height=bottom*26+185+'px';
}
window.addEventListener('resize',layout);
function begin(e,c,el,resize){
  if(e.button!==0||(!resize&&e.target.closest('button')))return;
  e.preventDefault();el.setPointerCapture(e.pointerId);el.classList.add('held');
  drag={x:e.clientX,y:e.clientY,el,c,resize,temp:{...c},start:el.offsetTop};
}
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
window.addEventListener('pointermove',e=>{
  if(!drag)return;
  const {el,c,temp,resize,x,y,start}=drag,dx=Math.round((e.clientX-x)/unit()),dy=Math.round((e.clientY-y)/26);
  if(board.clientWidth<880){
    if(resize){temp.h=clamp(c.h+dy,8,24);el.style.height=temp.h*26-20+'px'}
    else el.style.top=start+dy*26+'px';
    return;
  }
  if(resize){temp.w=clamp(c.w+dx,3,12-c.x);temp.h=clamp(c.h+dy,8,24)}
  else {temp.x=clamp(c.x+dx,0,12-c.w);temp.y=clamp(c.y+dy,0,10000)}
  pos(el,temp);
});
window.addEventListener('pointercancel',()=>{drag=null;render()});
window.addEventListener('pointerup',()=>{
  if(!drag)return;
  const {temp,c,el,resize}=drag;drag=null;el.classList.remove('held');
  const next=copy(cards),current=next.find(a=>a.id===c.id);
  if(!current)return;
  if(board.clientWidth<880&&!resize){
    const ordered=next.sort((a,b)=>a.y-b.y||a.x-b.x);
    const dest=ordered.find(a=>a!==current&&Math.abs(document.getElementById(a.id).offsetTop-el.offsetTop)<a.h*13);
    if(!dest){layout();return}
    const fields=['x','y','w','h'];for(const k of fields)[current[k],dest[k]]=[dest[k],current[k]];
  }else{
    Object.assign(current,temp);
    const settled=[current];
    for(const a of next.filter(a=>a!==current).sort((a,b)=>a.y-b.y)){
      while(settled.some(b=>overlap(a,b)))a.y++;
      settled.push(a);
    }
  }
  if(JSON.stringify(next)!==JSON.stringify(cards))save(next);else layout();
});
function render(){
  if(editing&&!get(editing))edit(null);
  board.replaceChildren();$('empty').hidden=!!cards.length;board.hidden=!cards.length;
  $('undo').disabled=!past.length;$('redo').disabled=!future.length;
  for(const c of cards)board.append(card(c));
  layout();tick();
}
const cache=new Map();
async function getJSON(url,opts={}){
  const controller=new AbortController(),id=setTimeout(()=>controller.abort(),12000);
  try{
    const r=await fetch(url,{...opts,signal:controller.signal});
    if(!r.ok)throw Error();
    return await r.json();
  }catch{throw Error(controller.signal.aborted?'İstek zaman aşımına uğradı. Tekrar dene.':'Servise ulaşılamadı. Bağlantını veya API ayarını kontrol et.')}
  finally{clearTimeout(id)}
}
async function weather(city,el){
  el.textContent='Hava bilgisi alınıyor…';
  try{
    let report=cache.get(city);
    if(!report||Date.now()-report.time>600000){
      const geo=await getJSON('https://geocoding-api.open-meteo.com/v1/search?count=1&language=tr&name='+encodeURIComponent(city));
      const g=geo?.results?.[0];if(!g||![g.latitude,g.longitude].every(Number.isFinite))throw Error('Şehir bulunamadı. Şehir adını kontrol et.');
      const r=await getJSON('https://api.open-meteo.com/v1/forecast?latitude='+g.latitude+'&longitude='+g.longitude+'&current=temperature_2m,weather_code,wind_speed_10m');
      const v=r?.current;
      if(!v||![v.temperature_2m,v.weather_code,v.wind_speed_10m].every(Number.isFinite))throw Error('Hava verisi okunamadı.');
      report={...v,time:Date.now()};cache.set(city,report);
    }
    const code=report.weather_code;
    const description=code===0?'Açık':code<4?'Bulutlu':code<50?'Sisli':code<70?'Yağmurlu':code<80?'Karlı':code<90?'Sağanak':'Fırtınalı';
    const link=node('a','muted','Open-Meteo ↗');link.href='https://open-meteo.com/';link.target='_blank';link.rel='noopener';
    el.replaceChildren(node('div','num time',Math.round(report.temperature_2m)+'°C'),node('div','',description+' · Rüzgâr '+report.wind_speed_10m+' km/sa'),link);
  }catch(err){el.replaceChildren(node('span','',err.message),btn('Yeniden dene',()=>weather(city,el),'dark'))}
}
function track(f){const t=node('div','track'),b=node('div');b.style.width=clamp(f*100,0,100)+'%';t.append(b);return t}
function card(c,preview=false){
  const {id,data:o}=c,el=node('article','card '+o.color),bar=node('div','bar'),body=node('div','body');
  el.dataset.type=o.type;bar.innerHTML=icon(o.type);bar.append(node('h3','',o.title));
  el.append(bar,body);
  if(!preview){
    el.id=id;bar.title='Sürükleyerek taşı';
    bar.append(btn('İstekle düzenle',()=>edit(id),'','edit'),btn('Sil',()=>remove(id),'','trash'));
    bar.onpointerdown=e=>begin(e,c,el,false);
    const handle=btn('Boyutlandır',null,'resize','resize');handle.onpointerdown=e=>begin(e,c,el,true);el.append(handle);
  }else body.inert=true;
  if(o.type==='todo'){
    const list=node('div','tasks');
    o.tasks.forEach(({text,done},i)=>{
      const row=node('div','task'),box=node('input');box.type='checkbox';box.checked=done;box.setAttribute('aria-label',text);
      box.onchange=()=>modify(id,d=>d.tasks[i].done=box.checked);
      row.append(box,node('span','',text),btn('Görevi sil',()=>modify(id,d=>d.tasks.splice(i,1)),'','x'));list.append(row);
    });
    if(!o.tasks.length)list.append(node('span','muted','İlk görevini ekle.'));
    const add=node('form','add'),inp=node('input');inp.placeholder='Görev ekle';inp.maxLength=180;
    const plus=btn('Ekle',null,'','plus');plus.type='submit';add.append(plus,inp);
    add.onsubmit=e=>{e.preventDefault();if(inp.value.trim()){modify(id,d=>d.tasks.push({text:inp.value.trim(),done:false}));$(id).querySelector('.add input').focus()}};
    body.append(track(o.tasks.filter(t=>t.done).length/(o.tasks.length||1)),list,add);
  }
  if(o.type==='note'){
    const area=node('textarea','note');area.placeholder='Notunu yaz…';area.value=o.text;area.maxLength=1600;
    area.setAttribute('aria-label','Not metni');area.oninput=()=>modify(id,d=>d.text=area.value,false);body.append(area);
  }
  if(o.type==='clock'){
    const zone=Engine.zones[Engine.norm(o.title)],formatter=new Intl.DateTimeFormat('tr-TR',{hour:'2-digit',minute:'2-digit',timeZone:zone});
    const row=node('div','row spread'),group=node('div'),time=node('div','num'),day=node('div','muted'),dial=node('div','dial');
    row.style.flex='1';group.append(time,day);row.append(group,dial);body.append(row);
    el.refresh=now=>{
      const date=new Date(now);time.textContent=formatter.format(date);day.textContent=date.toLocaleDateString('tr-TR',{day:'numeric',month:'long',weekday:'short',timeZone:zone});
      const [h,m]=time.textContent.split(':').map(Number);
      dial.innerHTML='<svg style="width:100%;height:100%" viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="#fff" stroke="#222538" stroke-width="3"/>'+Array.from({length:12},(_,i)=>'<path d="M50 7v6" stroke="#222538" stroke-width="2" transform="rotate('+i*30+' 50 50)"/>').join('')+
        '<g stroke="#222538" stroke-linecap="round" stroke-width="4"><path d="M50 50V26" transform="rotate('+(30*h+m/2)+' 50 50)"/><path d="M50 50V16" transform="rotate('+m*6+' 50 50)"/></g><circle cx="50" cy="50" r="4" fill="#5356ef"/></svg>';
    };
  }
  if(o.type==='countdown'){
    const stats=node('div','stats'),stamp=node('div','muted'),progress=track(0);
    body.append(stats,stamp);if(o.bar)body.append(progress);
    el.refresh=now=>{
      if(!o.target){stamp.textContent='Aşağıdan hedef tarihi seç.';return}
      const left=Math.max(0,Math.ceil((o.target-now)/1000));stats.replaceChildren();
      if(!left)stats.append(node('b','','Süre doldu'));
      else [Math.floor(left/86400),Math.floor(left/3600)%24,Math.floor(left/60)%60,left%60].forEach((v,i)=>{
        const unit=node('span');unit.append(node('strong','',pad(v)),node('small','',['gün','saat','dk','sn'][i]));stats.append(unit);
      });
      const pct=clamp(100*(now-o.start)/(o.target-o.start),0,100);
      stamp.textContent=new Date(o.target).toLocaleString('tr-TR',{day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'})+(o.bar?'  ·  %'+pct.toFixed(1):'');
      progress.firstChild.style.width=pct+'%';
    };
  }
  if(o.type==='timer'){
    body.classList.add('center');const count=node('div','num time'),row=node('div','row');
    const remaining=()=>o.end?Math.max(0,Math.ceil((o.end-Date.now())/1000)):o.left;
    const start=btn('',()=>modify(id,d=>{const n=remaining();d.left=n||d.minutes*60;d.end=o.end&&n?0:Date.now()+d.left*1000}),'dark');
    row.append(start,btn('Sıfırla',()=>modify(id,d=>{d.left=d.minutes*60;d.end=0}),'','reset'));body.append(count,row);
    el.refresh=()=>{const n=remaining();count.textContent=pad(Math.floor(n/60))+':'+pad(n%60);start.textContent=!n?'Tekrar başlat':o.end?'Duraklat':n===o.minutes*60?'Başlat':'Devam et'};
  }
  if(o.type==='weather')weather(o.title,body);
  if(o.type==='water'){
    const today=new Date().toDateString(),n=o.day===today?o.count:0;
    body.classList.add('center');const drops=node('div','drops'),ctrl=node('div','row');
    for(let i=0;i<o.goal;i++)drops.append(node('span',i<n?'full':''));
    const inc=step=>modify(id,d=>{d.day=today;d.count=clamp(n+step,0,o.goal)});
    ctrl.append(btn('Azalt',()=>inc(-1),'','minus'),node('b','',n+' / '+o.goal+' bardak'),btn('Artır',()=>inc(1),'','plus'));body.append(drops,ctrl);
  }
  if(o.type==='chart'){
    const bars=node('div','bars');for(const value of o.values){
      const bar=node('div');bar.style.height=(value/Math.max(1,...o.values))*100+'%';bar.append(node('small','',value));bars.append(bar);
    }body.append(bars);
  }
  el.refresh?.(Date.now());return el;
}
function tick(){const now=Date.now();document.querySelectorAll('.card').forEach(el=>el.refresh?.(now))}
setInterval(tick,1000);

