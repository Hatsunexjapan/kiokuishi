// 確認室14の台本を読み、出生届の上に試遊用の導入だけを表示する。
const opening02 = (() => {
  const root = 'assets/baby-talk/opening/'
  const names = {child:'大切なわが子', self:'小さな頃の自分', other:'まだ見ぬ誰か'}
  const roles = {'あなた':'player', '赤ちゃん':'baby', '老婆':'vendor'}
  const folders = {'child-board.png':'boards/', 'dream-board.png':'boards/',
                   'child-revisions.png':'provisional/'}
  const source = file => root + (folders[file] || '') + file
  const dialog = document.createElement('dialog')
  dialog.id = 'opening02'
  dialog.setAttribute('aria-label','オープニング')
  dialog.innerHTML = `
    <div class="op-progress"><span></span><span></span></div>
    <div class="op-stage">
      <div class="op-panel">
        <div class="op-art"></div>
        <div class="op-dialogue" aria-live="polite">
          <div class="op-label"></div>
          <div class="op-text"></div>
        </div>
      </div>
    </div>
    <div class="op-controls">
      <button type="button">戻る</button><button type="button" class="primary">次へ</button>
    </div>`
  const find = selector => dialog.querySelector(selector)
  const panel = find('.op-panel'), art = find('.op-art')
  const label = find('.op-label'), text = find('.op-text')
  const back = find('button'), next = find('.primary')
  let routes, cuts, birth, index, lastAction, loading = false

  function stopVideo(){
    const video = art.querySelector('video')
    if(video){
      video.pause()
      video.remove()
    }
  }

  const still = cut => cut?.asset === 'handoff.mp4' ? 'handoff-first.png' : cut?.asset
  const images = new Map()
  let pending

  // Keep the displayed frame and the next distinct CG only. A failed preload
  // must be retryable, including when the player goes back.
  function prepare(file){
    if(!file) return null
    if(!images.has(file)){
      const image = new Image()
      image.alt = '場面CG'
      image.src = source(file)
      const ready = image.decode().then(()=>image).catch(error=>{
        if(images.get(file) === ready) images.delete(file)
        throw error
      })
      images.set(file,ready)
    }
    return images.get(file)
  }

  function preload(){
    const current = still(cuts[index])
    const nextFile = still(cuts.slice(index+1).find(c=>c.asset && still(c)!==current))
    for(const file of images.keys()){
      if(file!==current && file!==nextFile) images.delete(file)
    }
    if(nextFile) prepare(nextFile).catch(()=>{})
  }

  function showArt({asset,quadrant},image){
    const key = [asset,quadrant].join('/')
    if(art.dataset.key === key) return
    stopVideo()
    art.dataset.key = key
    art.hidden = !asset
    if(!asset) return art.replaceChildren()

    image.className = quadrant || ''
    if(asset === 'baby-cry.webp') image.classList.add('cry-grade')
    if(art.firstElementChild !== image) art.replaceChildren(image)
    if(asset !== 'handoff.mp4') return

    const video = document.createElement('video')
    video.muted = video.playsInline = true
    video.poster = image.src
    video.src = source(asset)
    video.onerror = () => { video.hidden = true }
    art.append(video)
    // Leave the last video frame visible until the matching still is ready.
    video.onended = async () => {
      const final = await prepare('handoff-final.png').catch(()=>null)
      if(final && video.isConnected){
        image.replaceWith(final)
        video.hidden = true
      }
    }
    video.play().catch(() => { video.hidden = true })
  }

  function render(image){
    if(index === cuts.length){
      stopVideo()
      find('.op-progress span:last-child').textContent = ''
      label.hidden = true
      panel.classList.remove('offer')
      text.textContent = 'オープニング終了。今回の試遊はここまでです。'
      back.textContent = '別のルート'
      next.textContent = 'タイトルへ戻る'
      return
    }
    const cut = cuts[index]
    find('.op-progress span:last-child').textContent = (index+1)+' / '+cuts.length
    panel.classList.toggle('offer',cut.offerFixedFrame)
    panel.classList.toggle('no-art',!cut.asset)
    showArt(cut,image)
    preload()
    label.hidden = !cut.speaker
    label.textContent = cut.speaker || ''
    label.dataset.role = roles[cut.speaker] || ''
    text.replaceChildren()
    if(cut.phraseGroups){
      cut.phraseGroups.forEach((group,i) => {
        if(i) text.append(document.createElement('br'),document.createElement('br'))
        for(const phrase of group){
          const span = document.createElement('span')
          span.textContent = phrase
          text.append(span)
        }
      })
    } else {
      text.textContent = cut.displayText.replace('{birthDateJapanese}',birth)
    }
    find('.op-dialogue').scrollTop = 0
    find('.op-stage').scrollTop = 0
    next.textContent = cut.button
  }

  function close(){
    pending = null
    images.clear()
    stopVideo()
    art.replaceChildren()
    delete art.dataset.key
    dialog.close()
    dialog.remove()
  }
  async function move(delta){
    const now = performance.now()
    if(now-lastAction < 180) return
    lastAction = now
    if(index === cuts.length){
      close()
      go(delta < 0 ? 'who' : 'title')
      return
    }
    if(pending && delta>0) return
    const target = index + delta
    if(target < 0) return close()
    const request = pending = {}
    try {
      // Commit the image, text and cursor together. Late decodes after
      // closing or reversing direction must not change the new screen.
      const image = await prepare(still(cuts[target]))
      if(pending !== request) return
      index = target
      render(image)
    } catch(error){
      if(pending === request) find('.op-progress span:last-child').textContent =
        '画像を読み込めません。もう一度お試しください。'
    } finally {
      if(pending === request) pending = null
    }
  }
  back.onclick = () => move(-1)
  next.onclick = () => move(1)
  dialog.oncancel = event => { event.preventDefault(); close() }

  return async function start(profile){
    if(loading || dialog.open) return
    const form = document.getElementById('baby')
    loading = true
    try {
      if(!routes){
        const response = await fetch(source('routes.json'))
        if(!response.ok) throw Error(response.status)
        routes = (await response.json()).routes
      }
      cuts = routes[profile.mode]
      const first = await prepare(still(cuts[0]))
      if(!form.isConnected) return
      const [y,m,d] = profile.baby.split('-').map(Number)
      birth = y+'年'+m+'月'+d+'日'
      index = 0
      back.textContent = '戻る'
      find('.op-progress span').textContent = names[profile.mode]
      lastAction = performance.now()
      document.body.append(dialog)
      dialog.showModal()
      render(first)
    } catch(error){
      if(dialog.open) close()
      if(form.isConnected) document.getElementById('err').textContent =
        'オープニングを読み込めませんでした。接続を確認して、もう一度届け出てください。'
      console.error(error)
    } finally {
      loading = false
    }
  }
})()
