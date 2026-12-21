export const clamp = (v: number, a=0, b=1) => Math.max(a,Math.min(b,v))
export const mix = (a: number,b: number,t: number) => a+(b-a)*t
export const smooth = (a: number,b: number,t: number) => {
  const p=clamp((t-a)/(b-a))
  return p*p*(3-2*p)
}
export const approach = (a: number,b: number,rate: number,dt: number) => mix(a,b,1-Math.exp(-rate*dt))
export function rng(seed:number) {
  return () => {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/4294967296
  }
}
export const time = (t:number) => Math.floor(Math.round(t*100)/6000)+':'+((Math.round(t*100)%6000)/100).toFixed(2).padStart(5,'0')
export const code = (i:number) => String(i+1).padStart(2,'0')
export const DT = 1/60

/** Elapsed time comes exclusively from requestAnimationFrame. Clear it on pause. */
export class Clock {
  private carry=0
  private last=-1
  reset(){this.carry=0; this.last=-1}
  advance(ms:number,tick:()=>void){
    const elapsed=this.last<0?0:clamp((ms-this.last)/1000,0,.10)
    this.last=ms
    this.carry+=elapsed
    while(this.carry>=DT-1e-10) {
      this.carry-=DT
      tick()
    }
    return clamp(this.carry/DT)
  }
}
