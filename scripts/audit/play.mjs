import {open,srv,W,HERE} from './drv.mjs'; import fs from 'fs';
const {browser,page}=await open(undefined,{width:1000,height:800});
await page.waitForSelector('#power'); await page.waitForTimeout(400); await page.mouse.click(500,300); await page.waitForFunction(()=>window.H?.virt);
await page.addScriptTag({path:HERE+'/games.js'});
const steps=await page.evaluate(async()=>{await H.mods();const cp={},log=[];const t0=H.t;const ck=k=>{cp[k]=JSON.parse(JSON.stringify(H.store.get()));log.push([k,Math.round((H.t-t0)/1000)])};
 try{
 await H.run(4);await H.click(320,300);await H.run(1.5);await H.click(320,366);await H.run(.3);
 if(!H.act('Story'))throw new Error('no story');await H.until(()=>H.act('Game'),30);await H.idle();ck('bedroom_start');await H.still('R01_bedroom_before_backpack');
 await H.hit('backpack');await H.idle();ck('bedroom_backpack');await H.still('R02_bedroom_backpack');
 await H.hit('toy_car');await H.hit('basketball');await H.idle();ck('race_ready');
 await H.hit('race_track');await H.until(()=>H.act('Race'),20);await H.playRace();await H.until(()=>H.act('Game'),30);await H.idle();ck('race_done');await H.still('R03_bedroom_car_on_track');
 await H.go('bathroom');await H.still('R04_bathroom_theo');await H.go('bedroom');
 await H.go('kitchen');ck('kitchen_start');await H.still('R05_kitchen_before_breakfast');
 for(const h of H.G().room.hotspots.filter(h=>h.kind==='container'))await H.hit(h.id);
 await H.idle();if(!H.store.get().flags.breakfastDone){await H.run(1)}ck('breakfast_done');await H.still('R06_kitchen_breakfast_served');
 await H.go('family_room');await H.still('R07_family_room');await H.hit('kitchen_door_key');await H.hit('basketball');await H.idle();ck('family_done');
 await H.go('kitchen');await H.go('backyard');await H.still('R08_backyard');ck('backyard_start');await H.hit('playhouse_key');
 await H.go('playhouse');await H.still('R09_playhouse');ck('playhouse_start');await H.hit('garage_key');await H.idle();ck('tea_ready');
 await H.hit('tea_set');await H.until(()=>H.act('Tea'),20);await H.playTea();await H.until(()=>H.act('Game'),30);await H.idle();ck('tea_done');
 await H.go('backyard');await H.go('kitchen');await H.go('family_room');await H.go('garage');await H.still('R10_garage');ck('garage_start');
 await H.hit('basketball');await H.hit('stomp_rocket');await H.idle();ck('memory_ready');
 await H.hit('shelves');await H.until(()=>H.act('Memory'),20);await H.playMemory();await H.until(()=>H.act('Game'),30);await H.idle();ck('memory_done');
 await H.go('family_room');await H.go('kitchen');await H.go('backyard');ck('rocket_ready');
 await H.go('sport_court');await H.still('R11_sport_court');ck('hoops_ready');await H.hit('hoop_low');await H.playHoops();await H.idle();ck('hoops_done');
 await H.go('backyard');await H.go('playhouse');await H.go('playground');await H.still('R12_playground');ck('slide_ready');
 await H.hit('slide');await H.until(()=>H.act('Slide'),20);await H.playSlide();await H.until(()=>H.act('Game'),30);await H.idle();ck('slide_done');
 await H.go('playhouse');await H.go('backyard');const l=H.G().room.hotspots.find(h=>h.game==='rocket');log.push([l.id,0]);await H.hit(l.id);await H.playRocket(6);await H.idle();ck('rocket_done');await H.still('R13_backyard_rocket_on_launcher');
 await H.exit('kitchen');await H.until(()=>H.act('Foyer'),20);ck('ending');await H.until(()=>H.act('Intro'),90);log.push(['back at title',Math.round((H.t-t0)/1000)]);
 }catch(e){log.push(['ERR '+e.message+' room '+H.store.get().currentRoom,0])}
 return{cp,log}});
fs.writeFileSync(W+'/cp.json',JSON.stringify(steps.cp));console.log(steps.log.map(l=>l.join(' ')).join('\n'));
await browser.close();srv.close();process.exit(0)
