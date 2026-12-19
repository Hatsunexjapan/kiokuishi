const {chromium}=require('playwright')
const path=require('node:path'),assert=require('node:assert/strict')
async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM})
 try{
  for(const scenario of ['warm','delayed','missing-sheet']){
   const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
   const errors=[],files=[]
   let unblock
   const gate=new Promise(resolve=>{unblock=resolve})
   p.on('pageerror',e=>errors.push(e.message))
   await p.route('https://test.invalid/**',async r=>{
    const file=new URL(r.request().url()).pathname
    if(file.startsWith('/baby-boost/assets/')){
     files.push(path.basename(file))
     if(scenario==='delayed'&&file.endsWith('logo.png'))await gate
     if(scenario==='missing-sheet'&&file.endsWith('tears.png'))return r.abort()
    }
    return r.fulfill({path:path.join(process.cwd(),file)})
   })
   await p.goto('https://test.invalid/kioku_alpha084.html')
   await p.waitForTimeout(250)
   assert.deepEqual(files,[])
   await p.evaluate(()=>{
    const p={mode:'child',horror:false,baby:'2026-03-04',name:'試験',gender:'男の子',mom:'',dad:''}
    D={p,profileVersion:2,menuVersion:16,known:[],darkKnown:[],awards:[],ends:[],visits:0,total:0,intro:true,session:null,last:null,book:false,dailyKnown:[]}
    P=profile(p);buy(false,100);go('play')
    window.stillHere=document.querySelector('.baby-art')
    window.badFrame=false
    window.firstDraw=null
    const draw=CanvasRenderingContext2D.prototype.drawImage
    CanvasRenderingContext2D.prototype.drawImage=function(img,...args){
     if(this.canvas.id==='cg'&&!firstDraw&&img.src?.includes('cry-'))window.firstDraw=img.src.split('/').pop()
     return draw.call(this,img,...args)
    }
    new MutationObserver(()=>{
     if(app.textContent.includes('読み込み中')||rescuing&&!stillHere.isConnected&&!firstDraw)window.badFrame=true
    }).observe(app,{subtree:true,childList:true})
   })
   await p.waitForSelector('.baby-art canvas')
   if(scenario==='warm'){
    await p.waitForFunction(()=>performance.getEntriesByType('resource').filter(e=>e.name.includes('/baby-boost/assets/')).length>=14)
    await p.evaluate(()=>boostAssets.ready())
    assert.equal(files.length,14)
   }
   const firstPaint=await p.evaluate(async()=>{
    S.mood=30;afterTurn()
    return new Promise(resolve=>requestAnimationFrame(()=>resolve(Boolean(firstDraw))))
   })
   if(scenario==='delayed'){
    assert.equal(firstPaint,false)
    const turn=await p.evaluate(()=>S.turn)
    await p.touchscreen.tap(70,530)
    await p.waitForTimeout(500)
    assert(await p.evaluate(turn=>app.inert&&stillHere.isConnected&&stillHere.querySelector('canvas')&&S.turn===turn&&S.boostPending&&!firstDraw,turn))
    unblock()
   }
   if(scenario==='warm')assert.equal(firstPaint,true)
   await p.waitForSelector('#lift',{timeout:8000})
   assert(await p.evaluate(()=>!badFrame&&!app.inert&&!stillHere.isConnected))
   assert.equal(await p.evaluate(()=>firstDraw),scenario==='missing-sheet'?'cry-intro.png':'cry-motion-tears.png')
   assert.equal(new Set(files).size,files.length)
   assert.deepEqual(errors,[])
   console.log(scenario,files.length,'files, first frame ready:',firstPaint)
   await p.close()
  }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
