import { useEffect, useRef } from 'react'
import { mountHeroWave } from './heroWaveSurface.js'

export default function HeroWave({ running, controlsRef }) {
  const canvasRef = useRef(null)
  const controllerRef = useRef(null)

  useEffect(() => {
    const controller = mountHeroWave(canvasRef.current, controlsRef?.current)
    controllerRef.current = controller
    return () => {
      controller?.dispose()
      controllerRef.current = null
    }
  }, [controlsRef])

  // Changing the motion policy must not recreate the surface or reset its phase.
  useEffect(() => {
    controllerRef.current?.setRunning(running)
  }, [running, controlsRef])

  return <canvas ref={canvasRef} className="hero-wave" aria-hidden="true" />
}
