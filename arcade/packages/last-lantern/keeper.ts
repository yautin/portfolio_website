import type {Controls} from '../platform/types'
import {DT,clamp} from '../platform/math'
import {carries,high,over,type Platform,type Point,type Stage} from './plan'

export const runSpeed=304
const descent=1840, leap=762, burst=838
const slow=(v:number)=>Math.max(0,v-DT)
export type Motion='jump'|'land'|'step'|'strike'|'dash'

/** One logical unit is an artwork pixel at the 720p framing. The origin is
 * midway between the soles. Every moving ledge uses last and current height
 * so the keeper rides one up and may jump through it from below. */
export class Keeper {
  x=206;y=0;vx=0;vy=0;px=206;py=0
  facing=1;stride=0;run=0
  hp=5;invuln=0;hurt=0;dead=0
  dash=0;spent=false;airStep=false;dashLock=0;renew=0
  slash=0;chain=0;comboWindow=0;guard=0;cast=0
  jump=0;grace=0;land=0;rise=0;leapTime=0
  grounded:Platform|undefined
  constructor(private effect:(name:Motion)=>void){}
  reset(t:Platform,x:number,time:number){
    this.grounded=t
    this.x=this.px=x
    this.y=this.py=high(t,time)
    this.vx=this.vy=this.stride=this.run=this.hurt=this.jump=this.dash=this.dead=0
    this.slash=this.chain=this.comboWindow=this.guard=this.cast=this.renew=this.land=this.rise=this.dashLock=0
    this.facing=1
    this.spent=this.airStep=false
    this.invuln=1.25
    this.grace=.12
  }
  get chest():Point{return {x:this.x,y:this.y-50}}
  get palm():Point{return {x:this.x+this.facing*40,y:this.y-49}}
  get parrying(){return this.guard>0}
  get striking(){return this.slash>.106}
  /** A successful crossing grants a second jump even without a landing. */
  kindle(){
    this.spent=false
    this.airStep=true
    this.renew=.64
    this.dashLock=.115
  }
  move(stage:Stage,k:Controls,old:Controls,time:number,assist:boolean){
    this.px=this.x;this.py=this.y
    this.renew=slow(this.renew)
    this.jump=slow(this.jump)
    this.hurt=slow(this.hurt)
    this.invuln=slow(this.invuln)
    this.land=slow(this.land)
    this.slash=slow(this.slash);this.cast=slow(this.cast)
    this.guard=slow(this.guard);this.comboWindow=slow(this.comboWindow)
    this.dash=slow(this.dash);this.dashLock=slow(this.dashLock)
    const steer=k.right-k.left
    if(this.grounded&&!carries(this.grounded))this.grounded=undefined
    this.grace=this.grounded?(assist?.192:.112):slow(this.grace)
    if(k.a>.2&&old.a<=.2)this.jump=assist?.21:.15
    if(this.hurt===0){
      if(Math.abs(steer)>.11&&!this.dash)this.facing=Math.sign(steer)
      if(!this.dash&&this.jump&&(this.grace||this.airStep)){
        this.rise=this.grounded?.kind==='spring'?1.41:1
        this.vy=-leap*this.rise
        if(!this.grace)this.airStep=false
        this.grace=this.jump=this.land=this.leapTime=0
        this.grounded=undefined
        this.effect('jump')
      }
      if(!this.dashLock&&!this.spent&&k.c>.2&&old.c<=.2){
        this.dash=.19
        this.dashLock=.396
        this.spent=true
        this.slash=this.guard=0
        this.vy=Math.min(0,this.vy)
        this.effect('dash')
      }
      if(k.b>.2&&!this.dash&&(!this.slash||(this.slash<=.077&&old.b<=.2))){
        this.chain=this.comboWindow?(this.chain+1)%3:0
        this.comboWindow=.65
        this.slash=this.chain===2?.39:.315
        // Holding strike chains attacks. A deliberate press opens the parry.
        this.guard=old.b>.2?0:assist?.235:.156
        this.effect('strike')
      }
    }
    if(this.dash){
      this.vx=burst*this.facing
    }else if(!this.hurt){
      if(Math.abs(this.vx)>runSpeed)this.vx=Math.sign(this.vx)*runSpeed
      const rate=this.grounded?61:42
      this.vx+=clamp(steer*runSpeed-this.vx,-rate,rate)
    }
    this.x=clamp(this.x+this.vx*DT,36,stage.goal.x+80)
    const gate=stage.gates.find(g=>!g.opened&&this.x>=g.x-40)
    if(gate){
      this.x=gate.x-40
      this.vx=Math.min(0,this.vx)
      this.dash=0
    }
    if(this.grounded){
      // The final few pixels still count as standing on an edge.
      if(!over(this.x,this.grounded,7))this.grounded=undefined
      else{
        this.y=high(this.grounded,time)
        this.vy=0
        this.spent=false
        this.airStep=false
        if(this.grounded.kind==='break'&&!this.grounded.drop)this.grounded.drop=DT
      }
    }
    if(!this.grounded&&!this.dash){
      this.leapTime+=DT
      // A short tap still gets a usable hop. Holding jump clears a rising gap.
      if(!k.a&&this.leapTime>.106&&this.rise<=1)this.vy=Math.max(this.vy,-320)
      this.y+=this.vy*DT+descent*DT*DT*.5
      this.vy=Math.min(956,this.vy+descent*DT)
    }
    if(!this.grounded&&this.vy>=-72){
      for(const t of stage.tiles){
        if(!over(this.x,t)||!carries(t))continue
        const now=high(t,time)
        if(this.py>high(t,time-DT)+.1||this.y+.1<now)continue
        this.grounded=t
        this.y=now
        this.land=clamp(this.vy/700)*.16
        this.vy=0
        this.spent=this.airStep=false
        if(this.land>.05)this.effect('land')
        break
      }
    }
    const stride=this.grounded&&!this.dash?Math.abs(this.x-this.px)/115:0
    this.run+=((stride?Math.min(1,Math.abs(this.vx)/runSpeed):0)-this.run)*.34
    if(Math.trunc((this.stride+stride)*2)!==Math.trunc(this.stride*2))this.effect('step')
    this.stride+=stride
  }
}
