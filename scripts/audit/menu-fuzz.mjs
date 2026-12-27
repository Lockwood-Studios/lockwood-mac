// Presses Menu at random moments after clicking a random hotspot or exit from a random stage, then Resume. Stepped, about 45 s.
//   node scripts/audit/menu-fuzz.mjs [seed]     env as menu.mjs: CDP, AUDIT_OUT (cp.json from play.mjs), GAME_PORT (a capture build), MENU_PORT
// Prints each failure as: stage, seconds before Menu, what was clicked, error. Run several seeds side by side, each with its own MENU_PORT.
import {open,srv,W,HERE} from './drv.mjs'; import fs from 'fs';
const seed=+(process.argv[2]||0), cp=JSON.parse(fs.readFileSync(W+'/cp.json')), url='http://127.0.0.1:'+(process.env.GAME_PORT||24000)+'/';
const {browser,page}=await open(url,{width:1000,height:800},+(process.env.MENU_PORT||24050));
const boot=async()=>{await page.goto(url);await page.waitForSelector('#power');await page.waitForTimeout(400);await page.mouse.click(500,300);await page.waitForFunction(()=>window.H?.virt);await page.addScriptTag({path:HERE+'/games.js'});
 await page.evaluate(()=>{addEventListener('unhandledrejection',e=>H.lost=e.reason);addEventListener('error',e=>H.lost=e.error);
 H.chk=()=>{const g=H.G(),u=g.events._events.update;if(H.lost)throw H.lost;if((u?[u].flat():[]).some(l=>l.context&&'phase'in l.context))throw new Error('mini-game still updating');if(H.g.registry.get('minigamePanel'))throw new Error('panel left in the backpack bar')};return H.mods()})};
let s=1000+seed,n=0,bad=0,skip=0; const rnd=()=>(s=(s*16807)%2147483647)/2147483647, stages=Object.keys(cp).filter(k=>!['ending','bedroom_start'].includes(k));
await boot(); const end=Date.now()+45000;
while(Date.now()<end){const k=stages[Math.floor(rnd()*stages.length)],a=rnd(),t=(rnd()*14).toFixed(2);
 const r=await page.evaluate(`(async()=>{let w='';try{H.lost=null;await H.load(${JSON.stringify(cp[k])});await H.idle();const l=[...H.G().room.hotspots.map(h=>['spot',h.id]),...H.G().room.exits.map(e=>['exit',e.to])],[ty,x]=l[Math.floor(${a}*l.length)];w=ty+' '+x;
  await (ty==='spot'?H.hit(x):H.exit(x));await H.run(${t});if(!H.act('Game'))return 'skipped';H.up(580,456);await H.click(580,456);await H.run(2);if(!H.act('Intro')||H.act('Game'))throw new Error('menu did not open');
  await H.click(320,330);await H.run(3);await H.idle();H.chk();await H.run(6);H.chk();return 'ok'}catch(e){return w+' FAILED: '+e.message}})()`);
 n++;if(r==='skipped')skip++;else if(r!=='ok'){bad++;console.log(k,t,r);await boot()}}
console.log(`seed ${seed}: ${n} tries, ${skip} skipped (another scene was open), ${bad} failed`);
await browser.close();srv.close();process.exit(bad?1:0);
