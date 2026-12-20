const phase3 = ['baby-talk-03.html','baby-talk-04.html'].includes(process.env.TITLE_ENTRY)
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')

;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM})
  try {
    const page=await browser.newPage({isMobile:true,hasTouch:true})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    const root='https://test.invalid/'
    await page.route(root+'**',r=>r.fulfill({path:path.join(__dirname,'..',new URL(r.request().url()).pathname)}))
    const menu=page.locator('.title-menu button')
    const screen=async name=>assert.equal(await page.getAttribute('body','data-screen'),name)
    const saved=()=>page.evaluate(()=>localStorage.getItem(KEY))
    await page.goto(root+(process.env.TITLE_ENTRY||'baby-talk-01.html'))
    await screen('title')
    assert.deepEqual(await menu.allTextContents(),['はじめから','つづきから','きおく帳','称号・エンディング','設定'])
    assert.equal(await page.locator('.title-menu button:disabled').count(),3)
    for(const [width,height] of [[320,430],[390,510],[430,580],[844,390],[568,320],[1280,800],[390,844]]){
      await page.setViewportSize({width,height})
      await page.waitForFunction(h=>document.documentElement.style.getPropertyValue('--vhpx')===h+'px',height)
      assert(await page.locator('.title-art,.title-menu button').evaluateAll(nodes=>nodes.every(n=>{
        const r=n.getBoundingClientRect()
        return r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth&&r.height>0
      })),width+'x'+height)
    }
    if(process.env.TITLE_CAPTURE) await page.screenshot({path:process.env.TITLE_CAPTURE})
    await menu.first().tap()
    await screen(phase3?'who':'notice')
    await page.getByText('戻る',{exact:true}).tap()
    await menu.last().tap()
    await screen('settings')
    assert.equal(await saved(),null)
    await page.goto(root+'index.html')
    await page.waitForURL(root+'kioku_alpha084.html')
    await page.evaluate(()=>{
      chosenMode='child';go('register')
      $('baby').value='2025-03-03';$('consent').checked=true;register()
    })
    const original=await saved()
    assert(original)
    // Compare with the release after its normal save migration and notebook visit.
    await page.reload()
    await page.evaluate(()=>{nav('notebook');back();nav('collection');back();nav('settings');back();resume()})
    const expected=await saved()
    await page.evaluate(raw=>localStorage.setItem(KEY,raw),original)
    await page.goto(root+(process.env.TITLE_ENTRY||'baby-talk-01.html'))
    assert.equal(await page.locator('.title-menu button:enabled').count(),5)
    if(!phase3) page.once('dialog',dialog=>dialog.dismiss())
    await menu.first().tap()
    if(phase3){
      await screen('who')
      await page.getByText('戻る',{exact:true}).tap()
    }
    await screen('title')
    for(const [index,name] of [[2,'notebook'],[3,'collection'],[4,'settings']]){
      await menu.nth(index).tap()
      await screen(name)
      await page.getByText('戻る',{exact:true}).tap()
      await screen('title')
    }
    await menu.nth(1).tap()
    await screen('intro')
    assert.equal(await saved(),expected)
    assert.deepEqual(errors,[])
    console.log('Title, menu, release save and viewport checks passed')
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
