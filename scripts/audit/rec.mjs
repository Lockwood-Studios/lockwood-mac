import {open,srv,W,HERE} from './drv.mjs'; import fs from 'fs';
const g=process.argv[2], port=(+process.env.GAME_PORT||24000)+10+'ABCDEFGHIJKL'.indexOf(g); const cp=JSON.parse(fs.readFileSync(W+'/cp.json'));
const {browser,page}=await open(undefined,{width:1000,height:800},port);
await page.waitForSelector('#power'); await page.waitForTimeout(300); await page.mouse.click(500,300); await page.waitForFunction(()=>window.H?.virt);
await page.addScriptTag({path:HERE+'/games.js'});
const T={
A:async cp=>{const R=H.R;
 await H.run(3);await H.click(320,300);await H.run(1.5);
 await H.click(320,438);await H.run(.2);await H.still('S05_settings');await H.click(320,280);await H.run(.3);await H.still('S06_settings_crt_off');await H.click(320,280);await H.run(.2);await H.click(320,420);await H.run(1.5);
 await H.click(320,402);await H.run(.2);await H.still('S07_load_game_no_save');await H.click(320,420);await H.run(1.5);
 await R('A04_story_cards',async()=>{await H.click(320,366);await H.until(()=>H.act('Game'),30)});
 await R('A05_wake_up',async()=>{await H.idle();await H.run(.5)});
 await H.click(580,456);await H.run(1.5);await H.still('S08_menu_with_save');await H.click(320,366);await H.run(.2);await H.still('S09_confirm_new_game');await H.click(415,270);await H.run(.2);await H.click(320,402);await H.run(.2);await H.still('S10_load_game_with_save');
 await H.load(cp.rocket_done);await H.idle();
 await H.exit('kitchen');await H.until(()=>H.act('Foyer'),20);
 await R('A38_ending_foyer',async()=>{let k=0;await H.until(()=>{k++;return k===30*9},20);await H.still('S35_foyer_parents_line');await H.until(()=>H.act('Intro'),90);await H.run(1.5)});
},
B:async cp=>{const R=H.R;
 await H.load(cp.bedroom_start);await H.idle();await R('A06_theo_idle',()=>H.run(4));
 await H.run(25);await R('A07_hint_glints_and_spoken_hint',async()=>{await H.until(()=>H.G().glints.length>0,8);await H.run(4)});await H.run(20);await R('A07b_spoken_hint',async()=>{await H.until(()=>!!H.G().dialogue.container,20);await H.run(5)});
 await R('A08_pick_up_backpack',async()=>{await H.hit('backpack');await H.idle()});
 await R('A09_theo_walk_and_pick_up_item',async()=>{await H.hit('toy_car');await H.idle()});
 await R('A10_room_change_dither_fade',async()=>{await H.go('bathroom');});
 await R('A11_bathroom_ambient',()=>H.run(9));
 await H.load(cp.race_done);await H.idle();await R('A12_bedroom_ambient',()=>H.run(6));
},
C:async cp=>{const R=H.R;await H.load(cp.race_ready);await H.idle();await H.hit('race_track');await H.until(()=>H.act('Race'),20);
 await H.until(()=>H.S('Race').running,20);await H.still('S20_race');await R('A20_race_stop_without_boost',async()=>{for(let i=0;i<6;i++){await H.click(399,440);await H.run(.3)}await H.until(()=>!!H.S('Race').dialogue.container,20);await H.run(2)});},
K:async cp=>{const R=H.R;await H.load(cp.race_ready);await H.idle();await H.hit('race_track');await H.until(()=>H.act('Race'),20);
 await R('A21_race_full_win',async()=>{await H.playRace();await H.until(()=>H.act('Game'),30);await H.run(2)});},
L:async cp=>{const sp=await import('/src/puzzles/spots.ts');const rm=await import('/src/data/rooms/index.ts');
 const base=structuredClone(cp.race_done);base.pickedUp=[];base.inventory=[];base.flags={hasBackpack:true,breakfastDone:true,basketballHunt:true};base.lucyJoined=true;base.unlocked=structuredClone(cp.ending.unlocked);
 const out=[];for(const [room,ids] of [['bedroom',['toy_car','basketball']],['family_room',['kitchen_door_key','basketball']],['garage',['basketball','stomp_rocket']],['playhouse',['garage_key']]]){
  const need=new Set(ids.flatMap(i=>[0,1,2].map(k=>i+k)));for(let seed=1;need.size&&seed<400;seed++){const r=sp.placeRoom(rm.getRoom(room),seed);const orig=rm.getRoom(room);const have=ids.map(i=>{const h=r.hotspots.find(h=>h.id===i),o=orig.hotspots.find(h=>h.id===i);return i+o.spots.findIndex(s=>s.zone.x===h.zone.x&&s.zone.y===h.zone.y)});
   if(!have.every(h=>need.has(h)))continue;have.forEach(h=>need.delete(h));await H.load({...structuredClone(base),seed,currentRoom:room,previousRoom:null},{afterMinigame:true});await H.idle();await H.run(.8);const n='P_'+room+'_'+have.join('+');await H.still(n);out.push([n,ids.map(i=>r.hotspots.find(h=>h.id===i).zone)])}}
 // hud: every item in the bag, tooltip and detail strip
 const all=['spoon','bowl','cereal','milk','basketball','stomp_rocket','kitchen_door_key','garage_key','playhouse_key','toy_car'];
 for(const [n,set] of [['a',all.slice(0,8)],['b',all.slice(4)]]){const st=structuredClone(base);st.currentRoom='kitchen';st.inventory=set.map(i=>({item:i,count:i==='basketball'?3:1}));await H.load(st);await H.idle();await H.run(1);await H.still('S30_backpack_full_'+n);
  for(let i=0;i<set.length;i++){const hud=H.S('Hud');const im=hud.slotLayer.list.find(o=>o.texture?.key==='item_'+set[i]);await H.click(im.x,im.y);await H.run(.1);await H.still('U_detail_'+set[i]);await H.click(im.x,im.y)}}
 const C=await import('/src/systems/Cursor.ts');const cur={};for(const k of ['look','talk','grab','wait','play','play_done','ball','rocket','teapot','arrow_up','arrow_down','arrow_left','arrow_right','arrow_up_locked','arrow_left_locked','arrow_right_locked','arrow_down_locked']){C.setCursor({input:{setDefaultCursor:c=>cur[k]=c}},k)}
 const tex=[];for(const k of ['mote','glint','glow','poof','slot','heart','obstacle_leaf','obstacle_mud','box_closed_1','box_open_1','box_closed_2','box_open_2'])if(H.g.textures.exists(k))tex.push([k,H.g.textures.getBase64(k)]);
 return {out,cur,tex,keys:H.g.textures.getTextureKeys(),anims:[...H.g.anims.anims.keys()]}},
D:async cp=>{const R=H.R;await H.load(cp.race_done);await H.idle();await R('A13_kitchen_first_visit_lucy_joins',async()=>{await H.go('kitchen')});
 await R('A14_kitchen_ambient_lucy_idle',()=>H.run(8));const names=[];
 const cs=H.G().room.hotspots.filter(h=>h.kind==='container');let i=0;for(const h of cs){const p=H.store.get().puzzles.breakfast?.placements[h.id];const nm='A15'+'abcdefghi'[i++]+'_'+h.id+'_'+(p?.item??p?.gag??'x');await R(nm,async()=>{await H.hit(h.id);await H.idle();if(['frog','mouse','ball','spider'].includes(p?.gag))await H.run(3)});names.push(nm)}return names;},
E:async cp=>{const R=H.R;await H.load(cp.breakfast_done);await H.idle();await R('A31_theo_and_lucy_walk_right',()=>H.go('family_room'));await R('A32_theo_and_lucy_walk_left',()=>H.go('kitchen'));await H.go('family_room');await R('A16_family_room_ambient_tv',()=>H.run(6));
 await R('A17_lucy_clap_on_pickup',async()=>{await H.hit('kitchen_door_key');await H.idle()});
 await H.load(cp.garage_start);await H.idle();await R('A18_garage_ambient_lamp_moth',()=>H.run(8));
 await H.load(cp.playhouse_start);await H.idle();await R('A19_playhouse_ambient',()=>H.run(20));},
F:async cp=>{const R=H.R;await H.load(cp.backyard_start);await H.idle();await R('A22_backyard_ambient',()=>H.run(24));await R('A33_mailbox_key',async()=>{await H.hit('playhouse_key');await H.idle()});
 await H.load(cp.slide_ready);await H.idle();await R('A24_playground_ambient_swing',()=>H.run(12));},
G:async cp=>{const R=H.R;await H.load(cp.tea_ready);await H.idle();await H.hit('tea_set');await H.until(()=>H.act('Tea'),20);await H.until(()=>H.S('Tea').running,20);await H.still('S21_tea');
 await R('A25_tea_party',async()=>{await H.playTea(['short','over']);await H.until(()=>H.act('Game'),30);await H.run(3)});},
H:async cp=>{const R=H.R;await H.load(cp.memory_ready);await H.idle();await H.hit('shelves');await H.until(()=>H.act('Memory'),20);await H.until(()=>H.S('Memory').running,20);await H.still('S22_memory');
 await R('A26_memory_boxes',async()=>{await H.playMemory(true);await H.until(()=>H.act('Game'),30);await H.run(3)});
 await H.load(cp.hoops_ready);await H.idle();await R('A23_sport_court_ambient',()=>H.run(20));},
I:async cp=>{const R=H.R;await H.load(cp.hoops_ready);await H.idle();await R('A27_hoops_short_long_made_win',async()=>{await H.hit('hoop_low');await H.playHoops([-.25,.3,0,0,0]);await H.run(2)});
 await H.load(cp.rocket_ready);await H.idle();await R('A28_rocket_first_launch',async()=>{await H.hit('stomp_rocket');await H.playRocket(3);await H.until(()=>H.G().rocket.phase==='idle',40);await H.run(1)});},
J:async cp=>{const R=H.R;await H.load(cp.slide_ready);await H.idle();await H.hit('slide');await H.until(()=>H.act('Slide'),20);
 await R('A29_slide_bumps_and_restart',async()=>{await H.playSlide(false);await H.until(()=>H.S('Slide').attempt===1,20);await H.run(1)});
 await R('A30_slide_full_win',async()=>{await H.playSlide();await H.until(()=>H.act('Game'),30);await H.run(3)});}
};
await page.evaluate(()=>{H.R=async(id,f)=>{H.start(id);try{await f()}finally{H.done=(H.done??[]);H.done.push([id,await H.stop()])}}});
const t0=Date.now();
const r=await page.evaluate(`(async()=>{await H.mods();try{const x=await (${T[g]})(${JSON.stringify(cp)});return [H.done,x]}catch(e){return ['ERR '+e.message,H.done]}})()`);
if(g==='L')fs.writeFileSync(W+'/L.json',JSON.stringify(r));
console.log(g,((Date.now()-t0)/1000).toFixed(0)+'s',JSON.stringify(r).slice(0,900)); await browser.close();srv.close();process.exit(0)
