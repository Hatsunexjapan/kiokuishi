'use strict'
// 実機調整用。距離はLCD内の描画座標、時間は秒。
const settings=Object.freeze({
 duration:15, speed:84, boostAt:.66, ratio:1.7, halfWidth:36,
 vertical:92, response:13, radius:11, pickup:18, hearts:9,
 min:15,max:100,initial:30,delta:10,releaseGap:3,
 shock:.43,joy:.52,smileAt:50,happyAt:80,
 reach:.52,lift:.87,hold:.42,swirl:.7,result:2.5,crt:.56,black:.22
})
const C=settings
const split=C.duration/(1+(1/C.boostAt-1)/C.ratio)
const distance=t=>C.speed*(Math.min(split,t)+Math.max(0,t-split)*C.ratio)
const end=distance(C.duration)
function randomSequence(n){
 return ()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296)
}
function courseFor(seed,round){
 const rand=randomSequence(seed+Math.imul(round,7919))
 const flip=rand()<.5?-1:1
 // Constant clearance. Limit the slope in time, including the accelerated section.
 const nodes=[[0,0],[1.15,0],[3,-28],[4.6,18],[5.5,18],[6.4,-16],[7.2,16],[8,-14],[8.85,19],[10,-24],[11.45,19],[12.35,-15],[13.3,17],[14.45,-12],[15,0]]
 const knots=nodes.map(([t,y])=>[distance(t*C.duration/15),108+flip*y*(.82+rand()*.25)])
 knots[4][1]=knots[3][1]
 // A short ledge with eased ends precedes the rolling section.
 knots.splice(5,0,[distance(5.64*C.duration/15),knots[4][1]])
 function center(x){
  let i=1
  while(i<knots.length&&knots[i][0]<x)i++
  if(i===knots.length)return knots.at(-1)[1]
  const [a,u]=knots[i-1],[b,v]=knots[i]
  return u+(v-u)*(.5-.5*Math.cos(Math.PI*Math.max(0,(x-a)/(b-a))))
 }
 const hearts=Array.from({length:C.hearts},(_,i)=>{
  const x=distance((i+.88+rand()*.16)*C.duration/(C.hearts+.6))
  return {x,y:center(x),taken:false}
 })
 return {center,hearts}
}
function newRun(seed,round){
 return {...courseFor(seed,round),time:0,x:0,y:108,v:0,score:C.initial,contact:0,done:false}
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
 const axis=g.center(g.x),limit=C.halfWidth-C.radius
 const offset=g.y-axis,side=Math.sign(offset)
 if(Math.abs(offset)>=limit){
  g.y=axis+side*limit
  if(side!==g.contact)emit('hit',changeMood(g,-C.delta),axis+side*C.halfWidth)
  g.contact=side
 }else if(Math.abs(offset)<limit-C.releaseGap)g.contact=0
 for(const h of g.hearts){
  if(!h.taken&&Math.hypot(h.x-g.x,h.y-g.y)<=C.pickup){
   h.taken=true;h.at=g.time;emit('heart',changeMood(g,C.delta),h.y)
  }
 }
 if(g.time>=C.duration){g.done=true;emit('goal')}
}
