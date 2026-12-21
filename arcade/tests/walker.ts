import {Journey} from '../packages/last-lantern/journey'
import type {Stage} from '../packages/last-lantern/plan'
import {high} from '../packages/last-lantern/plan'
import {neutral} from '../packages/input/controls'
import type {Launch} from '../packages/platform/types'

export const visit=(level=0):Launch=>({id:'last-lantern',level,vehicle:0,paint:0,trial:false,ghost:false,profile:'studio'})
/** Route probe with access to the terrain. All moves go through normal
    controls. A verdict here only covers reachability and save timing. */
export class Walker {
  from=0
  weaving=-1
  again=false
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
    const under=s.main.find(t=>p.x>=t.x&&p.x<t.end)
    if(gate&&!gate.vow){
      const first=gate.knots.find(k=>!k.cut)
      const last=gate.knots.findLast(k=>!k.cut)
      if(first&&last){
        const high=first.y<gate.y-113
        if(lamp.mode==='held'&&first.x-p.x<396&&p.x<first.x-44){
          if(high){
            k.a=+(game.previous.a===0||!step)
            if(p.y<gate.y-125)k.d=1
          }else if(step&&p.y===gate.y)k.d=1
        }
        if(lamp.mode==='set'&&last.x<p.x-82&&lamp.x<first.x){
          k.d=1
          if(high)k.a=1
        }
        if(p.x>=gate.x-47&&lamp.mode==='held'&&!lamp.delay)k.d=1
        if(lamp.mode==='set'&&lamp.x>=first.x){
          k.left=1;k.right=0;k.d=+(p.x<first.x-107)
        }
      }
    }
    const cup=s.cradles.find(c=>c.x-118<p.x&&p.x<c.plank.end+170)
    if(cup){
      if(lamp.mode==='held'&&p.x<cup.x+65)k.d=1
      if(lamp.mode==='set'&&p.x>cup.plank.end+86)k.d=1
    }
    const enemy=game.foes.find(f=>f.hp>0&&Math.abs(f.x-p.x)<123&&Math.abs(p.y-50-f.chest.y)<108)
    if(enemy)k.b=1
    const pursuit=gate?.keepers&&gate.x-p.x<765?
      game.foes.find(f=>f.hp>0&&gate.keepers?.includes(f.nest)):game.boss
    if(pursuit){
      const dx=pursuit.x-p.x
      if(dx<-40){k.right=0;k.left=1}
      else if(dx>40)k.right=1
      else{k.left=0;k.right=0}
      if(Math.abs(dx)<180)k.b=1
      if(step&&pursuit.flying&&Math.abs(dx)<128&&!pursuit.wound)k.a=1
      if(pursuit.elite){
        const e=pursuit
        const attack=e.state==='strike'||e.state==='tell'
        const distance=Math.abs(dx)
        if(distance<96){
          k.right=+(p.facing<0&&dx>0)
          k.left=+(p.facing>0&&dx<0)
        }
        k.b=+(!e.armoured&&distance<142)
        if(attack&&e.move!=='dive'&&e.move!=='shoot'&&e.move!=='fan'&&e.move!=='storm'){
          if(distance<=112&&e.state==='tell'&&e.progress>.923||e.state==='strike'&&distance<155)k.b=1
        }
        if(e.move==='dive'&&e.state==='strike'&&e.progress>.32&&distance<155)k.b=1
        if(game.shots.some(s=>!s.reflected&&Math.abs(s.x-p.x)<124&&Math.abs(p.y-50-s.y)<86))k.b=1
        if(e.bound&&e.state==='hunt'&&distance>175&&lamp.mode==='held')k.d=1
        if(lamp.mode==='set'&&distance<243&&Math.sign(e.x-lamp.x)!==Math.sign(dx))k.d=1
        if(lamp.mode==='set'&&distance<=114&&!p.dash&&e.state!=='shift'&&step){
          k.right=+(dx>0);k.left=+(dx<0);k.c=1
        }
      }
    }
    // A span of silk. Leave the light, jump and press dash + recall at
    // the apex. Release jump between the two leaps.
    if(this.seek&&game.launch.level===9&&!game.memory&&p.x>s.crane.x-680&&p.x<s.crane.x-12){
      const t=++this.weaving
      if(t>56&&p.airStep&&!p.dash)this.again=true
      k.d=+(t===0||t===40)
      k.c=+(t===40)
      k.a=+(t>=21&&t<40||this.again)
      this.going=false
      return k
    }
    if(step&&!pursuit){
      const i=s.main.indexOf(step)
      if(i>=0)this.from=i
      const shelf=i<0&&!game.memory&&this.seek?s.tiles.find(t=>!s.main.includes(t)&&t.x>step.end&&t.x<game.stage.crane.x):null
      const next=shelf||s.main[this.from+1]
      const gap=next?next.x-step.end:0
      const thorn=s.thorns.find(h=>Math.abs(h.y-p.y)<35&&h.x>p.x&&h.x<p.x+58)
      const optional=i>=0&&this.seek&&!game.memory&&s.tiles.find(t=>!s.main.includes(t)&&
        t.x-p.x<=83&&t.x>p.x&&t.y<step.y&&t.y>=step.y-117)
      this.going=false
      if(i<0&&game.memory&&under&&under.end-step.end>193)return k
      if(game.previous.a&&step){k.a=0;return k}
      if((next&&step.end-p.x<this.margin&&(gap>46||step.y>next.y+9)||thorn||optional)&&k.right){
        k.a=1
        this.ticks=0
        const rise=next?p.y-high(next,game.clock+.79):0
        const jump=step.kind==='spring'?762*1.41:762
        const reach=304*(jump+Math.sqrt(Math.max(0,jump**2-3680*rise)))/1840
        this.dash=!(thorn||optional)&&gap+this.margin>reach-13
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
