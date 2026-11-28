const PERIOD = 24 // seconds
const STAMP_COUNT = 20
const PALETTE = [[23, 101, 116], [40, 164, 182], [111, 213, 224], [175, 242, 246]]
const GLOW = [[0, 1], [0.22, 1], [0.40, 0.85], [0.57, 0.16], [0.82, 0.028], [1, 0]]
const clamp01 = x => Math.max(0, Math.min(1, x))
function smooth(start, end, value) {
  const p = clamp01((value - start) / (end - start))
  return p * p * (3 - 2 * p)
}

function makeStamp(doc, index) {
  const level = index / (STAMP_COUNT - 1) * (PALETTE.length - 1)
  const k = Math.min(PALETTE.length - 2, Math.floor(level))
  const colour = PALETTE[k].map((v, c) => Math.round(v + (PALETTE[k + 1][c] - v) * (level - k))).join(',')
  const stamp = doc.createElement('canvas')
  stamp.width = stamp.height = 32
  const ctx = stamp.getContext('2d')
  if (!ctx) return null
  const glow = ctx.createRadialGradient(16, 16, 0, 16, 16, 16)
  for (const [offset, alpha] of GLOW) glow.addColorStop(offset, `rgba(${colour},${alpha})`)
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, 32, 32)
  return stamp
}

// Project a staggered grid once per width. Compact mode moves the highlight
// toward the centre; the wide composition leaves the copy on the left quiet.
function projectGrid(width, compact) {
  const rows = compact ? 17 : 26
  const cols = Math.min(215, Math.ceil(width / (compact ? 5.6 : 6.6)))
  const points = []
  for (let j = 0; j < rows; j++) {
    const z = j / (rows - 1)
    const perspective = 0.78 + 0.44 * z
    const base = 0.37 + 0.51 * Math.pow(z, 1.6)
    const depth = smooth(0, 0.16, z) * (1 - 0.8 * smooth(0.80, 1, z))
    const amplitude = 0.23 + 0.10 * Math.sin(z * Math.PI)
    for (let i = 0; i < cols + 15; i++) {
      const u = (i - 7 + 0.28 * (j % 2)) / cols
      const nx = (u - 0.61) * perspective + 0.61 + 0.037 * (z - 0.5)
      if (nx < -0.025 || nx > 1.025) continue
      const zone = compact
        ? 0.24 + 0.76 * Math.exp(-((nx - 0.54) ** 2) / 0.145)
        : (0.065 + 0.935 * smooth(0.09, 0.69, nx)) * (1 - 0.35 * smooth(0.89, 1.08, nx))
      const sx = compact ? (nx - 0.52) * 0.76 + 0.67 : nx
      points.push({ nx, sx, z, base, amplitude, perspective, weight: zone * depth })
    }
  }
  return points
}

