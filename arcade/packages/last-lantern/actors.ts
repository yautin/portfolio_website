import {DT,approach,clamp,mix,smooth} from '../platform/math'
import type {Point,Nest,Foe,BurstKind} from './plan'
import {guardian,dist,crosses,high} from './plan'
import type {Keeper} from './keeper'
import type {Wake} from './flame'
import type {DriverCue} from '../platform/types'

type Act='dormant'|'hunt'|'tell'|'strike'|'spent'|'stunned'|'shift'|'gone'
type Pattern='thrust'|'dive'|'shoot'|'sweep'|'fan'|'storm'
export type Shot=Point&{vx:number;vy:number;life:number;reflected:boolean;home:Actor}
type Arena={
  hpMax:number
  p:Keeper;shots:Shot[];assist:boolean;elapsed:number;clock:number
  noise:(e:DriverCue,x:number)=>void
  emit:(type:BurstKind,pos:Point,size?:number,dir?:number)=>void
  hurt:(sign:number)=>void
  reward:(foe:Actor)=>void
  parry:(where:Point)=>void
}
const life:Record<Foe,number>={mask:2,kite:2,archer:2,ward:3,heron:14,dancer:18,lion:36}
const timing:Record<Pattern,[number,number,number]>={
  thrust:[.69,.26,.75],dive:[.85,.44,.98],shoot:[.74,.19,.86],sweep:[.82,.37,1.15],
  fan:[.88,.3,.8],storm:[.94,.38,.71]
}
const vows:Pattern[][]=[['sweep','thrust','shoot'],['fan','dive','thrust','sweep'],['storm','dive','sweep','thrust','fan']]
function selectPattern(a:Actor):Pattern{
  switch(a.kind){
    case 'heron':return a.round%3===1?'dive':'thrust'
    case 'dancer':return a.round%3===2?'thrust':a.round%3===0?'fan':'sweep'
    case 'lion':return vows[a.phase][a.round%vows[a.phase].length]
    case 'kite':return 'dive'
    case 'archer':return 'shoot'
    case 'ward':return 'sweep'
    default:return 'thrust'
  }
}

