(() => {
  const area = 'main, #opening02, #log81, .film80'
  const native = 'input, textarea, select, option, [contenteditable]'
  for(const type of ['contextmenu','selectstart','dragstart']){
    document.addEventListener(type,event=>{
      if(event.target.closest(area) && !event.target.closest(native)) event.preventDefault()
    },true)
  }

  // Filter a second touch at the same position even if the first one
  // replaced the button. Leave keyboard activation and pointer holds alone.
  let last
  // A correction after validation is a new action even at the same coordinates.
  for(const type of ['input','change']){
    document.addEventListener(type,()=>{ last=undefined },true)
  }
  document.addEventListener('click',event=>{
    const button = event.target.closest('button,a')
    if(!button || !button.closest(area) || button.id==='boost' || !event.detail) return
    const touch = event.pointerType==='touch' || event.sourceCapabilities?.firesTouchEvents ||
      (!event.pointerType && matchMedia('(pointer:coarse)').matches)
    if(!touch) return
    const now=performance.now()
    if(last && now-last.time<180 && Math.hypot(event.clientX-last.x,event.clientY-last.y)<32){
      event.preventDefault()
      event.stopImmediatePropagation()
      return
    }
    last={time:now,x:event.clientX,y:event.clientY}
  },true)
})()

// 配置だけを調整する。ボタンの数・順序やBOOSTの操作領域には触れない。
function fitPlayControls(main, visible) {
  const frame=main.querySelector('.playframe:not(.boost-active)')
  const choices=frame?.querySelector('.choices')
  if(!choices) return
  // 再計算時に前回の最小高さを引き継がず、折り返しを含む本文の高さを測る。
  frame.style.setProperty('--talk','0px')
  const scene=frame.querySelector('.scene').getBoundingClientRect()
  const dialog=frame.querySelector('.dialog')
  const bar=parseFloat(getComputedStyle(document.body).paddingBottom)
  // main上下9、ヘッダー20、状態29、タブの下線1。会話欄は本文と上下枠を確保。
  const room=visible-bar-scene.height-59
  const minimum=Math.ceil(dialog.getBoundingClientRect().height)
  const count=choices.children.length
  const rows=n=>Math.ceil(count/n)
  const fits=(n,hit)=>room>=minimum+(rows(n)+2)*hit+(rows(n)+5)*2
  let columns=2
  if(choices.classList.contains('actions')){
    columns=4
    if(scene.width>=354 && !fits(4,44)) columns=5
    if(scene.width>=359 && !fits(5,44) && (fits(6,44) || !fits(5,36))) columns=6
  } else if(choices.classList.contains('speech-choices')){
    if(!fits(2,44)) columns=3
  } else if(!choices.classList.contains('care') && !fits(2,30)){
    columns=3
  }
  choices.style.setProperty('--columns',columns)
  choices.classList.toggle('six-wide',columns===6)

  // タブと下部メニューを含めて44pxを優先し、余剰分を会話と行間に配る。
  const buttons=rows(columns)+2, gaps=rows(columns)+5
  const spare=Math.max(0,room-minimum-buttons*44-gaps*2)
  const gap=Math.min(columns===6 ? 3 : 7,2+Math.floor(spare/(gaps*2)))
  const slack=Math.max(0,room-minimum-buttons*30-gaps*2)
  const padding=spare>0 ? Math.floor(spare/2) : Math.min(6,Math.floor(slack/8))
  const talk=minimum+Math.min(Math.max(0,64-minimum),padding)
  const hit=Math.max(30,Math.min(52,Math.floor((room-talk-gap*gaps)/buttons)))
  frame.style.setProperty('--gap',gap+'px')
  frame.style.setProperty('--talk',talk+'px')
  frame.style.setProperty('--hit',hit+'px')
}
