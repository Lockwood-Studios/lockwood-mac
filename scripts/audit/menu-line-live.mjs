// Wins the memory boxes in real time with a real mouse, presses Menu during the closing line, and checks that the menu
// stays open alone and Resume Game still works.
//   node scripts/audit/menu-line-live.mjs    env: CDP, AUDIT_OUT (cp.json from play.mjs is there), GAME_PORT (a capture build)
// The boxes are dealt at random, so it reads them from window.__theo, which only a capture build has. Look at live/memory-*.png.
import fs from 'fs'; import {chromium} from 'playwright-core';
const W=process.env.AUDIT_OUT; fs.mkdirSync(W+'/live',{recursive:true}); const cp=JSON.parse(fs.readFileSync(W+'/cp.json')), sleep=ms=>new Promise(r=>setTimeout(r,ms));
let bad=0; const browser=await chromium.connectOverCDP(process.env.CDP);
const name='memory',port=process.env.GAME_PORT||24000;
 const ctx=await browser.newContext({viewport:{width:1000,height:800}}),p=await ctx.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(s=>{if(!localStorage.getItem('theos-game.autosave'))localStorage.setItem('theos-game.autosave',s)},JSON.stringify(cp.memory_ready));
 const S=k=>`window.__theo.game.scene.getScene('${k}')`,ev=e=>p.evaluate(e),act=()=>ev(`window.__theo.game.scene.getScenes(true).map(s=>s.scene.key).join('+')`);
 const until=async(e,s=30)=>{const t=Date.now();while(Date.now()-t<s*1000){if(await ev(e))return;await sleep(40)}throw new Error(name+' timeout '+e)};
 await p.goto(`http://127.0.0.1:${port}/`);await p.waitForSelector('#power');await sleep(500);await p.mouse.click(500,300);await sleep(5500);
 const b=await p.locator('canvas').first().boundingBox(),click=async(x,y)=>{await p.mouse.move(b.x+x*b.width/640,b.y+y*b.height/480);await sleep(70);await p.mouse.down();await sleep(70);await p.mouse.up()};
 const pic=k=>p.locator('canvas').first().screenshot({path:`${W}/live/${name}-${k}.png`});
 try{
 await click(320,240);await sleep(2500);for(let i=0;i<15&&!/Game/.test(await act());i++){await click(320,330);await sleep(600)}
 const spot=await ev(`(()=>{const h=${S('Game')}.room.hotspots.find(h=>h.id==='shelves'),z=h.parts?.[0]??h.zone;return[z.x+z.w/2,z.y+z.h/2]})()`);
 for(let i=0;i<15&&!/Memory/.test(await act());i++){await click(...spot);await sleep(1500)}
 await until(`${S('Memory')}.running`);
 while(await ev(`${S('Memory')}.running`)){
  const n=await ev(`(()=>{const m=${S('Memory')};if(m.settling||!m.running)return null;const o=m.state.open[0],bx=m.state.boxes;const i=o!==undefined?bx.findIndex((x,i)=>i!==o&&x.item===bx[o].item):bx.findIndex(x=>x.state==='closed');const r=m.views[i]?.rect;return r?[r.centerX,r.centerY]:null})()`);
  if(n){await click(...n);await sleep(60)}else await sleep(60)}
 await sleep(500);await pic('1-line');await click(580,456);await sleep(1200);await pic('2-menu');const a=await act();await sleep(6000);await pic('3-later');const c=await act();
 console.log(name,'| won saved',await ev(`JSON.parse(localStorage.getItem('theos-game.autosave')).flags.memoryDone`),'| scenes 1 s after Menu:',a,'| 7 s after:',c,'| errors',errs.length);
 if(a!=='Intro'||c!=='Intro')throw new Error('the menu is not open alone');
 for(let i=0;i<10&&!/Game/.test(await act());i++){await click(320,330);await sleep(600)}await sleep(3000);await pic('4-resumed');console.log(name,'| Resume Game:',await act(),await ev(`${S('Game')}.room.id`));
 if(!/Game/.test(await act())||errs.length)throw new Error(errs[0]??'Resume Game did nothing');
 }catch(e){bad=1;await pic('failed');console.log(name,'FAILED',e.message)}await ctx.close();await browser.close();process.exit(bad)
