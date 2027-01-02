const fs=require('fs'),pw=require('playwright'),a=require('assert/strict');
const now=fs.readFileSync('index.html','utf8'),old=fs.readFileSync('previous/index.html','utf8');
const sizes=[[375,667],[390,844],[412,915],[568,320],[667,375],[740,360],[844,390],[932,430],[768,1024],[820,1180],[1280,720]];
const result={};
(async()=>{
 const b=await pw.webkit.launch();
 try{
 for(const [key,src] of [['old',old],['new',now],['deferTray',now.replaceAll('redrawTray()}).observe','queueTray()}).observe').replace('function redrawTray()', 'function queueTray(){requestAnimationFrame(redrawTray)}function redrawTray()')],['deferCover',now.replace('new ResizeObserver(coverArt)','new ResizeObserver(requestCover)')],['noIntrinsic',now.replace('</head>','<style>.tile canvas,#cover{contain:size}</style></head>')]]){
  const p=await b.newPage({locale:'en-US',viewport:{width:1280,height:720},reducedMotion:'reduce'});
  const errors=[],rows=[];p.on('pageerror',e=>errors.push([p.viewportSize(),e.message]));
  await p.route('https://puzzle.test/',r=>r.fulfill({body:src,contentType:'text/html; charset=utf-8'}));await p.goto('https://puzzle.test/');
  for(const [width,height] of sizes){
   await p.setViewportSize({width,height});await p.waitForTimeout(100);
   const dims=await p.evaluate(()=>{
    for(const [i,lang]of ['zh-CN','fr','ar','id'].entries()){
     showLobby();chooseLanguage(lang);const ix=(i+12+Math.round(innerWidth/100))%16;
     const idx=Math.max(0,ix+levels.length-16);
     nameButton.click();namePanel.close();previewLevel(idx);$('pop').close();
     db.tutorial=false;enterGame(idx);refresh();
     beginLesson();endLesson(false);showLobby();openExhibit();leaveExhibit()
    }
    return [level().id,innerWidth,...['arena','tray','cover'].map(k=>[$(k).clientWidth,$(k).clientHeight])]
   });
   await p.waitForTimeout(100);
   const end=await p.evaluate(()=>[level().id,innerWidth,...['arena','tray','cover'].map(k=>[$(k).clientWidth,$(k).clientHeight])]);
   rows.push([dims,end])
  }
  result[key]={errors,rows};fs.writeFileSync('results/resize.json',JSON.stringify(result,null,2));console.log(key,errors.length,errors.map(x=>x[0].width));await p.close()
 }
 }finally{await b.close()}
})()
