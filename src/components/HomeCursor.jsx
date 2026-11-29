import { useEffect, useState } from 'react'
import { mountHomeCursor } from './home-cursor/mount'

const key = 'portfolio.cursor'

// The footer owns the preference and the homepage lifetime, not a pointer-tracking overlay.
export default function HomeCursor() {
  const [enabled, setEnabled] = useState(() => {
    try { return localStorage.getItem(key) !== 'system' } catch { return true }
  })
  const embedded = window.self !== window.top
  useEffect(() => {
    if (enabled && !embedded) return mountHomeCursor()
  }, [enabled, embedded])
  function toggle() {
    try { localStorage.setItem(key, enabled ? 'system' : 'helix') } catch { /* session-only preference */ }
    setEnabled(!enabled)
  }
  if (embedded) return null
  return <button type="button" className="footer-cursor" aria-label="Holographic cursor" aria-pressed={enabled}
    title={enabled ? 'Use system cursor' : 'Use holographic cursor'} onClick={toggle}>
    <svg aria-hidden="true" focusable="false" viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round">
      <path d="m4 2 12 10-6 .6-3.8 4.8z" />
    </svg>
  </button>
}
