// Presses Menu while someone is talking or walking just after something was achieved, then Resume, and checks that the
// achievement was kept. menu.mjs checks that nothing breaks; this checks that nothing is lost.
//   node scripts/audit/menu-progress.mjs [case ...]    env as in README.md; run play.mjs first, it writes the cp.json used here
// Expected to fail until results are stored before the lines about them (found on d348d30, W-0158).
import {open,srv,W} from './drv.mjs'; import fs from 'fs';
const HERE=import.meta.dirname, url='http://127.0.0.1:'+(process.env.GAME_PORT||24000)+'/', cp=JSON.parse(fs.readFileSync(W+'/cp.json'));
// Opens cupboards until the fourth breakfast item is in the backpack; its "Found the ...!" line is then up.
const fourth=`const four=()=>['bowl','spoon','cereal','milk'].every(i=>st().inventory.some(e=>e.item===i));
 for(const h of H.G().room.hotspots.filter(h=>h.kind==='container')){await H.hit(h.id);await H.until(()=>four()||!H.G()._busy,40);if(four())break}
 if(!four())throw new Error('breakfast not complete');`;
const everything=`${fourth}await H.until(()=>/^That's everything/.test(H.line()),10);`;
const fed=`st().puzzles.breakfast.delivered`;
const C={
 breakfast_found:['kitchen_start',`${fourth}await H.until(()=>/^Found/.test(H.line()),10);`,fed],
 breakfast_line:['kitchen_start',`${everything}await H.run(.2);`,fed],
 breakfast_walk:['kitchen_start',`${everything}await H.until(()=>!H.line(),10);await H.run(.2);if(${fed})throw new Error('walk missed');`,fed],
 hoops_win:['hoops_ready',`const b=()=>H.G().basketball;await H.hit('hoop_low');await H.until(()=>b().phase==='aim',40);const n=H.bb.HOOPS.length;
  for(;;){const last=b().game.hoop===n-1;await H.shoot();if(last)break;await H.until(()=>b().phase!=='between',40)}await H.until(()=>H.line(),5);await H.run(.2);`,`st().flags.basketballDone`],
 rocket_record:['rocket_done',`const r=()=>H.G().rocket;await H.hit('stomp_rocket');await H.playRocket(2);await H.until(()=>r().phase==='landed',90);await H.run(.3);want=r().height;if(!(want>st().records.rocket))throw new Error('not a new record');`,`st().records.rocket===want`],
};
// A save written by 0.1.2 (27625eb) by Menu during "Found the milk!": all four items held, breakfast not delivered. The game
// must deliver it, or say something better than "look in the cupboards": in the kitchen, and on walking in from next door.
const held=`const b=()=>st().puzzles.breakfast,said=[];
 for(let i=0;i<75*30&&!b().delivered;i++){await H.step();const l=H.line();if(l&&l!==said.at(-1))said.push(l)}
 heard=said.join(' | ');keep=b().delivered||said.length>0&&!said.some(l=>/drawer|cabinet|cupboard|fridge/i.test(l));`;
const S={
 old_save_kitchen:['kitchen',held],
 old_save_walk_in:['family_room',`await H.go('kitchen');${held}`],
};
const names=process.argv.length>2?process.argv.slice(2):[...Object.keys(C),...Object.keys(S)];
const {browser,page}=await open(url,{width:1000,height:800},+(process.env.MENU_PORT||24050)); let bad=0;
for(const n of names){
 if(S[n]){const save=JSON.parse(fs.readFileSync(HERE+'/saves/breakfast-held-0.1.2.json'));save.currentRoom=S[n][0];
  if(save.puzzles.breakfast.delivered||!['bowl','spoon','cereal','milk'].every(i=>save.inventory.some(e=>e.item===i)))throw new Error('fixture is not a held breakfast');
  await page.goto(url);await page.evaluate(v=>localStorage.setItem('theos-game.autosave',v),JSON.stringify(save));}
 await page.goto(url);await page.waitForSelector('#power');await page.waitForTimeout(400);await page.mouse.click(500,300);await page.waitForFunction(()=>window.H?.virt);await page.addScriptTag({path:HERE+'/games.js'});
 const r=S[n]?await page.evaluate(`(async()=>{let heard='',keep;const st=()=>H.store.get();H.line=()=>H.G().dialogue.container?.list[1]?.text??'';try{H.g.scene.getScenes(true).forEach(s=>H.g.scene.stop(s.scene.key));H.g.scene.start('Intro',{menu:true});
  await H.run(3);await H.click(320,330);await H.until(()=>H.act('Game'),10);await H.idle();${S[n][1]}
  return (keep?'ok':'LOST')+(heard?' (heard: '+heard+')':'')}catch(e){return 'FAILED: '+e.message}})()`):await page.evaluate(`(async()=>{let at='setup',want;const st=()=>H.store.get();H.line=()=>H.G().dialogue.container?.list[1]?.text??'';try{await H.mods();await H.load(${JSON.stringify(cp[C[n][0]])});await H.idle();${C[n][1]}
  const line=H.line();at='menu';H.up(580,456);await H.click(580,456);await H.run(2);if(!H.act('Intro')||H.act('Game'))throw new Error('menu did not open');
  at='resume';await H.click(320,330);await H.run(3);await H.idle();return (${C[n][2]}?'ok':'LOST')+(line?' (Menu during: '+line+')':'')}catch(e){return 'FAILED at '+at+': '+e.message}})()`);
 if(!r.startsWith('ok'))bad++; console.log(n.padEnd(20),r)}
await browser.close();srv.close();process.exit(bad?1:0)
