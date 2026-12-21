import {clamp} from '../platform/math'
import {axis} from './controls'

export function anchor(x:number,y:number,shortSide:number){
  const reach=clamp(shortSide*.096,33,51)
  return {x,y,reach}
}

// The wheel has one driving axis. Riding the diagonal of the screen should
// still give full lock. Let the base follow overtravel, so the driver can
// countersteer immediately after a long swipe instead of retracing it.
export function deflect(base:ReturnType<typeof anchor>,x:number,y:number,deadzone:number){
  const dx=clamp(x-base.x,-base.reach,base.reach)
  const dy=clamp(y-base.y,-base.reach*.37,base.reach*.37)
  base.x=x-dx
  base.y=y-dy
  // A thumb starting against the left bezel has less room to sweep left.
  const reach=dx<0?Math.min(base.reach,Math.max(9,base.x-2)):base.reach
  const raw=axis(dx/reach,deadzone)
  const turn=raw*(.74+.26*Math.abs(raw))
  return {dx,dy,turn}
}
