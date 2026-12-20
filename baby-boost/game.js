'use strict'
function boostReturnMessage(raw){
 if(raw===0)return '赤ちゃんは、何とも言えない顔をしている。'
 if(raw<C.smileAt)return '赤ちゃんは、ようやく泣きやんだ。'
 if(raw<C.happyAt)return '赤ちゃんは、少しほほえんでいる。'
 if(raw<100)return '赤ちゃんは、うれしそうに笑っている。'
 return '赤ちゃんは、声をあげて笑っている。'
}
// Share the same decoded assets across turns, tabs and subsequent nights.
const boostAssets=(()=>{
 let pending,scheduled=false
 async function image(file){
  const img=new Image()
  img.decoding='async'
  img.fetchPriority='low'
  img.src='baby-boost/assets/'+file
  await img.decode()
  return img
 }
 async function load(){
  const images={}
  const files=[
   'room.webp','left.webp','right.webp','logo.png','panel.png','faces.png',
   'hearts.png','mascot.png','button.png','normal.webp','soft.webp','happy.webp'
  ]
  // Limit concurrent image decodes while the main CG is animating.
  async function worker(){
   while(files.length){
    const file=files.shift()
    images[file.split('.')[0]]=await image(file)
   }
  }
  await Promise.all([worker(),worker(),document.fonts.load('16px Dot')])
  return images
 }
 function prepare(){
  if(!pending){
   const sheet=image('cry-motion-tears.png').then(img=>
    img.naturalWidth===2172&&img.naturalHeight===724?img:null
   ).catch(()=>null)
   const required=load().catch(err=>{pending=null;throw err})
   pending={sheet,required}
  }
  return pending
 }
 function schedule(eligible){
  if(scheduled||pending)return
  scheduled=true
  requestAnimationFrame(()=>{
   const run=()=>{
    scheduled=false
    if(eligible())prepare().required.catch(()=>{}) // retry on demand
   }
   if(window.requestIdleCallback)window.requestIdleCallback(run,{timeout:1000})
   else setTimeout(run,50)
  })
 }
 async function ready(){
  const {sheet,required}=prepare()
  let timer
  try{
   // The approved fallback deadline starts at activation, not at preload.
   const timeout=new Promise(resolve=>{timer=setTimeout(()=>resolve(null),4000)})
   const [images,cryTears]=await Promise.all([required,Promise.race([sheet,timeout])])
   if(cryTears)return {...images,cryTears}
   return {...images,cryIntro:await image('cry-intro.png')}
  }finally{clearTimeout(timer)}
 }
 return {schedule,ready}
})()

