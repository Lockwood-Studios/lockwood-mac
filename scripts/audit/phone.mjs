import {open,srv,W} from './drv.mjs';
const {browser,ctx,page}=await open(undefined,{width:844,height:390},24031);
for(const [n,w,h] of [['S40_phone_landscape',844,390],['S41_phone_portrait',390,844],['S42_desktop_off_1440x900',1440,900]]){await page.setViewportSize({width:w,height:h});await page.waitForTimeout(500);await page.screenshot({path:`${W}/stills/${n}.png`})}
await page.setViewportSize({width:1440,height:900});await page.waitForTimeout(300);await page.mouse.click(700,400);let i=0;const t=Date.now();const p=[];
while(Date.now()-t<3200&&!(await page.evaluate(()=>!!window.H?.virt))){await page.screenshot({path:`${W}/frames/A01_power_on/n${String(i++).padStart(3,'0')}_${Date.now()-t}ms.png`})}
await page.evaluate(()=>H.run(3)).catch(e=>console.log(e.message));await page.screenshot({path:`${W}/frames/A01_power_on/n${String(i++).padStart(3,'0')}_after.png`});
for(const [n,w,h] of [['S43_phone_landscape_on',844,390],['S44_phone_portrait_on',390,844]]){await page.setViewportSize({width:w,height:h});await page.waitForTimeout(500);await page.evaluate(()=>H.run(.2));await page.screenshot({path:`${W}/stills/${n}.png`})}
await browser.close();srv.close();process.exit(0)
