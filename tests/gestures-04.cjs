const assert = require('node:assert/strict')
const path = require('node:path')
const {chromium}=require('playwright')

async function run(){
  const b=await chromium.launch({executablePath:process.env.CHROMIUM})
  try{
    const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
    await p.route('https://test.invalid/**',r=>r.fulfill({path:path.join(__dirname,'..',new URL(r.request().url()).pathname)}))
    await p.goto('https://test.invalid/baby-talk-04.html?trial=play')
    await p.waitForSelector('.playframe')
    const scale=()=>p.evaluate(()=>visualViewport.scale)
    const before=await scale()
    const scene=await p.locator('.playframe .scene').boundingBox()
    const x=scene.x+scene.width/2,y=scene.y+scene.height/2
    await p.touchscreen.tap(x,y)
    await p.touchscreen.tap(x,y)
    await p.waitForTimeout(350)
    assert.equal(await scale(),before)
    const client=await p.context().newCDPSession(p)
    const fingers=(type,d)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:d?[{x:x-d,y,id:1},{x:x+d,y,id:2}]:[]})
    await fingers('touchStart',32)
    for(let d=40;d<=96;d+=8) await fingers('touchMove',d)
    await fingers('touchEnd',0)
    await p.waitForTimeout(300)
    console.log('Double tap scale',before,'pinch scale',await scale())
    assert(await scale()>before)
  } finally { await b.close() }
}
run().catch(e=>{console.error(e);process.exitCode=1})
