const directory = '/cursors/helix/'
const file = name => `${directory}${name}.svg`
const frames = ['point', ...Array.from({ length: 7 }, (_, i) => `register-${i + 1}`), 'link']
const shapes = { orbit: 'grab', hold: 'grabbing', 'hold-west': 'grabbing', 'hold-east': 'grabbing', text: 'text' }
export const eligibleMouse = '(hover: hover) and (pointer: fine) and (forced-colors: none)'
export const action = 'a[href],button,summary,[role="button"],[role="link"]'
export const prose = 'p,h1,h2,h3,h4,h5,h6,li,dt,dd,blockquote,pre,code,figcaption,td,th,small,strong,em'
export const native = 'input,textarea,select,option,label,[contenteditable]:not([contenteditable="false"]),[draggable="true"],:disabled,[aria-disabled="true"],iframe,video,audio,dialog,.game-overlay'
export const editable = '#contact .contact-field :is(input[type="text"],input[type="email"],textarea):not(:disabled,[readonly],[aria-disabled="true"])'
export const pan = '#hero[data-motion="playing"] .hero-3d-layout canvas,[data-renderer="particles"] .globe-surface'
export const pill = '#drugs .drug-pill'

// Switch the family as a unit; never alternate native and custom images while a frame loads.
export function decodeArtwork() {
  return Promise.all([...frames, ...Object.keys(shapes)].map(name => {
    const image = new Image()
    image.src = file(name)
    return image.decode()
  }))
}

export function cursorRules(shadow) {
  const scope = shadow ? ':where(:host([data-home-mouse]))' : ':where(html[data-home-mouse])'
  const target = selector => `${scope} :where(${selector}):not(:where(${native},:is(${native}) *))`
  const cursor = (name, hotspot, fallback) => `url("${file(name)}") ${hotspot} ${hotspot}, ${fallback}`
  const point = cursor('point', 3, 'default')
  const text = cursor('text', 14, 'text')
  // A scroll can change the hit element before a pointer event arrives. CSS already supplies
  // the resting cursor; the more specific attribute rules supply hover and held frames.
  return `@media ${eligibleMouse} {
    ${scope} { cursor: ${point} }
    @layer base { ${scope} :where(${native},canvas) { cursor: auto } }
    ${target(prose)}:not(:where(:is(${action}),:is(${action}) *)) { cursor: ${text} }
    ${target(action)}, ${target(`${pill},.hero-3d-layout canvas`)} { cursor: ${point} !important }
    ${target(pan)} { cursor: ${cursor('orbit', 14, 'grab')} !important }
    ${scope} :where(${editable}) { cursor: ${text} !important }
    ${frames.map((name, i) => `[data-home-cursor="${i}"] { cursor: ${cursor(name, 3, 'var(--home-cursor-fallback, default)')} !important }`).join('\n')}
    ${Object.entries(shapes).map(([name, fallback]) => `[data-home-cursor="${name}"] { cursor: ${cursor(name, 14, fallback)} !important }`).join('\n')}
  }`
}
