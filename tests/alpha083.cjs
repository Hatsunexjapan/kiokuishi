// Run from the repo with Playwright and Chromium: node tests/alpha083.cjs
// Set CHROMIUM_PATH to use a system browser. No network or personal saves.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const file=v=>path.join(__dirname,'..','kioku_alpha0'+v+'.html');
const html=v=>fs.readFileSync(file(v),'utf8');
const section=(v,a,b)=>html(v).split(a)[1].split(b)[0];
for(const [a,b] of [['const resultScenes82','function normalEndingHint'],['const darkRoutes=','function routeFor'],['function reaction80','</script>'],["case'result':","case'settings':"]])
 assert.ok(section(82,a,b)&&section(82,a,b)===section(83,a,b),a);
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
 const errors=[];
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 page.on('pageerror',e=>errors.push(e.message));
 let version=82;
 await page.route('**/*',r=>r.fulfill({path:file(version),contentType:'text/html'}));
 const init=async()=>{await page.goto('http://localhost/game');await page.evaluate(()=>{
  window.fresh=(known=[],black=false,horror=true)=>{
   const p={mode:'child',horror,baby:'2000-01-01',name:'テスト',mom:'',dad:'',gender:'男の子'};
   D={p,profileVersion:2,menuVersion:16,known:[...known],darkKnown:[],awards:[],ends:[],visits:1,total:100,intro:true,session:null,last:null,book:false,dailyKnown:[]};
   P=profile(p);S=null;buy(black,100);go('play');
  };
  window.check=(ok,label)=>{if(!ok)throw Error(label+' '+JSON.stringify([S.last,S.odd,S.pendingFollow,S.entry83,S.msg,S.mood,S.sleep,S.trust,S.end]))};
  window.play=k=>{const t=S.turn;act(k);check(S.turn===t+1,'cannot act '+k)};
  window.safe=()=>check(!S.odd&&!S.darkOrigin&&!S.darkRoute&&!contextAvailable()&&!S.lookBehind&&!S.linkedAction&&!S.peakOdd,'unexpected encounter');
 })};
 await init();
 const legacy=await page.evaluate(()=>{
   fresh([0,4,5]);play('stare');return localStorage.getItem(KEY);
 });
 const regression=()=>page.evaluate(()=>{
  Math.random=()=>0.4;
  const outcomes={},all=Array.from({length:19},(_,i)=>i);
  for(const k of ['stop','sleep','empty','cry','full','black','past','parents','daily','self',...Object.keys(darkRoutes)]){
   fresh([],k==='black');
   if(k==='full'||k==='black')all.forEach(addMemory);
   if(k==='past')[5,7,8,9,12,14].forEach(addMemory);
   if(k==='parents'){D.p.mom=D.p.dad='1970-01-01';P=profile(D.p);[10,11,15].forEach(addMemory)}
   if(k==='self'){D.p.mode='self';S.trust=70;S.care=4}
   if(k==='daily')S.dailyCount=3;
   if(darkRoutes[k])S.darkRoute=k;
   finish(darkRoutes[k]?'dark':['past','parents','daily','self'].includes(k)?'stop':k);
   if(S.endingPending)closingResult();
   check(S.end===k&&screen==='result',k);
   const result=app.innerText;nav('notebook');
   outcomes[k]=[result,app.innerText,JSON.stringify(D)];
  }
  fresh([5,7,8,9,12,14]);
  const checks=[slotHTML({i:5}).includes('再質問'),!isReplayQuestion(13)];
  S.startDaily=[0];checks.push(isReplayQuestion(200));
  D.follow300Seen={song:true};S.visitorHint='song';checks.push(isReplayQuestion(300));
  S.visitorHint='gaze';checks.push(!isReplayQuestion(300));
  S.darkRoute='ancestor';D.darkRoutes={ancestor:{0:[qText(100),'a']}};checks.push(isReplayQuestion(100));
  S.darkRoute='living';checks.push(!isReplayQuestion(100));
  S.black=true;checks.push(!isReplayQuestion(5));
  check(checks.every(Boolean),'replay');
  fresh();play('peek');play('hand');careAct('diaper');play(ordinarySpeech[0]);ask(0);
  return [outcomes,checks,D];
 });
 const baseline=await regression();
 await page.evaluate(raw=>localStorage.setItem(KEY,raw),legacy);
 version=83;await init();
 await page.evaluate(()=>{resume();check(S.odd===2&&S.pendingFollow===300&&D.known.includes(5),'legacy');ask(300);check(S.odd===3,'resume')});
 assert.deepEqual(await regression(),baseline);
 console.log('PASS old save, 15 endings + notebook, 8 replay checks, ordinary play');
 await page.evaluate(()=>{
  const paths=[
   ['dark',300,'stare','stare','stare'],['ancestor',305,'photo','hold','photo'],
   ['house',307,'nothing','nothing','ceiling'],['living',303,'mirror','window','mirror'],
   ['pastSpirit',300,'song','song']
  ];
  for(const [route,first,...steps] of paths){
   fresh();
   for(const k of steps.slice(0,-1)){play(k);safe();check(S.entry83&&S.msg,'hint')}
   setTab('today');openLog81();$('log81').querySelector('button').click();nav('notebook');back();setTab('actions');
   play(steps.at(-1));
   check(S.odd===2&&S.pendingFollow===first&&routeFor()===route&&offersFor().includes(first),route);
   play('peek');check(S.odd===2&&S.pendingFollow===first,'post entry');
   setTab('today');
   for(let n=0;n<6&&S.pendingFollow!=null;n++)ask(S.pendingFollow);
   if(S.lookBehind){glanceBehind();turnBack()}
   if(S.linkedAction)resolveLinked(S.linkedAction);
   check(S.odd>=5&&routeFor()===route&&offersFor().includes(100),'path '+route);
   const snapshot=JSON.stringify(S),depth=S.odd;groundBaby();check(S.odd===(depth<9?0:depth-4),'ground');
   S=D.session=JSON.parse(snapshot);
   for(let i=100;i<106;i++){
    // Isolate route selection from the unchanged fatigue/refusal thresholds.
    S.mood=90;S.sleep=10;S.trust=80;S.streak=0;S.energy=90;
    check(offersFor().includes(i),'missing '+i);ask(i);
    check(S.darkAsked.includes(i)&&S.darkRoute===route,'answer '+i);
    if(S.lookBehind){glanceBehind();turnBack()}
   }
   check(S.end===route,'ending '+route);
   for(let j=1;j<steps.length;j++){
    for(const interrupt of [()=>play('peek'),()=>play(ordinarySpeech[0]),()=>careAct('diaper'),()=>ask(0),()=>ask(offersFor().find(i=>i>=200))]){
     fresh();steps.slice(0,j).forEach(play);const t=S.turn;interrupt();check(S.turn>t&&!S.entry83,'interrupt');
     for(const k of steps.slice(j))if(offeredActions().includes(k))play(k);
     safe();
    }
   }
   for(const black of [false,true]){
    fresh([],black,black);for(const k of steps)act(k);safe();check(!S.entry83&&!actionSlots().includes('ceiling'),'disabled');
   }
  }
 });
 console.log('PASS all 5 paths through follow-ups, 30 route answers, interruptions, navigation, grounding, OFF, black');
 await page.evaluate(()=>{
   for(const [a,b] of [['photo','hold'],['mirror','window'],['song','song']]){
    for(const wish of [b,'toy']){
     fresh();S.wish=wish;S.wishReason='play';
     play(a);if(a==='song')check(!S.entry83&&!S.wish,'requested song');
     play(b);safe();check(!S.wish,'wish');if(a!=='song'){check(!S.entry83,'alternative');play(a);safe()}
    }
   }
   fresh();play('song');S.wish='song';play('song');safe();check(!S.entry83,'second request');
   fresh();play('photo');play('mirror');play('window');play('mirror');check(routeFor()==='living'&&S.odd===2,'switch');
   fresh();play('song');play('peek');S.voluntarySongCount=100;play('song');safe();
   for(const k of ['photo','mirror','nothing','stare']){fresh();S.counts[k]=99;play(k);play(k);safe()}
   for(const i of [13,14])for(let t=4;t<32;t++){
    fresh();S.turn=t;S.trust=90;dailyAsk(i);safe();
   }
   fresh();play('nothing');check(!actionSlots().includes('ceiling'),'too early');play('nothing');
   check(actionSlots().includes('ceiling'),'missing ceiling');setTab('actions');
 });
 await page.reload();await page.evaluate(()=>{resume();setTab('actions')});
 await page.getByRole('button',{name:'天井を見つめる'}).tap({timeout:4000});
 assert.ok(await page.evaluate(()=>S.odd===2&&routeFor()==='house'));
 await init();
 for(const [route,...keys] of [
  ['dark','stare','stare','stare'],['pastSpirit','song','song'],
  ['ancestor','photo','hold','photo'],['living','mirror','window','mirror'],
  ['house','nothing','nothing','ceiling']
 ]){
  await page.evaluate(()=>{fresh();setTab('actions')});
  for(const k of keys){
   await page.locator(`button[onclick="act('${k}')"]`).tap({timeout:4000});
  }
  assert.equal(await page.evaluate(()=>S.odd===2&&routeFor()),route);
 }
 console.log('PASS touch inputs for 5 entrances');
