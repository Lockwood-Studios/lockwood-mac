import http from 'http'; import fs from 'fs'; import path from 'path';
import { chromium } from 'playwright-core';
export const HERE=import.meta.dirname; export const W=path.resolve(process.env.AUDIT_OUT); fs.mkdirSync(W+"/stills",{recursive:true}); fs.mkdirSync(W+"/frames/A01_power_on",{recursive:true});
const CDP=process.env.CDP;
export const srv=http.createServer((q,s)=>{const u=new URL(q.url,'http://x');s.setHeader('Access-Control-Allow-Origin','*');s.setHeader('Access-Control-Allow-Headers','*');
 if(q.method==='OPTIONS')return s.end(); const b=[];q.on('data',d=>b.push(d));q.on('end',()=>{const p=path.join(W,u.searchParams.get('p'));fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,Buffer.concat(b));s.end('ok')})});
export async function open(url='http://127.0.0.1:'+(process.env.GAME_PORT||24000)+'/',vp={width:1280,height:1000},port=+(process.env.RIG_PORT||24001)){
 await new Promise(r=>srv.listen(port,'127.0.0.1',r));
 const browser=await chromium.connectOverCDP(CDP); const ctx=await browser.newContext({viewport:vp}); const page=await ctx.newPage();
 page.on('pageerror',e=>console.log('PAGEERROR',e.message)); page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log('CON',m.text().slice(0,200))});
 await page.addInitScript((port)=>{
  const H=window.H={virt:false,t:0,rec:null,n:0,log:[],pend:[]}; const real=Date.now.bind(Date); Date.now=()=>H.virt?Math.floor(H.t):real();
  const RD=Date;window.Date=class extends RD{constructor(...a){a.length?super(...a):super(H.virt?Math.floor(H.t):real())}};window.Date.now=()=>H.virt?Math.floor(H.t):real();let th; Object.defineProperty(window,'__theo',{get:()=>th,set:v=>{th=v;H.g=v.game;H.store=v.store;H.g.loop.stop();H.t=real();H.gt=H.g.loop.time||performance.now();H.virt=true;}});
  const mc=new MessageChannel(); let q=[]; mc.port1.onmessage=()=>q.shift()?.(); const tick=()=>new Promise(r=>{q.push(r);mc.port2.postMessage(0)});
  const c2=document.createElement('canvas');c2.width=640;c2.height=480;const x2=c2.getContext('2d');
  H.post=(p)=>new Promise(r=>c2.toBlob(b=>fetch(`http://127.0.0.1:${port}/?p=${p}`,{method:'POST',body:b}).then(r),'image/png'));
  H.S=k=>H.g.scene.getScene(k); H.act=k=>H.g.scene.isActive(k); H.G=()=>H.S('Game');
  H.step=async()=>{const d=1000/30;H.t+=d;H.gt+=d;H.g.step(H.gt,d);
    if(H.rec){H.logpos();x2.drawImage(H.g.canvas,0,0,640,480);H.pend.push(H.post(`frames/${H.rec}/${String(H.n++).padStart(5,'0')}.png`));if(H.pend.length>12){await Promise.all(H.pend);H.pend=[]}}
    await tick();await tick();};
  H.logpos=()=>{const o=[];for(const s of H.g.scene.getScenes(true)){const c=s.cameras.main;const w=l=>{for(const k of l){const t=k.texture?.key;if(t&&k.visible&&k.width<200&&!/^(slot|mote|backpack|fade|[0-9a-f-]{36})/.test(t))o.push([t,k.frame?.name,Math.round(k.x-c.scrollX*(k.scrollFactorX??1)),Math.round(k.y-c.scrollY*(k.scrollFactorY??1)),Math.round(k.displayWidth),Math.round(k.displayHeight),k.originY])}};w(s.children.list)}H.pos.push(o)};
  H.start=id=>{H.rec=id;H.n=0;H.pos=[];H.log.push([id,H.t])}; H.stop=async()=>{await Promise.all(H.pend);H.pend=[];const n=H.n;const id=H.rec;H.rec=null;await fetch(`http://127.0.0.1:${port}/?p=pos/${id}.json`,{method:'POST',body:JSON.stringify(H.pos)});return n};
  H.still=async id=>{const r=H.rec;H.rec=null;H.g.step(H.gt,0);x2.drawImage(H.g.canvas,0,0,640,480);await H.post(`stills/${id}.png`);H.rec=r};
  H.ev=(t,x,y)=>{const c=H.g.canvas,r=c.getBoundingClientRect();c.dispatchEvent(new MouseEvent(t,{bubbles:true,cancelable:true,view:window,button:0,buttons:t==='mousedown'?1:0,clientX:r.left+x*r.width/640,clientY:r.top+y*r.height/480}))};
  H.move=(x,y)=>H.ev('mousemove',x,y); H.down=(x,y)=>{H.move(x,y);H.ev('mousedown',x,y)}; H.up=(x,y)=>H.ev('mouseup',x,y);
  H.click=async(x,y)=>{H.down(x,y);await H.step();H.up(x,y);await H.step()};
  H.run=async s=>{for(let i=0;i<Math.round(s*30);i++)await H.step()};
  H.until=async(f,max=60)=>{for(let i=0;i<max*30;i++){if(f())return true;await H.step()}throw new Error('timeout '+f)};
  H.idle=()=>H.until(()=>H.act('Game')&&!H.G()._busy&&!H.G().capture,90);
  H.spot=id=>{const h=H.G().room.hotspots.find(h=>h.id===id);const z=h.parts?.[0]??h.zone;return[z.x+z.w/2,z.y+z.h/2]};
  H.hit=async id=>{await H.idle();const[x,y]=H.spot(id);await H.click(x,y)};
  H.exit=async to=>{await H.idle();const e=H.G().room.exits.find(e=>e.to===to);if(!e)throw new Error('no exit '+to);await H.click(e.zone.x+e.zone.w/2,e.zone.y+e.zone.h/2)};
  H.go=async to=>{await H.exit(to);await H.until(()=>H.G().room?.id===to||!H.act('Game'),40);await H.idle()};
 },port);
 await page.goto(url); return{browser,ctx,page};
}
