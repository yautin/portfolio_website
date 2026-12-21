import {clamp} from '../platform/math'
import {axis} from './controls'

export function anchor(x:number,y:number,shortSide:number){
  const reach=clamp(shortSide*.096,33,51)
  return {x,y,reach} as const
}

// Measure every move from touchdown. Keep horizontal response independent
// of vertical drift and trim the knob's vertical travel at the rim.
export function deflect(base:ReturnType<typeof anchor>,x:number,y:number,deadzone:number){
  const dx=clamp(x-base.x,-base.reach,base.reach)
  const maxY=Math.min(base.reach*.37,Math.sqrt(base.reach**2-dx**2))
  const dy=clamp(y-base.y,-maxY,maxY)
  // A thumb starting against the left bezel has less room to sweep left.
  const reach=dx<0?Math.min(base.reach,Math.max(9,base.x-2)):base.reach
  const raw=axis(dx/reach,deadzone)
  const turn=raw*(.74+.26*Math.abs(raw))
  return {dx,dy,turn}
}
