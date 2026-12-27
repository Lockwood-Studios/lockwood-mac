// Loses the slide on the shipped files (dist/) in real time, by not steering, presses Menu during Lucy's "Too many bumps!" line,
// and photographs the screen 1 s and 8 s later, then after Resume. The slide needs no window.__theo to lose. LOOK AT THE PICTURES:
// live/slide-lost-<tag>-*.png; the numbers only say whether the slide's snow of changes is still there.
//   node scripts/audit/menu-slide-live.mjs <tag>   env: CDP, AUDIT_OUT (cp.json from play.mjs), GAME_PORT (serves dist/)
import fs from 'fs';import {chromium} from 'playwright-core';
const W=process.env.AUDIT_OUT,tag=process.argv[2]??'new';fs.mkdirSync(W+'/live',{recursive:true});const cp=JSON.parse(fs.readFileSync(W+'/cp.json')),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const browser=await chromium.connectOverCDP(process.env.CDP),ctx=await browser.newContext({viewport:{width:1000,height:800}}),p=await ctx.newPage(),errs=[];
p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,160))});
await p.addInitScript(s=>{if(!localStorage.getItem('theos-game.autosave'))localStorage.setItem('theos-game.autosave',s)},JSON.stringify(cp.slide_ready));
await p.goto(`http://127.0.0.1:${process.env.GAME_PORT}/`);await p.waitForSelector('#power');await sleep(500);await p.mouse.click(500,300);await sleep(5500);
const b=await p.locator('canvas').first().boundingBox(),at=(x,y)=>[b.x+x*b.width/640,b.y+y*b.height/480];
const move=(x,y)=>p.mouse.move(...at(x,y)),click=async(x,y)=>{await move(x,y);await sleep(70);await p.mouse.down();await sleep(60);await p.mouse.up()};
const shot=()=>p.screenshot({clip:{x:b.x,y:b.y,width:b.width,height:b.height}}),pic=async k=>fs.writeFileSync(`${W}/live/slide-lost-${tag}-${k}.png`,await shot());
const saved=()=>p.evaluate(()=>localStorage.getItem('theos-game.autosave'));
// How much of the scene is the pale pink of Lucy's speech bubble (ffe3f0).
const pink=async()=>p.evaluate(async s=>{const i=await createImageBitmap(await(await fetch('data:image/png;base64,'+s)).blob()),c=new OffscreenCanvas(i.width,i.height).getContext('2d');c.drawImage(i,0,0);const d=c.getImageData(0,0,i.width,i.height*.8|0).data;let n=0;for(let k=0;k<d.length;k+=4)if(d[k]>240&&Math.abs(d[k+1]-227)<10&&Math.abs(d[k+2]-240)<10)n++;return n*4e4/d.length|0},(await shot()).toString('base64'));
const resume=async()=>{const s=await saved();for(let i=0;i<20&&await saved()===s;i++){await click(320,330);await sleep(500)}if(await saved()===s)throw new Error('Resume did nothing')};
let bad=0;try{
 await click(320,240);await resume();await sleep(3500);await pic('0-room');
 const spot=(process.env.SPOT??'').split(',').map(Number),t0=Date.now(),el=()=>((Date.now()-t0)/1000).toFixed(1);const seen=[];let up=0,was=false,t=0;
 while(Date.now()-t0<75000){const n=await pink(),on=n>150;seen.push(n);if(on&&!was){up++;console.log(tag,el(),'s Lucy speaks',n);if(up===1)t=Date.now()}was=on;if(up===0&&Date.now()-t>2500){t=Date.now();await click(...spot);await move(20,440)}if(up>=2)break;await sleep(120)}
 if(up<2)throw new Error('line not seen; pink '+Math.max(...seen));
 await sleep(300);await pic('1-line');await click(580,456);await sleep(1200);await pic('2-menu');await sleep(7000);await pic('3-later');
 await resume();await sleep(3000);await pic('4-resumed');console.log(tag,'errors',errs.length,errs[0]??'');if(errs.length)bad=1;
}catch(e){bad=1;await pic('failed');console.log(tag,'FAILED',e.message,errs[0]??'')}
await ctx.close();await browser.close();process.exit(bad);
