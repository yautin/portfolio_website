import assert from 'node:assert/strict'
import { getEventListeners } from 'node:events'
import test from 'node:test'
import * as wave from '../src/components/heroWaveSurface.js'

// Record the production canvas commands without a browser or a pixel backend.
function makeCanvas(width = 390, height = 105) {
  const rect = { left: 37, top: 91, width, height }
  const stamps = []
  const frames = []
  const context = {
    setTransform(...args) { this.transform = args },
    clearRect() { frames.push([]) },
    drawImage(stamp, x, y, size, h) {
      assert.equal(h, size)
      frames.at(-1).push([stamp.index, x, y, size, this.globalAlpha])
    },
  }
  const doc = Object.assign(new EventTarget(), {
    defaultView: new EventTarget(), hidden: false,
    createElement(tag) {
      assert.equal(tag, 'canvas')
      const stops = []
      const stamp = { index: stamps.length, stops, getContext: () => ({
        createRadialGradient: () => ({ addColorStop: (...args) => stops.push(args) }),
        fillRect() {},
      }) }
      stamps.push(stamp)
      return stamp
    },
  })
  const canvas = {
    ownerDocument: doc, parentElement: {}, getBoundingClientRect: () => rect,
    getContext: kind => { assert.equal(kind, '2d'); return context },
  }
  return { canvas, doc, context, rect, frames, stamps }
}

test('matches approved desktop and compact projection samples, looping after 24 seconds', () => {
  // Counts and representative [colour bin, x, y, diameter, opacity] at t=0
  // and t=6 from the approved design, in CSS pixels (not device pixels).
  const cases = [
    [390, 105, [[1134, [3, 377.2072, 64.5164, 2.7752, 0.1073]], [1127, [11, 359.7985, 39.8384, 3.4986, 0.3183]]]],
    [1440, 195, [[5208, [2, 680.7821, 136.5092, 3.0475, 0.1571]], [5165, [2, 633.9538, 125.9494, 3.1261, 0.1535]]]],
  ]
  for (const [w, h, samples] of cases) {
    const { canvas, rect, stamps, frames } = makeCanvas(w, h)
    const surface = wave.createHeroWaveSurface(canvas)
    surface.resize(rect, null, 1)
    for (const t of [0, 6, 24]) surface.draw(t)
    samples.forEach(([count, sample], i) => {
      assert.equal(frames[i].length, count)
      assert.deepEqual(frames[i][Math.floor(count / 2)].map(n => +n.toFixed(4)), sample)
    })
    assert.deepEqual(frames[0], frames[2])
    assert.equal(stamps.length, 20)
    assert.deepEqual(stamps.map(s => [s.width, s.height]), Array(20).fill([32, 32]))
    assert.equal(stamps[0].stops[0][1], 'rgba(23,101,116,1)')
    assert.equal(stamps[19].stops.at(-1)[1], 'rgba(175,242,246,0)')
  }
})

test('control exclusion uses canvas-local coordinates; resize reuses stamps and caps DPR', () => {
  const { canvas, context, rect, frames, stamps } = makeCanvas()
  const surface = wave.createHeroWaveSurface(canvas)
  surface.resize(rect, null, 3)
  surface.draw(0)
  assert.deepEqual([canvas.width, canvas.height], [780, 210])
  assert.deepEqual(context.transform, [2, 0, 0, 2, 0, 0])

  const controls = { left: rect.left + 100, top: rect.top, width: 100, height: rect.height }
  surface.resize(rect, controls, 3)
  surface.draw(0)
  const far = dots => dots.filter(([, x]) => x < 75)
  const under = dots => dots.filter(([, x]) => x > 100 && x < 195)
  assert.ok(under(frames[0]).length > 100)
  assert.ok(under(frames[1]).length < under(frames[0]).length)
  assert.ok(under(frames[1]).every(dot => dot[4] < 0.05))
  assert.deepEqual(far(frames[1]), far(frames[0]))
  assert.equal(surface.resize(rect, { ...controls }, 3), false, 'duplicate layout notification')

  surface.resize({ ...rect, width: 760 }, null, 1)
  surface.draw(0)
  assert.deepEqual([canvas.width, canvas.height], [760, 105])
  assert.ok(frames[2].length > frames[0].length)
  assert.equal(stamps.length, 20)
})

