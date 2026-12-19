'use strict'
const $=s=>document.querySelector(s)
const cg=$('#cg').getContext('2d'),lcd=$('#lcd').getContext('2d')
const boost=$('#boost'),msg=$('#message'),images={}
let phase='loading',elapsed=0,clock=0,round=0,g,owner=null
let effects=[],faceUntil=0,reaction=0
const baby={name:'もも',seed:57}
$('#name').textContent=baby.name
const questions=['何か伝えたいことはある？','どんな色が好き？','誰と遊ぶのが好き？','お腹に来る前は何をしてたの？','どんなふうに過ごしたい？','これから何を楽しみにしてる？','前はどんな時が幸せだった？','絵本を見て何か思い出した？']
for(const [i,q] of questions.entries()){
 const b=document.createElement('button')
 if(i!==1&&i!==2)b.className='done'
 b.textContent=(b.className?'✓ ':'')+q
 $('.questions').append(b)
}
function fit(){
 const h=Math.floor(window.visualViewport?.height||innerHeight),m=$('main')
 document.documentElement.style.setProperty('--vhpx',h+'px')
 m.style.transform=m.scrollHeight>h?'scale('+h/m.scrollHeight+')':''
}
window.addEventListener('resize',fit)
window.visualViewport?.addEventListener('resize',fit)
fit()
function release(){
 owner=null;boost.classList.remove('down')
}
function enter(next){
 phase=next;elapsed=0
 const green=['title','play','result','off'].includes(phase),rest=phase==='rest'
 $('#prompt').hidden=!['cry','hands'].includes(phase)
 $('#prompt span').hidden=phase!=='cry'
 $('#lift').textContent=phase==='cry'?'抱き上げる':'高い高いをする'
 $('#retry').hidden=!rest
 $('.questions').hidden=green
 boost.hidden=!green
 boost.disabled=!['title','play'].includes(phase)
 $('#lcd').hidden=!green
 lcd.canvas.style.background=phase==='off'?'black':'#071e0f'
 $('.dialog').classList.toggle('lcd',green)
 for(const section of document.querySelectorAll('.tabs,.questions,.playfoot')){
  section.inert=!rest
  for(const b of section.children)b.disabled=!rest
 }
 if(phase==='cry'){
  cryStart=clock
  soundtrack.reset()
  $('#mood').style.width='0%'
  msg.textContent='赤ちゃんが泣き出した。'
 }else if(phase==='reach')msg.textContent='両手をそっと差し出した。'
 else if(phase==='lift')msg.textContent='高い、高い。'
 else if(phase==='swirl')soundtrack.cue('swirl')
 else if(phase==='title'){
  physicsTime=0;g=newRun(baby.seed,round++);effects=[];faceUntil=0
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
  $('#mood').style.width=g.score+'%'
  msg.textContent=g.rawScore===0?'赤ちゃんは、何とも言えない顔をしている。':
   'ごきげん '+g.score+'　'+(g.score>=C.happyAt?'うれしそうに笑っている。':'泣きやんだ。')
  soundtrack.cue('rest')
 }
}
$('#lift').onclick=()=>{
 soundtrack.unlock()
 if(phase==='cry')enter('reach')
 else if(phase==='hands')enter('lift')
}
$('#retry').onclick=()=>enter('cry')
function press(key){
 if(owner!==null||!['title','play'].includes(phase))return
 soundtrack.unlock()
 if(phase==='title'){last=performance.now();enter('play')}
 owner=key;boost.classList.add('down');soundtrack.cue('boost')
}
boost.onpointerdown=e=>{
 e.preventDefault()
 if(owner!==null||e.button!==0)return
 boost.setPointerCapture(e.pointerId);press(e.pointerId)
}
for(const evt of ['pointerup','pointercancel','lostpointercapture']){
 boost.addEventListener(evt,e=>{if(owner===e.pointerId)release()})
}
window.onkeydown=e=>{
 if(e.code==='Space'&&!boost.disabled){e.preventDefault();if(!e.repeat)press('key')}
}
window.onkeyup=e=>{if(e.code==='Space'&&owner==='key')release()}
window.onblur=release
boost.oncontextmenu=e=>e.preventDefault()
const ease=v=>v*v*(3-2*v)
// cry19 already has closed eyes. Keep the same cel, including its silhouette.
// Sample each opaque detail from the original every time, never the last frame.
function cryingMotion(image){
 const cel=document.createElement('canvas')
 cel.width=image.width;cel.height=image.height
 const ctx=cel.getContext('2d',{willReadFrequently:true})
 ctx.drawImage(image,0,0)
 function detail(cx,cy,rx,ry,move){
  const w=2*rx+1,h=2*ry+1,x0=cx-rx,y0=cy-ry
  const src=ctx.getImageData(x0,y0,w,h).data,out=ctx.createImageData(w,h)
  out.data.set(src)
  const samples=[]
  // Same smooth falloff as breath16 in the main CG. No movement at the edge.
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
   const u=(x-rx)/rx,v=(y-ry)/ry,r=1-u*u-v*v
   if(r<=0)continue
   const [dx,dy]=move(u,v)
   samples.push({x,y,index:4*(y*w+x),dx:dx*r*r,dy:dy*r*r})
  }
  let previous=0
  return amount=>{
   if(previous===amount)return
   previous=amount
   for(const {x,y,index,dx,dy} of samples){
    const sx=x+amount*dx,sy=y+amount*dy
    const ix=Math.floor(sx),iy=Math.floor(sy),fx=sx-ix,fy=sy-iy
    const a=4*(iy*w+ix),b=a+4*w
    for(let c=0;c<3;c++){
     const top=src[a+c]*(1-fx)+src[a+c+4]*fx
     const bottom=src[b+c]*(1-fx)+src[b+c+4]*fx
     out.data[index+c]=top*(1-fy)+bottom*fy
    }
   }
   ctx.putImageData(out,x0,y0)
  }
 }
 const chest=detail(381,276,65,63,u=>[-4.1*u,3.6])
 const lips=detail(385,171,32,23,(u,v)=>[2*u,3.2*(1+v)])
 const squeeze=(u,v)=>[0,1.2+3.6*v]
 const left=detail(351,111,25,16,squeeze),right=detail(408,105,25,16,squeeze)
 const wave=t=>(1-Math.cos(t*2*Math.PI))/2
 return t=>{
  chest(wave(t/3.7))
  lips(wave(t/.86+.06*Math.sin(5*t))*(.72+.28*wave(t/2.3))+.12*wave(t/.19))
  // Brief squeeze, slower release. Keep time continuous across pickup phases.
  const cycle=t%9.8
  const dt=cycle-(cycle<3 ? .92 : cycle<6 ? 4.3 : 7.15)
  const blink=dt<0||dt>.32?0:dt<.11?ease(dt/.11):ease((.32-dt)/.21)
  left(blink);right(blink)
  return cel
 }
}
let cryingCel,cryStart
// Intro only. The extra rows below the 760×428 camera retain the original
// toes when the crying cel is lifted. The room and camera never move.
function drawPickup(){
 const reach=phase==='cry'?0:phase==='reach'?ease(elapsed/C.reach):1
 const t=phase==='lift'?Math.min(1,elapsed/C.lift):phase==='swirl'?1:0
 const grip=ease(Math.min(1,t/.34))
 const lift=ease(Math.max(0,(t-.24)/.76))
 const dy=-Math.round(32*lift)
 cg.drawImage(cryingCel(clock-cryStart),0,dy)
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
 last=now;requestAnimationFrame(frame)
}
document.onvisibilitychange=()=>{release();last=undefined}
async function load(){
 const assets='room cry19 happy soft normal puzzled left right lifted logo panel faces hearts mascot button'.split(' ')
 await Promise.all(assets.map(async (name,i)=>{
  const img=new Image()
  img.src='assets/'+name+(i<9?'.webp':'.png')
  await img.decode();images[name]=img
 }))
 images.cryIntro=new Image()
 images.cryIntro.src='assets/cry-intro.png'
 await images.cryIntro.decode()
 cryingCel=cryingMotion(images.cryIntro)
 await document.fonts.load('16px Dot')
 enter('cry');requestAnimationFrame(frame)
}
load().catch(err=>{msg.textContent='素材を読み込めませんでした。再読み込みしてください。';console.error(err)})
