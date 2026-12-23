;(() => {
  // Preserve incoming links to sections now on the background page.
  const legacy = ['#experience', '#education', '#skills', '#virtuosohub']
  function followLink() {
    const hash = location.hash.toLowerCase()
    if (legacy.includes(hash)) location.replace('background.html' + hash)
  }
  followLink()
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
  // 33 original renders alternating with 32 in-between poses.
  const exploded = 64
  const cache = new Map([[exploded, picture.cloneNode()]])
  let desired = exploded
  let shown = exploded
  let position = exploded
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

  // Slow connections can display a frame on the way to the target. Never
  // let a late response pull the animation back in the other direction.
  function show(i) {
    const frame = cache.get(i)
    if (!frame?.naturalWidth || i === shown || (i - shown) * (desired - i) < 0) return
    shown = i
    picture.src = frame.src
    const closed = 1 - i / exploded
    picture.style.setProperty('--closed', closed)
    shade.style.left = 10 + 7 * closed + '%'
    shade.style.opacity = 1 - 0.3 * closed
  }

  function request(i) {
    if (i < 0 || i > exploded || cache.has(i)) return
    const img = new Image()
    cache.set(i, img)
    img.decoding = 'async'
    img.onload = () => show(i)
    img.onerror = () => cache.delete(i)
    // Halfway renders use the preceding frame number with a b suffix.
    const number = String(1 + Math.floor(i / 2)).padStart(2, '0')
    img.src = 'assets/optics/' + number + (i % 2 ? 'b' : '') + '.webp'
  }

  function moveLens(now) {
    const progress = still.matches ? 0 : clamp((scrollY - start) / distance)
    const target = exploded * (1 - progress)
    // Ease discrete wheel steps. Native scrolling and anchor jumps stay immediate.
    const dt = Math.min(32, now - lastTick)
    lastTick = now
    const delta = target - position
    if (still.matches || scrollY > start + distance + innerHeight * 0.1 || Math.abs(delta) < 0.4) {
      position = target
    } else {
      position += Math.sign(delta) * Math.min(Math.abs(delta) * (1 - Math.exp(-dt / 42)), dt * 0.2)
      schedule()
    }
    const next = Math.round(position)
    const direction = Math.sign(next - desired)
    desired = next
    request(desired)
    show(desired)
    if (direction && !still.matches && !navigator.connection?.saveData) {
      for (let n = 1; n <= 6; n++) request(desired + n * direction)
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
    buggy.style.left = point.x / 12 + '%'
    buggy.style.top = point.y / 1.5 + '%'
    buggy.style.setProperty('--heading', Math.atan2(dy, dx) + 'rad')
  }

  function update(now) {
    scheduled = false
    const bounds = track.getBoundingClientRect()
    const pageEnd = document.documentElement.scrollHeight - innerHeight
    drive(bounds, pageEnd)
    moveLens(now)
  }
  function schedule() {
    if (!scheduled) {
      scheduled = true
      requestAnimationFrame(update)
    }
  }
  addEventListener('scroll', schedule, { passive: true })
  addEventListener('resize', measure)
  addEventListener('pageshow', measure)
  still.addEventListener('change', measure)
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(stage)

  // Each preview plays once. The whole card remains a normal project link.
  function preview(card) {
    const image = card.querySelector('[data-motion]')
    if (image.dataset.playing || still.matches || navigator.connection?.saveData) return
    const poster = image.src
    image.dataset.playing = 'true'
    let timer
    let raf
    function finish() {
      clearTimeout(timer)
      cancelAnimationFrame(raf)
      still.removeEventListener('change', finish)
      image.onload = image.onerror = null
      image.src = poster
      delete image.dataset.playing
    }
    still.addEventListener('change', finish)
    if (image.dataset.motion === 'lens') {
      // Reuse the hero frames instead of downloading another movie.
      const start = performance.now()
      for (let n = 0; n <= exploded; n += 2) request(n)
      function animate(now) {
        const elapsed = now - start
        if (elapsed >= 2100) return finish()
        const n = 2 * Math.min(exploded / 2, Math.round(Math.min(elapsed, 2100 - elapsed) / 28))
        const frame = cache.get(n)
        if (frame?.naturalWidth && image.src !== frame.src) image.src = frame.src
        raf = requestAnimationFrame(animate)
      }
      raf = requestAnimationFrame(animate)
    } else {
      image.onload = () => {
        timer = setTimeout(finish, 3000)
      }
      image.onerror = finish
      image.src = image.dataset.motion
    }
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
  // On touch screens the animation runs as each model comes into view.
  if (matchMedia('(hover: none)').matches && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.intersectionRatio < 0.55) continue
          observer.unobserve(entry.target)
          preview(entry.target.closest('.project'))
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.55 },
    )
    cards.forEach((card) => observer.observe(card.querySelector('.studio')))
  }

  document.documentElement.classList.add('motion')
  document.fonts.ready.then(measure)
  measure()
})()
