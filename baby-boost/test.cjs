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
 assert(await p.evaluate(()=>scrollY===0&&g.x===0&&g.score===0&&document.querySelector('.tabs').inert))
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
await wait('result');assert(await p.evaluate(()=>g.score>=15&&g.score<100));await shot('clear')
await wait('rest');await shot('rest')
assert(await p.evaluate(()=>!document.querySelector('.tabs').inert&&parseInt(document.querySelector('#mood').style.width)===g.score))
await p.tap('#retry');await wait('cry')
console.log('touch, cancellation, layout, full cycle, retry OK')
await p.evaluate(()=>{if(!document.fonts.check('16px Dot'))throw Error('font not loaded')})
const result=await p.evaluate(()=>{
 const histogram={},orders=new Set()
 if(split!==10.5||C.duration-split!==4.5||distance(split)!==882||end!==1638)throw Error('phase timing')
 let lastPickup=0,minSpacing=Infinity,defended=0
 let minLead=Infinity,maxAhead=0,top=Infinity,bottom=0
 const arrival=x=>x<=distance(split)?x/C.speed:split+(x-distance(split))/(C.speed*C.ratio)
 if(viewDistance!==143||C.halfWidth!==54||C.speed!==84||C.ratio!==2)throw Error('camera or speed')
 for(let seed=0;seed<20;seed++)for(let round=0;round<20;round++){
  const run=validatedCourse(seed,round)
  if(!run||run.score!==0||run.hearts.some(h=>h.taken))throw Error('invalid course')
  if(run.sections.at(-1)!=='sprint'||new Set(run.sections).size!==7)throw Error('terrain')
  orders.add(run.sections.join())
  for(let x=0;x<=Math.ceil(end);x++){
   const axis=run.center(x),half=halfWidthAt(x)
   if(Math.abs(half-(x<882?54:35.1))>1e-9)throw Error('rail width')
   top=Math.min(top,Math.round((axis-half)/2)*2-3)
   bottom=Math.max(bottom,Math.round((axis+half)/2)*2+3)
  }
  if(run.hearts.length!==10)throw Error('heart count')
  for(const [i,h] of run.hearts.entries()){
   if(h.x+C.pickup>=distance(split))throw Error('late heart')
   if(i)minSpacing=Math.min(minSpacing,h.time-run.hearts[i-1].time)
   const firstView=Math.max(0,h.x+C.heartHalfSize-viewDistance)
   minLead=Math.min(minLead,h.time-arrival(firstView))
   // The maximum ahead occurs at the first visible pixel of a heart.
   const camera=Math.max(0,h.x-C.heartHalfSize-viewDistance)
   const visible=run.hearts.filter(item=>item.x>=camera&&item.x<=camera+viewDistance+C.heartHalfSize)
   maxAhead=Math.max(maxAhead,visible.length)
  }
  const best=simulate(run,true),central=simulate(run,false)
  // Replay through both phases without resetting vertical speed at the switch.
  let held=true,switches=0
  for(let frame=0;!run.done;frame++){
   if(frame&&frame%10===0)held=routeInput(run,true)
   step(run,held,1/120,event=>{
    if(event==='speed'){
     switches++
     if(run.score!==100||run.time-split>1/120)throw Error('handoff')
    }
    if(event==='heart')lastPickup=Math.max(lastPickup,run.time)
    if(event==='hit')throw Error('contact on perfect route')
   })
  }
  if(switches!==1||run.score!==100||run.time!==15)throw Error('sprint')
  defended++
  if(best.score!==100||best.hits||best.collected!==10||central.collected>5)throw Error('balance')
  histogram[central.collected]=(histogram[central.collected]||0)+1
 }
 if(lastPickup>=split||minSpacing<.90)throw Error("heart timing")
 if(top<25||bottom>=191||maxAhead>2||minLead<.9)throw Error('unsafe layout or visibility')
 console.log(JSON.stringify({histogram,defended,lastPickup,minSpacing,orders:orders.size,minLead,maxAhead,top,bottom}))
 // The same 30px offset fits before the gate and hits either wall after it.
 for(const side of [-1,1]){
  const gate=newRun(57,0)
  gate.score=100;gate.time=split-.012;gate.y=108+side*30
  step(gate,false,.008,()=>{})
  if(gate.score!==100)throw Error('early narrowing')
  step(gate,false,.008,()=>{})
  if(gate.score!==90||gate.contact!==side)throw Error('late narrowing')
 }
 const sprint=newRun(57,0)
 sprint.time=split;sprint.score=100;sprint.y=52
 step(sprint,true,1/120,()=>{})
 if(sprint.score!==90)throw Error('sprint penalty')
 const probe=newRun(5,0)
 probe.hearts=[{x:0,y:108,taken:false}]
 let pickups=0
 for(let i=0;i<10;i++)step(probe,false,.005,k=>{if(k==='heart')pickups++})
 if(pickups!==1||probe.score!==10)throw Error('pickup')
 const limits=newRun(0,1)
 limits.score=20;limits.y=60
 step(limits,true,.01,()=>{})
 if(limits.score!==10)throw Error('penalty')
 for(const n of [0,10,20,90,100]){
  const finish=newRun(57,1)
  finish.score=n;finish.time=C.duration-.001;finish.hearts=[]
  step(finish,false,.01,()=>{})
  if(!finish.done||finish.rawScore!==n||finish.score!==Math.max(15,n))throw Error('floor')
 }
 const a=newRun(57,1),b=newRun(57,1),d=newRun(57,2)
 const same=JSON.stringify(a.hearts)===JSON.stringify(b.hearts),different=JSON.stringify(a.hearts)!==JSON.stringify(d.hearts)
 let contacts=0
 for(let i=0;i<120;i++)step(a,true,1/120,k=>{if(k==='hit')contacts++})
 changeMood(a,-1000);let low=a.score;changeMood(a,1000)
 enter('title');enter('play')
 let held=true
 for(let i=0;!g.done;i++){
  if(i&&i%10===0)held=routeInput(g,true)
  step(g,held,1/120,emit)
 }
 return {contacts,low,max:a.score,same,different,score:g.score,time:g.time}
})
console.log(result);await shot('perfect')
assert.deepEqual(result,{contacts:1,low:0,max:100,same:true,different:true,score:100,time:15})
}finally{await b.close()}
})()
