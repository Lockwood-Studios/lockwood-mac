// Presses Menu in the rocket and basketball games on the shipped build in real time, then Resume, then starts the game again.
//   npm run build && npx vite preview --host 127.0.0.1 --port 24200 &     then, with CDP, AUDIT_OUT and play.mjs's cp.json:
//   GAME_PORT=24200 node scripts/audit/menu-live.mjs      pictures go to AUDIT_OUT/menu-live: look at them, a missed click passes
import {chromium} from 'playwright-core'; import fs from 'fs'; import path from 'path';
const W=path.resolve(process.env.AUDIT_OUT),out=W+'/menu-live',port=process.env.GAME_PORT||24200; fs.mkdirSync(out,{recursive:true});
const cp=JSON.parse(fs.readFileSync(W+'/cp.json')); const b=await chromium.connectOverCDP(process.env.CDP); let bad=0;
// the middle of the launcher's and the low hoop's zones, in game pixels
const spots={rocket:[501,321],hoop:[431,205]};
for(const [name,from] of [['pump','rocket_done'],['firstpump','rocket_ready'],['flight','rocket_done'],['aim','hoops_ready']]){
 const ctx=await b.newContext({viewport:{width:1000,height:800}});const page=await ctx.newPage();const errs=[];
 page.on('pageerror',e=>errs.push(e.message));page.on('console',m=>m.type()==='error'&&errs.push(m.text()));
 const url=`http://127.0.0.1:${port}/`;await page.goto(url);
 await page.evaluate(s=>localStorage.setItem('theos-game.autosave',s),JSON.stringify(cp[from]));await page.reload();
 await page.waitForSelector('#power');await page.waitForTimeout(400);await page.mouse.click(500,300);await page.waitForSelector('canvas');
 const box=()=>page.locator('canvas').boundingBox();
 const at=async(x,y)=>{const r=await box();return[r.x+x*r.width/640,r.y+y*r.height/480]};
 const move=async(x,y)=>page.mouse.move(...await at(x,y));const click=async(x,y)=>{const p=await at(x,y);await page.mouse.move(...p);await page.mouse.down();await page.waitForTimeout(40);await page.mouse.up()};
 const clip=async(x,y,w,h)=>{const[a,c]=await at(x,y),r=await box();return page.screenshot({clip:{x:a,y:c,width:w*r.width/640,height:h*r.height/480}})};
 const shot=async n=>fs.writeFileSync(`${out}/${name}_${n}.png`,await clip(0,0,640,480));
 // a menu button is live when it changes under the pointer; the canvas moves on if two later frames differ
 const live=async(x,y,ms=25000)=>{const t=Date.now();while(Date.now()-t<ms){await move(20,20);await page.waitForTimeout(150);const a=await clip(x-50,y-12,100,24);await move(x,y);await page.waitForTimeout(150);if(!a.equals(await clip(x-50,y-12,100,24)))return true}return false};
 await page.waitForTimeout(6000);await click(320,300);
 const saved=()=>page.evaluate(()=>localStorage.getItem('theos-game.autosave'));
 const resume=async()=>{const was=await saved();for(let i=0;i<15;i++){if(!await live(320,330,3000))continue;await click(320,330);await page.waitForTimeout(700);if(await saved()!==was)return true}return false};
 const ok=await resume();await page.waitForTimeout(name==='aim'?8000:5000);
 const sp=name==='aim'?spots.hoop:spots.rocket;await click(...sp);
 await page.waitForTimeout(name==='aim'?9000:name==='firstpump'?6500:8500);
 if(name==='flight'){const t=Date.now();while(Date.now()-t<9500){await click(300,200);await page.waitForTimeout(60)}}
 await shot('1before');
 await click(580,456);await page.waitForTimeout(1500);const menu=await live(320,330,8000);await shot('2menu');
 let resumed=false;if(menu){resumed=await resume();await page.waitForTimeout(name==='aim'?8000:4500);await shot('3resumed');
  await click(...sp);await page.waitForTimeout(name==='aim'?9000:8500);await shot('4again')}
 if(!ok||!menu||!resumed||errs.length)bad++;
 console.log(name.padEnd(10),'start',ok,'| menu live',menu,'| resumed',resumed,'| errors',errs.length?errs.slice(0,2):'none');await ctx.close()}
await b.close();process.exit(bad?1:0)
