const fs=require('fs'),pw=require('playwright'),a=require('assert/strict');
const results=[];
(async()=>{
 const b=await pw.firefox.launch();
 try{
 for(const source of ['previous/index.html','index.html'])for(const [touch,tap,delay] of [[true,true,550],[true,false,550],[false,false,550],[true,true,1600]]){
  const p=await b.newPage({locale:'zh-CN',viewport:{width:390,height:844},hasTouch:touch,deviceScaleFactor:2});
  p.setDefaultTimeout(5500);
  await p.route('https://puzzle.test/',r=>r.fulfill({path:source,contentType:'text/html; charset=utf-8'}));
  await p.goto('https://puzzle.test/');await p.waitForTimeout(500);
  const doit=s=>p.locator('css:light='+s).first()[tap?'tap':'click']();
  await doit('#volHome');await p.locator('#volumeLevel').press('ArrowLeft');await doit('#volHome');await doit('#fxHome');
  await doit('#cover');await p.waitForTimeout(490);
  for(const lang of ['ar','zh-CN']){await doit('#localeButton');await doit('[data-locale="'+lang+'"]')}
  await doit('[data-level="'+(source.startsWith('prev')?6:10)+'"]');await doit('#content .primary');await p.waitForTimeout(delay);
  const box=async s=>{let r=await p.locator('css:light='+s).boundingBox();return [r.x+r.width/2,r.y+r.height/2]};
  const start=await box('#tray .tile:first-child'),end=await box('#board');
  const hit=await p.evaluate(pt=>{
    window.trace=[];
    for(const type of ['pointermove','pointerdown','pointerup','mousedown','mouseup','mousemove','touchstart','touchend','pointercancel','lostpointercapture','gotpointercapture'])
     window.addEventListener(type,e=>trace.push([type,e.target.id||e.target.tagName,e.clientX,e.clientY,e.pointerType]),true);
    return [document.elementFromPoint(...pt).closest('button')?.id,document.visibilityState,!!scene,level().id]
  },start);
  await p.mouse.move(...start);await p.mouse.down();await p.mouse.move(...end,{steps:12});await p.mouse.up();await p.waitForTimeout(350);
  const stats=await p.evaluate(()=>({trace:trace.slice(),placed:present().length,step:lessonNow()}));
  if(!stats.placed&&touch){await p.touchscreen.tap(...start);stats.touchControl=await p.evaluate(n=>trace.slice(n),stats.trace.length)}
  const row={source,touch,tap,delay,start,end,hit,...stats};
  results.push(row);fs.writeFileSync('results/mixed.json',JSON.stringify(results,null,2));
  console.log(source,touch,tap,delay,stats.trace.length,stats.placed,stats.step);
  await p.close()
 }
 for(const [i,x]of results.slice(0,4).entries())a.equal(x.placed,results[i+4].placed);
 }finally{await b.close()}
})()
