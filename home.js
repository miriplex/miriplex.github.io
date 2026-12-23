;(() => {
  // Preserve incoming links to sections now on the background page.
  const legacy = ['#experience', '#education', '#skills', '#virtuosohub']
  function followLink() {
    const hash = location.hash.toLowerCase()
    if (!legacy.includes(hash)) return false
    location.replace('background.html' + hash)
    return true
  }
  if (followLink()) return
  addEventListener('hashchange', followLink)

  const still = matchMedia('(prefers-reduced-motion: reduce)')
  const runway = document.querySelector('.hero-runway')
  const stage = document.querySelector('.hero-stage')
  const picture = document.querySelector('#lens')
  const shade = document.querySelector('.shadow')
  const track = document.querySelector('.track')
  const course = document.querySelector('#course')
  const buggy = track.querySelector('img')
  const length = course.getTotalLength()
  const clamp = (x) => Math.max(0, Math.min(1, x))
  const plate = picture.parentElement
  const canvas = document.createElement('canvas')
  canvas.width = 1000
  canvas.height = 800
  canvas.setAttribute('aria-hidden', 'true')
  plate.append(canvas)

  // The original WebP sequence works while the finer poses are loading
  // and in browsers without hardware or software H.264 decoding.
  let paint
  let stream
  let landingBelow = ['#projects', '#main', '#about', '#contact'].includes(location.hash)
  let unavailable = !window.VideoDecoder || navigator.connection?.saveData
  const exploded = 64
  const cache = new Map([[exploded, picture.cloneNode()]])
  let pending = 0
  let desired = exploded
  let shown = exploded
  let position = 0
  let lastTick = 0
  let scheduled = false
  let start = 0
  let distance = 1

  // Short windows scroll the whole lens into view before the pin begins.
  function measure() {
    start = Math.max(0, stage.offsetHeight - innerHeight)
    stage.style.setProperty('--pin', -start + 'px')
    distance = Math.max(1, (runway.offsetHeight - stage.offsetHeight) * 0.94)
    schedule()
  }

  function load() {
    // Skip the download during an initial jump to a lower section.
    if (scrollY > start + distance) {
      landingBelow = false
      return
    }
    if (stream || unavailable || still.matches || landingBelow) return
    stream = new AbortController()
    const { signal } = stream
    function fallback() {
      if (signal.aborted) return
      unavailable = true
      reset()
      schedule()
    }
    import('./lens.js')
      .then(({ loadLens }) => loadLens(canvas, schedule, fallback, signal))
      .then((draw) => {
        if (signal.aborted) return
        paint = draw
        if (!paint) fallback()
        else schedule()
      })
      .catch(fallback)
  }
  function reset() {
    stream?.abort()
    stream = paint = null
    plate.classList.remove('scrubbing')
  }

  // Slow connections can display a frame on the way to the target. Never
  // let a late response pull the animation back in the other direction.
  function show(i) {
    const frame = cache.get(i)
    if (!frame?.naturalWidth || i === shown || (i - shown) * (desired - i) < 0) return
    if (i === desired && (position === 0 || position === 1)) plate.classList.remove('scrubbing')
    shown = i
    picture.src = frame.src
    const closed = 1 - i / exploded
    picture.style.setProperty('--closed', closed)
    shade.style.left = 10 + 7 * closed + '%'
    shade.style.opacity = 1 - 0.3 * closed
  }

  function request(i) {
    if (i < 0 || i > exploded || cache.has(i)) return
    // On a cold connection keep the fallback from competing with the stream.
    if (stream && pending >= 2 && i !== 0 && i !== exploded) return
    const img = new Image()
    pending++
    cache.set(i, img)
    img.decoding = 'async'
    img.onload = () => {
      pending--
      show(i)
      if (!paint && !cache.has(desired)) schedule()
    }
    img.onerror = () => {
      pending--
      cache.delete(i)
    }
    // Halfway renders use the preceding frame number with a b suffix.
    const number = String(1 + Math.floor(i / 2)).padStart(2, '0')
    img.src = 'assets/optics/' + number + (i % 2 ? 'b' : '') + '.webp'
  }

  function moveLens(now) {
    const y = scrollY - start
    const progress = still.matches || y < 1 ? 0 : y > distance - 1 ? 1 : y / distance
    const dt = Math.min(32, now - lastTick)
    lastTick = now
    const delta = progress - position
    // Track small movements closely, soften larger wheel steps.
    if (still.matches || scrollY > start + distance + innerHeight * 0.1 || Math.abs(delta) < 0.0002) {
      position = progress
    } else {
      const lag = Math.abs(delta) > 0.04 ? 36 : 16
      position += Math.sign(delta) * Math.min(Math.abs(delta) * (1 - Math.exp(-dt / lag)), dt / 285)
      schedule()
    }
    if (still.matches && stream) reset()
    else if (document.readyState === 'complete') load()
    if (paint) {
      const rendered = paint(position, position === progress)
      if (rendered !== undefined) {
        canvas.style.setProperty('--closed', rendered)
        plate.classList.add('scrubbing')
      }
      if (position > 0 && position < 1) return
    }
    const next = Math.round(exploded * (1 - position))
    const direction = Math.sign(next - desired)
    desired = next
    request(desired)
    show(desired)
    if (shown === desired) plate.classList.remove('scrubbing')
    if (direction && !still.matches && !navigator.connection?.saveData && !stream) {
      for (let n = 1; n <= 4; n++) request(desired + n * direction)
    }
  }

  function drive(bounds, pageEnd) {
    if (bounds.top > innerHeight || bounds.bottom < 0) return
    const mid = bounds.top + bounds.height / 2
    const first = Math.max(0, scrollY + mid - innerHeight * 0.93)
    const last = Math.min(pageEnd, scrollY + mid - innerHeight * 0.22)
    // The SVG path extends beyond both edges so the whole buggy enters and exits.
    const travel = still.matches ? 0.39 : clamp((scrollY - first) / Math.max(last - first, 1))
    const distance = length * travel
    const point = course.getPointAtLength(distance)
    const ahead = course.getPointAtLength(distance + 2)
    // Convert the path tangent from SVG coordinates into screen pixels.
    const dx = ((ahead.x - point.x) * bounds.width) / 1200
    const dy = ((ahead.y - point.y) * bounds.height) / 150
    const x = (point.x * bounds.width) / 1200
    const y = (point.y * bounds.height) / 150
    const heading = Math.atan2(dy, dx)
    buggy.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) rotate(${heading}rad)`
  }

  function update(now) {
    scheduled = false
    if (scrollY > start + distance || still.matches) {
      drive(track.getBoundingClientRect(), document.documentElement.scrollHeight - innerHeight)
    }
    moveLens(now)
  }
  function schedule() {
    if (!scheduled) {
      scheduled = true
      requestAnimationFrame(update)
    }
  }
  addEventListener('hashchange', () => {
    landingBelow = false
  })
  addEventListener('scroll', schedule, { passive: true })
  addEventListener('resize', measure)
  addEventListener('pageshow', measure)
  addEventListener('pagehide', reset)
  still.addEventListener('change', measure)
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(stage)

  const active = new Map()
  // Each preview plays once. The whole card remains a normal project link.
  function preview(card) {
    const image = card.querySelector('[data-motion]')
    if (image.dataset.playing || still.matches || navigator.connection?.saveData) return
    // Keep the sharp poster under the clip until the first frame is ready.
    const clip = document.createElement('video')
    clip.setAttribute('aria-hidden', 'true')
    clip.playsInline = true
    clip.muted = true
    clip.disablePictureInPicture = true
    image.dataset.playing = 'true'
    image.after(clip)

    const studio = image.parentElement
    active.set(studio, finish)
    function finish() {
      if (!clip.isConnected) return
      active.delete(studio)
      still.removeEventListener('change', finish)
      clip.onplaying = clip.onended = clip.onerror = null
      clip.pause()
      clip.remove()
      clip.removeAttribute('src')
      clip.load()
      delete image.dataset.playing
    }
    still.addEventListener('change', finish)
    clip.onplaying = () => clip.classList.add('ready')
    clip.onended = () => {
      clip.classList.remove('ready')
      setTimeout(finish, 120)
    }
    clip.onerror = finish
    clip.src = image.dataset.motion
    clip.play().catch(finish)
  }

  const cards = document.querySelectorAll('.project')
  cards.forEach((card) => {
    let timer
    card.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'touch') timer = setTimeout(() => preview(card), 100)
    })
    card.addEventListener('pointerleave', () => clearTimeout(timer))
    card.addEventListener('focus', () => {
      if (card.matches(':focus-visible')) preview(card)
    })
  })
  // Release offscreen clips. On touch, start each preview once as it enters.
  if ('IntersectionObserver' in window) {
    const touch = matchMedia('(hover: none)').matches
    const seen = new WeakSet()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const studio = entry.target
          if (!entry.isIntersecting) active.get(studio)?.()
          if (!touch || entry.intersectionRatio < 0.55 || seen.has(studio) || still.matches) continue
          seen.add(studio)
          preview(studio.closest('.project'))
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: [0, 0.55] },
    )
    cards.forEach((card) => observer.observe(card.querySelector('.studio')))
  }

  addEventListener('pagehide', () => active.forEach((finish) => finish()))

  document.documentElement.classList.add('motion')
  document.fonts.ready.then(measure)
  measure()
})()
