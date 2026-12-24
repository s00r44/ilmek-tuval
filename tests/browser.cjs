const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--disable-gpu']});
 try{
 const page=await browser.newPage({viewport:{width:1440,height:900},timezoneId:'Europe/Istanbul',locale:'tr-TR'});
 const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error(e)});
 page.setDefaultTimeout(3200);
 const shot=async n=>page.screenshot({path:'images/'+n+'.png',animations:'disabled'});
 const count=async n=>assert.equal(await page.locator('#board article').count(),n);
 const put=async s=>{await page.fill('#request',s);await page.press('#request','Enter');await page.waitForSelector('#yes')};
 const add=async s=>{await put(s);await page.click('#yes')};
 const login=async(name,pin='5481')=>{await page.fill('#name',name);await page.fill('#pin',pin);await page.click('#enter')};
 const logout=async()=>{await page.click('#profile');await page.getByText('Oturumu kapat').click();await page.waitForSelector('#gate')};
 const drag=async(sel,x,y)=>{const b=await page.locator(sel).first().boundingBox();const x0=b.x+b.width/2,y0=b.y+b.height/2;await page.mouse.move(x0,y0);await page.mouse.down();await page.mouse.move(x0+x,y0+y,{steps:10});await page.mouse.up()};
 await page.clock.setFixedTime(new Date('2026-12-24T14:30:00+03:00'));
 await page.goto(process.env.SITE||pathToFileURL(path.resolve('index.html')).href);
 if(process.env.UPDATE)await shot('giris');
 await login('Deniz');await page.waitForSelector('#studio');await count(0);
 if(process.env.UPDATE)await shot('bos-tuval');
 await put('Hızlı not: Taslak');await page.click('#no');await count(0);
 await add('15 Ocak 2027 saat 09:00 final sınavıma geri sayım koy');
 await add('Bugünkü işlerim: Sunumu hazırla, Testleri çalıştır, Raporu yükle');
 await add('Londra saati');
 await add('Not: Bir fikri anlatmanın en iyi yolu, çalışan küçük bir örnek göstermek.');
 await add('25 dakika odak sayacı');
 await add('8 bardak su takibi');
 await page.click('.task input');
 for(let i=0;i<5;i++)await page.click('[title="Artır"]');
 await add('Geri sayıma ilerleme çubuğu ekle');await count(6);
 await page.waitForSelector('.blue .track');
 const current=await page.screenshot({animations:'disabled'}),file='images/dolu-tuval.png';
 if(process.env.UPDATE)fs.writeFileSync(file,current);
 else if(process.env.SNAPSHOT)assert.ok(current.equals(fs.readFileSync(file)),'Snapshot mismatch');
 console.log('PASS login, empty, reject, six widgets, edit, screenshot');
 await drag('.peach .bar',0,78);await drag('.peach .resize',0,52);
 const box=()=>page.locator('.peach').boundingBox();
 const before=await box();assert.equal(before.height,292);assert.equal(before.y,444);
 await page.click('.mint [title="Sil"]');await page.click('.danger');await count(5);
 await page.click('#undo');await count(6);await page.click('#redo');await count(5);
 await page.reload();await page.waitForSelector('.peach');await count(5);assert.deepEqual(await box(),before);
 await logout();await login('Ela');await page.waitForSelector('#studio');await count(0);await logout();
 await login('Deniz','0000');await page.waitForSelector('#toast');assert.ok(await page.isVisible('#gate'));
 await login('Deniz');await page.waitForSelector('#studio');await count(5);
 console.log('PASS move, resize, delete, undo, reload, isolated profiles, wrong PIN');
 await page.route('**/v1/search?**',r=>r.fulfill({json:{results:[]}}));
 await put('Ankara hava durumu');await page.getByText('Şehir bulunamadı.',{exact:false}).waitFor();await page.click('#no');
 await page.click('#settings');await page.fill('#panel input','mock-only');await page.getByText('Gemini kullan').click();
 for(const test of ['broken','error','timeout']){
   await page.route('**/models/*',async r=>{
     assert.equal(r.request().postDataJSON().generationConfig.temperature,0);
     if(test==='timeout')return;
     await r.fulfill({status:test==='error'?503:200,json:{candidates:[{content:{parts:[{text:'{"type":"bad"}'}]}}]}});
   },{times:1});
   await page.fill('#request','Saat');await page.press('#request','Enter');
   await page.locator('#toast').filter({hasText:test==='broken'?'geçerli':test==='error'?'ulaşılamadı':'zaman aşımı'}).waitFor({timeout:15000});
   await count(5);
 }
 await page.click('#settings');await page.locator('#panel .secondary').click();
 await add('Not: <b>metin</b>');assert.equal(await page.locator('textarea').last().inputValue(),'<b>metin</b>');
 await page.setViewportSize({width:390,height:844});await page.waitForTimeout(150);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=390));await count(6);
 assert.deepEqual(errors,[]);console.log('PASS weather failure, malformed AI, HTTP 503, timeout, text-only rendering, mobile');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

