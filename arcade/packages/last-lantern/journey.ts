import {neutral} from '../input/controls'
import {DT,clamp} from '../platform/math'
import type {Controls,Cue,DriverCue,Launch,Result,ScoreDisplay,SoundFrame} from '../platform/types'
import {Actor,projectiles,type Shot} from './actors'
import {Flame,type Wake} from './flame'
import {Keeper,type Motion} from './keeper'
import {crosses,type Burst,type BurstKind,type Lesson,type Marker,type Point,type Stage} from './plan'
import {areaOf,chapters} from './chapters'
import {stages} from './stages'

export class Journey {
  stage:Stage
  p=new Keeper(e=>this.motion(e))
  lamp=new Flame()
  foes:Actor[]
  elite?:Actor
  shots:Shot[]=[]
  bursts:Burst[]=[]
  rest:Marker
  safe:Marker
  memory=false
  taken=new Set<Point>()
  ticks=0;clock=0;cost=0
  assist=false;hpMax=5
  private reserve=3
  ending=0;won=false
  score=0;streak=0;note=0
  falls=0;deaths=0;hits=0;kills=0;parries=0
  impact=0;pause=0
  previous=neutral()
  notice='';duration=0
  constructor(readonly launch:Launch,private cue:Cue,stage?:Stage){
    this.stage=stage??stages[launch.level]()
    this.foes=this.stage.nests.map(n=>new Actor(n))
    this.elite=this.foes.find(f=>f.elite)
    this.safe=this.rest={tile:this.stage.main[0],x:206,y:this.stage.main[0].y}
    this.p.reset(this.rest.tile,this.rest.x,0)
    this.lamp.hold(this.p)
  }
  get elapsed(){return this.ticks*DT+this.cost}
  get area(){return areaOf(this.launch.level)}
  get boss(){
    return this.elite&&this.elite.hp>0&&this.elite.state!=='dormant'&&Math.abs(this.p.x-this.elite.x)<952?this.elite:undefined
  }
  get next(){return this.stage.gates.find(g=>!g.opened)}
  get nearby(){
    const {p}=this
    return this.foes.find(f=>f.hp>0&&Math.abs(p.x-f.x)<535)
  }
  noise(e:DriverCue,x:number){this.cue(e,clamp((x-this.p.x)/494,-1,1))}
  emit(type:BurstKind,pos:Point,size=1,dir=1){
    if(this.bursts.length>60)this.bursts.shift()
    this.bursts.push({x:pos.x,y:pos.y,t:this.clock,type,size,dir})
  }
  private motion(name:Motion){
    const p=this.p
    if(name==='jump')this.emit(p.rise>1?'rise':'mist',p,1,p.facing)
    if(name==='dash')this.emit('dash',p.chest,1,p.facing)
    if(name==='land')this.emit('mist',p,p.land*9,p.facing)
    if(name==='strike')for(const f of this.foes)f.hitByBlade=false
    if(name==='step'&&p.run>.9)this.emit('mist',p,.37,p.facing)
    this.cue(name)
  }
  private title(text:string,time=1.31){
    this.notice=text
    this.duration=time
  }
  parry(at:Point){
    this.parries++
    this.score+=175
    this.p.invuln=.485
    this.p.guard=0
    this.p.slash=.114
    this.p.spent=false
    this.pause=.07
    this.impact=.18
    this.title('Parried',.72)
    this.cue('parry')
    this.emit('parry',at,1.36)
  }
  reward(f:Actor){
    this.kills++
    this.score+=f.elite?1200:165
    this.pause=f.elite?.123:.039
    this.impact=.15
    if(f.elite){
      this.shots.length=0
      this.title(f.kind==='lion'?'The last vow fades':'The way opens',1.8)
    }
  }
  hurt(sign:number){
    const p=this.p
    if(p.invuln||p.dead||p.dash)return
    this.hits++
    p.invuln=this.assist?2.1:1.4
    p.hurt=.225
    p.vx=sign*155
    p.vy=-203
    p.grounded=undefined
    p.slash=p.dash=p.guard=0
    this.streak=0
    p.hp--
    this.cue('hurt')
    this.emit('hurt',p.chest,1,sign)
    this.impact=.286
    this.pause=.048
    if(!p.hp)this.faint()
  }
  private faint(){
    this.deaths++
    this.p.dead=.82
    this.shots=[]
    this.title('The bell calls you back',1.47)
    this.cue('faint')
  }
  private restore(){
    const p=this.p
    const revive=p.hp<=0
    if(revive){
      for(const f of this.foes){
        if(f.nest.x>this.rest.x-214&&f.hp>0)f.reset()
      }
      this.safe=this.rest
      p.hp=this.hpMax
      this.reserve=3
      if(this.launch.trial)this.cost+=3
    }
    p.reset(this.safe.tile,this.safe.x,this.clock)
    this.lamp.hold(p)
    this.shots=[]
    for(const t of this.stage.tiles)t.drop=0
    this.emit('fire',p.chest,1.9)
    this.cue('light')
  }
  private recover(){
    const p=this.p
    const footing=p.grounded
    if(footing?.kind==='tile'&&p.x>footing.x+22&&p.x<footing.end-22&&
       !this.stage.thorns.some(h=>p.x>=h.x-66&&p.x<h.x+h.width+66)){
      this.safe={tile:footing,x:clamp(p.x,footing.x+49,footing.end-49),y:footing.y}
    }
    const ground=this.stage.main.find(t=>t.end>=p.x)??this.stage.current
    if(p.y>Math.max(ground.y,this.safe.y)+285){
      this.falls++
      p.dead=.393
      this.streak=0
      if(!this.assist)p.hp--
      this.cue('stumble')
      if(!p.hp)this.faint()
    }
  }
  private unlock(wake?:Wake){
    for(const g of this.stage.gates){
      if(g.opened)continue
      if(wake)for(const knot of g.knots){
        if(knot.cut||!crosses(knot,wake.from,wake.to,62))continue
        knot.cut=true
        this.emit('cut',knot,1.6,this.p.facing)
        this.emit('glint',knot,1.2)
        this.noise('shatter',knot.x)
        this.score+=130
      }
      const clear=g.keepers?!this.foes.some(f=>g.keepers!.includes(f.nest)&&f.hp>0):this.elite?.hp===0
      if(g.vow?clear:g.knots.every(k=>k.cut)){
        g.opened=this.clock
        this.emit('fire',{x:g.x,y:g.y-80},2.38)
        this.noise('gate',g.x)
        this.title(g.vow?'The gate is clear':'Unbound',1.17)
        this.impact=.16
      }
    }
  }
  private collect(wake?:Wake){
    const p=this.p,stage=this.stage
    const from={x:p.px,y:p.py-50}
    const pick=(pt:Point,r:number)=>crosses(pt,from,p.chest,r)||(wake&&crosses(pt,wake.from,wake.to,r))
    if(!this.memory&&pick(stage.crane,48)){
      this.memory=true
      this.score+=750
      this.cue('memory')
      this.title('Memory found',1.97)
      this.emit('leaf',stage.crane,1.9)
    }
    for(const l of stage.lights){
      if(this.taken.has(l)||Math.abs(l.x-p.x)>980&&!wake||!pick(l,49))continue
      this.taken.add(l)
      this.streak=this.note?this.streak+1:1
      this.note=.96
      this.score+=15*Math.min(7,this.streak)
      this.emit('note',l,.83)
      this.noise('pass',l.x)
    }
    for(const b of stage.bells){
      if(b.lit||p.x<b.x-18||p.x>b.x+84||Math.abs(p.y-b.y)>225)continue
      this.emit('fire',{x:b.x,y:b.y-104},1.8)
      this.cue('bell')
      this.title('Checkpoint',1)
      b.lit=true
      if(b.x>this.rest.x){
        this.rest=b
        p.hp=this.hpMax
        this.reserve=3
      }
    }
    if(p.x>=stage.goal.x-42&&!this.next&&Math.abs(p.y-stage.goal.y)<189){
      this.ending=DT
      this.emit('rise',stage.goal,2.4)
      this.cue('win')
      this.title('Bell restored',1.62)
    }
  }
  step(k:Controls,prefs:{assist:boolean}){
    if(this.won)return
    if(this.ending){
      this.clock+=DT
      this.ending+=DT
      // Settle from the final leap under gravity. The clock is already frozen.
      this.p.move(this.stage,neutral(),this.previous,this.clock,this.assist)
      this.lamp.step(this.p,this.stage)
      if(this.ending>1.21||this.ending>.32&&k.a&&!this.previous.a)this.won=true
      this.previous=k
      return
    }
    this.ticks++
    const p=this.p
    if(prefs.assist!==this.assist){
      this.assist=prefs.assist
      this.hpMax=this.assist?8:5
      if(p.hp){
        if(this.assist)p.hp+=this.reserve
        else{
          this.reserve=Math.min(3,p.hp-1)
          p.hp-=this.reserve
        }
      }
    }
    if(this.pause>0){this.pause-=DT;return}
    this.clock+=DT
    this.impact=Math.max(0,this.impact-DT)
    this.note=Math.max(0,this.note-DT)
    this.duration=Math.max(0,this.duration-DT)
    while(this.bursts.length&&this.clock-this.bursts[0].t>1.26)this.bursts.shift()
    if(p.dead){
      p.dead=Math.max(0,p.dead-DT)
      if(!p.dead)this.restore()
      this.previous=k
      return
    }
    for(const tile of this.stage.tiles){
      if(tile.drop>0){
        tile.drop+=DT*(this.assist?.49:.79)
        if(tile.drop>3.36)tile.drop=0
      }
    }
    p.move(this.stage,k,this.previous,this.clock,this.assist)
    if(k.d>.2&&this.previous.d<=.2&&!p.hurt){
      const cue=this.lamp.action(p,this.stage)
      if(cue){
        this.cue(cue)
        this.emit('glint',this.lamp,.87)
      }
    }
    this.previous=k
    const wake=this.lamp.step(p,this.stage)
    if(wake?.arrived){
      this.emit(wake.renew?'parry':'fire',p.chest,wake.renew?1.6:1)
      this.cue(wake.renew?'link':'light')
      if(wake.renew){
        this.score+=42
        if(p.grounded)this.title('Dash restored',.6)
      }
    }
    for(const foe of this.foes)foe.tick(this,wake)
    projectiles(this,wake)
    this.unlock(wake)
    if(p.dead)return
    for(const h of this.stage.thorns){
      if(p.x>h.x-6&&p.x<h.x+h.width+6&&p.y>h.y-34&&p.y<h.y+10)this.hurt(-p.facing)
    }
    if(!p.dead)this.recover()
    if(!p.dead)this.collect(wake)
  }
  lesson():Lesson|undefined{
    const {stage,p,lamp,next}=this
    if(this.duration||p.dead||this.ending)return
    if(this.boss){
      if(this.boss.bound)return 'bound'
      return this.boss.armoured?'ready':'opening'
    }
    const near=stage.cradles.find(c=>p.x>c.x-385&&p.x<c.plank.end)
    if(near)return near.live?undefined:'shrine'
    if(next?.keepers&&next.x-p.x<450)return 'rivals'
    if(next&&!next.vow&&p.x>next.knots[0].x-438){
      const left=next.knots.find(k=>!k.cut)!
      const last=next.knots.findLast(k=>!k.cut)!
      if(lamp.mode==='return')return
      if(lamp.mode==='held'){
        if(left.y<next.y-117)return p.x>left.x+6?'jumpBack':'jumpLight'
        if(p.x>left.x+6)return 'lost'
        return next.knots.length>1?'echo':'place'
      }
      if(lamp.x>left.x+40&&p.x>left.x)return 'back'
      if(lamp.x<last.x-40&&p.x<last.x)return 'arc'
      if(!crosses(left,lamp,p.chest,62))return left.y<next.y-117?'jumpBack':'wait'
      return 'draw'
    }
    if(this.launch.trial)return
    if(p.airStep&&!p.grounded)return 'again'
    const hint=stage.lessons.find(h=>p.x>=h.x&&p.x<h.to)
    if(!hint||hint.lesson==='draw')return
    if(hint.lesson==='wind'){
      if(this.memory)return
      if(p.airStep)return 'again'
      return lamp.mode==='held'?'wind':'up'
    }
    if(hint.lesson==='place'&&lamp.mode!=='held')return 'arc'
    if(hint.lesson==='crane'&&this.memory)return
    return hint.lesson
  }
  hud():ScoreDisplay{
    const {lamp,p,boss}=this
    return {
      time:this.elapsed,progress:clamp(p.x/this.stage.goal.x),score:this.score,
      message:this.duration?this.notice:'',caption:this.lesson(),hearts:p.hp,health:this.hpMax,
      found:this.memory,combo:this.note?this.streak:0,
      light:lamp.mode==='held'?'In hand':lamp.mode==='set'?'Placed':'Returning',
      boss:boss?boss.hp/boss.total:undefined,vow:boss?.phase,
      charge:!p.spent&&!p.dashLock,signal:lamp.mode==='set'?[lamp.x-p.x,lamp.y-p.y]:undefined
    }
  }
  sound():SoundFrame{
    const f=this.nearby
    return {area:this.area,energy:clamp(this.p.run*.43+(f?.3:0)+(this.boss?.29:0)),
      speed:this.p.run,pan:clamp((this.lamp.x-this.p.x)/485,-1,1),finale:!!this.boss,
      danger:f?.state==='tell'?f.progress:0,model:this.lamp.mode==='set'?1:0}
  }
  result():Result{
    const t=this.elapsed
    const fast=t<=chapters[this.launch.level].par
    const medal=this.won?1+Number(fast)+Number(this.memory):0
    return {time:t,medal,memory:this.memory,trialTime:this.launch.trial?t:undefined,
      score:this.score+Math.max(0,1000-100*this.falls-125*this.deaths)+Math.round(Math.max(0,200-t)*5)}
  }
}
