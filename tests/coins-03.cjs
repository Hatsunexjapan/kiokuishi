const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const {chromium} = require('playwright')

const root = path.join(__dirname,'..')
const html = fs.readFileSync(path.join(root,'baby-talk-03.html'),'utf8')
assert.doesNotMatch(html.replace('星の動きを描いた、大きな円',''), /[円￥¥]|\byen\b|確認しました|同意して進む|consent|notice/)

// Replay the same purchases on both versions. Only displayed units may change.
function exercise(){
  Math.random=()=>0.54
  const log = []
  const snapshot=()=>log.push({
    screen, text:app.textContent,
    actions:[...app.querySelectorAll('button')].map(b=>b.getAttribute('onclick')),
    total:D.total, visits:D.visits, awards:[...D.awards], price:S?.price, black:S?.black
  })
  resume()
  introStep=intro.length-1
  render()
  snapshot()
  app.querySelector('button.primary').click()
  snapshot()
  D.intro=true
  for(let visits=0;visits<=14;visits++){
    D.visits=visits
    shop()
    snapshot()
  }
  for(const [stage,black] of [[0,false],[2,true],[3,true],[4,true],[5,true],[5,false]]){
    D.visits=9
    D.total=900000
    D.awards=[]
    shop()
    for(let i=0;i<stage;i++){
      app.querySelector('button[onclick="haggle()"]').click()
      snapshot()
    }
    app.querySelector('button[onclick^="buy('+black+',"]').click()
    snapshot()
    const stored=JSON.parse(localStorage.getItem(KEY))
    if(stored.total!==D.total || stored.session.price!==S.price || stored.session.black!==black)
      throw Error('purchase save mismatch')
    S.end='sleep'
    go('result')
    snapshot()
  }
  return log
}

async function run(){
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM})
  try{
    const p=await browser.newPage({viewport:{width:375,height:667},isMobile:true,hasTouch:true})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    const url='https://test.invalid/'
    await p.route(url+'**',r=>r.fulfill({path:path.join(root,new URL(r.request().url()).pathname)}))
    await p.goto(url+'kioku_alpha084.html')
    const old=await p.evaluate(()=>{
      chosenMode='child';go('register')
      $('baby').value='2024-01-02';$('consent').checked=true;register()
      return localStorage.getItem(KEY)
    })
    assert(old)
    await p.goto(url+'baby-talk-02.html')
    const baseline=await p.evaluate(exercise)
    await p.evaluate(raw=>localStorage.setItem(KEY,raw),old)
    await p.goto(url+'baby-talk-03.html')
    const result=await p.evaluate(exercise)
    const expected=baseline.map(row=>({...row,text:row.text.replaceAll('円','コイン')}))
    assert.deepEqual(result,expected)
    assert.match(result[0].text,/石を買う　100コイン/)
    assert.equal(result[1].total,100)
    assert.equal(result[2].actions.includes('haggle()'),false)
    assert(result[3].actions.includes('haggle()'))
    assert(result.some(row=>row.text.includes('10万コインで結構です。')))
    assert(result.some(row=>row.text.includes('累計 1,000,000コイン')))
    assert.deepEqual(result.filter(row=>row.screen==='bought').map(row=>row.price),
      [1000000,666666,666666,300000,100000,1000000])
    if(process.env.SHOTS){
      await p.evaluate(()=>{D.visits=1;shop()})
      for(let stage=0;stage<=5;stage++){
        if(stage) await p.evaluate(()=>haggle())
        if([0,4,5].includes(stage)) await p.screenshot({path:path.join(process.env.SHOTS,'shop'+stage+'.png')})
      }
    }
    assert.deepEqual(errors,[])
    console.log(result.length,'snapshots match: intro, prices, haggle, awards, purchases, totals and old save')
  } finally { await browser.close() }
}
run().catch(e=>{ console.error(e); process.exitCode=1 })