async function startBabyBoost(root,seed,round,complete,prepareScene){
 root.inert=true
 let images
 try{
  images=await boostAssets.ready()
 }catch(err){
  console.error(err)
  root.inert=false
  complete(C.goalFloor,'赤ちゃんは泣きやんだ。')
  return
 }
 // Replace the live scene and paint the first frame in the same task.
 prepareScene()
 mountBabyBoost(root,seed,round,complete,images)
 root.inert=false
}
function mountBabyBoost(root,seed,round,complete,images){
const $=s=>root.querySelector(s)
const listeners=new AbortController()
const options={signal:listeners.signal}
$('.playframe').classList.add('boost-active')
$('.scene').innerHTML='<canvas id="cg" width="760" height="428"></canvas><canvas hidden id="lcd" width="396" height="238"></canvas><div id="prompt" hidden><span>赤ちゃんが泣いてしまった</span><button id="lift">抱き上げる</button></div>'
$('.dialog').className='dialog'
$('.dialog').innerHTML='<span id="message"></span>'
const choices=$('.choices'),deck=document.createElement('div')
deck.className='deck'
choices.replaceWith(deck);deck.append(choices)
deck.insertAdjacentHTML('beforeend','<button id="boost" hidden aria-label="BOOST"></button>')
images.button.alt='BOOST'
images.button.draggable=false
$('#boost').append(images.button)
for(const section of root.querySelectorAll('.tabs,.choices,.playfoot')){
 section.inert=true
 for(const b of section.querySelectorAll('button'))b.disabled=true
}
const cg=$('#cg').getContext('2d'),lcd=$('#lcd').getContext('2d')
const boost=$('#boost'),msg=$('#message')
let phase='loading',elapsed=0,clock=0,g,owner=null
let touchOwner=false
let effects=[],faceUntil=0,reaction=0
function release(){
 owner=null;touchOwner=false;boost.classList.remove('down')
}
function enter(next){
 phase=next;elapsed=0
 const green=['title','play','result','off'].includes(phase),rest=phase==='rest'
 $('#prompt').hidden=!['cry','hands'].includes(phase)
 $('#prompt span').hidden=phase!=='cry'
 $('#lift').textContent=phase==='cry'?'抱き上げる':'高い高いをする'
 choices.hidden=green
 boost.hidden=!green
 boost.disabled=!['title','play'].includes(phase)
 $('#lcd').hidden=!green
 lcd.canvas.style.background=phase==='off'?'black':'#071e0f'
 $('.dialog').classList.toggle('lcd',green)
 if(phase==='cry'){
  cryStart=clock
  soundtrack.reset()
  msg.textContent='赤ちゃんが泣き出した。'
 }else if(phase==='reach')msg.textContent='両手をそっと差し出した。'
 else if(phase==='lift')msg.textContent='高い、高い。'
 else if(phase==='swirl')soundtrack.cue('swirl')
 else if(phase==='title'){
  physicsTime=0;g=newRun(seed,round);effects=[];faceUntil=0
  msg.textContent='ごきげんを集めて、ぶつからずにゴールしろ！\n長押しで上昇 ▲　離すと下降 ▼'
  soundtrack.cue('title')
 }else if(phase==='play'){
  soundtrack.play(()=>g.time)
 }else if(phase==='result'){
  release()
  soundtrack.finish()
  soundtrack.cue(g.rawScore===0?'zero':g.score===100?'perfect':'clear')
 }else if(phase==='off')soundtrack.cue('off')
 else if(phase==='lower')msg.textContent='そっとベッドに戻した。'
 else if(rest){
  msg.textContent=boostReturnMessage(g.rawScore)
  soundtrack.cue('rest')
 }
}
$('#lift').onclick=()=>{
 soundtrack.unlock()
 if(phase==='cry')enter('reach')
 else if(phase==='hands')enter('lift')
}
function press(key){
 if(owner!==null||!['title','play'].includes(phase))return
 soundtrack.unlock()
 if(phase==='title'){last=performance.now();enter('play')}
 owner=key;boost.classList.add('down');soundtrack.cue('boost')
}
// Suppress WebKit's native long-press UI only on the hold button.
// Pointer events remain the sole source of touch presses and releases.
boost.addEventListener('touchstart',event=>{
 if(event.cancelable)event.preventDefault()
 if(document.activeElement===boost || document.activeElement===$('#lift'))document.activeElement.blur()
 const selection=window.getSelection()
 if(selection?.anchorNode && root.contains(selection.anchorNode))selection.removeAllRanges()
},{...options,passive:false})
boost.onpointerdown=e=>{
 e.preventDefault()
 if(owner!==null||e.button!==0)return
 boost.setPointerCapture(e.pointerId);press(e.pointerId)
 touchOwner=owner===e.pointerId && e.pointerType==='touch'
}
for(const evt of ['pointerup','pointercancel','lostpointercapture']){
 boost.addEventListener(evt,e=>{if(owner===e.pointerId)release()})
}
// Some browser interruptions can end a touch without a matching pointercancel.
boost.addEventListener('touchcancel',e=>{
 if(touchOwner && !e.targetTouches.length)release()
},options)
window.addEventListener('keydown',e=>{
 if(e.code==='Space'&&!boost.disabled){e.preventDefault();if(!e.repeat)press('key')}
},options)
window.addEventListener('keyup',e=>{if(e.code==='Space'&&owner==='key')release()},options)
window.addEventListener('blur',release,options)
window.addEventListener('pagehide',release,options)
boost.oncontextmenu=e=>e.preventDefault()
const ease=v=>v*v*(3-2*v)
// The reference holds each cel for 18, 12, 12, 25 and 24 ticks at 30 fps.
// The render clock spans all pickup phases and pauses while hidden.
let cryStart=0
function cryFrame(seconds){
 const tick=Math.floor(seconds*30+1e-8)%91
 if(tick>=18&&tick<30)return 1
 if(tick>=42&&tick<67)return 2
 return 0
}
function drawPickup(){
 const reach=phase==='cry'?0:phase==='reach'?ease(elapsed/C.reach):1
 const t=phase==='lift'?Math.min(1,elapsed/C.lift):phase==='swirl'?1:0
 const grip=ease(Math.min(1,t/.34))
 const lift=ease(Math.max(0,(t-.24)/.76))
 const dy=-Math.round(32*lift)
 if(images.cryTears){
  const cel=cryFrame(clock-cryStart)
  cg.drawImage(images.cryTears,724*cel,0,724,724,162,-4+dy,434,434)
 }else cg.drawImage(images.cryIntro,0,dy)
 if(!reach)return
 for(const side of [-1,1]){
  cg.save()
  // Rotate around each thumb as the hands come under the arms.
  cg.translate(380+side*(102-49*grip+155*(1-reach)),273-9*grip+dy+205*(1-reach))
  cg.rotate(side*grip*.39)
  const hand=side<0?images.left:images.right
  const x=side<0?-269:-459
  // Extend only the cuff below the wrist so its cut edge stays off camera.
  cg.drawImage(hand,0,466,916,86,x,92,728,104)
  cg.drawImage(hand,0,0,916,466,x,-277,728,370)
  cg.restore()
 }
}
function colorScene(){
 cg.drawImage(images.room,0,0)
 if(phase==='lower'||phase==='rest')drawReturn()
 else drawPickup()
 if(phase==='swirl'){
  const u=elapsed/C.swirl
  cg.fillStyle='black'
  for(let y=0;y<428;y+=9)for(let x=0;x<760;x+=9){
   const a=(x-380)/380,b=(y-214)/214,r=Math.hypot(a,b)
   const spiral=(Math.atan2(b,a)/Math.PI*1.5+r*1.7+5)%1
   if(.5*r/1.42+.5*spiral<u*1.08)cg.fillRect(x,y,9,9)
  }
 }
}
function drawReturn(){
 const p=phase==='lower'?Math.max(0,1-elapsed/C.lift):0
 const reach=phase==='lower'?Math.min(1,p*3):0
 const face=g.score>=C.happyAt?'happy':g.score>=C.smileAt?'soft':'normal'
 // Keep one expression cel throughout the descent. Only the hands overlap it.
 cg.drawImage(images[face],0,-p*42)
 for(const side of [-1,1]){
  const hand=side===-1?images.left:images.right
  const x=16+side*((1-reach)*140-p*45),y=-4+(1-reach)*220-p*42
  // Keep the original hand position and extend the cuffs below the camera.
  cg.drawImage(hand,0,466,916,86,x,y+371,728,104)
  cg.drawImage(hand,0,0,916,466,x,y,728,372)
 }
}
const [ink,olive,lime,lit]=['#071e0f','#365429','#90a945','#e7f592']
function rect(x,y,w,h,k){
 lcd.fillStyle=k;lcd.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))
}
function text(str,x,y,size,align='center'){
 lcd.font=size+'px Dot';lcd.textAlign=align;lcd.textBaseline='middle'
 lcd.strokeStyle=ink;lcd.lineWidth=4;lcd.strokeText(str,x,y)
 lcd.fillStyle=lit;lcd.fillText(str,x,y);lcd.fillText(str,x+1,y);lcd.fillText(str,x,y+1)
}
function sprite(img,i,count,x,y,w,h){
 const sw=img.width/count
 lcd.drawImage(img,sw*i,0,sw,img.height,Math.round(x-w/2),Math.round(y-h/2),w,h)
}
function mascot(i,x,y,w=34){sprite(images.mascot,i,5,x,y,w,Math.round(w*5/6))}
function emit(kind,delta,y){
 if(kind==='goal'){enter('result');return}
 if(kind==='speed'){soundtrack.cue('speed');return}
 const hit=kind==='hit'
 reaction=hit?4:3;faceUntil=g.time+(hit?C.shock:C.joy)
 soundtrack.cue(kind)
 effects.push({at:g.time,delta,y,hit,base:g.y})
}
function gauge(score){
 text('MOOD',26,204,15,'left')
 rect(72,195,119,17,lit);rect(74,197,115,13,ink)
 for(let i=0;i<10;i++){
  rect(77+11*i,199,9,9,olive)
  rect(77+11*i,199,9*Math.max(0,Math.min(1,score/10-i)),9,lit)
 }
 text(String(score),220,204,23)
}
function flag(x,y){
 rect(x,y-43,3,44,lit)
 for(let i=0;i<6;i++)for(let j=0;j<4;j++)rect(x+3+4*i,y-43+j*4+(i%4<2?0:2),4,4,(i+j)%2?lit:olive)
}
function lcdScene(){
 lcd.imageSmoothingEnabled=false
 if(phase==='title'){
  lcd.drawImage(images.logo,0,0,396,238)
  mascot(3+Math.floor(clock*4)%2,195,187,66)
  return
 }
 lcd.drawImage(images.panel,0,0,396,238)
 const done=g.done
 const zero=done&&g.rawScore===0
 const displayScore=zero?0:g.score
 const face=done?(g.score>=C.happyAt?3:g.score>=C.smileAt?2:1):g.time<faceUntil?reaction:g.time<.8?0:g.score>=C.smileAt?2:1
 lcd.save();lcd.beginPath();lcd.rect(263,25,122,194);lcd.clip()
 const shift=done?Math.sin(clock*6)*3:(g.y-108)*.21
 const cuts=[3,126,249,373,496,617]
 lcd.drawImage(images.faces,cuts[face],0,cuts[face+1]-cuts[face],207,263,17+Math.round(shift),122,216)
 lcd.restore()
 lcd.save();lcd.beginPath();lcd.rect(12,25,248,194);lcd.clip()
 const px=260-viewDistance
 for(let i=0;i<49;i++){
  const x=(i*127+1000-clock*4%250)%250+12,y=30+i*67%153
  const u=g.x+x-px
  if(!done&&Math.abs(y-g.center(u))<halfWidthAt(u)+10)continue
  rect(x,y,2,2,lime)
  if(i%5===0){rect(x-2,y,6,1,lit);rect(x,y-2,1,6,lit)}
 }
 for(let x=12;x<260;x+=2){
  const u=g.x+x-px
  if(!done&&u>end)continue
  const mid=done?155+8*Math.sin(x/30):g.center(u)
  for(const d of done?[0]:[-1,1]){
   const y=Math.round((mid+d*halfWidthAt(u))/2)*2
   // Join the two rail widths at the speed gate.
   if(!done&&u>=sprintStart&&u-2<sprintStart){
    const outer=Math.round((mid+d*C.halfWidth)/2)*2
    const top=Math.min(outer,y),height=Math.abs(outer-y)
    rect(x,top,3,height,olive);rect(x,top,2,height,lit)
   }
   rect(x,y-3,2,7,olive);rect(x,y-2,2,5,lime);rect(x,y-2,2,2,lit)
  }
 }
 if(done){
  flag(214,161);mascot(zero?0:3+Math.floor(clock*5)%2,181,137+Math.sin(clock*6)*3,43)
  text(zero?'OH NO...':g.score===100?'PERFECT!!':'CLEAR!',136,66,34)
  text('MOOD '+displayScore,136,100,22)
 }else{
  if(g.time>=split){
   for(let i=0;i<10;i++)rect(260-(g.time*255+i*73)%280,37+i*15,12+i*2,1,lime)
   if(g.time<split+1.12)text('SPEED UP!!',142,47,26)
  }
  if(end-g.x<260-px)flag(px+end-g.x,144)
  if(g.time<split)for(const h of g.hearts){
   const age=g.time-h.at
   if(h.taken&&age>.28)continue
   const frame=h.taken?(age<.11?2:3):Math.floor(clock*4)%2
   const size=h.taken?32:23
   sprite(images.hearts,frame,4,px+h.x-g.x,h.y,size,Math.round(size*.85))
  }
  mascot(g.time<faceUntil&&reaction===4?2:Math.floor(clock*6)%2,px,g.y)
  effects=effects.filter(e=>g.time-e.at<.58)
  for(const e of effects){
   const a=g.time-e.at
   if(e.hit&&a<.22)for(let i=0;i<7;i++)rect(px+Math.cos(i*2)*a*89,e.y+Math.sin(i*2)*a*80,3,3,lit)
   if(e.delta)text((e.delta>0?'+':'')+e.delta,px+13,Math.max(36,e.base-21-a*47),20)
  }
 }
 gauge(displayScore);lcd.restore()
}
const still=document.createElement('canvas')
still.width=396;still.height=238
function update(dt){
 elapsed+=dt;clock+=dt
 if(phase==='reach'&&elapsed>=C.reach)enter('hands')
 if(phase==='lift'&&elapsed>=C.lift+C.hold)enter('swirl')
 if(phase==='swirl'&&elapsed>=C.swirl)enter('title')
 if(phase==='play'){
  // Match the course verifier independently of display refresh rate.
  physicsTime+=dt
  while(physicsTime>=1/120&&!g.done){
   step(g,owner!==null,1/120,emit)
   physicsTime-=1/120
  }
 }
 if(phase==='result'&&elapsed>=C.result){
  still.getContext('2d').drawImage(lcd.canvas,0,0);enter('off')
 }
 if(phase==='off'&&elapsed>=C.crt+C.black)enter('lower')
 if(phase==='lower'&&elapsed>=C.lift)enter('rest')
 if(phase==='off'){
  const p=elapsed/C.crt
  rect(0,0,396,238,'black')
  if(p<.62){
   const h=238*(1-p/.62)**2
   lcd.drawImage(still,0,119-h/2,396,h)
  }else if(p<1){
   const w=396*(1-p)/.38;rect(198-w/2,118,w,2,lit)
  }
 }else if(!lcd.canvas.hidden)lcdScene()
 else colorScene()
}
let last,physicsTime=0
function frame(now){
 if(!document.hidden)update(Math.max(0,Math.min(.1,(now-(last??now))/1000)))
 if(phase==='rest'){
  listeners.abort()
  images.button.remove() // The shared image must not retain the detached game UI.
  complete(g.score,msg.textContent)
  return
 }
 last=now;requestAnimationFrame(frame)
}
document.addEventListener('visibilitychange',()=>{release();last=undefined},options)
enter('cry')
colorScene()
requestAnimationFrame(frame)
}
