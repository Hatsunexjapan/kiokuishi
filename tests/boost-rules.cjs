// Run from the repository root. No existing browser profile or storage is used.
const {chromium}=require('playwright'),path=require('node:path'),assert=require('node:assert/strict')
async function main(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM})
 try{
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.route('https://test.invalid/**',r=>r.fulfill({path:path.join(process.cwd(),new URL(r.request().url()).pathname)}))
 const loadPage=async name=>p.goto('https://test.invalid/'+name+'.html')
 // Take a v4 save from the unmodified release, then replay the same actions on both pages.
 await loadPage('kioku_alpha082')
 const old=await p.evaluate(()=>{
  const p={mode:'child',horror:true,baby:'2026-02-03',name:'テスト',gender:'男の子',mom:'',dad:''}
  D={p,profileVersion:2,menuVersion:16,known:[],darkKnown:[],awards:[],ends:[],visits:0,total:0,intro:true,session:null,last:null,book:false,dailyKnown:[]}
  P=profile(p);buy(false,100);go('play');ask(200);save()
  return localStorage.getItem(KEY)
 })
 function regress(){
  Math.random=()=>.54
  resume()
  const out={}
  const take=k=>{out[k]=JSON.stringify([screen,S.end,S.endCause,D.known,D.dailyKnown,D.present,D.awards,D.ends,S.talk81,S.turn,S.odd,S.returned,S.energy,S.sleep,S.mood])}
  take('old');ask(offersFor().find(i=>i<19));take('memory')
  setTab('care');careAct('diaper');setTab('actions');act('hold');take('care')
  nav('notebook');back();take('notebook')
  const fresh=(black=false)=>{buy(black,100);go('play')}
  for(const end of ['full','sleep','empty','cry','stop','parents','past','daily','self','return']){
   fresh()
   if(end==='full'){D.known=Array.from({length:19},(_,i)=>i);S.asked=D.known.slice();S.startedComplete=false;S.startedAllComplete=false;afterTurn();finish('full')}
   if(end==='sleep'){S.sleep=100;afterTurn()}
   if(end==='empty'){S.energy=0;afterTurn()}
   if(end==='cry'){S.odd=5;S.mood=0;afterTurn()}
   if(end==='stop'){voluntaryStop();morningResult()}
   if(end==='past'){S.asked=[5,7,8,9,12,14];finish('stop')}
   if(end==='parents'){D.p.mom=D.p.dad='1990-01-01';S.asked=[10,11,15];finish('stop')}
   if(end==='daily'){S.dailyCount=3;finish('stop')}
   if(end==='self'){D.p.mode='self';S.care=3;S.trust=70;finish('stop');D.p.mode='child'}
   if(end==='return'){S.odd=6;S.peakOdd=13;groundBaby();finish('stop')}
   if(S.end!==end)throw Error(end+' got '+S.end)
   take(end);if(S.endingPending)closingResult()
  }
  for(const origin of ['photo','mirror','nothing','song','visitor']){
   fresh();S.darkOrigin=origin;S.odd=13;S.darkAsked=[]
   const route=routeFor()
   rememberDark(0,darkLine(0));S.darkAsked=[100,101,102,103,104,105];S.mood=0;afterTurn()
   if(S.end!==route||S.endCause!=='dark')throw Error(route)
   take(route);closingResult()
  }
  fresh(true);S.mood=0;afterTurn();take('black-play')
  S.asked=Array.from({length:19},(_,i)=>i);afterTurn();take('blacklast');finish('black');take('black')
  return out
 }
 const baseline=await p.evaluate(regress)
 await p.evaluate(old=>localStorage.setItem(KEY,old),old)
 await loadPage('index')
 await p.waitForURL('**/kioku_alpha084.html')
 await p.waitForLoadState('load')
 assert.deepEqual(await p.evaluate(regress),baseline)
 console.log('matched release',Object.keys(baseline))
 // Check the persisted visit count, including a reload just above the threshold.
 await p.evaluate(old=>localStorage.setItem(KEY,old),old)
 await p.reload()
 await p.evaluate(()=>{resume();S.mood=31;afterTurn();if(rescuing)throw Error('31')})
 await p.reload()
 await p.evaluate(()=>{
  resume()
  const expect=(b,k)=>{if(!b)throw Error(k)}
  const visits=[]
  startBabyBoost=(app,seed,round,done)=>{
   const saved=JSON.parse(localStorage.getItem(KEY))
   visits.push([saved.visits,saved.session.mood])
   done(15,'復帰')
  }
  expect(D.visits===1&&S.mood===31&&!S.boostUsed,'reload')
  S.mood=30;afterTurn()
  expect(S.boostUsed&&S.mood===15&&!S.end,'30 -> 15')
  afterTurn();expect(!S.end&&visits.length===1,'same night')
  S.mood=0;afterTurn();expect(S.end==='cry','second cry')
  buy(false,100);go('play')
  for(const n of [30,1,0]){S.mood=n;afterTurn();expect(!!S.boostUsed===(n===0),'second night '+n)}
  expect(JSON.stringify(visits)==='[[1,30],[2,0]]','visit boundary')
  for(const [state,cause] of [[{sleep:100},'sleep'],[{energy:0},'empty'],[{odd:5}],[{black:true}],[{turned:true}],[{odd:13,darkAsked:[100,101,102,103,104,105]},'dark'],[{},'full']]){
   D.visits=0;buy(!!state.black,100);go('play')
   if(cause==='full'){D.known=Array.from({length:19},(_,i)=>i);for(const i of presentIds)D.present[i]='test';S.startedAllComplete=false}
   Object.assign(S,{mood:30},state);afterTurn()
   expect(!S.boostUsed&&S.endCause===cause,'first night exclusion '+JSON.stringify(state))
  }
 })
 await p.evaluate(old=>localStorage.setItem(KEY,old),old)
 await p.reload()
 await p.evaluate(()=>{
  resume()
  const expect=(b,k)=>{if(!b)throw Error(k)}
  expect(S.boostUsed===undefined&&S.talk81.length===1,'old')
  const blocked=(state,cause)=>{
   buy(false,100);go('play');Object.assign(S,{mood:0},state);afterTurn()
   expect(!rescuing&&!S.boostUsed&&S.endCause===cause,JSON.stringify(state))
  }
  blocked({odd:5},'cry');blocked({turned:true},'cry');blocked({shadowFlash:true},'cry')
  blocked({sleep:100},'sleep');blocked({energy:0},'empty');blocked({sleep:100,energy:0},'sleep')
  buy(false,100);go('play');S.mood=0;voluntaryStop();morningResult();expect(!rescuing&&S.endCause==='stop','stop')
  buy(false,100);go('play');S.mood=0;S.startedComplete=false;D.known=Array.from({length:19},(_,i)=>i);afterTurn()
  expect(!rescuing&&S.end==='full','full conversion')
  buy(false,100);go('play');S.startedAllComplete=false;S.mood=0;for(const i of presentIds)D.present[i]='test'
  afterTurn();expect(!rescuing&&S.endCause==='full','full priority')
  D.known=[];D.present={}
  // Exercise the save boundary independently of the real-time game.
  const seeds=[]
  startBabyBoost=(app,seed,round,done)=>{
   const stored=JSON.parse(localStorage.getItem(KEY)).session
   expect(stored.boostUsed&&stored.boostPending&&stored.mood===0,'save first')
   seeds.push([seed,round])
   const before=JSON.stringify(S)
   render();afterTurn();finish('cry')
   expect(before===JSON.stringify(S),'duplicate')
   done(70,'復帰');done(100,'重複')
  }
  for(const state of [{},{odd:4,hintSeen:true,pendingFollow:300},{odd:0,darkRoute:'living',darkAsked:[100],peakOdd:13,returned:true},{odd:0}]){
   buy(false,100);go('play');if(seeds.length===3)D.p.horror=false
   Object.assign(S,state,{mood:0,pressure:2,streak:3,refusal:true,wish:'hold'})
   afterTurn()
   expect(!rescuing&&S.boostUsed&&!S.boostPending&&S.mood===70&&!S.end,'rescue')
   for(const k of Object.keys(state))expect(JSON.stringify(S[k])===JSON.stringify(state[k]),k)
   S.mood=0;afterTurn();expect(S.end==='cry','one night')
  }
  expect(seeds.length===4&&seeds.every(([seed,n],i)=>seed===hash(D.p.baby+D.p.name)&&n===seeds[0][1]+i),'seed')
 })
 await p.reload()
 assert(await p.evaluate(()=>{resume();return !rescuing&&screen==='closing'&&S.end==='cry'}))
 assert.deepEqual(errors,[])
 console.log('priority, once/night, recovery, duplicate, seed, old save OK')
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
