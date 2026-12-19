const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('assert/strict')
;(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROMIUM})
try{
const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
const errors=[]
p.on('pageerror',e=>{console.log(e.message,e.stack?.slice(0,350));errors.push(e.message)})
p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,150))})
await p.route('https://test.invalid/**',r=>r.fulfill({path:path.join(process.cwd(),new URL(r.request().url()).pathname)}))
await p.addInitScript(items=>{
 window.sounds=[]
 const proto=AudioBufferSourceNode.prototype,orig=proto.start
 proto.start=function(...args){
  sounds.push([items.findIndex(x=>Math.abs(x.seconds-this.buffer.duration)<.0001),this.context.currentTime,args[1]||0])
  return orig.apply(this,args)
 }
},JSON.parse(fs.readFileSync('baby-boost/manifest.json')))
await p.goto('https://test.invalid/kioku_alpha084.html')
const shot=name=>process.env.SHOTS&&p.screenshot({path:path.join(process.env.SHOTS,name+'.jpg')})
const info=()=>p.evaluate(()=>[screen,S.mood,S.sleep,S.energy,S.turn,S.boostUsed,S.boostPending,S.msg,S.talk81.length,S.end,sounds])
await p.evaluate(()=>{
 const p={mode:'child',horror:true,baby:'2026-01-02',mom:'',dad:'',name:'試験もも',gender:'女の子'}
 D={p,profileVersion:2,menuVersion:16,known:[],darkKnown:[],awards:[],ends:[],visits:0,total:0,intro:true,session:null,last:null,book:false,dailyKnown:[]}
 P=profile(p);buy(false,100);S.mood=31;S.streak=4;S.odd=2;S.hintSeen=true;S.darkStory='visitor';save();go('play')
})
console.log(await info())
await p.locator('.choices button[onclick^="ask("]').first().tap({timeout:3000})
console.log(await info())
await p.waitForSelector('#lift',{timeout:5000})
assert(await p.evaluate(()=>S.mood<30&&S.mood>0&&S.odd===2&&S.hintSeen))
await shot('cry')
const snapshot=()=>p.evaluate(()=>{const {mood,boostPending,boostReturnTurn,msg,who,...rest}=S;return JSON.stringify(rest)})
const before=await snapshot()
assert(await p.evaluate(()=>{render();for(const el of document.querySelectorAll('.tabs button,.choices button,.playfoot button')){if(!el.disabled)return false;el.click()}return document.querySelectorAll('#lift').length===1&&rescuing}))
await p.tap('#lift');await p.waitForSelector('#lift');await shot('hands');await p.tap('#lift')
await p.waitForSelector('#boost');await p.waitForTimeout(600);await shot('title')
const cdp=await p.context().newCDPSession(p)
const pos=await p.locator('#boost').boundingBox()
const touch=type=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchStart'?[{x:170,y:pos.y+45}]:[]})
await touch('touchStart');await p.waitForTimeout(850);await touch('touchCancel')
assert(await p.evaluate(()=>!document.querySelector('#boost').classList.contains('down')&&scrollY===0))
await shot('race')
const pause=await p.evaluate(()=>{
 Object.defineProperty(document,'hidden',{configurable:true,value:true})
 document.dispatchEvent(new Event('visibilitychange'))
 return performance.now()
})
await p.waitForTimeout(400)
const resumed=await p.evaluate(()=>{
 delete document.hidden
 document.dispatchEvent(new Event('visibilitychange'))
 return performance.now()
})
await p.waitForTimeout(250)
const music=await p.evaluate(()=>sounds.filter(e=>e[0]===0))
assert(music.length===2&&music[1][2]>0)

await p.waitForFunction(()=>sounds.some(x=>[7,8,11].includes(x[0])),null,{timeout:22000})
await shot('result')
await p.waitForFunction(()=>!rescuing)
await p.evaluate(()=>{
 const canvas=document.querySelector('.baby-art canvas')
 const ctx=canvas.getContext('2d'),draw=ctx.drawImage
 window.blinked=false
 ctx.drawImage=function(img,x,y,...args){
  if(img.width<100&&y>=70&&y<145)window.blinked=true
  return draw.call(this,img,x,y,...args)
 }
})
await p.waitForFunction(()=>window.blinked,null,{timeout:6500})
assert(await p.evaluate(()=>document.querySelector('.baby-art canvas').dataset.pose==='normal'))
await shot('rest');console.log(await info());assert.equal(before,await snapshot())
const [score,log]=await p.evaluate(()=>[S.mood,S.talk81.length])
assert(score>=15&&log===1)
const events=await p.evaluate(()=>sounds)
assert.deepEqual(events.map(e=>e[0]).filter(n=>![4,5].includes(n)),[1,2,0,3,0,6,11,9,10])
for(const [n,t] of [[6,10.5],[11,15]])assert(Math.abs(events.find(e=>e[0]===n)[1]-events[2][1]-t-(resumed-pause)/1000)<.35)
await p.reload();await p.evaluate(()=>resume());console.log(await info())
assert(await p.evaluate(score=>S.boostUsed&&!S.boostPending&&S.mood===score&&!rescuing&&S.talk81.length===1,score))
await p.tap('.logOpen81');await p.waitForSelector('#log81');await p.keyboard.press('Escape')
await p.evaluate(()=>{S.mood=0;afterTurn()})
assert(await p.evaluate(()=>S.end==='cry'&&screen==='closing'))
await p.evaluate(()=>{buy(false,20);go('play');S.mood=0;afterTurn()})
assert(await p.evaluate(()=>rescuing&&JSON.parse(localStorage.getItem(KEY)).session.boostPending))
await p.reload();await p.evaluate(()=>resume());console.log(await info())
assert(await p.evaluate(()=>S.boostUsed&&!S.boostPending&&S.mood===15&&!rescuing&&screen==='play'))
assert.deepEqual(errors,[])
console.log('PASS')
}finally{await b.close()}
})()
