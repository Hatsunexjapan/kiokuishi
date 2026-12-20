const assert = require('node:assert/strict')
const path = require('node:path')
const {chromium} = require('playwright')
const root = path.join(__dirname,'..')
const url = 'https://test.invalid/mobile-04.html'
const key = 'hatsunex.kioku.alpha.v4'

async function run(){
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM})
  try {
    const p = await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844}})
    const errors = []
    p.on('pageerror',e=>errors.push(e.message))
    await p.route('https://test.invalid/**',async r=>{
      const file = path.join(root,new URL(r.request().url()).pathname)
      if(file.endsWith('/game.js')){
        // Observe the unmodified physics in this test response only.
        const body = require('node:fs').readFileSync(file,'utf8').replace('function release(){',
          'window.flight=()=>({owner,v:g?.v,y:g?.y,phase});function release(){')
        return r.fulfill({body,contentType:'text/javascript'})
      }
      return r.fulfill({path:file})
    })
    const shot = async name=>{
      if(process.env.SHOTS) await p.screenshot({path:path.join(process.env.SHOTS,name+'.png')})
    }
    await p.goto(url)
    await shot('hub')
    await p.evaluate(k=>localStorage.setItem(k,'existing-save'),key)
    // Fail even on reads or transient overwrites, not just a changed final value.
    await p.addInitScript(()=>{
      if(!location.search.includes('trial=')) return
      for(const method of ['getItem','setItem','removeItem','clear']){
        Storage.prototype[method]=()=>{ window.storageTouched=method; throw Error(method) }
      }
    })
    async function open(mode){
      await p.locator('a[href$="='+mode+'"]').tap()
      await p.waitForURL('**/baby-talk-04.html?trial='+mode)
    }
    const isolated=async()=>{
      assert.equal(await p.evaluate(()=>window.storageTouched),undefined)
      await p.goto(url)
      assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),'existing-save')
    }
    const allowed = (selector,type)=>p.evaluate(([sel,event])=>
      document.querySelector(sel).dispatchEvent(new Event(event,{bubbles:true,cancelable:true})),[selector,type])
    await open('opening')
    await p.locator('.title-menu button').first().tap()
    await p.getByText('大切なわが子',{exact:true}).tap()
    await p.fill('#name','なまえ')
    assert(await allowed('#name','touchstart'))
    assert(await p.evaluate(()=>document.activeElement===$('name')))
    for(const type of ['contextmenu','selectstart','dragstart']){
      assert(await allowed('#name',type))
      assert(!await allowed('.birth-actions button',type))
    }
    assert.equal(await p.evaluate(()=>{ $('name').select();return $('name').selectionEnd }),3)
    await isolated()
    await open('play')
    await p.waitForSelector('.playfoot')
    await shot('play')
    assert.equal(await p.evaluate(()=>D.p.name),'もも')
    assert(await p.evaluate(()=>getComputedStyle(document.querySelector('main')).touchAction==='manipulation'))
    for(const type of ['contextmenu','selectstart','dragstart']) assert(!await allowed('.playframe',type))
    await p.evaluate(()=>{
      const tap=()=>document.querySelector('.choices button').dispatchEvent(new PointerEvent('click',
        {pointerType:'touch',clientX:55,clientY:500,bubbles:true,cancelable:true,detail:1}))
      tap();tap()
    })
    assert.equal(await p.evaluate(()=>S.turn),1)
    for(const [width,height] of [[320,430],[375,667],[844,390],[390,510],[390,844]]){
      await p.setViewportSize({width,height})
      await p.waitForFunction(h=>document.documentElement.style.getPropertyValue('--vhpx')===h+'px',height)
      await p.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight))
      const gap = await p.evaluate(()=>innerHeight-document.querySelector('.playfoot').getBoundingClientRect().bottom)
      console.log(width,height,'bottom gap',gap)
      assert(gap>=43)
    }
    await isolated()
    await open('boost')
    await p.tap('#lift')
    await p.tap('#lift')
    await p.waitForSelector('#boost')
    await p.waitForTimeout(500)
    await shot('boost')
    const box=await p.locator('#boost').boundingBox()
    assert(box.y+box.height<844-44)
    assert(!await allowed('#boost','contextmenu'))
    assert(!await p.locator('#boost img').evaluate(el=>el.draggable))
    const cdp=await p.context().newCDPSession(p)
    const touch=type=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchStart'?
      [{x:box.x+box.width/2,y:box.y+box.height/2}]:[]})
    const released=async()=>{
      assert(await p.evaluate(()=>flight().owner===null&&!$('boost').classList.contains('down')))
    }
    await p.evaluate(()=>{
      $('boost').focus({preventScroll:true})
      $('boost').addEventListener('touchstart',e=>{
        window.holdTest=[e.cancelable,e.defaultPrevented,document.activeElement!==$('boost')]
      },{once:true})
    })
    await touch('touchStart')
    await p.waitForTimeout(850)
    assert.deepEqual(await p.evaluate(()=>window.holdTest),[true,true,true])
    assert(await p.evaluate(()=>flight().v<0 && $('boost').classList.contains('down')))
    await shot('flight')
    await touch('touchEnd')
    await released()
    await p.waitForFunction(()=>flight().v>0,null,{timeout:2000})
    await touch('touchStart')
    // CDP can acknowledge touchCancel before the renderer dispatches it.
    await p.evaluate(()=>{
      $('boost').addEventListener('touchcancel',()=>{
        window.cancelReleased=flight().owner===null
      },{once:true})
    })
    await touch('touchCancel')
    await p.waitForFunction(()=>window.cancelReleased!==undefined,null,{timeout:2000})
    assert(await p.evaluate(()=>window.cancelReleased))
    await released()
    await p.mouse.move(box.x+15,box.y+12)
    await p.mouse.down()
    await p.mouse.move(1,1)
    await p.mouse.up()
    await released()
    await p.keyboard.down('Space')
    await p.evaluate(()=>$('boost').dispatchEvent(new TouchEvent('touchcancel')))
    assert.equal(await p.evaluate(()=>flight().owner),'key')
    await p.keyboard.up('Space')
    await released()
    for(const event of ['touchcancel','lostpointercapture','blur','visibilitychange','pagehide']){
      await touch('touchStart')
      assert(await p.evaluate(()=>flight().owner!==null))
      await p.evaluate(type=>{
        if(type==='touchcancel'){
          $('boost').dispatchEvent(new TouchEvent('touchcancel'))
        } else if(type==='lostpointercapture'){
          $('boost').dispatchEvent(new PointerEvent(type,{pointerId:flight().owner}))
        } else (type==='visibilitychange'?document:window).dispatchEvent(new Event(type))
      },event)
      await released()
      await touch('touchEnd')
    }
    console.log('BOOST hold, rise, release, descent, cancel, outside release, Space, lost capture, blur, visibility and pagehide OK')
    await p.waitForFunction(()=>!rescuing,null,{timeout:60000})
    assert(await p.evaluate(()=>S.boostUsed&&!S.boostPending && screen==='play' && S.mood>=15))
    for(const selector of ['.tabs','.playfoot','.choices']){
      assert(await p.locator(selector).isVisible())
      assert(!await p.locator(selector).evaluate(el=>el.inert))
    }
    await shot('returned')
    await isolated()
    assert.deepEqual(errors,[])
    console.log('Trial isolation, input, double tap, return to play OK')
  } finally { await browser.close() }
}
run().catch(e=>{console.error(e);process.exitCode=1})
