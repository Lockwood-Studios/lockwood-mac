// Presses Menu mid-game on the shipped files (dist/), in real time with real mouse input, then Resume. Cases run side by side.
//   node scripts/audit/menu-live.mjs [case ...]    env: CDP, AUDIT_OUT (cp.json from play.mjs is there), GAME_PORT (serves dist/)
// A shipped build has no window.__theo, so phases are read off the picture. Look at live/<case>-*.png before you trust an "ok".
import { chromium } from 'playwright-core'; import fs from 'fs'; import path from 'path';
const W=path.resolve(process.env.AUDIT_OUT), url='http://127.0.0.1:'+(process.env.GAME_PORT||24000)+'/';
const cp=JSON.parse(fs.readFileSync(W+'/cp.json')); fs.mkdirSync(W+'/live',{recursive:true});
const STRIP=[300,406,190,66], GRASS=[20,345,80,45], sleep=ms=>new Promise(r=>setTimeout(r,ms));
const pumped=async p=>{for(let i=0;i<12;i++){await p.click(300,200);await sleep(150)}};
const C={
 rocket_pump:['rocket_done',[501,321],async p=>{for(let i=0;i<3;i++){await p.click(300,200);await sleep(120)}}],
 // The lawn leaves the picture as the camera follows the rocket up.
 rocket_flight:['rocket_done',[501,321],async p=>{const g=await p.shot(GRASS);await pumped(p);await p.until('flight',async()=>await p.diff(g,await p.shot(GRASS))>25,20)}],
 // The panel comes up before Lucy explains the game; aiming starts when she has finished.
 hoops_aim:['hoops_ready',[431,205],async()=>{await sleep(6000)}],
 hoops_charge:['hoops_ready',[431,205],async p=>{await sleep(6000);await p.down(300,200);await sleep(300)}],
};
const browser=await chromium.connectOverCDP(process.env.CDP);
async function run(n){
 const [from,spot,play]=C[n], errs=[]; const ctx=await browser.newContext({viewport:{width:1000,height:800}}); const page=await ctx.newPage();
 page.on('pageerror',e=>errs.push(e.message)); page.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text().slice(0,160))});
 const save=JSON.stringify(cp[from]); await page.addInitScript(s=>{if(!localStorage.getItem('theos-game.autosave'))localStorage.setItem('theos-game.autosave',s)},save);
 let box; const at=(x,y)=>[box.x+x*box.width/640,box.y+y*box.height/480];
 const p={move:(x,y)=>page.mouse.move(...at(x,y)),down:async(x,y)=>{await p.move(x,y);await sleep(60);await page.mouse.down()},
  click:async(x,y)=>{await p.down(x,y);await sleep(50);await page.mouse.up()},
  shot:async([x,y,w,h])=>{const [X,Y]=at(x,y);return (await page.screenshot({clip:{x:X,y:Y,width:w*box.width/640,height:h*box.height/480}})).toString('base64')},
  diff:(a,b)=>page.evaluate(async([a,b])=>{const px=async s=>{const i=await createImageBitmap(await (await fetch('data:image/png;base64,'+s)).blob());const c=new OffscreenCanvas(i.width,i.height).getContext('2d');c.drawImage(i,0,0);return c.getImageData(0,0,i.width,i.height).data};const [m,n]=[await px(a),await px(b)];let d=0;for(let i=0;i<m.length;i++)d+=Math.abs(m[i]-n[i]);return d/m.length},[a,b]),
  until:async(what,f,s)=>{const end=Date.now()+s*1000;while(Date.now()<end){if(await f())return;await sleep(120)}throw new Error('timeout waiting for '+what)},
  // A menu button is live once it answers the pointer.
  live:(x,y)=>p.until('the menu',async()=>{await p.move(20,20);await sleep(120);const a=await p.shot([x-60,y-14,120,28]);await p.move(x,y);await sleep(150);return await p.diff(a,await p.shot([x-60,y-14,120,28]))>2},25),
  pic:async k=>fs.writeFileSync(`${W}/live/${n}-${k}.png`,Buffer.from(await p.shot([0,0,640,480]),'base64'))};
 const savedAt=()=>page.evaluate(()=>localStorage.getItem('theos-game.autosave'));
 let step='start'; const resume=async()=>{const s=await savedAt();await p.live(320,330);await p.until('Resume',async()=>{await p.click(320,330);await sleep(500);return await savedAt()!==s},10)};
 try{
  await page.goto(url);await page.waitForSelector('#power');await sleep(500);await page.mouse.click(500,300);await sleep(5500);
  box=await page.locator('canvas').first().boundingBox();await p.click(320,240);await resume();await sleep(2500);
  step='mini-game';const s0=await p.shot(STRIP);let last=0;
  // The room ignores clicks until the children have settled, so click again until the game's panel is up.
  await p.until('the mini-game',async()=>{if(await p.diff(s0,await p.shot(STRIP))>3)return true;if(Date.now()-last>2500){last=Date.now();await p.click(...spot);await sleep(200);await p.move(300,200)}},30);await sleep(300);await p.pic('0-ready');await play(p);await p.pic('1-before');
  step='menu';await p.move(580,456);await page.mouse.up();await p.click(580,456);await sleep(800);await p.pic('2-menu');if(errs.length)throw new Error(errs[0]);
  step='resume';await resume();await sleep(3000);await p.pic('3-resumed');if(errs.length)throw new Error(errs[0]);return 'ok';
 }catch(e){if(box)await p.pic('failed').catch(()=>{});return `FAILED at ${step}: ${e.message.split('\n')[0]}${errs.length?' | page: '+errs[0]:''}`}finally{await ctx.close()}
}
const names=process.argv.length>2?process.argv.slice(2):Object.keys(C);
const out=await Promise.all(names.map(run)); names.forEach((n,i)=>console.log(n.padEnd(16),out[i]));
await browser.close(); process.exit(out.every(r=>r==='ok')?0:1);