export function createHeroWaveSurface(canvas) {
  const ctx = canvas.getContext('2d', { alpha: true })
  if (!ctx) return null
  const stamps = Array.from({ length: STAMP_COUNT }, (_, i) => makeStamp(canvas.ownerDocument, i))
  if (stamps.some(stamp => !stamp)) return null
  let width = 0, height = 0, compact = false, points = [], cut = null

  function resize(rect, controls, dpr) {
    const w = Math.round(rect.width), h = Math.round(rect.height)
    const ratio = Math.min(dpr || 1, 2)
    const pw = Math.round(w * ratio), ph = Math.round(h * ratio)
    const next = controls?.width && controls.height ? {
      x: controls.left - rect.left, y: controls.top - rect.top, w: controls.width, h: controls.height,
    } : null
    if (w === width && h === height && pw === canvas.width && ph === canvas.height &&
        next?.x === cut?.x && next?.y === cut?.y && next?.w === cut?.w && next?.h === cut?.h) return false
    cut = next
    if (width !== w) {
      compact = w < 760
      points = w ? projectGrid(w, compact) : []
    }
    width = w
    height = h
    if (pw !== canvas.width) canvas.width = pw
    if (ph !== canvas.height) canvas.height = ph
    if (!width || !height) return false
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0)
    return true
  }

  function draw(seconds) {
    if (!width || !height) return
    const a = (seconds % PERIOD) * (2 * Math.PI / PERIOD)
    ctx.clearRect(0, 0, width, height)
    for (const { nx, sx, z, base, amplitude, perspective, weight } of points) {
      const axis = sx + 0.115 * (z - 0.5) + 0.043 * Math.sin(z * 4.6 + sx * 4 - a)
      const wave = 0.61 * Math.cos(axis * 10.5 - 7.08 - a)
                 + 0.27 * Math.sin(sx * 15.6 - z * 4.7 + 0.45 + a)
                 + 0.12 * Math.cos(sx * 7.5 + z * 6.6 - a)
      const y = (base - amplitude * wave) * height
      const x = nx * width + Math.sin(sx * 9 + z * 3 - a) * 2.8
      let mask = 1
      if (cut) {
        const dx = Math.max(cut.x - x, x - cut.x - cut.w, 0)
        const dy = Math.max(cut.y - y, y - cut.y - cut.h, 0)
        mask = 0.04 + 0.96 * smooth(0, compact ? 11 : 22, Math.hypot(dx, dy))
      }
      const crest = smooth(-0.38, 0.88, wave)
      const glint = 0.5 + 0.5 * Math.cos(axis * 13 - z * 2.8 - 1.1 - a)
      const strength = weight * (0.28 + 0.72 * crest) * (0.75 + 0.25 * glint) * mask * smooth(0.995, 0.89, y / height)
      if (strength < 0.011) continue
      const light = clamp01(0.08 + 0.75 * crest + 0.17 * glint)
      const size = (compact ? 3.45 : 3.85) * perspective * (0.76 + 0.48 * light)
      ctx.globalAlpha = Math.min(0.94, strength * 1.03)
      ctx.drawImage(stamps[Math.round(light * (STAMP_COUNT - 1))], x - size / 2, y - size / 2, size, size)
    }
    ctx.globalAlpha = 1
  }
  return { draw, resize }
}

const FRAME_MS = 1000 / 30

// The parent owns motion preferences and explicit pause. This controller
// additionally knows whether this narrow strip, not just the stage, is visible.
export function mountHeroWave(canvas, controls) {
  const doc = canvas.ownerDocument, win = doc.defaultView
  let surface
  try {
    surface = createHeroWaveSurface(canvas)
  } catch {
    // Disabled or unavailable Canvas 2D must not break the rest of the hero.
    return null
  }
  if (!surface) return null

  let running = false, onscreen = false, disposed = false
  let frame = null, phase = 0, lastPaint = null, nextPaint = 0
  const canRun = () => !disposed && running && onscreen && !doc.hidden && canvas.width && canvas.height

  function tick(now) {
    frame = null
    if (!canRun()) { lastPaint = null; return }
    if (lastPaint === null || now - lastPaint > 250) {
      // Start a new clock baseline, not a new wave, after sleep or suspension.
      nextPaint = now + FRAME_MS
      lastPaint = now
    } else if (now + 0.001 >= nextPaint) {
      phase = (phase + (now - lastPaint) / 1000) % PERIOD
      surface.draw(phase)
      lastPaint = now
      // Skip missed deadlines rather than painting a burst of catch-up frames.
      do { nextPaint += FRAME_MS } while (nextPaint <= now)
    }
    frame = win.requestAnimationFrame(tick)
  }

  function sync() {
    if (canRun()) {
      if (frame === null) frame = win.requestAnimationFrame(tick)
    } else {
      if (frame !== null) win.cancelAnimationFrame(frame)
      frame = null
      lastPaint = null
    }
  }

  function layout() {
    if (disposed) return
    const changed = surface.resize(canvas.getBoundingClientRect(), controls?.getBoundingClientRect(), win.devicePixelRatio)
    if (changed) surface.draw(phase)
    sync()
  }

  // Without intersection reporting, keep the still rather than animate unseen.
  const intersection = win.IntersectionObserver && new win.IntersectionObserver(entries => {
    onscreen = entries[entries.length - 1].isIntersecting
    sync()
  })
  intersection?.observe(canvas)
  const sizes = win.ResizeObserver && new win.ResizeObserver(layout)
  sizes?.observe(canvas)
  if (canvas.parentElement) sizes?.observe(canvas.parentElement)
  if (controls) sizes?.observe(controls)
  doc.addEventListener('visibilitychange', sync)
  win.addEventListener('resize', layout)
  layout()

  return {
    setRunning(value) { running = value; sync() },
    dispose() {
      disposed = true
      sync()
      intersection?.disconnect()
      sizes?.disconnect()
      doc.removeEventListener('visibilitychange', sync)
      win.removeEventListener('resize', layout)
    },
  }
}
