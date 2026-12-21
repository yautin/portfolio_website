import {DT,approach,clamp,mix} from '../../platform/math'
import type {Journey} from '../journey'
import type {View} from '../../platform/types'

export type Angle={
  width:number;height:number;zoom:number;x:number;y:number;t:number;low:boolean;reduce:boolean;alpha:number
}
export const inShot=(shot:Angle,x:number,r=120)=>x>=shot.x-r&&x<=shot.x+shot.width+r
export class Follow {
  x=0;y=0;px=0;py=0;look=1
  zoom=1;width=1280;height=720
  floor=0;shift=0;reduce=false;low=false;foot=.702
  size(view:View){
    const w=Math.round(view.width*view.ratio),h=Math.round(view.height*view.ratio)
    const aspect=w/h
    this.width=clamp(690+Math.max(0,aspect-.57)*485,660,Math.max(1536,aspect*620))
    this.height=this.width/aspect
    this.zoom=w/this.width
    this.low=view.low;this.reduce=view.reduce
    this.foot=aspect<.88?.621:aspect>2?.716:.697
  }
  tick(g:Journey,jump=false){
    const {p,boss}=g
    if(p.dead)return
    const left=this.width*.36
    // Reversals pan gently. Camera stays above minor hops, never loses an
    // ascending keeper, and cannot be dragged into the abyss on a fall.
    this.look=jump?p.facing:approach(this.look,p.facing,3.45,DT)
    const lead=mix(this.width-left,left,(1+this.look)*.5)
    if(p.grounded||jump){
      const ground=g.stage.main.find(t=>t.end>p.x)
      this.floor=Math.max(p.y,(ground?.y??p.y)-76)
    }
    const shift=clamp(p.y-this.floor,-this.height*.63,this.height*.45)
    // Gradually pick up large ascents and descents. A short hop leaves
    // the horizon almost still, while tall wind jumps keep a clear margin.
    const follow=clamp((Math.abs(shift)-104)/205)
    const anchor=this.floor+shift*(.115+.41*follow*follow*(3-2*follow))
    const desired=boss?p.x+clamp((boss.x-p.x)*.363,-this.width*.185,this.width*.185)-this.width*.5:p.x-lead
    const targetY=anchor-this.height*this.foot
    if(jump||Math.abs(desired-this.x)>this.width*.6){
      this.x=this.px=desired;this.y=this.py=targetY
    }else{
      this.px=this.x;this.py=this.y
      this.x=approach(this.x,desired,this.reduce?14:9.8,DT)
      this.y=approach(this.y,targetY,this.reduce?4.9:5.96,DT)
      const upper=p.y-this.height*.174-106
      const lower=p.y-this.height*.83
      // Dolly only as far as the next landing. Keep the floor in sight
      // if the keeper has already fallen past it.
      this.y=clamp(this.y,Math.min(lower,this.floor-this.height*.47),upper)
    }
  }
  shot(g:Journey,alpha:number):Angle{
    const {zoom,width,height,low,reduce}=this
    const t=g.clock
    const amplitude=reduce?0:Math.min(5,g.impact*18)
    const x=mix(this.px,this.x,alpha)+amplitude*Math.sin(t*89)
    const y=mix(this.py,this.y,alpha)+amplitude*.62*Math.cos(t*77)
    return {alpha,x,y,width,height,t,zoom,low,reduce}
  }
}
