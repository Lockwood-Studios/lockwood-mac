// Presses Menu at every 0.4 s from the end of a mini-game until its room is back (all lines, the fade and the first room
// frames), and in the lines in the middle of a game. The menu must be open alone 4 s later, Resume must give the room back
// with nothing left over, and the win must be kept.
//   node scripts/audit/menu-sweep.mjs race|tea|memory|slide|slide_lost|mid    env as menu.mjs; one process per name, own MENU_PORT
import {open,srv,W} from './drv.mjs'; import fs from 'fs';
const HERE=import.meta.dirname,url='http://127.0.0.1:'+(process.env.GAME_PORT||24000)+'/',cp=JSON.parse(fs.readFileSync(W+'/cp.json'));
const G={race:['race_ready','race_track','Race',`await H.playRace()`,'raceDone'],tea:['tea_ready','tea_set','Tea',`await H.playTea()`,'teaDone'],
 memory:['memory_ready','shelves','Memory',`await H.playMemory()`,'memoryDone'],slide:['slide_ready','slide','Slide',`await H.playSlide()`,'slideDone'],
 slide_lost:['slide_ready','slide','Slide',`await H.playSlide(false)`,null]};
const mid={race_intro:['race','await H.run(.4)'],tea_intro:['tea','await H.run(.4)'],memory_intro:['memory','await H.run(.4)'],
 tea_spill:['tea',`const n=s().spill.bind(s());let hit=0;s().spill=(...a)=>{hit=1;return n(...a)};const run=H.step;H.step=async()=>{await run();if(hit)throw 'spill'};try{await H.playTea(['over','short'])}catch(e){if(e!=='spill')throw e}finally{H.step=run}await H.run(.2);if(!s().dialogue.container)throw new Error('no spill line');`],
 tea_level:['tea',`const n=s().levelDone.bind(s());let hit=0;s().levelDone=()=>{hit=1;return n()};const run=H.step;H.step=async()=>{await run();if(hit)throw 'level'};try{await H.playTea()}catch(e){if(e!=='level')throw e}finally{H.step=run}await H.run(.2);`],
 memory_level:['memory',`const n=s().levelDone.bind(s());let hit=0;s().levelDone=()=>{hit=1;return n()};const run=H.step;H.step=async()=>{await run();if(hit)throw 'level'};try{await H.playMemory()}catch(e){if(e!=='level')throw e}finally{H.step=run}await H.run(.2);`],
 memory_mismatch:['memory',`await H.until(()=>s().running,25);const b=s().state.boxes,j=b.findIndex(x=>x.item!==b[0].item);for(const i of[0,j]){const r=s().views[i].rect;await H.click(r.centerX,r.centerY);await H.run(.2)}`]};
const which=process.argv[2],{browser,page}=await open(url,{width:1000,height:800},+(process.env.MENU_PORT||24050));let bad=0,n=0;
await page.goto(url);await page.waitForSelector('#power');await page.waitForTimeout(400);await page.mouse.click(500,300);await page.waitForFunction(()=>window.H?.virt);await page.addScriptTag({path:HERE+'/games.js'});
await page.evaluate(()=>{addEventListener('unhandledrejection',e=>H.lost=e.reason);H.on=()=>H.g.scene.getScenes(true).map(s=>s.scene.key).join('+');
 H.left=()=>{const g=H.G();return[H.g.registry.get('minigamePanel')&&'readout',g.children.list.filter(o=>o.type==='Container').length>(g.dialogue.container?1:0)&&'bubble'].filter(Boolean).join()}});
const go=(g,play,after,flag)=>page.evaluate(`(async()=>{const s=()=>H.S('${g[2]}');let line='';try{H.lost=null;await H.load(${JSON.stringify(cp[g[0]])});await H.idle();const room=H.G().room.id;await H.hit('${g[1]}');await H.until(()=>H.act('${g[2]}'),25);${play};const at=s().attempt;
 for(let i=0;i<${after}*30;i++){await H.step();if(H.act('Game')||s().attempt!==at)return 'end'}
 line=s().dialogue.container?.list[1]?.text??'(no line)';H.up(580,456);await H.click(580,456);await H.run(4);if(H.on()!=='Intro')throw new Error('menu not alone: '+H.on());
 await H.click(320,330);await H.run(.5);const L=H.left();if(L)throw new Error('left over '+L);await H.run(2);await H.idle();if(H.G().room.id!==room||H.on().split('+').sort().join()!=='Game,Hud')throw new Error('after resume '+H.on()+' '+H.G().room.id);
 if(${JSON.stringify(flag)}&&!H.store.get().flags[${JSON.stringify(flag)}])throw new Error('win lost');if(H.lost)throw H.lost;return 'ok '+line}catch(e){return 'FAILED '+(e.message??e)+' | during: '+line}})()`);
await page.evaluate(()=>H.mods());
if(which==='mid')for(const[k,[g,p]]of Object.entries(mid)){const r=await go(G[g],p,0,null);n++;if(!r.startsWith('ok'))bad++;console.log(k.padEnd(16),r)}
else{const g=G[which];for(let t=0;t<16;t+=.4){const r=await go(g,g[3],t.toFixed(2),g[4]);if(r==='end'){console.log(which,'room or next try is back after',t.toFixed(1),'s');break}n++;if(!r.startsWith('ok'))bad++;console.log(which,t.toFixed(1),r)}}
console.log(which,n,'moments,',bad,'failed');await browser.close();srv.close();process.exit(bad?1:0)
