// Instrument only the browser's in-memory test response. No debug API ships.
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
async function run(){
 const b=await chromium.launch({executablePath:process.env.CHROMIUM})
 try{
 const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.route('https://test.invalid/**',r=>{
  const file=path.join(process.cwd(),new URL(r.request().url()).pathname)
  if(!file.endsWith('/game.js'))return r.fulfill({path:file})
  const probe=`
  window.testResult=raw=>{
   enter('title');enter('play')
   if(raw===100){
    let held=true
    for(let i=0;!g.done;i++){
     if(i&&i%10===0)held=routeInput(g,true)
     step(g,held,1/120,emit)
    }
   }else{
    g.time=C.duration-.001;g.score=raw;g.hearts=[]
    step(g,false,.01,emit)
   }
   if(g.rawScore!==raw||phase!=='result')throw Error('score')
   lcdScene()
   update(C.result);update(C.black+C.crt);elapsed=C.lift
  }
  `
  return r.fulfill({contentType:'application/javascript',body:fs.readFileSync(file,'utf8').replace("enter('cry')\ncolorScene()",probe+"enter('cry')\ncolorScene()")})
 })
 await p.goto('https://test.invalid/kioku_alpha084.html')
 await p.evaluate(()=>{
  const p={mode:'child',horror:false,baby:'2026-03-04',name:'試験',gender:'男の子',mom:'',dad:''}
  D={p,profileVersion:2,menuVersion:16,known:[],darkKnown:[],awards:[],ends:[],visits:0,total:0,intro:true,session:null,last:null,book:false,dailyKnown:[]}
  P=profile(p)
  const courses=new Set()
  for(let seed=0;seed<20;seed++)for(let n=0;n<20;n++){
   const r=validatedCourse(seed,n)
   if(!r||simulate(r,true).score!==100)throw Error('route')
   courses.add(JSON.stringify(r.hearts))
  }
  if(courses.size<2||split!==10.5||C.duration!==15)throw Error('course')
  window.cues=[]
  const cue=soundtrack.cue
  soundtrack.cue=k=>{window.cues.push(k);cue(k)}
 })
 const messages=['赤ちゃんは、何とも言えない顔をしている。','赤ちゃんは、ようやく泣きやんだ。','赤ちゃんは、少しほほえんでいる。','赤ちゃんは、うれしそうに笑っている。','赤ちゃんは、声をあげて笑っている。']
 for(const raw of [0,10,20,30,40,50,60,70,80,90,100]){
  await p.evaluate(()=>{
   buy(false,100);go('play');Object.assign(S,{mood:0,trust:53,sleep:65,energy:43,pressure:2,streak:4,refusal:true,wish:'hold'})
   afterTurn()
  })
  await p.waitForSelector('#lift')
  await p.evaluate(raw=>{
   const {mood,msg,who,boostPending,...other}=S
   window.before=JSON.stringify(other)
   cues.length=0
   window.testResult(raw)
  },raw)
  await p.waitForFunction(()=>!rescuing)
  const r=await p.evaluate(()=>{
   const {mood,msg,who,boostPending,boostReturnTurn,...other}=S
   return [mood,JSON.parse(localStorage.getItem(KEY)).session.mood,cues.filter(k=>['zero','perfect','clear','off','rest'].includes(k)),before===JSON.stringify(other),S.msg,document.querySelector('.baby-art canvas')?.dataset.pose,document.querySelectorAll('.baby-art canvas').length]
  })
  if(raw===0){
   await p.evaluate(()=>setTab('care'))
   await p.waitForFunction(()=>document.querySelector('.baby-art canvas')?.dataset.pose==='normal')
   await p.evaluate(()=>careAct('diaper'))
   assert(await p.evaluate(()=>S.turn!==S.boostReturnTurn&&document.querySelector('.baby-art canvas').dataset.cue===reaction80({s:S,d:D,action:S.last,expression:document.querySelector('.baby-art').dataset.expression,screen})))
  }
  console.log(raw,r)
  assert.deepEqual(r,[Math.max(15,raw),Math.max(15,raw),[raw===0?'zero':raw===100?'perfect':'clear','off','rest'],true,messages[raw===0?0:raw<50?1:raw<80?2:raw<100?3:4],raw===100?'laugh':raw>=80?'happy':raw>=50?'soft':'normal',1])
 }
 await p.reload()
 assert(await p.evaluate(()=>{resume();return S.mood===100&&S.boostUsed&&!rescuing}))
 assert.deepEqual(errors,[])
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