export class Actor {
  readonly elite:boolean
  readonly kind:Foe
  readonly total:number
  hp=0;phase=0;round=0
  state:Act='dormant'
  move:Pattern='thrust'
  x=0;y=0;dir=-1
  progress=0;elapsed=0;duration=1
  wound=0;block=0
  origin:Point={x:0,y:0};aim:Point={x:0,y:0}
  facing=-1
  struck=false
  bound=false
  hitByLight=false
  hitByBlade=false
  constructor(readonly nest:Nest){
    this.kind=nest.kind
    this.elite=guardian(nest.kind)
    this.total=life[nest.kind]
    this.reset()
  }
  reset(){
    this.x=this.nest.x
    this.y=this.nest.y-(this.kind==='kite'?138:0)
    this.hp=this.total
    this.bound=this.kind==='lion'
    this.phase=this.round=this.wound=this.block=0
    this.hitByBlade=this.hitByLight=false
    this.act('dormant',1)
  }
  get chest(){return {x:this.x,y:this.y-(this.elite?78:43)}}
  get distance(){return this.elite?132:97}
  get guard(){return this.kind==='ward'&&(this.state==='hunt'||this.state==='tell'||this.state==='strike')}
  get flying(){return this.kind==='kite'}
  private act(next:Act,seconds:number){
    this.state=next
    this.progress=this.elapsed=0
    this.duration=seconds
  }
  get armoured(){
    return this.elite&&(this.bound||!['spent','stunned'].includes(this.state))
  }
  harm(game:Arena,damage:number,force=false){
    if(this.hp<=0||this.state==='shift')return
    const at=this.chest
    if(!force&&(this.armoured||this.guard&&this.dir===Math.sign(game.p.x-this.x))){
      this.block=.22
      game.emit('spark',at,.75)
      game.noise('block',this.x)
      return
    }
    if(this.bound&&force){
      this.bound=false
      game.emit('glint',this.chest,2.1)
      game.noise('shatter',this.x)
    }
    const boundary=this.kind==='lion'?(2-this.phase)*12:0
    this.hp=Math.max(boundary,this.hp-damage)
    this.wound=.19
    game.noise('hit',this.x)
    game.emit('cut',at,force?1.4:1,-this.dir)
    if(!this.elite&&!this.flying){
      const t=this.nest.tile
      this.x=clamp(this.x+Math.sign(this.x-game.p.x)*(force?66:42),t.x+44,t.end-44)
    }
    if(this.hp<=0){
      this.act('gone',1)
      game.emit('leaf',at,this.elite?3:1.6)
      game.noise('shatter',this.x)
      game.reward(this)
    }else if(boundary&&this.hp===boundary){
      this.phase++
      this.round=0
      this.bound=true
      // Recompose the arena on each vow and give a small reprieve.
      game.p.hp=Math.min(game.hpMax,game.p.hp+1)
      this.origin={x:this.x,y:this.y}
      this.aim={x:game.p.x<this.nest.x?this.nest.x+211:this.nest.x-246,y:this.nest.y}
      this.act('shift',1.71)
      game.shots.length=0
      game.emit('rise',at,2)
      game.noise('bell',this.x)
    }else if(force||!this.elite&&!this.guard)this.act('stunned',force?(this.elite?1.12:.88):.32)
  }
  private threaten(g:Arena){
    const p=g.p
    const [tell]=timing[this.move]
    const t=this.nest.tile
    this.act('tell',tell*(g.assist?1.26:1)*(1-this.phase*.08))
    this.origin={x:this.x,y:this.y}
    this.dir=this.facing=p.x<this.x?-1:1
    const reach=this.elite?428:222
    const dx=this.move==='dive'?p.x+this.dir*48:this.x+this.dir*reach
    this.aim={x:clamp(dx,t.x+46,t.end-46),y:t.y}
    if(this.move==='shoot'||this.move==='fan'||this.move==='storm')this.aim=p.chest
    if(this.move==='sweep')this.aim={x:this.x+this.dir*(this.elite?247:168),y:t.y}
    this.struck=false
    g.noise('warn',this.x)
  }
  private fire(g:Arena){
    const src=this.chest
    const a=Math.atan2(this.aim.y-src.y,this.aim.x-src.x)
    const count=this.move==='storm'?3:this.move==='fan'?1:0
    for(let i=-count;i<=count;i++){
      const theta=a+i*.237
      const speed=(this.elite?468:423)*(g.assist?.77:1)
      g.shots.push({...src,vx:Math.cos(theta)*speed,vy:Math.sin(theta)*speed,life:2.32,home:this,reflected:false})
    }
    g.noise('strike',this.x)
  }
  private attack(g:Arena){
    if(this.struck)return
    if(['shoot','fan','storm'].includes(this.move)){
      this.struck=true
      this.fire(g)
      return
    }
    const p=g.p
    const sweeping=this.move==='sweep'
    const reach=sweeping?(this.elite?247:168):this.elite?106:68
    const contact=sweeping?this.y-29:this.y-48
    const dx=(p.x-this.x)*this.dir
    if(dx<-34||dx>reach+19||Math.abs(p.y-46-contact)>(sweeping?55:61))return
    if(p.dash)return
    this.struck=true
    if(p.parrying){
      this.harm(g,3,true)
      g.parry(p.palm)
    }else g.hurt(this.dir)
  }
  private advance(g:Arena){
    const {tile:t}=this.nest
    const u=this.progress
    const p=g.p
    const pDir=p.x<this.x?-1:1
    const gap=Math.abs(p.x-this.x)
    const retreat=this.state==='spent'||this.state==='stunned'
    if(this.state==='shift'){
      this.x=mix(this.origin.x,this.aim.x,smooth(.18,.83,u))
      this.y=this.aim.y-Math.sin(Math.PI*u)*87
      if(u>=1)this.act('hunt',.34)
    }else if(this.state==='hunt'){
      this.dir=pDir
      const next=selectPattern(this)
      const range=next==='thrust'?(this.elite?325:182):next==='sweep'?(this.elite?193:128):this.flying?335:530
      if(gap>range-.5&&this.kind!=='archer'&&!this.flying){
        this.x=clamp(this.x+pDir*DT*(this.elite?171:89),t.x+58,t.end-58)
      }
      if(gap<=range&&u>=1&&Math.abs(p.y-t.y)<223){
        this.move=next
        this.threaten(g)
      }
    }else if(this.state==='tell'){
      if(this.move==='dive'&&this.elite)this.y=this.origin.y-Math.sin(u*Math.PI*.5)*146
      if(u>=1){
        this.origin={x:this.x,y:this.y}
        this.act('strike',timing[this.move][1])
      }
    }else if(this.state==='strike'){
      if(this.move==='thrust'||this.move==='dive'){
        const dive=this.move==='dive'
        const v=smooth(0,dive?.92:.88,u)
        this.x=mix(this.origin.x,this.aim.x,v)
        this.y=mix(this.origin.y,this.aim.y,dive?Math.sin(Math.PI*.5*v):v)
      }
      this.attack(g)
      if(u>=1&&this.state==='strike')this.act('spent',timing[this.move][2]*(1-this.phase*.09)+(this.elite?.304:0))
    }else if(retreat){
      if(this.flying){
        this.y=approach(this.y,t.y-138,4,DT)
        this.x=approach(this.x,this.nest.x,1.64,DT)
      }else this.y=approach(this.y,t.y,10,DT)
      if(u>=1){
        this.round++
        this.act('hunt',.12)
      }
    }
  }
  tick(game:Arena,wake?:Wake){
    if(this.hp<=0)return
    const p=game.p
    this.elapsed+=DT
    this.progress=clamp(this.elapsed/this.duration)
    this.wound=Math.max(0,this.wound-DT)
    this.block=Math.max(0,this.block-DT)
    if(!wake)this.hitByLight=false
    if(!p.striking)this.hitByBlade=false
    const at=this.chest
    if(wake&&!this.hitByLight&&crosses(at,wake.from,wake.to,this.elite?75:63)){
      this.hitByLight=true
      this.harm(game,wake.strength,true)
    }
    if(this.hp<=0||Math.abs(p.x-this.x)>1240)return
    if(this.state==='dormant'){
      if(Math.abs(p.x-this.x)>571)return
      this.act('hunt',.372)
    }
    if(this.flying&&this.state==='hunt')this.y=high(this.nest.tile,game.clock)-143+Math.sin(game.clock*3.8)*13
    if(p.striking&&!this.hitByBlade&&dist(at,p.chest)<this.distance+25&&
       (this.x-p.x)*p.facing>-52&&Math.abs(at.y-p.y+50)<94){
      // Contact on a live blade belongs to the parry check.
      if(this.state!=='strike'||!p.parrying){
        this.hitByBlade=true
        this.harm(game,p.chain===2?2:1)
      }
    }
    if(this.hp>0)this.advance(game)
    if(this.elite&&this.hp>0&&this.state!=='strike'&&!p.dash&&!p.hurt&&
        Math.abs(this.y-p.y)<73&&Math.abs(this.x-p.x)<83){
      // Separate the pair after a crossing. A dash or jumping over a
      // lunge can still change sides. Keep both inside the playing space.
      const side=p.x<this.x?-1:1
      const lane=this.nest.tile
      const stop=clamp(p.x,lane.x+35,lane.end-166)
      const left=clamp(this.x+83*side,lane.x+35,lane.end-166)
      if(side*(left-this.x)>=82){
        p.x=left
        if(Math.sign(p.vx)!==side)p.vx=0
      }else this.x=stop-83*side
    }
  }
}

export function projectiles(g:Arena,wake?:Wake){
  const p=g.p
  for(let i=g.shots.length-1;i>=0;i--){
    const bolt=g.shots[i],from={x:bolt.x,y:bolt.y}
    bolt.life-=DT
    bolt.x+=bolt.vx*DT
    bolt.y+=bolt.vy*DT
    if(bolt.reflected){
      if(crosses(bolt.home.chest,from,bolt,65)){
        bolt.home.harm(g,3,true)
        bolt.life=0
      }
    }else if(wake&&crosses(bolt,wake.from,wake.to,37)){
      g.emit('spark',bolt,.78)
      bolt.life=0
    }else if(!p.dash&&crosses(p.chest,from,bolt,p.parrying?73:39)){
      if(p.parrying){
        const d=Math.max(15,dist(bolt.home.chest,bolt))
        bolt.vx=(bolt.home.x-bolt.x)*768/d
        bolt.vy=(bolt.home.chest.y-bolt.y)*768/d
        bolt.reflected=true
        bolt.life=1.82
        g.parry(bolt)
      }else{
        bolt.life=0
        g.hurt(Math.sign(bolt.vx))
      }
    }
    if(bolt.life<=0)g.shots.splice(i,1)
  }
}
