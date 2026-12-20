const phase3 = ['baby-talk-03.html','baby-talk-04.html'].includes(process.env.TITLE_ENTRY)
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const {createHash} = require('node:crypto')
const {chromium} = require('playwright')

const root = path.join(__dirname,'..')
const assets = path.join(root,'assets/baby-talk/opening')
const {routes} = require(path.join(assets,'routes.json'))
for(const line of fs.readFileSync(path.join(assets,'SHA256SUMS.txt'),'utf8').trim().split('\n')){
  const [hash,file] = line.split('  ')
  assert.equal(createHash('sha256').update(fs.readFileSync(path.join(assets,file))).digest('hex'),hash,file)
}

async function run(){
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM})
  try {
    const p = await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,timezoneId:'America/Los_Angeles'})
    const errors = []
    p.on('pageerror',e=>errors.push(e.message))
    await p.route('https://test.invalid/**',r=>r.fulfill({path:path.join(root,new URL(r.request().url()).pathname)}))
    await p.goto('https://test.invalid/'+(process.env.TITLE_ENTRY||'baby-talk-02.html'))
    const click = name=>p.getByRole('button',{name,exact:true}).tap()
    const saved = ()=>p.evaluate(()=>localStorage.getItem(KEY))
    const step = async (back=false)=>{
      await p.waitForTimeout(200)
      const before = await p.evaluate(back=>{
        const progress = document.querySelector('.op-progress span:last-child').textContent
        document.querySelectorAll('.op-controls button')[back?0:1].click()
        return progress
      },back)
      await p.waitForFunction(prev=>document.querySelector('.op-progress span:last-child')?.textContent!==prev,before)
    }
    const shots = process.env.SHOTS
    let controlTop
    await click('はじめから')
    if(!phase3) await click('同意して進む')
    for(const [mode,name,count] of [['child','大切なわが子',19],['self','小さな頃の自分',18],['other','まだ見ぬ誰か',22]]){
      assert.equal(routes[mode].length,count)
      await click(name)
      assert.equal(await p.isChecked('#horror'),mode!=='self')
      if(phase3) assert.equal(await p.locator('#consent').count(),0)
      else await p.fill('#baby','2024-02-29')
      await click('届け出る')
      assert(await p.textContent('#err'))
      if(phase3) await p.fill('#baby','2024-02-29')
      else await p.check('#consent')
      await click('届け出る')
      await p.waitForSelector('#opening02[open]')
      if(mode==='child'){
        await step(true)
        assert.equal(await p.inputValue('#baby'),'2024-02-29')
        await p.fill('#baby','2001-03-04')
        await click('届け出る')
        await p.waitForSelector('#opening02[open]')
      }
      let fixed
      for(const c of routes[mode]){
        if(c.asset) await p.locator('.op-art img').evaluate(img=>img.decode())
        const actual = await p.evaluate(()=>{
          const q = s=>document.querySelector(s)
          const image = q('.op-art img')
          const same = image && image===window.lastImage
          window.lastImage = image
          const frame = q('.op-art').getBoundingClientRect()
          const button = q('.op-controls .primary').getBoundingClientRect()
          return {
            speaker:q('.op-label').textContent || null,
            text:q('.op-text').innerText,
            progress:q('.op-progress span:last-child').textContent,
            button:q('.op-controls .primary').textContent,
            asset:(q('.op-art video')||image)?.src.split('/').pop() || null,
            quadrant:['tl','tr','bl','br'].find(x=>image?.classList.contains(x))||null,
            same,rect:[frame.x,frame.y,frame.width,frame.height,q('.op-dialogue').offsetHeight],
            inView:button.bottom<=visualViewport.height-63 && button.right<=innerWidth,
            top:button.top, gap:button.top-q('.op-dialogue').getBoundingClientRect().bottom,
            ratio:image && image.width/image.height,
            natural:image && image.naturalWidth/image.naturalHeight
          }
        })
        const at = mode+' '+c.cut
        assert.equal(actual.progress,c.cut+' / '+count,at)
        assert.equal(actual.speaker,c.speaker,at)
        assert.equal(actual.text,c.displayText.replace('{birthDateJapanese}','2001年3月4日'),at)
        assert.equal(actual.button,c.button,at)
        assert.equal(actual.asset,c.asset,at)
        assert.equal(actual.quadrant,c.quadrant,at)
        assert(actual.inView,at)
        controlTop ??= actual.top
        assert(Math.abs(actual.top-controlTop)<1,at)
        assert(actual.gap>=0 && actual.gap<=12,at)
        if(c.quadrant) assert(Math.abs(actual.ratio-actual.natural)<.01,at)
        const prev = routes[mode][c.cut-2]
        if(c.asset && prev?.asset===c.asset && prev.quadrant===c.quadrant) assert(actual.same,at)
        if(c.offerFixedFrame){
          fixed ||= actual.rect
          assert.deepEqual(actual.rect,fixed,at)
        }
        if(c.asset==='handoff.mp4'){
          assert(await p.locator('.op-art video').evaluate(v=>v.muted && v.playsInline && !v.loop && v.poster.endsWith('/handoff-first.png')))
          if(mode==='child'){
            await p.waitForFunction(()=>document.querySelector('.op-art video').ended,null,{timeout:10000})
            assert((await p.getAttribute('.op-art img','src')).endsWith('handoff-final.png'))
          }
        }
        if(shots && (mode==='child' && [1,5,7,11,17].includes(c.cut) || mode==='other' && c.cut===4)){
          await p.waitForTimeout(450)
          await p.screenshot({path:path.join(shots,mode+c.cut+'.png')})
        }
        await step()
        if(c.asset==='handoff.mp4') assert.equal(await p.locator('.op-art video').count(),0)
        if(c.button.startsWith('石を買う')){
          await step(true)
          assert.equal(await p.textContent('.op-controls .primary'),c.button)
          await step()
        }
        assert.equal(await saved(),null,at)
      }
      assert.equal(await p.textContent('.op-controls .primary'),'タイトルへ戻る')
      if(shots) await p.screenshot({path:path.join(shots,'end.png')})
      for(const [width,height] of [[320,430],[375,667],[390,844]]){
        await p.setViewportSize({width,height})
        await p.waitForFunction(h=>document.documentElement.style.getPropertyValue('--vhpx')===h+'px',height)
        assert(await p.locator('.op-controls button').evaluateAll(buttons=>buttons.every(b=>{
          const r=b.getBoundingClientRect()
          return b.scrollWidth<=b.clientWidth && r.height<=46 && r.bottom<=visualViewport.height-63
        })),mode+' end '+width)
      }
      await step(mode!=='other')
      console.log(mode,count,'OK')
    }
    assert.equal(await p.getAttribute('body','data-screen'),'title')
    assert.deepEqual(errors,[])
  } finally { await browser.close() }
}
run().catch(e=>{console.error(e);process.exitCode=1})
