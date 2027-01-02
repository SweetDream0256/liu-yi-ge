const fs=require('node:fs'),path=require('node:path'),assert=require('assert/strict'),engine=process.argv[2]||'chromium';
const pw=require('playwright');
const urls={qa:'https://check.example.test/',cf:'https://liu-yi-ge.pages.dev/',itch:'https://gooddream.itch.io/liu-yi-ge',gh:'https://sweetdream0256.github.io/liu-yi-ge/',site:'https://gap-cube.sweet-dream852532.chatgpt.site/'};
const tests=process.argv[3].split(',');const release=process.argv[4], out='results/'+release;fs.mkdirSync(out,{recursive:true});
async function visit(b,host,{width,height,locale,touch=false}){
 const id=[host,engine,width,height,locale].join('_'),r={id},c=await b.newContext({locale,viewport:{width,height},hasTouch:touch&&engine!=='firefox',isMobile:touch&&engine!=='firefox',deviceScaleFactor:touch?2:1}),p=await c.newPage();p.setDefaultTimeout(11500);let g=p;
 const errors=[];p.on('pageerror',e=>errors.push(e.message.slice(0,120)));
 const shot=tag=>p.screenshot({path:out+'/'+id+'_'+tag+'.png',scale:'css',timeout:6000}),doit=async s=>touch&&engine!=='firefox'?await g.locator(s).first().tap():await g.locator(s).first().click();
 try{
  if(host==='qa')await p.route(urls.qa,r=>r.fulfill({path:'index.html',contentType:'text/html; charset=utf-8'}));
  p.on('response',async resp=>{if(resp.request().resourceType()!=='document')return;try{const body=await resp.body();if(body.includes(Buffer.from('id="localeButton"'))){r.sha256=require('crypto').createHash('sha256').update(body).digest('hex');r.gameUrl=resp.url().split('?')[0];if(engine==='chromium'&&!touch)fs.writeFileSync(out+'/'+host+'.html',body)}}catch{}});
  const resp=await p.goto(urls[host],{waitUntil:'domcontentloaded',timeout:18000});r.http=resp?.status();r.title=await p.title();
  if(host==='itch'){await p.locator('iframe#game_drop,.load_iframe_btn').first().waitFor({state:'attached'});if(!await p.locator('iframe#game_drop').count())await p.locator('.load_iframe_btn').click();await p.waitForSelector('#game_drop');g=await p.locator('iframe#game_drop').elementHandle().then(i=>i.contentFrame())}
  await g.waitForSelector('#cover');await p.waitForTimeout(500);
  Object.assign(r,await g.evaluate(()=>({ready:document.querySelectorAll('[data-locale]').length===16,language:document.documentElement.lang,levels:document.querySelectorAll('.levelPick').length,sols:document.getElementById('savedCount').innerText,save:document.getElementById('lobbyStorage').hidden,doc:[innerWidth,innerHeight,document.getElementById('lobby').scrollWidth]})));
  await shot('home');
  assert(r.ready);await doit('#volHome');await g.waitForSelector('#volumeLevel');
  await g.locator('#volumeLevel').press('ArrowLeft');r.volume=await g.locator('#volumeLevel').inputValue();assert(Number(r.volume)>0);
  await doit('#volHome');await doit('#fxHome');assert.equal(await g.locator('#fxHome').getAttribute('data-enabled'),'false');r.settings=true;
  const cover=g.locator('#cover'),original=await cover.screenshot({timeout:3500});await doit('#cover');await p.waitForTimeout(490);r.spin=!original.equals(await cover.screenshot({timeout:3500}));
  const en=locale.startsWith('en');assert.equal(r.language,en?'en':'zh-CN');
  for (const k of [touch?'ar':'ja',r.language]){await doit('#localeButton');await doit('[data-locale="'+k+'"]');assert.equal(await g.locator('html').getAttribute('lang'),k);
  Object.assign(r,{[k]:await g.locator('#gameName').innerText()});assert(!await g.locator('#pop').isVisible())}
  await doit('[data-level="10"]');await doit('#content .primary');await p.waitForTimeout(550);
  const center=async s=>{let a=await g.locator(s).boundingBox();return [a.x+a.width/2,a.y+a.height/2]};
  const [x,y]=await center('#tray .tile:first-child'),[a,h]=await center('#board');
  r.coords=[x,y,a,h];await g.evaluate(()=>{
   window.inputTrace=[];
   for(const type of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture','gotpointercapture'])
    document.addEventListener(type,e=>{const row=[e.type,e.pointerType,e.clientX,e.clientY,e.target.id||e.target.tagName,!!scene,!!drag,!!flight,!!pinch,!!training];window.inputTrace.push(row);queueMicrotask(()=>row.push(drag?.k||null,!!drag?.moving,present().length,lessonNow()))},true);
  });
  if(touch&&engine==='chromium'){const d=await c.newCDPSession(p);for(let i=0;i<=11;i++)await d.send('Input.dispatchTouchEvent',{type:i===0?'touchStart':i===11?'touchEnd':'touchMove',touchPoints:i===11?[]:[{x:x+(a-x)*i/10,y:y+(h-y)*i/10,id:0}]})}
  else{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(a,h,{steps:12});await p.mouse.up()}
  await p.waitForTimeout(350);r.events=await g.evaluate(()=>window.inputTrace);r.guide=await g.locator('#lessonNum').textContent();r.step=await g.locator('#lessonTitle').innerText();r.placed=await g.locator('#progress').textContent();await shot('game');
  assert.match(r.guide,/2\s*\/\s*1[45]/);assert.match(r.placed,/1\s*\/\s*7/);assert.equal(r.levels,16);assert.match(r.sols,/25/);assert(r.spin);if(release!=='original')assert(r.ready);
  if(release!=='v1'){
   const noSwitch=async()=>{assert.equal(await g.locator('#gameLang,#lessonLang,#languages:visible').count(),0);assert.equal(await g.locator('html').getAttribute('lang'),r.language)};
   const question=async()=>{await doit('#stopLesson');await g.waitForSelector('#pop[open]');assert.equal(await g.locator('#heading').textContent(),touch?'结束教程？':'End the tutorial?');assert(await g.locator('#lesson').isVisible());assert(!await g.locator('#lobby').isVisible());};
   await p.mouse.move(a,h);await p.mouse.down();await p.mouse.move(a+54,h+2,{steps:7});await p.mouse.up();
   await doit('#base');await doit('[data-base="3"]');await doit('#limit');
   await p.waitForTimeout(250);
   const num=()=>g.locator('#lessonNum').textContent();r.touchLesson=(await num()).endsWith('/ 15');
   assert.match(await num(),/5 *\/ *1[45]/);r.input=touch&&engine!=='firefox'?'tap':'click';
   if(r.touchLesson){
     const [xx,yy]=await center('.step button.tourHot');
     if(['chrome','chromium'].includes(engine)){
       const d=await c.newCDPSession(p);const ev=(type,points)=>d.send('Input.dispatchTouchEvent',{type,touchPoints:points});
       await ev('touchStart',[{x:xx,y:yy,id:3}]);await p.waitForTimeout(220);r.held=await g.locator('#forecastStatus').isVisible();
       await ev('touchMove',[{x:xx,y:yy-100,id:3}]);await ev('touchEnd',[]);
     }else{
       await p.mouse.move(xx,yy);await p.mouse.down();await p.waitForTimeout(165);r.held=await g.locator('#forecastStatus').isVisible();
       await p.mouse.move(xx,yy-105,{steps:4});await p.mouse.up();
     }
     assert(r.held);assert.match(await num(),/6 *\/ *15/);
   }else{
     await g.locator('.step button.tourHot').hover();await p.waitForTimeout(160);
     r.held=await g.locator('#forecastStatus').isVisible();assert(r.held);await p.mouse.move(10,15);
   }
   await noSwitch();r.lessonOnly=true;
   r.at5=await g.locator('#lessonText').textContent();r.moves=0;
   while(await g.locator('.step button.tourHot').count()&&r.moves<6){
     await doit('.step button.tourHot');r.moves++;
     if(r.moves===1)r.afterFirst=await g.locator('#lessonNum').textContent()
   }
   assert.match(await num(),r.touchLesson?/7 *\/ *15/:/6 *\/ *14/);
   r.outside=await g.locator('#feedback').textContent();assert.match(r.outside,/越界|Outside/);
   r.exit=await g.locator('#stopLesson').evaluate(b=>[b.innerText,getComputedStyle(b).backgroundColor,!!b.querySelector('svg')]);
   assert(r.exit[2]);await p.waitForTimeout(315);await shot('outside');
   await doit('#limit');await p.waitForTimeout(230);
   assert.equal(await g.locator('#collision').getAttribute('aria-pressed'),'false');
   r.passes=0;
   while(await g.locator('.step button.tourHot').count()&&r.passes<9){await doit('.step button.tourHot');r.passes++}
   assert(r.passes>=2);await doit('#collision');await p.waitForTimeout(280);
   assert.equal(await g.locator('#collision').getAttribute('aria-pressed'),'true');assert.equal(await g.locator('#fxLesson:visible,#splitGame:visible').count(),0);
   await doit('.step button.tourHot');await p.waitForTimeout(265);r.trainingBlock=await g.locator('#lessonTitle').textContent();assert.match(r.trainingBlock,/stopped|挡住了/);
   const stayedText=await g.locator('#feedback').textContent();
   const old=await num();await question();await p.waitForTimeout(290);await shot('confirm');await doit('#content .buttons button:first-child');
   assert(await g.evaluate(()=>!document.getElementById('pop').open&&[...document.querySelectorAll('.echo')].every(v=>v.inert&&v.getAttribute('aria-hidden')==='true')));
   await g.waitForSelector('.echo',{state:'detached',timeout:3000});
   assert.equal(await num(),old);assert.equal(await g.locator('#feedback').textContent(),stayedText);assert(!await g.locator('#pop').isVisible());r.stayed=true;
   await question();await doit('#content .primary');await p.waitForTimeout(410);await noSwitch();
   assert(!await g.locator('#lobby').isVisible());assert(!await g.locator('#lesson').isVisible());assert.match(await g.locator('#progress').textContent(),/0\s*\/\s*7/);
   assert.match(await g.locator('#levelname').textContent(),/6C/);await shot('exit');r.playing=true;
   assert.equal(await g.locator('#fxGame').getAttribute('data-enabled'),'false');
   await doit('#fxGame');assert.equal(await g.locator('#fxGame').getAttribute('data-enabled'),'true');
   if(touch){await doit('#toolsTab');await p.waitForTimeout(520)}
   assert.equal(await g.locator('#collision').getAttribute('aria-pressed'),'false');await doit('#collision');
   assert.equal(await g.locator('#collision').getAttribute('aria-pressed'),'true');
   r.independent=await g.locator('#limit').getAttribute('aria-pressed');assert.equal(r.independent,'true');
   await shot('collision');await doit('#collision');r.block=true;
   await doit('#toStart');await g.waitForSelector('#shareGame');assert.equal(await g.locator('#teachSwitch').getAttribute('aria-checked'),'false');await doit('#shareGame');await g.waitForSelector('#progressCard');await g.locator('#progressCard').evaluate(i=>i.decode());
   const img=g.locator('#progressCard');r.card=await img.evaluate(i=>[i.naturalWidth,i.naturalHeight]);assert.deepEqual(r.card,[1200,1500]);r.link=await g.locator('#playLink').getAttribute('href');assert.equal(r.link,urls.cf);
   await shot('share');
   if(!touch){
    let saved=p.waitForEvent('download',{timeout:4000}).catch(()=>null);
    await doit('#saveCard');let file=await saved;
    if(file){await file.saveAs(out+'/'+id+'-card.png');r.download=true} else r.download=false;
   }
   // Test the live clipboard-denied path without changing the user's clipboard.
   await g.evaluate(()=>Object.defineProperty(navigator,'clipboard',{get(){throw new Error('test denied')},configurable:true}));
   await doit('#copyPlay');r.fallback=await g.locator('#linkText').inputValue();assert.equal(r.fallback,urls.cf);await doit('#shareClose');
   await doit('[data-level="4"]');await doit('#content .primary');await p.waitForTimeout(400);
   const [tx,ty]=await center('#piece1'),[bx,by]=await center('#board');await p.mouse.move(tx,ty);await p.mouse.down();await p.mouse.move(bx,by,{steps:8});await p.mouse.up();await p.waitForTimeout(250);
   await noSwitch();r.noGameLanguage=true;
   if(touch){await doit('#editTab');await p.waitForTimeout(490)}
   const checkHint=async()=>{
    const b=g.locator('#r1');await b.hover();await g.waitForSelector('#forecastStatus',{timeout:2500});
    const txt=await g.locator('#forecastStatus').textContent();await p.mouse.move(3,3);return txt;
   };
   r.hint=await checkHint();assert(r.hint);
   if(await g.locator('#focusView').isVisible()){
     await doit('#focusView');await p.waitForTimeout(760);
     await noSwitch();await doit('#editTab');await p.waitForTimeout(540);r.focusHint=await checkHint();assert.equal(r.focusHint,r.hint);await noSwitch();
     assert.equal(await g.locator('#focusView').getAttribute('aria-pressed'),'true');r.noFocusLanguage=true;
     await doit('#focusView');await p.waitForTimeout(715)
   }
   assert.match(await g.locator('#progress').textContent(),/1 *\/ *4/);
   await doit('#toStart');await p.waitForTimeout(200);r.placedBeforeReload=await g.locator('[data-level="4"]').innerText();assert.match(r.placedBeforeReload,/1\s*\/\s*4/);
   await doit('#backup');await doit('#backupShow');const txt=await g.locator('#backupOut').inputValue();assert(JSON.parse(txt).progress['5A'].pieces['1']);await doit('#close');r.export=true;
   await p.reload({waitUntil:'domcontentloaded'});
   if(host==='itch'){await p.locator('iframe#game_drop,.load_iframe_btn').first().waitFor({state:'attached'});if(!await p.locator('iframe#game_drop').count())await p.locator('.load_iframe_btn').click();await p.waitForSelector('#game_drop');g=await p.locator('iframe#game_drop').elementHandle().then(i=>i.contentFrame())}
   await g.waitForSelector('#shareGame');assert.equal(await g.locator('#teachSwitch').getAttribute('aria-checked'),'false');r.placedAfterReload=await g.locator('[data-level="4"]').innerText();r.persisted=r.placedAfterReload===r.placedBeforeReload;
  }
  assert(r.persisted);assert(r.sha256);assert(!errors.length);r.pass=true;
 }catch(e){r.failed=e.message.slice(0,380);await shot('problem').catch(()=>{});process.exitCode=1}
 finally{r.errors=errors;console.log(JSON.stringify(r));fs.writeFileSync(out+'/'+id+'.json',JSON.stringify(r,null,2));await c.close()}
}
(async()=>{const b=await pw[engine==='chrome'?'chromium':engine].launch({headless:true,...(engine==='chrome'?{channel:'chrome'}:{})});try{for(const host of tests)for(const conf of [{width:1280,height:720,locale:'en-US'},...(release==='original'&&engine!=='chromium'?[]:[{width:390,height:844,locale:'zh-CN',touch:true}])])await visit(b,host,conf)}finally{await b.close()}})();
