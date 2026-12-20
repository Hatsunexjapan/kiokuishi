const phase3 = ['baby-talk-03.html','baby-talk-04.html'].includes(process.env.TITLE_ENTRY)
const assert = require('node:assert/strict')
const path = require('node:path')
const {chromium} = require('playwright')

async function run(){
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM})
  try {
    const page = await browser.newPage({isMobile:true,hasTouch:true})
    const errors = []
    page.on('pageerror',e=>errors.push(e.message))
    let unblock, started
    const gate = new Promise(resolve=>{unblock=resolve})
    const requested = new Promise(resolve=>{started=resolve})
    await page.route('https://test.invalid/**',async r=>{
      const file = new URL(r.request().url()).pathname
      if(file.endsWith('/child-board.png')){
        started()
        await gate
      }
      await r.fulfill({path:path.join(__dirname,'..',file)})
    })
    await page.goto('https://test.invalid/'+(process.env.TITLE_ENTRY||'baby-talk-02.html'))
    await page.evaluate(()=>{chosenMode='self';go('register')})
    const shot = async name=>{
      if(process.env.SHOTS) await page.screenshot({path:path.join(process.env.SHOTS,name+'.png')})
    }
    for(const [width,height] of [[320,430],[360,640],[375,667],[390,360],[390,844],[430,932]]){
      await page.setViewportSize({width,height})
      await page.waitForFunction(h=>document.documentElement.style.getPropertyValue('--vhpx')===h+'px',height)
      const dims = await page.evaluate(()=>{
        const fields = [...document.querySelectorAll('.birth-fields input,.birth-fields select')]
        return {
          width:document.documentElement.scrollWidth,
          height:document.documentElement.scrollHeight,
          fields:fields.every(el=>{
            const box=el.getBoundingClientRect(),row=el.parentElement.getBoundingClientRect()
            return box.left>=row.left && box.right<=row.right && parseFloat(getComputedStyle(el).fontSize)>=16
          }),
          submit:document.querySelector('.birth-actions').getBoundingClientRect().bottom
        }
      })
      console.log(width,height,dims)
      assert(dims.width<=width && dims.fields)
      if(height>=667) assert(dims.submit<=height)
      if(height===360) assert(dims.height>height)
      if(height===844 || height===667) await shot('form'+width)
    }
    for(const id of phase3?['horror']:['horror','consent']){
      const row = page.locator('label:has(#'+id+')')
      const box = await row.boundingBox()
      assert(box.height>=44)
      await row.tap({position:{x:box.width-12,y:22}})
      assert(await page.isChecked('#'+id))
    }
    await page.evaluate(()=>{chosenMode='child';go('register');$('baby').value='2001-04-05';if($('consent')) $('consent').checked=true;register()})
    await page.waitForSelector('#opening02[open]')
    await Promise.race([requested,page.waitForTimeout(4000).then(()=>assert.fail('missing preload'))])
    await page.evaluate(()=>{window.frame1=document.querySelector('.op-art img')})
    await page.waitForTimeout(210)
    await page.locator('.op-controls .primary').tap()
    await page.waitForTimeout(350)
    assert(await page.evaluate(()=>window.frame1===document.querySelector('.op-art img') &&
      window.frame1.isConnected && getComputedStyle(window.frame1).opacity==='1' &&
      document.querySelector('.op-text').textContent.startsWith('2001年4月5日')))
    unblock()
    await page.waitForFunction(()=>document.querySelector('.op-progress span:last-child').textContent==='2 / 19')
    assert(await page.evaluate(()=>document.querySelector('.op-art img').naturalWidth>0))
    await page.evaluate(()=>{
      Object.defineProperty(visualViewport,'height',{value:510,configurable:true})
      visualViewport.dispatchEvent(new Event('resize'))
    })
    await shot('short')
    const bottom = await page.locator('.op-controls').evaluate(el=>el.getBoundingClientRect().bottom)
    assert(bottom<=510-63, String(bottom))
    assert.deepEqual(errors,[])
    console.log('Form, row taps, delayed CG and viewport resize OK')
  } finally {await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
