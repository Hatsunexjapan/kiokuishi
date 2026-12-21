const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const {routes}=require('../assets/baby-talk/opening/routes.json')
const base='https://test.invalid/'
const entry=base+'baby-talk-05.html'
const legacy='hatsunex.kioku.alpha.v4'

async function run(){
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM})
  try {
    const p=await browser.newPage({viewport:{width:390,height:700},isMobile:true,hasTouch:true})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.setDefaultTimeout(12000)
    await p.route(base+'**',r=>r.fulfill({path:path.join(__dirname,'..',new URL(r.request().url()).pathname)}))
    const tap=async name=>{await p.waitForTimeout(210);await p.getByRole('button',{name,exact:true}).tap()}
    const screenIs=async name=>assert.equal(await p.getAttribute('body','data-screen'),name)
    const saved=()=>p.evaluate(()=>localStorage.getItem(KEY))
    const shot=async name=>{
      if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,name+'.png'),fullPage:true})
    }
    // Generate an actual v4 save through the existing game.
    await p.goto(base+'kioku_alpha084.html')
    const raw=await p.evaluate(()=>{
      go('register');$('baby').value='2000-05-06';$('consent').checked=true;register()
      D.intro=true;buy(false,100);go('play');ask(200);save()
      return localStorage.getItem(KEY)
    })
    await p.goto(entry)
    await tap('つづきから')
    await screenIs('play')
    assert.equal(await p.evaluate(()=>D.p.baby),'2000-05-06')
    await tap('タイトル')
    const before=await saved()
    await tap('はじめから');await tap('大切なわが子')
    await p.fill('#baby','2010-01-02');await tap('届け出る')
    await p.waitForSelector('#opening02[open]')
    await p.waitForTimeout(210)
    await p.locator('.op-controls .primary').tap()
    await p.keyboard.press('Escape')
    await p.waitForSelector('#opening02',{state:'detached'})
    await tap('戻る')
    assert.equal(await saved(),before)
    await tap('つづきから');await screenIs('play')
    await tap('タイトル')
    console.log('Legacy save, cancel and resume OK')
    for(const [mode,label,count] of [['child','大切なわが子',19],['self','小さな頃の自分',18],['other','まだ見ぬ誰か',22]]){
      const original=await saved()
      const draft={mode,name:'もも',mom:'1992-05-06',dad:'1991-03-04',baby:'2024-02-29',
        horror:mode==='self',gender:mode==='child'?'女の子':mode==='self'?'男の子':'random'}
      await tap('はじめから');await tap(label)
      assert.equal(await p.isChecked('#horror'),mode!=='self')
      for(const k of ['name','mom','dad','baby'])await p.fill('#'+k,draft[k])
      await p.selectOption('#gender',draft.gender)
      await p.setChecked('#horror',draft.horror)
      await tap('届け出る')
      await p.waitForSelector('#opening02[open]')
      await p.evaluate(()=>{
        window.writes05=0;window.transitions05=[]
        window.realSave05=Storage.prototype.setItem
        Storage.prototype.setItem=function(k,v){
          if(k===KEY){
            if(window.block05)throw Error('test quota')
            window.writes05++
          }
          return window.realSave05.call(this,k,v)
        }
        const originalGo=go
        go=x=>{window.transitions05.push(x);originalGo(x)}
      })
      const next=async()=>{
        await p.waitForTimeout(205)
        await p.locator('.op-controls .primary').evaluate(b=>b.click())
      }
      for(let i=1;i<=count;i++){
        await p.waitForFunction(progress=>document.querySelector('.op-progress span:last-child')?.textContent===progress,i+' / '+count)
        const cut=routes[mode][i-1]
        const pay={child:9,self:8,other:12}[mode]
        assert.equal(await p.textContent('.op-controls .primary'),i===pay?'代金を支払う':cut.button)
        assert.doesNotMatch(await p.innerText('#opening02'),/コイン|[0-9,]+円/)
        if(i===pay-1)assert.equal(await p.textContent('.op-text'),'「そんなに高いものではございませんよ。」')
        if(i===pay){
          assert.equal(await p.textContent('.op-text'),'確かに、手が出ないほどの値段ではなかった。\nなんとなく興味が湧いて、代金を支払うことにした。')
          await shot(mode+'-payment')
        }
        assert.equal(await p.textContent('.op-label'),cut.speaker||'')
        if(cut.displayText.includes('{birthDateJapanese}'))assert.match(await p.innerText('.op-text'),/2024年2月29日/)
        if(i<count)await next()
      }
      assert.equal(await saved(),original)
      await shot(mode+'-last')
      if(mode==='child'){
        await p.evaluate(()=>window.block05=true)
        await next()
        assert.equal(await saved(),original)
        assert.equal(await p.evaluate(()=>D.p.baby),'2000-05-06')
        await p.evaluate(()=>window.block05=false)
      }
      await p.waitForTimeout(210)
      await p.locator('.op-controls .primary').evaluate(b=>{b.click();b.click()})
      await screenIs('play')
      assert.deepEqual(await p.evaluate(()=>[writes05,transitions05]),[1,['play']])
      const d=JSON.parse(await saved()),s=d.session
      if(draft.gender==='random')draft.gender=await p.evaluate(()=>hash(D.p.baby+D.p.name)%2?'男の子':'女の子')
      assert.deepEqual(d.p,draft)
      assert.deepEqual([d.visits,d.total,d.intro,s.price,s.black,s.dreamPending,s.turn,s.energy,s.mood,s.sleep,s.trust,s.end],
        [1,100,true,100,false,false,0,100,74,18,32,null])
      for(const list of [d.known,d.awards,d.ends,d.darkKnown,s.previousLikes,s.daily,s.asked,s.newPastIds,s.newPresent])assert.deepEqual(list,[])
      assert.deepEqual(s.talk81.map(l=>l.answer),routes[mode].filter(c=>c.speaker==='赤ちゃん').map(c=>c.displayText))
      await p.waitForSelector('.baby-art canvas');await shot(mode+'-play')
      await p.reload();await tap('つづきから');await screenIs('play')
      assert.deepEqual(await p.evaluate(()=>[D.visits,D.total,S.turn,D.p.mode,S.dreamPending]),[1,100,0,mode,false])
      await p.locator('.choices button').first().tap()
      await tap('会話履歴')
      assert.equal(await p.locator('#log81 article').count(),s.talk81.length+1)
      await tap('閉じる');await tap('きおく帳');await screenIs('notebook');await tap('戻る')
      await p.reload();await tap('つづきから');await screenIs('play')
      assert.deepEqual(await p.evaluate(()=>[D.total,S.turn,S.talk81.length]),[100,1,3])
      console.log(mode,'opening, first night, history, notebook, reload OK')
      if(mode==='other'){
        await p.evaluate(()=>{S.mood=30;startRescue()})
        await p.tap('#lift');await p.tap('#lift')
        await p.waitForSelector('#boost')
        await p.keyboard.down('Space');await p.waitForTimeout(500);await p.keyboard.up('Space')
        await p.waitForFunction(()=>!rescuing,null,{timeout:60000})
        assert(await p.evaluate(()=>S.boostUsed&&!S.boostPending&&S.mood>=15&&D.total===100))
        await screenIs('play')
        console.log('BOOST return OK')
      }
      await p.evaluate(()=>{dailyAsk(1);dailyAsk(2);voluntaryStop()})
      await screenIs('morning')
      await p.reload();await tap('つづきから');await screenIs('morning')
      await p.evaluate(()=>morningResult());await screenIs('result')
      assert.match(await p.innerText('#app'),/累計 100円/)
      assert(await p.evaluate(()=>D.ends.includes(S.end)&&D.awards.includes('chat')))
      await tap('タイトルへ');await tap('称号・エンディング')
      await screenIs('collection')
      assert(await p.evaluate(()=>app.innerText.includes(awards.chat[0])&&app.innerText.includes(endings[S.end])))
      await tap('戻る');await tap('つづきから');await screenIs('result')
      await tap('もう一度、あの露店へ行く')
      await screenIs('shop')
      assert.equal(await p.evaluate(()=>normalPrice()),500)
      assert.match(await p.innerText('#app'),/普通に石を買う\s*500円/)
      await p.waitForTimeout(210);await p.locator('#app .primary').tap()
      await screenIs('bought')
      await p.waitForTimeout(210);await p.locator('#app .primary').tap()
      if(mode==='self'){
        await screenIs('home')
        await p.evaluate(()=>{nextHome();nextHome()})
      }
      await screenIs('play')
      await p.reload();await tap('つづきから');await screenIs('play')
      assert.deepEqual(await p.evaluate(()=>[D.visits,D.total,S.price,S.turn,S.dreamPending]),[2,600,500,0,false])
      assert.equal(await p.evaluate(k=>localStorage.getItem(k),legacy),raw)
      await tap('タイトル')
      console.log(mode,'award, ending, second visit, reload OK')
    }
    await tap('設定')
    p.once('dialog',d=>d.accept())
    await tap('セーブデータを消去');await p.reload()
    assert(await p.getByRole('button',{name:'つづきから'}).isDisabled())
    assert.equal(await p.evaluate(k=>localStorage.getItem(k),legacy),raw)
    assert.deepEqual(errors,[])
    console.log('Trial reset preserves original save OK')
  } finally {await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
