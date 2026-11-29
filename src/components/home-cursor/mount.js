import { action, cursorRules, decodeArtwork, editable, eligibleMouse, native, pan, pill, prose } from './artwork'

function classify(el, grip) {
  const root = el.getRootNode()
  if (root !== document && !root.host?.matches('.work-coverflow')) return null
  if (el.matches(editable)) return [el, 'text']
  if (el.closest(native) || el === document.documentElement) return null
  const button = el.closest(action)
  if (button) return [button, 'action']
  const label = el.closest(pill)
  if (label) return [label, 'label']
  if (el.matches(pan)) return [el, grip?.el === el ? grip.light : 'orbit']
  if (el.closest('.hero-3d-layout')) return [el, 'point']
  if (el.matches('canvas')) return null
  if (el.closest(prose) || [...el.childNodes].some(n => n.nodeType === Node.TEXT_NODE && n.textContent.trim())) {
    const css = getComputedStyle(el)
    if (css.userSelect !== 'none' && css.webkitUserSelect !== 'none') return [el, 'text']
  }
  return [el, 'point']
}

// Native cursor URLs on the existing hit targets. All listeners are passive: scrolling,
// capture, activation and the text insertion caret remain owned by the browser/controls.
function attach() {
  const abort = new AbortController()
  const options = { signal: abort.signal, capture: true, passive: true }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const sheets = new Map()
  let ready = false, active = false, point = null, hit = null, mark = null, role = null, grip = null
  let keyboardMode = false, keyboardPoint = null
  let animation = 0, scrollFrame = 0

  function mouse(on) {
    if (active === on) return
    active = on
    for (const root of sheets.keys()) (root.host || document.documentElement).toggleAttribute('data-home-mouse', on)
  }
  function styleRoot(root) {
    if (!root || sheets.get(root)?.isConnected) return
    const style = document.createElement('style')
    style.textContent = cursorRules(root !== document)
    ;(root.head || root).append(style)
    sheets.set(root, style)
    ;(root.host || document.documentElement).toggleAttribute('data-home-mouse', active)
  }
  const styleGallery = () => styleRoot(document.querySelector('.work-coverflow[data-mounted]')?.shadowRoot)
  function unpaint() {
    cancelAnimationFrame(animation)
    animation = 0
    if (mark) {
      mark.removeAttribute('data-home-cursor')
      mark.style.removeProperty('--home-cursor-fallback')
    }
    mark = role = null
  }
  function clear() {
    unpaint()
    cancelAnimationFrame(scrollFrame)
    scrollFrame = 0
    grip = hit = point = null
    mouse(false)
  }
  function paint(el) {
    hit = el
    if (!el?.isConnected || !ready || document.hidden) return unpaint()
    mouse(true)
    const result = classify(el, grip)
    if (!result) return unpaint()
    const [target, next] = result
    if (mark === target && role === next) return
    unpaint()
    mark = target
    role = next
    if (next !== 'action' && next !== 'label') {
      mark.dataset.homeCursor = next === 'point' ? '0' : next
      return
    }
    target.style.setProperty('--home-cursor-fallback', next === 'action' ? 'pointer' : 'default')
    target.dataset.homeCursor = reduced.matches ? '8' : '0'
    if (reduced.matches) return
    const start = performance.now()
    function tick(now) {
      if (!target.isConnected) return unpaint()
      const t = Math.min(1, Math.max(0, (now - start) / 120))
      target.dataset.homeCursor = String(Math.round(8 * (1 - (1 - t) ** 2)))
      animation = t < 1 ? requestAnimationFrame(tick) : 0
    }
    animation = requestAnimationFrame(tick)
  }
  function retarget() {
    scrollFrame = 0
    if (!ready || !point || grip) return
    let el = document.elementFromPoint(...point)
    if (el?.matches('.work-coverflow')) el = el.shadowRoot?.elementFromPoint(...point) || el
    paint(el)
  }
  function onPointer(e) {
    if (e.pointerType !== 'mouse' || document.hidden) return clear()
    // Keyboard scrolling produces boundary events under a stationary mouse. Only a real
    // change of position, mouse press or wheel should re-enable the pointer treatment.
    if (keyboardMode) {
      const moved = e.type === 'pointermove' && (!keyboardPoint || e.clientX !== keyboardPoint[0] || e.clientY !== keyboardPoint[1])
      if (!moved && e.type !== 'pointerdown') return
      keyboardMode = false
    }
    point = [e.clientX, e.clientY]
    const el = e.composedPath()[0]
    if (!el?.closest) return
    if (e.type === 'pointerdown' && e.button === 0) {
      grip = el.matches(pan) ? { el, id: e.pointerId, x: e.clientX, light: 'hold' } : null
    } else if (e.type === 'pointerup' || (e.type === 'pointermove' && !(e.buttons & 1))) {
      if (grip) hit = null
      grip = null
    }
    if (e.type === 'pointermove' && grip?.id === e.pointerId && !reduced.matches) {
      // Two thresholds keep the reflection from chattering near its directional boundary.
      const dx = e.clientX - grip.x
      const side = grip.light === 'hold-east' ? 1 : grip.light === 'hold-west' ? -1 : 0
      const light = dx > 22 ? 'hold-east' : dx < -22 ? 'hold-west' : dx * side > 12 ? grip.light : 'hold'
      if (light !== grip.light) { grip.light = light; hit = null }
    }
    if (ready && (e.type !== 'pointermove' || hit !== el)) paint(el)
  }
  for (const event of ['pointerover', 'pointermove', 'pointerdown', 'pointerup']) document.addEventListener(event, onPointer, options)
  document.addEventListener('wheel', e => {
    if (!e.ctrlKey && !document.hidden) { keyboardMode = false; point = [e.clientX, e.clientY]; if (ready) mouse(true) }
  }, options)
  // A stationary mouse has no move event when the page underneath it scrolls.
  document.addEventListener('scroll', () => {
    if (ready && point && !grip && !scrollFrame) scrollFrame = requestAnimationFrame(retarget)
  }, options)
  document.addEventListener('lostpointercapture', e => {
    if (grip?.id === e.pointerId) { grip = null; retarget() }
  }, options)
  document.addEventListener('pointerout', e => { if (!e.relatedTarget) clear() }, options)
  document.addEventListener('keydown', e => {
    if (mark !== e.target || !mark?.matches(editable) || e.key === 'Tab' || e.key === 'Escape') {
      if (!keyboardMode) keyboardPoint = point
      keyboardMode = true
      clear()
    }
  }, options)
  for (const event of ['pointercancel', 'dragstart', 'visibilitychange']) document.addEventListener(event, clear, options)
  for (const event of ['blur', 'pagehide']) window.addEventListener(event, clear, { signal: abort.signal })
  reduced.addEventListener('change', () => { unpaint(); if (grip) grip.light = 'hold'; if (hit) paint(hit) }, options)

  const scene = new MutationObserver(records => {
    if (records.some(r => r.attributeName === 'data-mounted')) styleGallery()
    if (grip && !grip.el.matches(pan)) grip = null
    if (point) grip ? paint(grip.el) : retarget()
  })
  decodeArtwork().then(() => {
    if (abort.signal.aborted) return
    ready = true
    styleRoot(document)
    styleGallery()
    scene.observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['data-motion', 'data-renderer', 'data-mounted', 'disabled', 'aria-disabled', 'readonly'] })
    if (grip) paint(grip.el)
    else retarget()
  }).catch(() => { /* A missing or undecodable frame leaves the system cursor untouched. */ })
  return () => {
    abort.abort()
    clear()
    scene.disconnect()
    for (const sheet of sheets.values()) sheet.remove()
  }
}

export function mountHomeCursor() {
  const media = matchMedia(eligibleMouse)
  let dispose
  function sync() { dispose?.(); dispose = media.matches ? attach() : null }
  sync()
  media.addEventListener('change', sync)
  return () => { media.removeEventListener('change', sync); dispose?.() }
}
