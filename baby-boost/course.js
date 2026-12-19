'use strict'
// 実機調整用。距離はLCD内の描画座標、時間は秒。
const settings=Object.freeze({
 duration:15, speed:84, collectionShare:.70, ratio:2, halfWidth:54, sprintWidthRatio:.65,
 lookAhead:0.70,terrainScale:1,heartOffset:28,
 reactionTime:.25,heartHalfSize:12,
 vertical:92, response:13, radius:11, pickup:11, hearts:10,
 min:0,goalFloor:15,max:100,initial:0,delta:10,releaseGap:3,
 shock:.43,joy:.52,smileAt:50,happyAt:80,
 reach:.52,lift:.87,hold:.42,swirl:.7,result:2.5,crt:.56,black:.22
})
const C=settings
// LCD course runs from x=12 to 260. Reserve space for the rail pixels
// above y=26 and below y=190, before the MOOD gauge.
const viewDistance=Math.round((260-56)*C.lookAhead)
const amplitude=Math.min(C.terrainScale,(78-C.halfWidth)/27)
const split=C.duration*C.collectionShare
const distance=t=>C.speed*(Math.min(split,t)+Math.max(0,t-split)*C.ratio)
const end=distance(C.duration)
const sprintStart=distance(split)
const halfWidthAt=x=>x<sprintStart?C.halfWidth:C.halfWidth*C.sprintWidthRatio
function randomSequence(n){
 return ()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296)
}
// Each section begins and ends on the same axis. Times are local fractions.
const terrain={
 wave:[[.25,-15],[.75,15],[1,0]],
 plunge:[[.16,0],[.36,-22],[.45,-22],[.81,23],[1,0]],
 steps:[[.15,13],[.26,13],[.41,26],[.56,26],[.73,13],[.84,13],[1,0]],
 teeth:[[.125,-9],[.375,9],[.625,-9],[.875,9],[1,0]],
 zigzag:[[.25,27],[.75,-27],[1,0]],
 straight:[[1,0]],
 // Rounded opening turns, then sharper alternating bends.
 sprint:[[.12,22],[.34,-24],[.5,23],[.64,-21],[.76,19],[.89,-22],[1,0]]
}
function shuffled(items,rand){
 for(let i=items.length-1;i>0;i--){
  const j=Math.floor(rand()*(i+1))
  ;[items[i],items[j]]=[items[j],items[i]]
 }
 return items
}
function candidate(rand){
 const middle=shuffled(['plunge','steps','teeth','zigzag','straight'],rand)
 const sections=['wave',...middle,'sprint']
 const knots=[[0,108],[distance(.55),108]]
 const span=(split-.55)/6
 sections.forEach((name,i)=>{
  const scale=amplitude*(rand()<.5?-1:1)*(.85+.15*rand())
  const start=i===6?split:.55+i*span
  const length=i===6?C.duration-split:span
  for(const [fraction,dy] of terrain[name]){
   knots.push([distance(start+fraction*length),108+dy*scale,name==='wave'||(name==='sprint'&&fraction<=.34)])
  }
 })
 function center(x){
  let i=1
  while(i<knots.length&&knots[i][0]<x)i++
  if(i===knots.length)return knots.at(-1)[1]
  const [a,u]=knots[i-1],[b,v,smooth]=knots[i]
  const f=Math.max(0,(x-a)/(b-a))
  return u+(v-u)*(smooth ? .5-.5*Math.cos(Math.PI*f):f)
 }
 // Two forgiving central pickups, four above and four below.
 const sides=shuffled(Array.from({length:C.hearts-1},(_,i)=>i===0?0:i%2?1:-1),rand)
 const hearts=Array.from({length:C.hearts},(_,i)=>{
  // Leave a short recovery interval between the final pickup and speed-up.
  const time=(i+1+(rand()-.5)*.07)*split/(C.hearts+.60)
  const x=distance(time),offset=i?sides[i-1]*C.heartOffset:0
  return {time,x,y:center(x)+offset,offset,taken:false}
 })
 return {center,hearts,sections}
}
function fresh(course){
 return {...course,hearts:course.hearts.map(h=>({...h})),time:0,x:0,y:108,v:0,score:C.initial,contact:0,done:false}
}
// Test a real hold/release sequence at 12 decisions per second, including
// the first press. The game never uses these inputs during the player's run.
function routeInput(run,aim){
 const t=run.time+.09
 let target=run.center(distance(t))
 if(aim)for(const h of run.hearts){
  // React only after the entire sprite has been visible for 250 ms.
  if(h.x+C.heartHalfSize>distance(Math.max(0,run.time-C.reactionTime))+viewDistance)continue
  const lead=Math.abs(t-h.time)
  if(lead<.62)target+=h.offset*.89*Math.min(1,(.62-lead)/.46)
 }
 return run.y+run.v*.074>=target
}
function simulate(course,aim){
 const run=fresh(course)
 let held=true,hits=0,collected=0
 function record(kind){
  if(kind==='hit')hits++
  if(kind==='heart')collected++
 }
 for(let i=0;!run.done;i++){
  if(i&&i%10===0)held=routeInput(run,aim)
  step(run,held,1/120,record)
 }
 return {score:run.score,hits,collected}
}
function validatedCourse(seed,round){
 const rand=randomSequence(seed+Math.imul(round,7919))
 for(let i=0;i<32;i++){
  const course=candidate(rand)
  const best=simulate(course,true)
  if(best.score===100&&!best.hits&&simulate(course,false).collected<=5)return fresh(course)
 }
 return null
}
function newRun(seed,round){
 // Bounded retries, then a tested seed that goes through the same checks.
 return validatedCourse(seed,round)??validatedCourse(57,0)
}
function changeMood(g,amount){
 const prev=g.score
 g.score=Math.max(C.min,Math.min(C.max,prev+amount))
 return g.score-prev
}
function step(g,held,dt,emit){
 if(g.done)return
 const prev=g.time
 g.time=Math.min(C.duration,g.time+dt)
 g.x=distance(g.time)
 if(prev<split&&g.time>=split)emit('speed')
 g.v+=((held?-C.vertical:C.vertical)-g.v)*(1-Math.exp(-dt*C.response))
 g.y+=g.v*dt
 const axis=g.center(g.x),half=halfWidthAt(g.x),limit=half-C.radius
 const offset=g.y-axis,side=Math.sign(offset)
 if(Math.abs(offset)>=limit){
  g.y=axis+side*limit
  if(side!==g.contact)emit('hit',changeMood(g,-C.delta),axis+side*half)
  g.contact=side
 }else if(Math.abs(offset)<limit-C.releaseGap)g.contact=0
 if(g.time<split)for(const h of g.hearts){
  if(!h.taken&&Math.hypot(h.x-g.x,h.y-g.y)<=C.pickup){
   h.taken=true;h.at=g.time;emit('heart',changeMood(g,C.delta),h.y)
  }
 }
 if(g.time>=C.duration){
  g.rawScore=g.score
  g.score=Math.max(C.goalFloor,g.score);g.done=true;emit('goal')
 }
}
