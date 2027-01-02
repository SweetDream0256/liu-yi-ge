const engine=process.argv[2],pw=require('playwright'),fs=require('fs'),a=require('node:assert/strict');
const url='https://puzzle.test/',file=fs.readFileSync('index.html');
function snapshot(){
 const read=sel=>Array.from(document.querySelectorAll(sel)).filter(e=>e.offsetWidth).map(e=>[e.id||e.className,e.ariaLabel||e.getAttribute('aria-label')||'',e.title,e.innerText.replace(/\s+/g,' ')]);
 return [document.title,document.documentElement.lang,read('#lobby button,#gameName,#wonCount,#teachState,#lobby .ruleList b,#lobby .ruleList p,#lobby .coverCaption'),lessons.map(l=>l[1]+' '+l[2])]
}
function all(){
const names=Object.keys(nativeNames),blobs={},diffs=[],errors=[];
const choose=k=>{nameButton.click();const b=document.querySelector('[data-locale="'+k+'"]');b.click();if(namePanel.open||language!==k||$('currentLocale').textContent!==nativeNames[k]||document.querySelectorAll('[data-locale][aria-pressed=true]').length!==1||b.getAttribute('aria-pressed')!=='true')throw Error('picker '+k)};
for(let k of names){choose(k);blobs[k]=JSON.stringify(snapshot())}
for(let i=0;i<names.length;i++){
 for(let j=0;j<names.length;j++){
   const a=names[i],b=names[j];choose(a);choose(b);if(JSON.stringify(snapshot())!==blobs[b])diffs.push([a,b])
 }
}
return {diffs,names,blobs,errors}
}
const sizes=[[320,568],[360,640],[375,667],[390,844],[412,915],[430,932],[568,320],[667,375],[740,360],[844,390],[932,430],[768,1024],[820,1180],[1024,768],[1180,820],[1280,720],[1366,768],[1440,900],[1920,1080],[2560,1440]];
const results={engine,errors:[],language:[],switching:[],cases:[],inputs:[]};
function save(){fs.writeFileSync('results/matrix.json',JSON.stringify(results,null,2))}
async function fresh(b,locale='en-US',motion='reduce'){
 const p=await b.newPage({locale,viewport:{width:1280,height:720},reducedMotion:motion});
 p.on('pageerror',e=>results.errors.push([locale,e.message,p.viewportSize(),p.stage]));
 await p.addInitScript(()=>{
   const seen=[];window.observers=seen;let idx=0;
   const RO=ResizeObserver;
   window.ResizeObserver=class extends RO{constructor(fn){
    const id=idx++;super((entries,observer)=>{
     const state=()=>entries.map(q=>[q.target.id,q.target.offsetWidth,q.target.offsetHeight]);
     const before=state();fn(entries,observer);
     seen.push([id,before,state()]);if(seen.length>7)seen.shift();
    })
   }};
   window.addEventListener('error',e=>{if(e.message.includes('ResizeObserver'))console.log('OBSERVER',JSON.stringify([innerWidth,innerHeight,document.documentElement.lang,document.body.className,seen]))})
 });
 p.on('console',msg=>{if(msg.text().startsWith('OBSERVER')){(results.resize??=[]).push(msg.text())}});
 p.setDefaultTimeout(5500);await p.route(url,r=>r.fulfill({body:file,contentType:'text/html; charset=utf-8'}));await p.goto(url);return p
}
async function languages(b,p){
 const x=await p.evaluate('(()=>{'+snapshot.toString()+';return ('+all.toString()+')()})()');
 results.pairs=x.names.length**2;results.switching=x.diffs;console.log('Locale transitions',results.pairs,'mismatches',x.diffs.length);
 for(const [i,lang] of x.names.entries()){
  const locale={'zh-Hant':'zh-TW',ar:'ar-EG',ur:'ur-PK',ja:'ja-JP',es:'es-MX',id:'id-ID',bn:'bn-BD'}[lang]||lang;
  const t=await fresh(b,locale);
  try{
   const next=x.names[(i+1)%16],first=await t.locator('html').getAttribute('lang');
   await t.evaluate(()=>{db.tutorial=false;enterGame(0);state.active=ids[0];state.pieces[ids[0]]=centered(ids[0]);save();showLobby()});
   await t.locator('#localeButton').click();await t.locator('[data-locale="'+next+'"]').click();await t.reload();
   const z=await t.evaluate(()=>[language,document.documentElement.lang,!!db['4A'].pieces[1001],$('currentLocale').textContent===nativeNames[language],rightward()===document.documentElement.classList.contains('rtl')]);
   results.language.push([locale,lang,first,next,...z]);
   if(first!==lang||next!==z[0]||next!==z[1]||!z.slice(2).every(Boolean))results.errors.push(['language',locale,first,next,z])
  }catch(e){results.errors.push([locale,e.message.slice(0,220)])}finally{await t.close()}
 }
 save();console.log('Automatic and manual locale paths',results.language.length,results.errors.slice(-2));
}
async function matrix(p){
 for(const [width,height] of sizes){
  await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true)))));
  await p.setViewportSize({width,height});await p.waitForTimeout(85);
  p.stage='matrix';const cases=await p.evaluate(()=>{
   const rows=[],pick=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
   const over=e=>e.scrollWidth>e.clientWidth+2;
   for(const [i,lang] of Object.keys(nativeNames).entries()){
    const failures=[],notes=[],test=(ok,m)=>{if(!ok)failures.push(m)};
    showLobby();chooseLanguage(lang);
    test(!over(lobby),'lobby width');
    if(all('.levelPick').some(e=>over(e)))notes.push('pick width');
    if(all('.levelPick').some(e=>/undefined|�/.test(e.textContent)))failures.push('level text');
    const edge=Math.ceil(all('.levelPick').at(-1).getBoundingClientRect().bottom);test(all('.levelPick').length===16,'choices');test($('savedCount').innerText.includes('25'),'gallery total');
    test(document.title.includes('16')||document.title.includes('十六'),'title');
    nameButton.click();test(!over(namePanel)&&all('[data-locale]').length===16,'picker');namePanel.close();
    const ix=(i+Math.round(innerWidth/100))%16;
    previewLevel(ix);test(!over($('pop')),'preview');test(all('.showpieces canvas').length===levels[ix].ids.length,'preview size');$('pop').close();
    db.tutorial=false;enterGame(ix);refresh();
    const boardBox=board.getBoundingClientRect();
    test(boardBox.width>60&&boardBox.height>60,'board');test(all('.tile').length===ids.length,'tray');
    test(!over(document.documentElement),'page width');
    for(const s of ['#levelname','#progress','#selection','#tray .tile>span','.step button']){
     if(all(s).some(e=>e.clientWidth&&!getComputedStyle(e).fontSize.startsWith('0px')&&over(e)))notes.push(s)
    }
    beginLesson();test(lessons.length>=14&&$('lessonTitle').textContent.length>0,'tutorial');
    if(over($('lesson')))notes.push('lesson');
    endLesson(false);showLobby();openExhibit();
    test(all('.exFamily').length===4&&all('.exSlot').length===25,'gallery');
    test(!over(showRoom),'gallery width');leaveExhibit();
    rows.push([innerWidth,innerHeight,lang,levels[ix].id,Math.round(boardBox.height),failures,notes,edge]);
   }return rows
  });
  results.cases.push(...cases);save();
  console.log(width,height,'cases',cases.length,'errors',cases.filter(x=>x[5].length).length,'review',cases.filter(x=>x[6].length).length);
 }
}
async function controls(b){
 const p=await fresh(b,'en-US','no-preference');p.stage='controls';
 await p.locator('css:light=#teachSwitch').click();
 await p.locator('[data-level="0"]').click();await p.locator('css:light=#content .primary').click();await p.waitForTimeout(550);
 const t=p.locator('css:light=#tray .tile').first(),board=p.locator('css:light=#board');
 await t.dragTo(board,{targetPosition:await board.evaluate(e=>({x:Math.floor(e.clientWidth/2),y:Math.floor(e.clientHeight/2)}))});
 const pose=()=>p.evaluate(()=>JSON.stringify(state.pieces));let before=await pose();a.notEqual(before,'{}');results.inputs.push('drag');
 await p.keyboard.press('x');a.notEqual(before,await pose());await p.keyboard.press('Control+z');a.equal(before,await pose());
 await p.keyboard.press('Control+Shift+z');a.notEqual(before,await pose());results.inputs.push('turn undo redo');
 await p.keyboard.press('Backspace');a.equal(await pose(),'{}');await p.keyboard.press('Control+z');results.inputs.push('return');
 before=await pose();await p.keyboard.press('ArrowRight');await p.keyboard.press('ArrowUp');await p.keyboard.press('q');await p.keyboard.press('ArrowLeft');await p.keyboard.press('e');results.inputs.push('arrows q e');
 await board.hover();await p.keyboard.down('Control');await p.mouse.wheel(0,-100);await p.keyboard.up('Control');await p.waitForTimeout(280);
 a(await p.evaluate(()=>optics[mode].scale>1));await p.keyboard.press('0');a.equal(await p.evaluate(()=>optics[mode].scale),1);results.inputs.push('wheel zoom reset');
 p.stage='layers';await p.locator('css:light=#base').click();await p.locator('[data-base="-2"]').click();await p.locator('css:light=#slice').click();await p.locator('css:light=#pause').click();
 await p.locator('css:light=#scrub').fill('550');a(await p.evaluate(()=>flight.paused&&Math.abs(spread-.55)<.01));await p.locator('css:light=#pause').click();
 await p.waitForFunction(()=>mode==='layers'&&!flight);await p.screenshot({path:'results/layers.png'});
 await p.locator('css:light=#slice').click();await p.waitForFunction(()=>mode==='iso'&&!flight);results.inputs.push('base layers pause seek resume fold');
 p.stage='exhibit';await p.locator('css:light=#toStart').click();await p.locator('css:light=#savedCount').click();await p.locator('[data-show="have"]').click();
 await p.locator('css:light=#exPlay').click();await p.locator('css:light=#content .buttons button').first().click();await p.waitForFunction(()=>lobby.hidden&&!showRoom.open);
 a.equal(await p.evaluate(()=>level().id),'4A');results.inputs.push('empty gallery to 4A');await p.close()
}
(async()=>{
 const b=await pw[engine].launch();
 try{
  results.version=b.version();const p=await fresh(b);
  for(const fn of [()=>languages(b,p),()=>matrix(p),()=>controls(b)])try{await fn()}catch(e){results.errors.push(e.stack.slice(0,510));console.log('test failure',e.stack.slice(0,510))}
  console.log('inputs',results.inputs,'errors',results.errors.slice(0,3));save();
  a.equal(results.errors.length,0);a.equal(results.switching.length,0);a.equal(results.cases.length,16*sizes.length);a.equal(results.cases.filter(x=>x[5].length).length,0);
 }finally{save();await b.close()}
})()
