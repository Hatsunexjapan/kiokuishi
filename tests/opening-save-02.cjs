const phase3 = ['baby-talk-03.html','baby-talk-04.html'].includes(process.env.TITLE_ENTRY)
const assert = require('node:assert/strict')
const path = require('node:path')
const {chromium} = require('playwright')

async function run(){
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM})
  try {
    const page = await browser.newPage({viewport:{width:320,height:510},isMobile:true,hasTouch:true})
    const errors = []
    page.on('pageerror',e=>errors.push(e.message))
    const root = 'https://test.invalid/'
    await page.route(root+'**',r=>r.fulfill({path:path.join(__dirname,'..',new URL(r.request().url()).pathname)}))
    await page.goto(root+'kioku_alpha084.html')
    await page.evaluate(()=>{
      chosenMode='child'
      go('register')
      $('baby').value='2003-05-06'
      $('consent').checked=true
      register()
      D.intro=true
      buy(false,100)
      go('play')
      save()
    })
    await page.addInitScript(()=>{
      HTMLVideoElement.prototype.play=()=>Promise.reject(new Error('autoplay blocked'))
    })
    await page.goto(root+(process.env.TITLE_ENTRY||'baby-talk-02.html'))
    const saved=()=>page.evaluate(()=>localStorage.getItem(KEY))
    const original=await saved()
    assert(JSON.parse(original).session)
    const tap=name=>page.getByRole('button',{name,exact:true}).tap()
    if(!phase3) page.once('dialog',d=>d.accept())
    await tap('はじめから')
    if(!phase3) await tap('同意して進む')
    await tap('大切なわが子')
    await page.fill('#baby','2024-02-29')
    if(!phase3) await page.check('#consent')
    await tap('届け出る')
    await page.waitForSelector('#opening02[open]')
    assert.match(await page.textContent('.op-text'),/^2024年2月29日/)
    for(let i=1;i<=19;i++){
      assert.equal(await page.textContent('.op-progress span:last-child'),i+' / 19')
      if(i===6){
        await page.waitForSelector('.op-art video',{state:'hidden'})
        assert.match(await page.getAttribute('.op-art img','src'),/handoff-first.png$/)
      }
      if(i===7) assert.match(await page.getAttribute('.op-art img','src'),/handoff-final.png$/)
      await page.waitForTimeout(210)
      await page.locator('.op-controls .primary').tap()
    }
    await page.waitForTimeout(210)
    await tap('タイトルへ戻る')
    assert.equal(await saved(),original)
    await tap('つづきから')
    assert.equal(await page.getAttribute('body','data-screen'),'play')
    assert.equal(await page.evaluate(()=>D.p.baby),'2003-05-06')
    assert.deepEqual(errors,[])
    console.log('Blocked autoplay, leap day, previous save and resume OK')
  } finally { await browser.close() }
}
run().catch(e=>{console.error(e);process.exitCode=1})
