const a=require('assert/strict'),fs=require('fs'),source='index.html',launch=()=>require('playwright').chromium.launch(),load=p=>p.goto(require('url').pathToFileURL(source).href);
const r={rows:[],errors:[],hash:require('crypto').createHash('sha256').update(fs.readFileSync(source)).digest('hex')};
(async()=>{const b=await launch(),p=await b.newPage({locale:'en',hasTouch:true,isMobile:true,viewport:{width:390,height:844},reducedMotion:'reduce'}),d=await p.context().newCDPSession(p);
try{
p.on('pageerror',e=>r.errors.push(e.message));await load(p);
const tap=id=>p.locator('css:light=#'+id).tap({timeout:2200}),wait=ms=>p.waitForTimeout(ms);
const names=await p.evaluate(()=>Object.keys(nativeNames));
for(const [i,l] of names.entries()){
 try{
 await p.evaluate(l=>{if(lobby.hidden)showLobby();chooseLanguage(l);db.tutorial=false;enterGame(14);resetCamera();state=newState();state.active=ids[0];state.pieces[ids[0]]=centered(ids[0]);refresh();draw()},l);
 for(const [w,h] of [[390,844],[844,390]]){
 await p.setViewportSize({width:w,height:h});await wait(65);
 await p.evaluate(()=>{if(panel){panel='';syncPanel()}resetLens();draw()});
 const board=await p.locator('#board').boundingBox(),x=Math.round(board.x+board.width/2),y=Math.round(board.y+board.height/2);
 const send=async(type,dist=0)=>{const touchPoints=dist?[-1,1].map((s,k)=>({x:x+dist*s,y,id:k+3})):[];await d.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints});await wait(29)};
 const before=await p.evaluate(()=>JSON.stringify([state,yaw,pitch,undoStack,redoStack]));
 await send('Start',29);await send('Move',45);await send('Move',58);await send('End');
 const z=await p.evaluate(()=>[optics[mode].scale,pointers.size,!!pinch,!!drag,JSON.stringify([state,yaw,pitch,undoStack,redoStack])]);
 a(Math.abs(z[0]-2)<.035);a.deepEqual(z.slice(1),[0,false,false,before]);await tap('zoomValue');a.equal(await p.evaluate(()=>optics[mode].scale),1);
 await send('Start',48);await send('Move',31);await send('Cancel');
 const q=await p.evaluate(()=>[optics[mode].scale,pointers.size,!!pinch,!!drag,JSON.stringify([state,yaw,pitch,undoStack,redoStack])]);a(q[0]<1);a.deepEqual(q.slice(1),[0,false,false,before]);await tap('zoomValue');
 r.rows.push([l,w,z[0],q[0]])
 }
 }catch(e){r.errors.push([l,e.message.slice(0,135)]);console.log(l,e.message.slice(0,115))}
 fs.writeFileSync('results/pinch.json',JSON.stringify(r))
}
console.log('pinch',r.rows.length,r.errors.length);a.equal(r.rows.length,32);a.equal(r.errors.length,0)
}finally{await b.close()}})()
