// The same section links work as a sidebar or a compact mobile menu.
;(() => {
  const nav = document.querySelector('.case-nav')
  if (!nav) return
  const button = nav.querySelector('button')
  const current = nav.querySelector('.current-section')
  const links = [...nav.querySelectorAll('a')]
  const sections = links.map((link) => document.getElementById(link.hash.slice(1)))
  const narrow = matchMedia('(max-width: 850px)')
  let active
  let alignedSection
  let pending = false

  function markSection() {
    pending = false
    const line = Math.max(90, innerHeight * 0.22)
    let index = 0
    sections.forEach((section, i) => {
      if (section.getBoundingClientRect().top <= line) index = i
    })
    // Several links can scroll to the same end position. Honour the chosen
    // section if scrolling has run out of room to align it with the top.
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 2) {
      const target = sections.findIndex((section) => section.matches(':target'))
      index =
        target >= 0 && sections[target].getBoundingClientRect().top >= 0 ? target : sections.length - 1
    }
    const top = sections[index].getBoundingClientRect().top
    alignedSection = top >= -1 && top <= 80 && links[index].hash === location.hash ? sections[index] : null
    if (active === links[index]) return
    active?.removeAttribute('aria-current')
    active = links[index]
    active.setAttribute('aria-current', 'location')
    current.textContent = active.textContent
  }

  function schedule() {
    if (pending) return
    pending = true
    requestAnimationFrame(markSection)
  }

  function close() {
    button.setAttribute('aria-expanded', 'false')
  }

  function setLayout() {
    close()
    button.hidden = !narrow.matches
    nav.classList.toggle('enhanced', narrow.matches)
    // Changing between the sidebar and menu reflows the article. Preserve
    // an aligned jump link without moving someone reading mid-section.
    alignedSection?.scrollIntoView({ behavior: 'instant' })
    schedule()
  }

  button.addEventListener('click', () => {
    if (button.getAttribute('aria-expanded') === 'true') return close()
    button.setAttribute('aria-expanded', 'true')
    // When opened at the bottom of the cover, bring the menu into view.
    if (nav.querySelector('#sections').getBoundingClientRect().bottom > innerHeight) {
      nav.scrollIntoView({ block: 'start' })
    }
  })
  nav.addEventListener('click', (event) => {
    if (event.target.closest('a')) close()
  })
  nav.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && button.getAttribute('aria-expanded') === 'true') {
      close()
      button.focus()
    }
  })
  for (const name of ['click', 'focusin']) {
    document.addEventListener(name, (event) => {
      if (!nav.contains(event.target)) close()
    })
  }
  narrow.addEventListener('change', setLayout)
  addEventListener('scroll', schedule, { passive: true })
  addEventListener('hashchange', schedule)
  addEventListener('resize', schedule)
  addEventListener('pageshow', schedule)
  if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(document.querySelector('.case-body'))
  setLayout()
})()
