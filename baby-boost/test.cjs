const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path')
;(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROMIUM})
try{
const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
p.on('pageerror',e=>{throw e});p.on('console',m=>console.log(m.text()))
await p.route('https://test.invalid/**',r=>r.fulfill({path:path.join(__dirname,new URL(r.request().url()).pathname)}))
await p.goto('https://test.invalid/index.html')
const shot=async name=>{if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+name+'.jpg'})}
const wait=phase=>p.waitForFunction(s=>window.eval('phase')===s,phase,{timeout:6000})
await wait('cry');await shot('start')
await p.tap('#lift');await wait('hands');await shot('hands');await p.tap('#lift');await p.waitForTimeout(968);await shot('highcg')
await wait('title');await p.waitForTimeout(500);await shot('titleboost')
for(const [width,height] of [[320,568],[360,640],[375,667],[430,932],[844,390],[1280,900],[390,844]]){
 await p.setViewportSize({width,height});await p.waitForTimeout(100)
 const box=s=>p.locator(s).boundingBox()
 const scene=await box('.scene'),canvas=await box('#lcd'),btn=await box('#boost')
 assert.equal(canvas.width,scene.width-2);assert.equal(canvas.height,scene.height-2)
 assert(btn.y+btn.height<=height&&canvas.y>=0)
 assert(await p.evaluate(()=>scrollY===0&&g.x===0&&g.score===30&&document.querySelector('.tabs').inert))
 if(width===375)await shot('small')
}
const cd=await p.context().newCDPSession(p)
const btn=await p.locator('#boost').boundingBox()
const touch=(type,y=btn.y+60)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints:['touchStart','touchMove'].includes(type)?[{x:185,y}]:[]})
await touch('touchStart');await p.waitForTimeout(230);await shot('raceboost')
const y=await p.evaluate(()=>g.y);assert(y<108)
await touch('touchEnd');await p.waitForTimeout(425);assert(await p.evaluate(()=>g.y)>y)
await touch('touchStart');await touch('touchMove',200);await touch('touchCancel')
assert(await p.evaluate(()=>owner===null&&scrollY===0))
await p.waitForFunction(()=>g.time>=split);await shot('speed')
await wait('result');await shot('clear')
await wait('rest');await shot('rest')
assert(await p.evaluate(()=>!document.querySelector('.tabs').inert&&parseInt(document.querySelector('#mood').style.width)===g.score))
await p.tap('#retry');await wait('cry')
console.log('touch, cancellation, layout, full cycle, retry OK')
await p.evaluate(()=>{if(!document.fonts.check('16px Dot'))throw Error('font not loaded')})
const result=await p.evaluate(()=>{
 let min=100, hits=0, count=0
 for(let seed=0;seed<20;seed++)for(let round=0;round<20;round++){
  const run=newRun(seed,round)
  for(let i=0;i<1801&&!run.done;i++){
   if(i%10===0){
    const target=run.center(distance(run.time+.09))
    run.held=run.y+run.v*.074>=target
   }
   step(run,run.held,1/120,k=>{if(k==='hit')hits++;if(k==='heart')count++})
  }
  min=Math.min(run.score,min)
 }
 const probe=newRun(5,0);probe.hearts=[{x:0,y:108,taken:false}];let pickups=0;for(let i=0;i<10;i++)step(probe,false,.005,k=>{if(k==='heart')pickups++});if(pickups!==1||probe.score!==40)throw Error('pickup');
 const limits=newRun(0,1);limits.score=20;limits.y=60;step(limits,true,.01,()=>{});if(limits.score!==15)throw Error('minimum');limits.y=108;step(limits,true,.01,()=>{});limits.score=95;limits.hearts=[{x:limits.x,y:108,taken:false}];step(limits,true,.01,()=>{});if(limits.score!==100)throw Error('maximum')
 const a=newRun(57,1),b=newRun(57,1),d=newRun(57,2)
 const same=JSON.stringify(a.hearts)===JSON.stringify(b.hearts),different=JSON.stringify(a.hearts)!==JSON.stringify(d.hearts)
 let contacts=0
 for(let i=0;i<600;i++)step(a,true,1/120,k=>{if(k==='hit')contacts++})
 changeMood(a,-1000);let low=a.score;changeMood(a,1000)
 enter('title');enter('play')
 while(!g.done)step(g,g.y+g.v*.074>=g.center(distance(g.time+.09)),1/120,emit)
 return {min,hits,count,contacts,low,max:a.score,same,different,score:g.score,time:g.time}
})
console.log(result);await shot('perfect')
assert.deepEqual(result,{min:100,hits:0,count:3600,contacts:1,low:15,max:100,same:true,different:true,score:100,time:15})
}finally{await b.close()}
})()
