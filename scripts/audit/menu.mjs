// Presses Menu in every phase of every mini-game, then Resume. Fails if anything throws, since one throw stops the game loop,
// and if anything from the closed room carries on into the resumed one (a readout, a speech bubble, a game still updating).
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
 // Menu while someone is walking or talking: what would have come next must not happen in the closed room.
 rocket_first_walk:rocket('rocket_ready',`await H.until(()=>r().phase==='stomp',20);await H.run(.1);`),
 rocket_talk:rocket('rocket_done',`await H.until(()=>r().phase==='stomp'&&H.G().dialogue.container,20);await H.run(.2);`),
 hoops_walk:['hoops_ready',`await H.hit('hoop_low');await H.until(()=>H.G().basketball.phase==='between',20);await H.run(.1);`],
 hoops_again_talk:['hoops_done',`await H.hit('hoop_low');await H.until(()=>H.G().dialogue.container,20);await H.run(.2);`],
 breakfast_talk:['kitchen_start',`for(const h of H.G().room.hotspots.filter(h=>h.kind==='container')){await H.hit(h.id);await H.until(()=>/^That's everything/.test(H.line())||!H.G()._busy,40);if(H.G()._busy)break}if(!H.line())throw new Error('breakfast line not reached');`],
 race:game('race_ready','race_track','Race'), tea:game('tea_ready','tea_set','Tea'),
 memory:game('memory_ready','shelves','Memory'), slide:game('slide_ready','slide','Slide'),
 // Menu in the one frame where the room has asked for the slide and it has not started yet.
 slide_starting:['slide_ready',`await H.hit('slide');await H.until(()=>H.g.scene._queue.some(q=>q.op==='start'&&q.keyA==='Slide'),20);`],
};
const names=process.argv.length>2?process.argv.slice(2):Object.keys(C);
const {browser,page}=await open(url,{width:1000,height:800},+(process.env.MENU_PORT||24050)); let bad=0;
for(const n of names){
 await page.goto(url);await page.waitForSelector('#power');await page.waitForTimeout(400);await page.mouse.click(500,300);await page.waitForFunction(()=>window.H?.virt);await page.addScriptTag({path:HERE+'/games.js'});
 await page.evaluate(()=>{H.left=()=>{const g=H.G();return [H.g.registry.get('minigamePanel')&&'a readout in the backpack bar',g.children.list.filter(o=>o.type==='Container').length>(g.dialogue.container?1:0)&&'a speech bubble',
  (g.events._events.update?[g.events._events.update].flat():[]).some(l=>l.context&&'phase'in l.context)&&'a mini-game still updating'].filter(Boolean).join(', ')}});
 const r=await page.evaluate(`(async()=>{let at='setup';H.line=()=>H.G().dialogue.container?.list[1]?.text??'';addEventListener('unhandledrejection',e=>H.lost=e.reason);try{await H.mods();await H.load(${JSON.stringify(cp[C[n][0]])});await H.idle();const room=H.G().room.id;${C[n][1]}
  at='menu';H.up(580,456);await H.click(580,456);await H.run(2);if(!H.act('Intro')||H.act('Game'))throw new Error('menu did not open');
  at='resume';await H.click(320,330);await H.run(.5);const L=H.left();if(L)throw new Error('left over from the closed room: '+L);await H.run(3);await H.idle();if(H.G().room.id!==room)throw new Error('resumed in '+H.G().room.id);
  if(${n==='rocket_first_walk'}){if(!H.store.get().inventory.some(e=>e.item==='stomp_rocket'))throw new Error('the rocket left the backpack before it was on the launcher')}
  else if(${n.startsWith('rocket')}&&!H.G().children.list.some(o=>o.texture?.key==='rocket_flying'&&o.visible))throw new Error('no rocket on the launcher');
  if(H.left())throw new Error('left over from the closed room: '+H.left());if(H.lost)throw H.lost;
  return 'ok'}catch(e){return 'FAILED at '+at+': '+e.message}})()`);
 if(r!=='ok')bad++; console.log(n.padEnd(20),r)}
await browser.close();srv.close();process.exit(bad?1:0)