function makeStage() {
  const env = makeCanvas(180, 80)
  const { canvas, doc } = env
  const win = doc.defaultView, queue = new Map(), observers = {}
  let id = 0
  win.requestAnimationFrame = callback => { queue.set(++id, callback); return id }
  win.cancelAnimationFrame = key => queue.delete(key)
  function tick(time) {
    assert.equal(queue.size, 1, 'one pending frame')
    const [callback] = queue.values()
    queue.clear()
    callback(time)
  }
  for (const name of ['ResizeObserver', 'IntersectionObserver']) {
    win[name] = class {
      targets = new Set()
      constructor(notify) { this.notify = notify; observers[name] = this }
      observe(target) { this.targets.add(target) }
      disconnect() { this.targets.clear() }
    }
  }
  const controlRect = { left: 42, top: 98, width: 25, height: 20 }
  const controls = { getBoundingClientRect: () => controlRect }
  const enter = visible => observers.IntersectionObserver.notify([{ target: canvas, isIntersecting: visible }])
  return { ...env, win, controls, controlRect, tick, queue, observers, enter }
}

test('only the visible, running wave animates at 30 Hz; no catch-up after suspension', () => {
  const { canvas, doc, controls, tick, queue, frames, enter } = makeStage()
  const mounted = wave.mountHeroWave(canvas, controls)
  assert.equal(frames.length, 1, 'still first frame even when motion is not allowed')
  mounted.setRunning(true)
  assert.equal(queue.size, 0, 'stage can be onscreen while its wave is not')
  enter(true)
  for (let n = 0; n <= 60; n++) tick(1000 * n / 60)
  assert.equal(frames.length, 31)

  // The policy prop also covers explicit pause, reduced motion and save-data.
  mounted.setRunning(false)
  assert.equal(queue.size, 0)
  mounted.setRunning(true)
  tick(120000)
  tick(240000)
  assert.equal(frames.length, 31, 'resuming and large gaps must not advance the phase')
  tick(240034)
  assert.equal(frames.length, 32)
  const { canvas: reference, frames: expected, rect } = makeCanvas(180, 80)
  const surface = wave.createHeroWaveSurface(reference)
  surface.resize(rect, controls.getBoundingClientRect(), 1)
  surface.draw(1.034)
  const rounded = dots => dots.map(dot => dot.map(n => +n.toFixed(6)))
  assert.deepEqual(rounded(frames.at(-1)), rounded(expected[0]))
  doc.hidden = true
  doc.dispatchEvent(new Event('visibilitychange'))
  assert.equal(queue.size, 0)
  doc.hidden = false
  doc.dispatchEvent(new Event('visibilitychange'))
  assert.equal(queue.size, 1)
  enter(false)
  assert.equal(queue.size, 0)
  mounted.dispose()
})

test('repaints the held phase on layout changes and tears down before remount', () => {
  const { canvas, doc, win, controls, controlRect, rect, frames, tick, observers, queue, enter } = makeStage()
  const mounted = wave.mountHeroWave(canvas, controls)
  mounted.setRunning(true)
  enter(true)
  tick(100)
  tick(150)
  mounted.setRunning(false)
  const held = frames.at(-1)
  const resize = observers.ResizeObserver
  assert.ok(resize.targets.has(canvas.parentElement) && resize.targets.has(controls))
  controlRect.width += 40
  resize.notify()
  assert.notDeepEqual(frames.at(-1), held)
  controlRect.width -= 40
  resize.notify()
  assert.deepEqual(frames.at(-1), held)
  rect.width += 40
  win.dispatchEvent(new Event('resize'))
  assert.equal(canvas.width, 220)
  assert.equal(queue.size, 0)

  mounted.setRunning(true)
  const [staleFrame] = queue.values()
  mounted.dispose()
  const count = frames.length
  assert.equal(getEventListeners(doc, 'visibilitychange').length, 0)
  assert.equal(getEventListeners(win, 'resize').length, 0)
  assert.equal(resize.targets.size + observers.IntersectionObserver.targets.size, 0)
  rect.width++
  staleFrame(500)
  enter(true)
  resize.notify()
  assert.equal(queue.size, 0)
  assert.equal(frames.length, count)
  const next = wave.mountHeroWave(canvas, controls)
  next.setRunning(true)
  enter(true)
  assert.equal(queue.size, 1)
  next.dispose()
  assert.equal(queue.size, 0)
})

test('unavailable 2D context leaves the decorative layer inert', () => {
  for (const getContext of [() => null, () => { throw new Error('Canvas unavailable') }]) {
    const { canvas, observers, queue } = makeStage()
    canvas.getContext = getContext
    assert.equal(wave.mountHeroWave(canvas, null), null)
    assert.deepEqual(observers, {})
    assert.equal(queue.size, 0)
  }
})
