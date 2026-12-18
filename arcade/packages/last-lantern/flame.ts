import {DT,clamp} from '../platform/math'
import {crosses,dist,type Point,type Stage} from './plan'
import type {Keeper} from './keeper'

export type Wake={from:Point;to:Point;strength:number;arrived:boolean;renew:boolean}
export class Flame {
  mode:'held'|'set'|'return'='held'
  x=0;y=0;px=0;py=0
  home:Point={x:0,y:0}
  private woven=false
  span=0;delay=0;trail:Point[]=[]
  hold(p:Keeper){
    this.mode='held'
    this.x=this.px=p.palm.x;this.y=this.py=p.palm.y
    this.trail=[]
  }
  action(p:Keeper,level:Stage){
    if(this.delay||this.mode==='return')return
    p.cast=.29
    this.delay=.135
    if(this.mode==='held'){
      const cup=level.cradles.find(c=>dist(c,p)<149)
      this.x=this.px=cup?.x??p.x
      this.y=this.py=(cup?.y??p.y)-52
      this.mode='set'
      this.home={x:this.x,y:this.y}
      this.span=0
      this.trail=[]
      return 'cast'
    }
    this.mode='return'
    this.woven=false
    return 'return'
  }
  step(p:Keeper,level:Stage):Wake|undefined{
    this.delay=Math.max(0,this.delay-DT)
    this.px=this.x;this.py=this.y
    for(const c of level.cradles){
      c.live=this.mode==='set'&&Math.abs(this.x-c.x)<62&&Math.abs(this.y-c.y+52)<84
      c.plank.light=c.live
    }
    if(this.mode==='held'){
      this.x=p.palm.x;this.y=p.palm.y
      if(this.trail.length)this.trail.shift()
      return
    }
    const d=dist(this,p.chest)
    if(this.mode==='set'){
      this.span=d
      return
    }
    // Catch a dash anywhere on the return path, even if it ends just
    // before the flame arrives at the end of a long thread.
    this.woven=this.woven||p.dash>0
    const distance=(900+Math.min(4400,this.span*.893))*DT
    const ratio=clamp(distance/Math.max(1,d))
    const from={x:this.x,y:this.y}
    this.trail.push(from)
    if(this.trail.length>17)this.trail.shift()
    this.x+=(p.x-this.x)*ratio
    this.y+=(p.y-50-this.y)*ratio
    const to={x:this.x,y:this.y}
    const arrived=ratio>=1
    const renew=arrived&&this.span>70&&this.woven&&crosses(p.chest,from,to,39)
    if(arrived){
      this.mode='held'
      if(renew)p.kindle()
    }
    return {from,to,arrived,renew,strength:2+Math.floor(clamp(this.span/675)*3)}
  }
}
