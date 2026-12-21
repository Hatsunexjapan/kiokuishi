const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const sizes=[[390,844],[390,700],[375,667],[390,600],[430,580],[390,560],[390,510],[375,510],[390,430],[320,430],[844,390]]
const tabs=['actions','today','speech','care']
const shots=process.env.SHOTS

async function run(){
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM})
  try {
    const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    await p.route('https://test.invalid/**',r=>r.fulfill({path:path.join(__dirname,'..',new URL(r.request().url()).pathname)}))
    console.log('state,width,height,actions_scroll_px,today_scroll_px,speech_scroll_px,care_scroll_px')
    for(const state of ['initial','max','reply']){
      await p.goto('https://test.invalid/baby-talk-04.html?trial=play')
      await p.waitForSelector('.baby-art canvas')
      await p.evaluate(state=>{
        if(state==='reply')ask(200)
        if(state==='max'){
          D.p.mode='self'
          P=profile(D.p)
          D.known=[0,4,5]
          S.odd=5
          S.otherMilkPending=true
        }
      },state)
      for(const [width,height] of sizes){
        await p.setViewportSize({width,height})
        await p.waitForFunction(h=>document.documentElement.style.getPropertyValue('--vhpx')===h+'px',height)
        const scroll=[]
        for(const tab of tabs){
          await p.evaluate(t=>{setTab(t);window.scrollTo(0,0)},tab)
          const info=await p.evaluate(()=>{
            const root=document.documentElement
            const scene=document.querySelector('.scene').getBoundingClientRect()
            const buttons=[...document.querySelectorAll('.choices button')]
            const bottom=document.querySelector('.playfoot').getBoundingClientRect().bottom
            const clipped=[...document.querySelectorAll('.choices button,.tabs button,.playfoot button')].filter(b=>
              b.clientHeight<27 || b.scrollWidth>b.clientWidth+1 || b.scrollHeight>b.clientHeight+1)
            const controls=[...document.querySelectorAll('.choices button,.tabs button,.playfoot button')]
            const hit=Math.min(...controls.map(b=>b.getBoundingClientRect().height))
            const columns=buttons.filter(b=>b.offsetTop===buttons[0].offsetTop).length
            const talk=document.querySelector('.dialog').getBoundingClientRect().height
            return {hit,columns,talk,width:scene.width,height:scene.height,count:buttons.length,
              last:buttons.at(-1).getBoundingClientRect().bottom,menu:document.querySelector('.playfoot').getBoundingClientRect().top,
              clipped:clipped.map(b=>b.innerText),wide:root.scrollWidth,page:root.scrollHeight,
              gap:root.scrollHeight-bottom,bar:parseFloat(getComputedStyle(document.body).paddingBottom)}
          })
          if(shots && (state==='max'||tab==='today'||(state==='initial' && tab==='actions'))){
            const base=path.join(shots,width+'x'+height+'-'+state+'-'+tab)
            await p.screenshot({path:base+'.png',fullPage:true})
            if(info.page>height) await p.screenshot({path:base+'-viewport.png'})
          }
          const where=state+' '+width+'x'+height+' '+tab
          console.error(where,info.columns,info.hit,info.talk)
          if(tab==='today'){
            const twoColumns=height>=600 || (state!=='reply' && height>=560)
            assert.equal(info.columns,twoColumns ? 2 : 3,where)
          }
          if(height>=667) assert(info.hit>=44,where)
          if(state==='max')assert.equal(info.count,[22,8,8,4][tabs.indexOf(tab)],where)
          assert.equal(info.width,Math.min(width,480)-16,where)
          assert(Math.abs(info.height-info.width*9/16)<0.1,where+JSON.stringify(info))
          assert(info.last<=info.menu && info.wide<=width && info.gap>=Math.max(info.bar,44)-1,where+JSON.stringify(info))
          assert.deepEqual(info.clipped,[],where)
          if(height>=600 || (height>=510 && state!=='reply' && tab!=='actions'))assert.equal(info.page,height,where)
          scroll.push(info.page-height)
        }
        console.log([state,width,height,...scroll].join(','))
      }
    }
    // Simulate a browser toolbar reducing only the visual viewport.
    await p.setViewportSize({width:390,height:844})
    await p.goto('https://test.invalid/baby-talk-04.html?trial=play')
    await p.waitForSelector('.playfoot')
    const gap=await p.evaluate(()=>{
      D.p.mode='self'
      P=profile(D.p)
      D.known=[0,4,5]
      S.odd=5
      setTab('today')
      Object.defineProperty(visualViewport,'height',{value:510,configurable:true})
      visualViewport.dispatchEvent(new Event('resize'))
      return visualViewport.height-document.querySelector('.playfoot').getBoundingClientRect().bottom
    })
    assert(gap>=44,'visible bottom gap '+gap)
    assert.deepEqual(errors,[])
  } finally {await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
