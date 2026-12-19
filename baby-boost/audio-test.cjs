const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const fs=require('node:fs')
const crypto=require('node:crypto')
const manifest=require('./manifest.json')
for(const item of manifest){
 const wav=fs.readFileSync(path.join(__dirname,item.path))
 assert.equal(crypto.createHash('sha256').update(wav).digest('hex'),item.sha256)
 assert.equal(wav.readUInt32LE(24),item.sample_rate)
 assert.equal(wav.readUInt16LE(22),item.channels)
}
async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM})
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  let fail=false
  await p.route('https://test.invalid/**',r=>{
   const file=new URL(r.request().url()).pathname
   if(fail&&file.endsWith('.wav'))return r.abort()
   return r.fulfill({path:path.join(__dirname,file)})
  })
  // Observe actual Web Audio nodes, retaining the browser implementation.
  await p.addInitScript(items=>{
   window.events=[]
   window.connections=new WeakMap()
   const connect=AudioNode.prototype.connect
   AudioNode.prototype.connect=function(dest,...args){
    connections.set(this,dest)
    if(dest instanceof AudioDestinationNode)window.masterNode=this
    return connect.call(this,dest,...args)
   }
   const base=AudioBufferSourceNode.prototype
   for(const method of ['start','stop']){
    const original=base[method]
    base[method]=function(...args){
     const n=items.findIndex(x=>Math.abs(x.seconds-this.buffer.duration)<.0001)
     events.push({n,method,phase,time:g?.time,offset:args[1]||0,level:connections.get(this).gain.value,at:this.context.currentTime})
     return original.apply(this,args)
    }
   }
   const oscillator=AudioContext.prototype.createOscillator
   AudioContext.prototype.createOscillator=function(){
    events.push({n:-1})
    return oscillator.call(this)
   }
  },manifest)
  const wait=key=>p.waitForFunction(k=>window.eval('phase')===k,key,{timeout:23000})
  async function intro(){
   await wait('cry');await p.tap('#lift');await wait('hands');await p.tap('#lift')
   await wait('title');await p.waitForTimeout(900)
  }
  await p.goto('https://test.invalid/index.html')
  await intro()
  const logs=()=>p.evaluate(()=>events)
  const starts=list=>list.filter(e=>e.method==='start')
  assert.deepEqual(starts(await logs()).map(e=>e.n),[1,2])
  const session=await p.context().newCDPSession(p)
  const pos=await p.locator('#boost').boundingBox()
  const touch=type=>session.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchStart'?[{x:180,y:pos.y+42}]:[]})
  await touch('touchStart')
  await p.waitForTimeout(900)
  assert.deepEqual(starts(await logs()).map(e=>e.n),[1,2,0,3,5])
  await touch('touchEnd')
  await wait('rest')
  const first=await logs(),voices=starts(first)
  console.log('first run',voices.map(e=>[e.n,e.phase,e.time?.toFixed(3),e.at.toFixed(3)]))
  assert.equal(first.some(e=>e.n<0),false)
  assert.deepEqual(voices.filter(e=>e.n!==5&&e.n!==4).map(e=>e.n),[1,2,0,3,6,11,9,10])
  for(const e of voices){
   assert.ok(Math.abs(e.level-({0:.83,3:.75,4:.95,6:.9}[e.n]??1))<1e-5)
  }
  const music=voices.find(e=>e.n===0)
  assert.equal(music.time,0)
  assert.ok(Math.abs(voices.find(e=>e.n===6).at-music.at-10.5)<.20)
  assert.ok(Math.abs(voices.find(e=>e.n===11).at-music.at-15)<.20)
  assert.ok(first.filter(e=>e.n===0&&e.method==='stop').every(e=>e.time===15))
  assert.ok(Math.abs(voices.find(e=>e.n===6).time-10.5)<.009)
  assert.equal(voices.find(e=>e.n===11).time,15)
  assert.equal(voices.find(e=>e.n===9).phase,'off')
  assert.equal(voices.find(e=>e.n===10).phase,'rest')
  await p.tap('#retry');await p.evaluate(()=>{events.length=0})
  await intro();await touch('touchStart');await p.waitForTimeout(250);await touch('touchCancel')
  const frozen=await p.evaluate(()=>{
   Object.defineProperty(document,'hidden',{configurable:true,value:true})
   document.dispatchEvent(new Event('visibilitychange'))
   return g.time
  })
  await p.waitForTimeout(350)
  assert.equal(await p.evaluate(()=>g.time),frozen)
  await p.evaluate(()=>{
   delete document.hidden
   document.dispatchEvent(new Event('visibilitychange'))
  })
  await p.waitForTimeout(180)
  const restart=starts(await logs()).filter(e=>e.n===0)
  assert.deepEqual(restart.map(e=>e.offset),[0,frozen])
  const levels=await p.evaluate(async()=>{
   const meter=masterNode.context.createAnalyser()
   meter.fftSize=1024
   masterNode.connect(meter)
   const samples=new Float32Array(meter.fftSize)
   async function peak(){
    await new Promise(resolve=>setTimeout(resolve,120))
    meter.getFloatTimeDomainData(samples)
    return Math.max(...samples.map(Math.abs))
   }
   const audible=await peak()
   soundtrack.setMuted(true)
   const muted=await peak()
   soundtrack.setMuted(false)
   const restored=await peak()
   masterNode.disconnect(meter)
   return {audible,muted,restored}
  })
  console.log('audio output',levels)
  assert.ok(levels.audible>0&&levels.muted===0&&levels.restored>0)
  const gains=await p.evaluate(async()=>{
   const out=[]
   for(const value of [.4,-1,2]){
    soundtrack.setVolume(value);out.push(masterNode.gain.value)
   }
   soundtrack.setMuted(true);out.push(masterNode.gain.value)
   soundtrack.setMuted(false);out.push(masterNode.gain.value)
   await masterNode.context.suspend()
   return out.map(v=>Math.round(v*10))
  })
  assert.deepEqual(gains,[4,0,10,0,10])
  await p.waitForTimeout(300)
  await p.evaluate(()=>masterNode.context.resume())
  await p.waitForTimeout(150)
  const resumed=starts(await logs()).filter(e=>e.n===0)
  assert.equal(resumed.length,3)
  assert.equal(resumed[2].offset,resumed[2].time)
  assert.ok(resumed[2].offset>frozen)
  await p.evaluate(()=>{
   // Reuse the successful input replay from test.cjs to cover PERFECT.
   soundtrack.reset();events.length=0
   enter('title');enter('play')
   let held=true
   for(let i=0;!g.done;i++){
    if(i&&i%10===0)held=routeInput(g,true)
    step(g,held,1/120,emit)
   }
  })
  const perfect=starts(await logs())
  assert.deepEqual(perfect.map(e=>e.n),[2,0,...Array(10).fill(4),6,8])
  assert.ok(perfect.filter(e=>e.n===4).every(e=>Math.abs(e.level-.95)<1e-5))
  for(const raw of [0,10,20,50,100]){
   const result=await p.evaluate(raw=>{
    soundtrack.reset();events.length=0
    enter('title');enter('play')
    g.score=raw;g.time=C.duration-.001;g.hearts=[]
    step(g,false,.01,emit)
    const labels=[],write=lcd.strokeText
    lcd.strokeText=function(str,...args){labels.push(str);return write.call(this,str,...args)}
    lcdScene();lcd.strokeText=write
    const lcdShot=lcd.canvas.toDataURL()
    update(C.result);update(C.crt+C.black)
    const draw=cg.drawImage,frames=[],shots=[]
    cg.drawImage=function(img,...args){
     if(![images.room,images.left,images.right].includes(img)){
      frames.push([Object.keys(images).find(k=>images[k]===img),...args])
     }
     return draw.call(this,img,...args)
    }
    for(let i=0;i<=105;i++){
     elapsed=i/120
     update(0)
     if(raw===0&&i%21===0)shots.push(cg.canvas.toDataURL())
    }
    cg.drawImage=draw
    return {labels,frames,shots,lcdShot,phase,score:g.score,mood:$('#mood').style.width,message:msg.textContent,
     cues:events.filter(e=>e.method==='start'&&e.phase==='result').map(e=>e.n)}
   },raw)
   const score=Math.max(15,raw),display=raw===0?0:score
   assert.equal(result.phase,'rest')
   assert.equal(result.score,score)
   assert.equal(result.mood,score+'%')
   assert.deepEqual(result.labels,[raw===0?'OH NO...':raw===100?'PERFECT!!':'CLEAR!','MOOD '+display,'MOOD',String(display)])
   assert.deepEqual(result.cues,[raw===0?11:raw===100?8:7])
   if(!raw)assert.equal(result.message,'赤ちゃんは、何とも言えない顔をしている。')
   assert.equal(result.frames.length,106)
   result.frames.forEach(([face,x,y,...size],i)=>{
    assert.equal(face,raw>=80?'happy':raw>=50?'soft':'normal')
    assert.equal(x,0);assert.equal(size.length,0)
    if(i)assert.ok(Math.abs(y-result.frames[i-1][2])<1)
   })
   if(process.env.SHOTS)[result.lcdShot,...result.shots].forEach((url,i)=>
    fs.writeFileSync(path.join(process.env.SHOTS,raw+'-'+i+'.png'),Buffer.from(url.split(',')[1],'base64')))
   console.log(raw,result.labels,result.cues,result.mood,result.frames.length)
  }
  fail=true
  await p.reload()
  await intro()
  await p.tap('#boost')
  await p.waitForFunction(()=>g.time>.25)
  assert.deepEqual(await logs(),[])
  assert.deepEqual(errors,[])
  console.log('WAV integrity, mobile playback, cue counts, exclusivity, visibility, interruption, gain, mute and failure path OK')
 }finally{await browser.close()}
}
run().catch(err=>{console.error(err);process.exitCode=1})
