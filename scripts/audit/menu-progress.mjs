// Presses Menu while someone is talking or walking just after something was achieved, then Resume, and checks that the
// achievement was kept. menu.mjs checks that nothing breaks; this checks that nothing is lost.
//   node scripts/audit/menu-progress.mjs [case ...]    env as in README.md; run play.mjs first, it writes the cp.json used here
// The first five were lost on 0.1.2 (W-0158); the slide's run-out, the last pour and the last ball in the net were found with their fix (W-0161).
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
 rocket_record:['rocket_done',`const r=()=>H.G().rocket,was=st().records.rocket;await H.hit('stomp_rocket');await H.playRocket(2);await H.until(()=>r().phase==='landed',90);await H.run(.3);want=r().height;if(!(want>was))throw new Error('not a new record');`,`st().records.rocket===want`],
 hoops_swish:['hoops_ready',`const b=()=>H.G().basketball;await H.hit('hoop_low');await H.until(()=>b().phase==='aim',40);const n=H.bb.HOOPS.length;while(b().game.hoop<n-1){await H.shoot();await H.until(()=>b().phase!=='between',40)}
  const g=b().game,h=H.bb.HOOPS[n-1],p=H.bb.perfectPower(H.bb.handOf(g.stands[n-1]),h.rim);H.down(300,200);while(b().power<p-1/60/h.meterSeconds)await H.step();H.up(300,200);await H.until(()=>b().ball?.phase==='net',9);await H.run(.2);if(b().phase!=='flight')throw new Error('the ball has already landed');`,`st().flags.basketballDone`],
 slide_run_out:['slide_ready',`await H.hit('slide');await H.until(()=>H.act('Slide'),20);await H.playSlide();if(!H.S('Slide').finishing)throw new Error('not sliding out');await H.run(.5);`,`st().flags.slideDone`],
 tea_last_pour:['tea_ready',`await H.hit('tea_set');await H.until(()=>H.act('Tea'),20);const run=H.run;H.run=async s=>{await run(s);if(H.S('Tea').state?.won)throw 'poured'};try{await H.playTea()}catch(e){if(e!=='poured')throw e}finally{H.run=run}if(!H.S('Tea').settling)throw new Error('the pour is over');`,`st().flags.teaDone`],
};
const names=process.argv.length>2?process.argv.slice(2):Object.keys(C);
const {browser,page}=await open(url,{width:1000,height:800},+(process.env.MENU_PORT||24050)); let bad=0;
for(const n of names){
 await page.goto(url);await page.waitForSelector('#power');await page.waitForTimeout(400);await page.mouse.click(500,300);await page.waitForFunction(()=>window.H?.virt);await page.addScriptTag({path:HERE+'/games.js'});
 const r=await page.evaluate(`(async()=>{let at='setup',want;const st=()=>H.store.get();H.line=()=>H.act('Game')?H.G().dialogue.container?.list[1]?.text??'':'';try{await H.mods();await H.load(${JSON.stringify(cp[C[n][0]])});await H.idle();${C[n][1]}
  const line=H.line();at='menu';H.up(580,456);await H.click(580,456);await H.run(2);if(!H.act('Intro')||H.act('Game'))throw new Error('menu did not open');
  at='resume';await H.click(320,330);await H.run(3);await H.idle();return (${C[n][2]}?'ok':'LOST')+(line?' (Menu during: '+line+')':'')}catch(e){return 'FAILED at '+at+': '+e.message}})()`);
 if(!r.startsWith('ok'))bad++; console.log(n.padEnd(20),r)}
await browser.close();srv.close();process.exit(bad?1:0)
