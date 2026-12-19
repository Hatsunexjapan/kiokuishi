'use strict'

// Audio follows the game's existing clock. No counters or gameplay timers here.
const soundtrack=(()=>{
 const files={
  bgm:'bgm/strange_cradle',swirl:'sfx/01_swirl',title:'sfx/02_title',
  boost:'sfx/03_boost',heart:'sfx/04_heart',hit:'sfx/05_collision',
  speed:'sfx/06_speed_up',clear:'sfx/07_clear',perfect:'sfx/08_perfect',
  off:'sfx/09_crt_off',rest:'sfx/10_return',zero:'sfx/11_zero_oh_no'
 }
 const levels={bgm:.83,boost:.75,heart:.95,speed:.90}
 const buffers=new Map(),voices=new Map(),requests=new Map()
 let ctx,master,volume=1,muted=false,hidden=document.hidden,playTime=null,musicStarted=false
 const warn=err=>console.warn('BABY BOOST audio:',err)
 // Fetch independently so a missing or slow file never holds up the scene.
 for(const [name,path] of Object.entries(files)){
  requests.set(name,fetch('baby-boost/audio/'+path+'.wav').then(response=>{
   if(!response.ok)throw Error(path+' HTTP '+response.status)
   return response.arrayBuffer()
  }).catch(warn))
 }
 function stop(name){
  const node=voices.get(name)
  if(!node)return
  voices.delete(name)
  try{node.stop()}catch(err){warn(err)}
 }
 function silence(){
  musicStarted=false
  for(const name of voices.keys())stop(name)
 }
 function start(name,offset=0){
  const buffer=buffers.get(name)
  if(hidden||!buffer||ctx?.state!=='running'||offset>=buffer.duration)return
  try{
   const source=ctx.createBufferSource(),gain=ctx.createGain()
   source.buffer=buffer
   gain.gain.value=levels[name]??1
   source.connect(gain).connect(master)
   source.onended=()=>{
    if(voices.get(name)===source)voices.delete(name)
    source.disconnect();gain.disconnect()
   }
   stop(name)
   source.start(0,offset)
   voices.set(name,source)
   if(name==='bgm')musicStarted=true
  }catch(err){warn(err)}
 }
 function sync(){
  // A late BOOST must not restart the tail after natural buffer completion.
  if(playTime&&!musicStarted)start('bgm',playTime())
 }
 function resume(){
  if(!ctx||hidden)return
  if(ctx.state==='running'){sync();return}
  try{ctx.resume().then(sync).catch(warn)}catch(err){warn(err)}
 }
 function applyLevel(){
  if(master)master.gain.value=muted?0:volume
 }
 function unlock(){
  try{
   if(!ctx){
    const Context=window.AudioContext||window.webkitAudioContext
    if(!Context)return
    ctx=new Context()
    master=ctx.createGain()
    master.connect(ctx.destination)
    applyLevel()
    ctx.onstatechange=()=>{
     if(ctx.state==='running')sync()
     else silence()
    }
    for(const [name,request] of requests){
     request.then(async data=>{
      if(!data)return
      buffers.set(name,await ctx.decodeAudioData(data))
      if(name==='bgm')sync()
     }).catch(warn)
    }
    requests.clear()
   }
   resume()
  }catch(err){warn(err)}
 }
 function visibility(){
  hidden=document.hidden
  if(hidden)silence()
  else resume()
 }
 document.addEventListener('visibilitychange',visibility)
 window.addEventListener('pagehide',()=>{hidden=true;silence()})
 window.addEventListener('pageshow',visibility)
 return {
  unlock,
  cue(name){start(name)},
  play(getTime){playTime=getTime;sync()},
  finish(){playTime=null;musicStarted=false;stop('bgm')},
  reset(){playTime=null;silence()},
  setMuted(value){muted=Boolean(value);applyLevel()},
  setVolume(value){if(Number.isFinite(value))volume=Math.max(0,Math.min(1,value));applyLevel()}
 }
})()
