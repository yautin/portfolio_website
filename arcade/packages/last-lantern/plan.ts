import {clamp} from '../platform/math'

export type Point={x:number;y:number}
export type Ground='tile'|'cloth'|'lift'|'break'|'bridge'|'spring'
export type Foe='mask'|'kite'|'archer'|'ward'|'heron'|'dancer'|'lion'
export type Lesson='walk'|'jump'|'strike'|'dash'|'echo'|'place'|'draw'|'parry'|'shrine'|'feather'|'crane'|'brittle'|'spring'|'arc'|'bell'|'wind'|'ward'|'lost'|'back'|'wait'|'rivals'|'thorns'|'veil'|'jumpLight'|'jumpBack'|'bound'|'opening'|'ready'|'up'|'again'
export type Platform={id:number;x:number;y:number;end:number;kind:Ground;phase:number;drop:number;light:boolean}
export type Barrier={x:number;y:number;knots:(Point&{cut:boolean})[];vow:boolean;opened:number;keepers?:Nest[]}
export type Nest=Point&{kind:Foe;tile:Platform}
export type Marker=Point&{tile:Platform}
export type Rest=Marker&{lit:boolean}
export type Shrine=Point&{plank:Platform;live:boolean}
export type Passage=Point&{to:number;lesson:Lesson}
export type BurstKind='cut'|'fire'|'leaf'|'mist'|'fall'|'parry'|'glint'|'flame'|'note'|'spark'|'dash'|'hurt'|'rise'
export type Burst=Point&{t:number;type:BurstKind;size:number;dir:number}
export const end=(t:Platform)=>t.end-t.x
export const high=(t:Platform,time:number)=>t.y+(t.kind==='lift'?Math.sin(time*1.86+t.phase)*37:0)
export const carries=(t:Platform)=>t.light&&t.drop<1
export const over=(x:number,t:Platform,r=12)=>x>=t.x-r&&x<=t.end+r
export const size=(x:number,y:number)=>Math.hypot(x,y)
export const dist=(a:Point,b:Point)=>size(a.x-b.x,a.y-b.y)
/** Closest point on a swept segment, including a stationary instant. */
export function crosses(p:Point,a:Point,b:Point,radius:number){
  const x=b.x-a.x,y=b.y-a.y
  const mix=clamp(((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y||1))
  return size(p.x-a.x-x*mix,p.y-a.y-y*mix)<=radius
}
export const guardian=(kind:Foe)=>kind==='heron'||kind==='dancer'||kind==='lion'

/** The score is built left to right. Positions on a roof are offsets from its
    left post. Rise is positive upwards. Sky paths never advance the cursor. */
export class Stage {
  tiles:Platform[]=[]
  main:Platform[]=[]
  gates:Barrier[]=[]
  nests:Nest[]=[]
  bells:Rest[]=[]
  cradles:Shrine[]=[]
  lessons:Passage[]=[]
  lights:Point[]=[]
  thorns:(Point&{width:number})[]=[]
  crane!:Point
  goal!:Point
  current!:Platform
  constructor(readonly level:number){}
  private tile(x:number,y:number,width:number,kind:Ground){
    const id=this.tiles.length
    const t={id,x,end:x+width,y,kind,drop:0,phase:id*2.631,light:kind!=='bridge'}
    this.tiles.push(t)
    return t
  }
  roof(width:number,gap=0,rise=0,kind:Ground='tile'){
    // A deployed span must meet both parapets without a fractional pit.
    const x=(this.current?.end||0)+(this.current?.kind==='bridge'?0:gap)
    const y=(this.current?.y||0)-rise
    this.current=this.tile(x,y,width,kind)
    this.main.push(this.current)
    return this
  }
  /** Short group of roofs. Entries are width, approach gap and elevation. */
  line(...tiles:[number,number,number?,Ground?][]){
    for(const t of tiles)this.roof(...t)
    return this
  }
  step(width:number,gap=0,rise=0){return this.roof(width,gap,rise,'cloth')}
  shelf(x:number,rise:number,width:number,kind:Ground='cloth'){
    const t=this.current
    this.tile(t.x+x,t.y-rise,width,kind)
    return this
  }
  at(x:number,up=0):Point{
    return {x:this.current.x+x,y:this.current.y-up}
  }
  guide(x:number,lesson:Lesson,span=520){
    const at=this.at(x)
    this.lessons.push({...at,to:at.x+span,lesson})
    return this
  }
  foe(x:number,kind:Foe='mask'){
    this.nests.push({...this.at(x),kind,tile:this.current})
    return this
  }
  bell(x=115){
    this.bells.push({...this.at(x),lit:false,tile:this.current})
    return this
  }
  memory(x:number,up=168){
    this.crane=this.at(x,up)
    return this
  }
  gate(x:number,...knots:(number|[number,number])[]){
    this.gates.push({...this.at(x),vow:!knots.length,opened:0,
      knots:knots.map(pos=>({...this.at(...(typeof pos==='number'?[pos,50] as [number,number]:pos)),cut:false}))})
    return this
  }
  duel(x:number){
    const keepers=this.nests.filter(f=>f.tile===this.current)
    if(!keepers.length)throw Error('A challenge gate needs an opponent')
    this.gate(x)
    this.gates.at(-1)!.keepers=keepers
    return this
  }
  hazard(x:number,width=120){
    this.thorns.push({...this.at(x),width})
    return this
  }
  /** The lantern on the cradle materialises a bridge over a real gap. */
  span(width:number){
    const at=this.at(end(this.current)-106)
    this.roof(width,0,0,'bridge')
    this.cradles.push({...at,plank:this.current,live:false})
    return this
  }
  // Ringing a string of chimes less than a second apart builds a phrase.
  chimes(x:number,count=5,separation=68,up=44,curve=0){
    for(let i=0;i<count;i++)this.lights.push(this.at(x+i*separation,up+Math.sin(Math.PI*i/(count-1))*curve))
    return this
  }
  close(){
    this.goal=this.at(end(this.current)-176)
    if(!this.crane)throw Error('Place a crane in this stage')
    this.lights=this.lights.filter(l=>dist(l,this.crane)>75)
    return this
  }
}