const summary=await page.evaluate(()=>{
fresh();finish('stop');
const real=questions,ids=[5,7,8,9,12,13,14,18],need=[5,7,8,9,12,14];
let count=0;
for(const life of [...lives,...animals]){
 P.life=life;D.pastLines={};D.legacyNameMemory=false;
 for(let mask=0;mask<256;mask++){
 D.known=ids.filter((i,k)=>mask&(1<<k));
 const q=real(),has=i=>D.known.includes(i),title=need.every(has);
 const before=JSON.stringify(D),s=resultStory82();
 if(before!==JSON.stringify(D)||s.includes('<h3>')!==title||s.includes(life[0])!==title||/undefined|null/.test(s))throw Error(life[0]+mask+s);
 if(title&&!s.includes(life[1]))throw Error('era');
 for(const i of ids){
 if(!has(i))q[i][1]='未取得'+i+'。';
 else if([9,8].includes(i)&&has(9)&&has(8)){
 if(!s.includes(resultDays82[q[9][1]+q[8][1]]))throw Error('pair');
 }else if([5,7,8,9,12].includes(i)){
 if(!s.includes(resultScenes82[q[i][1]]))throw Error('scene'+i)
 }else if([13,14].includes(i)&&!s.includes(q[i][1].slice(0,-1)))throw Error('quote');
 }
 questions=()=>q;
 if(s!==resultStory82())throw Error('leak '+mask);
 questions=real;count++;
 }
}
D.known=[13];D.legacyNameMemory=true;if(resultStory82().includes('幸せ'))throw Error('legacy');
D.known=[8];D.pastLines={8:'<script>古い答え。'};if(!resultStory82().includes('&lt;script&gt;古い答え'))throw Error('escape');
D.known=Array.from({length:19},(_,i)=>i);D.legacyNameMemory=false;D.pastLines={};P.life=lives[0];render();
if(!app.innerText.includes('19の記憶')||!app.innerText.includes('写本師'))throw Error('full');
return count;
});
assert.equal(summary,8960);
console.log('PASS 8960 result combinations');
 await page.clock.install();
 await init();
 await page.evaluate(()=>{fresh();play('song')});
 await page.clock.fastForward(35000);
 await page.evaluate(()=>{safe();play('peek');play('song');safe();check(S.entry83?.index===1,'separated song');});
 await page.clock.fastForward(35000);
 await page.evaluate(()=>{play('song');check(S.odd===2&&S.visitorHint==='song','idle is not an action')});
 assert.deepEqual(errors,[]);
 console.log('PASS direct/alternative wishes, route switch, cumulative and random bypasses, reload + mobile tap');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,550),e.stack.slice(-320));process.exitCode=1});
