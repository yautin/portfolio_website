import {Journey} from '../packages/last-lantern/journey'
import type {Stage} from '../packages/last-lantern/plan'
import {neutral} from '../packages/input/controls'
import type {Launch} from '../packages/platform/types'

export const visit=(level=0):Launch=>({id:'last-lantern',level,vehicle:0,paint:0,trial:false,ghost:false,profile:'studio'})
/** Route probe with access to the terrain. All moves go through normal
    controls. A verdict here only covers reachability and save timing. */
export class Walker {
  from=0
  going=false
  ticks=0
  dash=false
  trace:string[]=[]
  constructor(public seek=true, public margin=26){}
  choose(game:Journey){
    const {stage:s,p,lamp}=game
    const k=neutral()
    k.right=1
    const step=p.grounded
    if(p.dead||game.ending)return k
    const gate=game.next
    if(gate&&!gate.vow){
      const first=gate.knots.find(k=>!k.cut)
      const last=gate.knots.findLast(k=>!k.cut)
      if(first&&last){
        if(lamp.mode==='held'&&first.x-p.x<318&&p.x<first.x-55)k.d=1
        if(lamp.mode==='set'&&last.x<p.x-78)k.d=1
        if(lamp.mode==='held'&&p.x>=gate.x-44&&!lamp.delay)k.d=1
        if(lamp.mode==='set'&&lamp.x>first.x&&p.x>first.x-105){k.left=1;k.right=0;k.d=0}
      }
    }
    const cup=s.cradles.find(c=>c.x-118<p.x&&p.x<c.plank.end+170)
    if(cup){
      if(lamp.mode==='held'&&p.x<cup.x+65)k.d=1
      if(lamp.mode==='set'&&p.x>cup.plank.end+86)k.d=1
    }
    const enemy=game.foes.find(f=>f.hp>0&&Math.abs(f.x-p.x)<123&&Math.abs(p.y-50-f.chest.y)<108)
    if(enemy)k.b=1
    if(game.boss&&game.boss.x<p.x-46){
      k.right=0
      k.left=1
    }
    if(step){
      const i=s.main.indexOf(step)
      if(i>=0)this.from=i
      const next=s.main[this.from+1]
      const gap=next?next.x-step.end:0
      const thorn=s.thorns.find(h=>h.x>p.x&&h.x<p.x+58)
      const optional=this.seek&&!game.memory&&s.tiles.find(t=>!s.main.includes(t)&&
        t.x-p.x<=83&&t.x>p.x&&t.y<step.y&&t.y>=step.y-117)
      if((next&&step.end-p.x<this.margin&&(gap>46||step.y>next.y+9)||thorn||optional)&&k.right){
        k.a=1
        this.ticks=0
        this.dash=gap>184||gap>142&&next?.y<step.y-62
        this.going=true
      }else this.going=false
    }else if(this.going){
      k.a=1;this.ticks++
      if(this.dash&&this.ticks===20)k.c=1
    }
    return k
  }
}
export function traverse(level=0,assist=false,seek=true,margin=26,stage?:Stage){
  const walker=new Walker(seek,margin)
  const log:string[]=[]
  const g=new Journey(visit(level),e=>{
    if(['step','pass','strike','land','hit','warn'].includes(e))return
    if(log.length<128)log.push(g.elapsed.toFixed(2)+' '+e+' '+Math.round(g.p.x)+' '+Math.round(g.p.y))
  },stage)
  while(!g.won&&g.ticks<18000){
    g.step(walker.choose(g),{assist})
  }
  const {won,hits,falls,kills,memory,parries}=g
  return {won,hits,falls,kills,memory,parries,stage:level,x:Math.round(g.p.x),of:g.stage.goal.x,
    s:g.elapsed.toFixed(2),points:g.score,log,g}
}
