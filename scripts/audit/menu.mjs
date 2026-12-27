// Presses Menu in every phase of every mini-game, then Resume. Fails if anything throws, since one throw stops the game loop.
//   node scripts/audit/menu.mjs [case ...]     env as in README.md; run play.mjs first, it writes the cp.json used here
import {open,srv,W} from './drv.mjs'; import fs from 'fs';
const HERE=import.meta.dirname, url='http://127.0.0.1:'+(process.env.GAME_PORT||24000)+'/';
const cp=JSON.parse(fs.readFileSync(W+'/cp.json'));
const rocket=(from,then)=>[from,`await H.hit('stomp_rocket');const r=()=>H.G().rocket,t=()=>H.G().theo.sprite;${then}`];
const hoops=then=>['hoops_ready',`const b=()=>H.G().basketball;await H.hit('hoop_low');await H.until(()=>b().phase==='aim',40);${then}`];
const game=(from,spot,key)=>[from,`await H.hit('${spot}');await H.until(()=>H.act('${key}')&&H.S('${key}').running,25);await H.run(1);`];
const C={
 room:['slide_done','await H.run(.5);'],
 rocket_walk:rocket('rocket_done',`await H.run(.5);`),
 rocket_charge:rocket('rocket_done',`await H.until(()=>r().phase==='charge',40);await H.run(1);`),
 rocket_first_charge:rocket('rocket_ready',`await H.until(()=>r().phase==='charge',40);await H.run(1);`),
 rocket_jump:rocket('rocket_done',`await H.playRocket(4);await H.until(()=>t().texture.key==='theo_stomp'&&t().frame.name==0,5);`),
 rocket_flight:rocket('rocket_done',`await H.playRocket(4);await H.until(()=>r().phase==='flight',9);await H.run(1);`),
 rocket_landed:rocket('rocket_done',`await H.playRocket(12);await H.until(()=>r().phase==='landed',60);await H.run(.3);`),
 hoops_aim:hoops(`await H.run(.5);`),
 hoops_charge:hoops(`H.down(300,200);await H.run(.3);`),
 hoops_flight:hoops(`H.down(300,200);await H.run(.4);H.up(300,200);await H.until(()=>b().phase==='flight',5);`),
 hoops_between:hoops(`H.down(300,200);await H.run(.4);H.up(300,200);await H.until(()=>b().phase==='between',20);await H.run(.2);`),
 race:game('race_ready','race_track','Race'), tea:game('tea_ready','tea_set','Tea'),
 memory:game('memory_ready','shelves','Memory'), slide:game('slide_ready','slide','Slide'),
};
const names=process.argv.length>2?process.argv.slice(2):Object.keys(C);
const {browser,page}=await open(url,{width:1000,height:800},+(process.env.MENU_PORT||24050)); let bad=0, thrown=[]; page.on('pageerror',e=>thrown.push((e.stack||e.message).split('\n').slice(0,3).join(' | ')));
for(const n of names){ thrown=[];
 await page.goto(url);await page.waitForSelector('#power');await page.waitForTimeout(400);await page.mouse.click(500,300);await page.waitForFunction(()=>window.H?.virt);await page.addScriptTag({path:HERE+'/games.js'});
 const r=await page.evaluate(`(async()=>{let at='setup';try{await H.mods();await H.load(${JSON.stringify(cp[C[n][0]])});await H.idle();const room=H.G().room.id;${C[n][1]}
  at='menu';H.up(580,456);await H.click(580,456);await H.run(2);if(!H.act('Intro')||H.act('Game'))throw new Error('menu did not open');
  at='resume';await H.click(320,330);await H.run(3);await H.idle();if(H.G().room.id!==room)throw new Error('resumed in '+H.G().room.id);
  if(${n.startsWith('rocket')}&&!H.G().children.list.some(o=>o.texture?.key==='rocket_flying'&&o.visible))throw new Error('no rocket on the launcher');
  return 'ok'}catch(e){return 'FAILED at '+at+': '+e.message}})()`);
 // The game can run on after an error in an awaited step, so an error on the page fails the case too.
 const v=r==='ok'&&thrown.length?'FAILED, page error: '+thrown[0]:r;
 if(v!=='ok')bad++; console.log(n.padEnd(20),v)}
await browser.close();srv.close();process.exit(bad?1:0)
