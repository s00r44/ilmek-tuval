'use strict';
// The same pure functions run in the browser and in the Node test suite.
const Engine = (() => {
  const examples = {
    todo: 'görev görevlerim|todo list|yapılacaklar listesi|bugün yapacaklarım|bugünkü işlerim|alışveriş listesi|kontrol listesi|ders programı|yapmam gerekenler|iş listesi|görevler|planlarım|checklist',
    note: 'not yaz|not al|yapışkan not|hatırlatıcı|aklımda kalsın|notlarım|şunu hatırla|hızlı not|metin|unutma|not et|note',
    countdown: 'geri sayım|kaç gün kaldı|sınavıma kalan süre|finallere kaç gün|gün sayacı|yılbaşına kalan|doğum günüme kaç gün|kalan gün|countdown|final sınavı|geri say',
    clock: 'saat kaç|dünya saati|dijital saat|yerel zaman|istanbul saati|analog saat|clock|saat göster|saat',
    weather: 'hava durumu|hava nasıl|bugün yağmur yağacak mı|kaç derece|sıcaklık|hava tahmini|weather|bugün hava|hava',
    timer: 'odak sayacı|pomodoro|odaklanmak istiyorum|dakikalık sayaç|zamanlayıcı|ders çalışma süresi|mola sayacı|kronometre|timer|dakika odaklan|çalışma sayacı',
    water: 'su takibi|su içme hedefi|bardak su|günlük su tüketimi|su sayacı|içtiğim su|su içmeyi hatırlat|su takipçisi',
    chart: 'sütun grafiği|veri grafiği|çubuk grafik|grafik çiz|haftalık grafik|grafiğini göster|chart|grafik oluştur'
  };
  const names = {todo:'Yapılacaklar',note:'Hızlı not',countdown:'Geri sayım',clock:'Saat',weather:'Hava durumu',timer:'Odak süresi',water:'Su takibi',chart:'Haftalık grafik'};
  const palette = ['white','lemon','blue','mint','sky','lilac','peach','pink'];
  const colors = ['beyaz','sarı','mavi','yeşil','turkuaz','mor','turuncu','pembe'];
  const norm = s=>s.toLocaleLowerCase('tr').replaceAll('ı','i').normalize('NFD').replace(/\p{M}/gu,'').replaceAll('ş','s');
  const clean = s=>norm(s).replace(/[^a-z0-9 ]/g,' ').trim().replace(/\s+/g,' ');
  const feats = s=>{
    const set=new Set();
    for(const word of clean(s).split(' ').filter(w=>w.length>1)){
      set.add('='+word);
      const t='^'+word+'$';
      for(let i=0;i<t.length-2;i++)set.add(t.slice(i,i+3));
    }
    return [...set];
  };
  // Cosine nearest-neighbour classifier over weighted words and character trigrams.
  const training=Object.entries(examples).flatMap(([type,data])=>data.split('|').map(s=>({type,x:feats(s)})));
  const df=new Map();
  for(const row of training) for(const k of row.x) df.set(k,1+(df.get(k)||0));
  function vector(x){
    const out=new Map(); let length=0;
    for(const k of x) if(df.has(k)){
      const v=(k[0]==='='?1.6:1)*Math.log(1+training.length/df.get(k));
      out.set(k,v);length+=v*v;
    }
    for(const [k,v] of out)out.set(k,v/Math.sqrt(length));
    return out;
  }
  for(const sample of training)sample.v=vector(sample.x);
  function identify(s){
    const head=s.replace(/(\d):(\d)/g,'$1.$2').split(':')[0],h=clean(head);
    if(/^(?:bana |bir |yapiskan |hizli )*not(?:larim|lar)?\b/.test(h))return 'note';
    if(/geri say|kac gun kal/.test(h))return 'countdown';
    if(/\bgrafi[kğg]/.test(h))return 'chart';
    if(/\bhava\b|\byagmur|\bkac derece/.test(h))return 'weather';
    if(/\bsu (ic|taki)|bardak su/.test(h))return 'water';
    if(/\bsaatin[iie]?\b/.test(h))return 'clock';
    const q=vector(feats(head));
    let best=0,type;
    for(const row of training){
      let sim=0;
      for(const [k,v] of row.v)sim+=v*(q.get(k)||0);
      if(sim>best){best=sim;type=row.type}
    }
    if(best<.38)throw Error('İsteği anlayamadım. “25 dakika odak sayacı” gibi bir kutu tarif et.');
    return type;
  }
  const zones={istanbul:'Europe/Istanbul',ankara:'Europe/Istanbul',izmir:'Europe/Istanbul',samsun:'Europe/Istanbul',londra:'Europe/London',london:'Europe/London',paris:'Europe/Paris',berlin:'Europe/Berlin',tokyo:'Asia/Tokyo','new york':'America/New_York',dubai:'Asia/Dubai',sidney:'Australia/Sydney',seul:'Asia/Seoul',pekin:'Asia/Shanghai',roma:'Europe/Rome'};
  const titleCase=s=>s.split(' ').map(w=>w.charAt(0).toLocaleUpperCase('tr')+w.slice(1)).join(' ');
  function city(s,type){
    const c=clean(s), z=Object.keys(zones).find(k=>new RegExp('(?:^| )'+k+'(?:(?:n?in|n?un|da|de))?(?: |$)').test(c));
    if(z)return ({istanbul:'İstanbul',izmir:'İzmir'})[z]||titleCase(z);
    if(type==='clock')return 'Yerel saat';
    const words=s.replace(/['’]\p{L}+/gu,'').split(/[^\p{L}]+/u).filter(w=>w&&!/^(icin|bir|bana|goster\w*|bugun\w*|simdi|anlik|hava\w*|durum\w*|derece\w*|yag\w*|sicak\w*|tahmin\w*|nasil|mi|kac|ekle|koy|kutusu|olustur|weather|suan|su|anda|lutfen|nedir|yap)$/.test(norm(w)));
    return titleCase(words.slice(0,2).join(' ').toLocaleLowerCase('tr'))||'İstanbul';
  }
  function target(s,now){
    const t=norm(s), d=new Date(now);
    const m=t.match(/\b(\d{1,2})\s+(ocak|subat|mart|nisan|mayis|haziran|temmuz|agustos|eylul|ekim|kasim|aralik)(?:\s+(\d{4}))?/);
    const iso=t.match(/(\d{4})-(\d\d)-(\d\d)/), eu=t.match(/(\d{1,2})[./](\d{1,2})[./](\d{4})/);
    const tm=t.match(/(\d{1,2}):(\d\d)/)||t.match(/saat\s+(\d{1,2})(?:\.(\d\d))?/);
    const rel=t.match(/(\d+)\s*(gun|hafta|saat|dakika)\s*(?:sonra|kaldi|luk|luk|lik|icin)?/);
    const h=+(tm?.[1]??9),min=+(tm?.[2]??0);
    if(h>23||min>59)throw Error('Geçerli bir saat yaz.');
    if(m||iso||eu){
      const mo=m? 'ocak subat mart nisan mayis haziran temmuz agustos eylul ekim kasim aralik'.split(' ').indexOf(m[2]):+(iso||eu)[2]-1;
      const day=+(m?.[1]||iso?.[3]||eu?.[1]),yr=+(m?.[3]||iso?.[1]||eu?.[3]||d.getFullYear());
      d.setFullYear(yr,mo,day);d.setHours(h,min,0,0);
      if(d.getMonth()!==mo||d.getDate()!==day)throw Error('Tarih geçersiz. Gün ve ayı kontrol et.');
      if(m&&!m[3]&&+d<=now)d.setFullYear(yr+1);
    }else if(t.includes('yilbasi')){d.setFullYear(d.getFullYear()+1,0,1);d.setHours(0,0,0,0)}
    else if(t.includes('yarin')||t.includes('bugun')){d.setDate(d.getDate()+Number(t.includes('yarin')));d.setHours(h,min,0,0)}
    else if(rel){d.setTime(now+Number(rel[1])*{gun:86400000,hafta:604800000,saat:3600000,dakika:60000}[rel[2]]);if(tm)d.setHours(h,min,0,0)}
    else return null;
    if(+d<=now)throw Error('Geri sayım için gelecekte bir tarih seç.');
    return +d;
  }
  const afterColon=s=>{const i=s.search(/(?<!\d):|:(?!\d)/);return i>=0?s.slice(i+1).trim():''};
  const items=s=>s.split(/[,;\n]|\s+ve\s+/i).map(x=>x.trim()).filter(Boolean);
  function create(s,now=Date.now(),type=identify(s)){
    const t=norm(s), body=afterColon(s);
    const o={type,title:names[type],color:palette[Object.keys(names).indexOf(type)]};
    if(type==='note')o.text=body||s.replace(/^(?:bana |bir |hızlı |yapışkan )*not(?:larım|lar)?(?: kutusu)?(?: al| et| yaz| oluştur| ekle| aç| koy)?\s*/iu,'').trim();
    if(type==='todo'){
      if(t.includes('alisveris'))o.title='Alışveriş';
      else if(t.includes('bugun'))o.title='Bugünün işleri';
      const tail=s.match(/(?:yapacaklarım|yapılacaklarım|işlerim|görevlerim|alışveriş listesi)\s+(.+[,;].+)$/iu)?.[1];
      o.tasks=items(body||tail||'').map(text=>({text,done:false}));
    }
    if(type==='clock'||type==='weather')o.title=city(s,type);
    if(type==='timer'){o.minutes=+(t.match(/(\d+)\s*(?:dk|dakika)/)?.[1]||25);o.left=o.minutes*60;o.end=0}
    if(type==='water'){o.goal=+(t.match(/(\d+)\s*bardak/)?.[1]||8);o.count=0;o.day=new Date(now).toDateString()}
    if(type==='countdown'){
      o.title=/final/.test(t)?'Final sınavı':/dogum/.test(t)?'Doğum günü':/yilbasi/.test(t)?'Yılbaşı':/sinav/.test(t)?'Sınav':'Geri sayım';
      o.start=now;o.target=target(s,now);o.bar=t.includes('ilerleme');
    }
    if(type==='chart'){
      o.values=(body||s).match(/\d+(?:\.\d+)?/g)?.map(Number)||[];
      if(!o.values.length)throw Error('Grafik için sayıları yaz. Örneğin “Grafik: 3, 6, 4, 9”.');
      if(body)o.title=s.split(':')[0].replace(/(?:çiz|oluştur|ekle)$/iu,'').trim()||o.title;
    }
    return validate(o,true);
  }
  function validate(o,allowMissing=false){
    const str=(s,n=450)=>typeof s==='string'&&s.length<=n;
    const int=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
    const stamp=v=>int(v,0,8640000000000000);
    const bad=()=>{throw Error('Kutu tanımı geçersiz. İçeriği veya sayısal sınırları kontrol et.')};
    if(!o||!Object.hasOwn(names,o.type)||!str(o.title,64)||!o.title.trim()||!palette.includes(o.color))bad();
    const fields={todo:'tasks',note:'text',clock:'',weather:'',timer:'minutes left end',water:'goal count day',countdown:'target start bar',chart:'values'};
    const allowed=['title','type','color',...fields[o.type].split(' ')];
    if(Object.keys(o).some(k=>!allowed.includes(k)))bad();
    switch(o.type){
      case 'todo':if(!Array.isArray(o.tasks)||o.tasks.length>40||!o.tasks.every(a=>a&&str(a.text,180)&&typeof a.done==='boolean'&&Object.keys(a).length===2))bad();break;
      case 'note':if(!str(o.text,1600))bad();break;
      case 'timer':if(!int(o.minutes,1,180)||!int(o.left,0,10800)||!stamp(o.end))bad();break;
      case 'water':if(!int(o.goal,1,30)||!int(o.count,0,30)||!str(o.day,40))bad();break;
      case 'countdown':if(!stamp(o.start)||(!(allowMissing&&o.target===null)&&(!stamp(o.target)||o.target<=o.start))||typeof o.bar!=='boolean')bad();break;
      case 'chart':if(!Array.isArray(o.values)||!int(o.values.length,1,14)||!o.values.every(v=>Number.isFinite(v)&&v>=0&&v<=1e7))bad();break;
    }
    return o;
  }
  function edit(prev,s,now=Date.now()){
    const o=structuredClone(prev), t=norm(s),body=afterColon(s);
    const ix=colors.findIndex(c=>t.includes(norm(c)));
    if(ix>=0)o.color=palette[ix];
    const title=s.match(/(?:başlık|başlı[ğg][ıi](?:n[ıi])?|ad[ıi](?:n[ıi])?|isim)\s*[:=]?\s*(.+?)(?: olsun| yap| olarak değiştir)?$/iu);
    if(title)o.title=title[1].trim();
    else if(o.type==='countdown'){
      if(/ilerleme|cubuk|yuzde/.test(t))o.bar=!/kaldir|sil|gizle/.test(t);
      const date=target(s,now);if(date){o.target=date;o.start=now}
    }else if(o.type==='todo'&&(/ekle|ilave/.test(t)||body)){
      const value=body||s.replace(/^(?:(?:alışveriş|yapılacaklar|görev) )?(?:listeye|listeme|listesine|görevlere|yapılacaklara)\s+/iu,'').replace(/\s*(?:ekle|ilave et)$/iu,'');
      o.tasks.push(...items(value).map(text=>({text,done:false})));
    }else if(o.type==='note'&&(body||ix<0))o.text=body||s;
    else if(o.type==='chart'&&/\d/.test(t))o.values=create(s,now,'chart').values;
    else if(o.type==='timer'&&/\d/.test(t)){o.minutes=+t.match(/\d+/)[0];o.left=o.minutes*60;o.end=0}
    else if(o.type==='water'&&/\d/.test(t)){o.goal=+t.match(/\d+/)[0];o.count=Math.min(o.goal,o.count)}
    else if(['clock','weather'].includes(o.type)&&ix<0)o.title=city(s.replace(/(?:yap|değiştir|olarak|olsun)/giu,''),o.type);
    if(JSON.stringify(o)===JSON.stringify(prev))throw Error('Değişikliği anlayamadım. “Rengi mor olsun” veya “Başlık: Planım” yazabilirsin.');
    return validate(o);
  }
  return {identify,create,validate,edit,norm,zones,names,palette,colors};
})();
if(typeof module!=='undefined')module.exports=Engine;

