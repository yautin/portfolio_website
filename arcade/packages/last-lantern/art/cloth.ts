import {clamp} from '../../platform/math'
import type {Keeper} from '../keeper'
import {gradient,line,paint,red,type Pen} from './pen'

/** Two weightless silk tails separated at a knot on the back of the neck.
 * Integrate in world space. The leading joint is pinned, the others retain
 * their velocity when a leap breaks or the keeper turns around. */
export class Silk {
  private chain=Array.from({length:18},()=>({x:0,y:0,px:0,py:0}))
  private direction=0
  step(p:Keeper,time:number,jump:boolean){
    const x=p.x+p.facing*(p.dash?21:-6+p.run*8),y=p.y-72+(p.dash?24:0)
    const joints=this.chain
    if(!this.direction||jump||Math.abs(joints[0].x-x)>97||Math.abs(joints[0].y-y)>103){
      joints.forEach((q,i)=>{
        q.x=q.px=x-i*7.1*p.facing
        q.y=q.py=y+Math.sin(i*.47)*9+i*.58
      })
    }
    this.direction=p.facing
    joints[0].x=x;joints[0].y=y
    for(let i=1;i<joints.length;i++){
      const q=joints[i]
      const vx=clamp((q.x-q.px)*.857,-13,13)
      const vy=clamp((q.y-q.py)*.885,-10,10)
      q.px=q.x;q.py=q.y
      const weight=i/joints.length
      q.x+=vx-p.facing*(.58+weight*.38+p.run*.32)
      q.y+=vy+.109+Math.sin(time*6.5-weight*9.3)*.68+Math.sin(time*4.5-i*.14)*.22
    }
    for(let pass=0;pass<6;pass++)for(let i=1;i<joints.length;i++){
      const a=joints[i-1],b=joints[i]
      const dx=b.x-a.x,dy=b.y-a.y
      const diff=1-7.56/Math.max(.1,Math.hypot(dx,dy))
      const w=i===1?1:.6
      a.x+=dx*(1-w)*diff;a.y+=dy*(1-w)*diff
      b.x-=dx*w*diff;b.y-=dy*w*diff
    }
  }
  draw(c:Pen,x:number,y:number,t:number){
    const joints=this.chain
    for(const secondary of [true,false]){
      const points=joints.slice(0,secondary?13:18).map((q,i)=>{
        const ratio=i/17
        const vx=q.x-joints[0].x,vy=q.y-joints[0].y
        const wave=Math.sin(t*6-i*.55)
        return {x:x+vx*(secondary?.9:1),y:y+vy*(secondary?.8:1)+(secondary?ratio*(36-wave*15):0),
          w:(secondary?4.38:6.9)*(1-.686*ratio)+wave*1.13}
      })
      const last=points.at(-1)!
      c.beginPath()
      c.moveTo(x,y-5)
      for(let i=1;i<points.length;i++)c.lineTo(points[i].x,points[i].y-points[i].w)
      c.lineTo(last.x+9*this.direction,last.y)
      for(let i=points.length-1;i>0;i--)c.lineTo(points[i].x,points[i].y+points[i].w)
      c.lineTo(x,y+4)
      paint(c,secondary?'#881d20':gradient(c,x,y,last.x,last.y,'#961325','#ee3925','#b4241c',red,'#ff6435'))
      if(!secondary)for(let i=1;i<points.length;i++){
        const a=points[i-1],b=points[i]
        line(c,i%7<4?'#ff9562':'#ff6043',1,a.x,a.y-a.w,b.x,b.y-b.w)
        line(c,'#791324',1.3,a.x,a.y+a.w,b.x,b.y+b.w)
      }
    }
  }
}
