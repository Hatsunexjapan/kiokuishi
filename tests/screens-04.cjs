const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const sizes=[[390,844],[390,510],[390,430],[320,430],[430,580],[844,390]]
const shots=process.env.SHOTS
const url='https://test.invalid/baby-talk-04.html?trial='

async function main(){
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM})
  try {
    const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    await p.route('https://test.invalid/**',r=>r.fulfill({path:path.join(__dirname,'..',new URL(r.request().url()).pathname)}))
    async function capture(stage){
      for(const [width,height] of sizes){
        await p.setViewportSize({width,height})
        await p.waitForFunction(h=>document.documentElement.style.getPropertyValue('--vhpx')===h+'px',height)
        await p.evaluate(()=>window.scrollTo(0,0))
        await p.waitForTimeout(130)
        const info=await p.evaluate(()=>{
          const rect=s=>{
            const el=document.querySelector(s)
            if(!el || !el.getClientRects().length)return null
            const {width,height,top,bottom}=el.getBoundingClientRect()
            return {width,height,top,bottom}
          }
          return {scene:rect('.playframe .scene'),lift:rect('#lift'),boost:rect('#boost'),lcd:rect('#lcd'),
            menu:['.playfoot','.tabs','.choices','.stats','.memory-progress','.stone-strip'].map(rect),
            page:document.documentElement.scrollHeight,wide:document.documentElement.scrollWidth,
            transform:getComputedStyle(document.querySelector('main')).transform}
        })
        console.log(stage,width,height,JSON.stringify(info))
        if(shots){
          const base=path.join(shots,width+'x'+height+'-'+stage)
          await p.screenshot({path:base+'.png',fullPage:true})
          if(info.page>height) await p.screenshot({path:base+'-viewport.png'})
        }
        assert.equal(info.transform,'none')
        assert(info.wide<=width)
        const {scene,lift,boost,lcd,menu}=info
        if(stage==='play'){
          assert(menu.every(Boolean))
          assert(scene.width>=Math.min(width,480)-18)
          if(height<600) assert(info.page>height)
        } else {
          assert(!menu.some(Boolean))
          if(stage==='lift'){
            assert(lift.height>=44 && lift.bottom<=scene.bottom && lift.top>=scene.top)
            assert(lift.bottom<=height)
          }else{
            assert(lcd && boost)
            assert(lcd.width>=Math.min(480,width)-18)
            assert(Math.abs(boost.width/boost.height-957/320)<.01)
            assert(boost.bottom<=height-40)
          }
        }
        assert(Math.abs(scene.width/scene.height-(lcd?396/238:16/9))<.01)
      }
    }
    await p.goto(url+'play')
    await p.waitForSelector('.baby-art canvas')
    await capture('play')
    await p.goto(url+'boost')
    await p.waitForSelector('#lift')
    await capture('lift')
    await p.tap('#lift')
    await p.tap('#lift')
    await p.waitForSelector('#boost')
    await p.waitForTimeout(550)
    await capture('lcd')
    await p.keyboard.down('Space')
    await p.waitForTimeout(350)
    await p.keyboard.up('Space')
    await capture('flight')
    assert.deepEqual(errors,[])
  } finally {await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
