// in-page mini-game players; every input is a mouse event on the canvas
H.mods=async()=>{H.bb=await import('/src/puzzles/basketball.ts');H.race=await import('/src/puzzles/race.ts');H.sl=await import('/src/puzzles/slide.ts');};
H.playRace=async()=>{const s=()=>H.S('Race');await H.until(()=>s().running,20);let i=0;
 while(H.act('Race')&&!s().race?.won){const r=s().race;const L=H.race.LAP_LENGTH;const w=((r.s%L)+L)%L;
  const d=((H.race.BOOSTER_S.from-w)%L+L)%L; if(r.boosterLeft<=0.1&&(d<r.v*0.8||w>=H.race.BOOSTER_S.from&&w<=H.race.BOOSTER_S.to)&&r.v<540&&r.v>0)await H.click(471,440);
  else if(r.v<170&&!H.race.inLoop(r.s))await H.click(399,440); else await H.step(); if(++i>4000)throw new Error('race stuck')}};
H.playSlide=async(dodge=true)=>{const s=()=>H.S('Slide');await H.until(()=>s().running,20);const a=s().attempt;
 while(H.act('Slide')&&s().running&&s().attempt===a){if(dodge){const t=s().now;const obs=s().course.obstacles.map(o=>({o,d:H.sl.obstacleD(o,t)})).filter(e=>e.d<0.95&&(H.sl.RIDER_D-e.d)/e.o.speed<0.75);
   const bad=new Set(obs.map(e=>e.o.lane));const l=s().lane;if(bad.has(l)){const c=[-1,0,1].filter(k=>!bad.has(k)).sort((a,b)=>Math.abs(a-l)-Math.abs(b-l))[0];if(c!==undefined){await H.click(c<l?200:440,200);continue}}}
  await H.step()}};
H.playMemory=async(mis=false)=>{const s=()=>H.S('Memory');await H.until(()=>s().running,20);const ok=()=>s().running&&!s().settling;const cl=async i=>{const r=s().views[i].rect;await H.click(r.centerX,r.centerY)};
 while(s().running){await H.until(()=>ok()||!s().running,15);if(!s().running)break;const b=s().state.boxes;const c=b.map((x,i)=>[x,i]).filter(([x])=>x.state==='closed');if(!c.length){await H.step();continue}
  const [x,i]=c[0];let m;if(mis){m=c.find(([y])=>y.item!==x.item)[1];mis=false}else m=c.find(([y,j])=>y.item===x.item&&j!==i)[1];await cl(i);await H.run(.35);await cl(m);await H.run(.35)}};
H.playTea=async(errs=[])=>{const s=()=>H.S('Tea');await H.until(()=>s().running,25);const pot=async z=>{const r=s().pots.find(p=>p.size===z).rect;await H.click(r.centerX,r.centerY);await H.run(.5)};const cup=async i=>{const r=s().cups[i].rect;await H.click(r.centerX,r.centerY)};
 const rdy=()=>H.until(()=>!s().running||!s().settling,25);
 while(s().running){await rdy();if(!s().running)break;const cs=s().state.cups;
  if(errs[0]==='short'){const i=cs.findIndex(c=>c.value===3&&!c.filled||c.value===4&&!c.filled);if(i>=0){errs.shift();await pot(cs[i].value===3?2:3);await cup(i);await H.run(.1);continue}}
  if(errs[0]==='over'){const i=cs.findIndex(c=>c.value===2&&!c.filled);if(i>=0){errs.shift();await pot(3);await cup(i);await H.run(.1);continue}}
  const i=cs.findIndex(c=>c.filled<c.value);if(i<0){await H.step();continue}const left=cs[i].value-cs[i].filled;await pot(left%2?3:2);await cup(i);await H.run(.1)}};
H.shoot=async(off=0)=>{const b=()=>H.G().basketball;await H.until(()=>b().phase==='aim'||b().phase==='idle',40);if(b().phase==='idle')return;const g=b().game,h=H.bb.HOOPS[g.hoop];const p=H.bb.perfectPower(H.bb.handOf(g.stands[g.hoop]),h.rim)+off;H.down(300,200);while(b().phase==='charge'&&b().power<p-1/60/h.meterSeconds)await H.step();H.up(300,200);await H.until(()=>b().phase!=='flight',20)};
H.playHoops=async(offs=[])=>{const b=()=>H.G().basketball;await H.until(()=>b().phase==='aim',40);while(b().phase!=='idle'){await H.shoot(offs.shift()??0);await H.until(()=>b().phase!=='between',40)}};
H.playRocket=async(every=3)=>{const r=()=>H.G().rocket;await H.until(()=>r().phase==='charge',40);let i=0;while(r().phase==='charge'){if(i++%every===0){H.down(300,200);H.up(300,200)}await H.step()}};
H.load=async(st,data)=>{H.g.scene.getScenes(true).forEach(s=>H.g.scene.stop(s.scene.key));H.store.set(structuredClone(st));H.g.scene.start('Game',data);await H.run(.1)};
