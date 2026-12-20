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
