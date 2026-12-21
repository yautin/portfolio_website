import {draw,drawAmount,convert,schedule,type Draw} from './bank'
import {launch,refreshGates,step} from './battle'
import {activate,castHasTarget} from './combat'
import {catalogue,preview,refund,type Hero,type Path,type Counter} from './content'
import {bases,intervals,linkable,placeError} from './coverage'
import {dist,height,lanes,locationError,nearest,point,width,type Lane,type Vec} from './geometry'
import {fx,home,makeUnit,newWorld,policies,type Policy,type Unit,type World} from './world'

export type Command =
 | {type:'place';hero:Hero;p:Vec}
 | {type:'sell'|'captain';id:number}
 | {type:'upgrade';id:number;path:Path;tier:number}
 | {type:'move'|'perch'|'aim'|'patrol'|'beacon';id:number;p:Vec}
 | {type:'link';id:number;ally:number}
 | {type:'policy';id:number;policy:Policy}
 | {type:'draw';method:Draw}
 | {type:'recall';lane:Lane;counter?:Counter;second?:boolean}
 | {type:'cast';id:number;p:Vec;second:boolean}
 | {type:'launch'|'undo'}

export const findUnit=(w:World,id?:number)=>w.units.find(u=>u.id===id)
export function unitAt(w:World,p:Vec,extra=0){
  let closest:Unit|undefined,best=Infinity
  for(const u of w.units){
    const r=Math.min(dist(u,p),u.perch?dist(u.perch,p):Infinity)
    if(r<best&&r<=catalogue[u.hero].footprint+extra){best=r;closest=u}
  }
  return closest
}
export function validPlacement(w:World,cmd:Extract<Command,{p:Vec}>){
  const {p}=cmd
  if(!Number.isFinite(p.x+p.y)||p.x<0||p.y<0||p.x>width||p.y>height)return 'Outside field'
  if(cmd.type==='place')return placeError(w,cmd.hero,p)
  const u=findUnit(w,cmd.id)
  if(!u)return 'Unit missing'
  switch(cmd.type){
    case 'move':
      if(u.hero!=='Mito'||w.state!=='planning')return 'Between waves only'
      return placeError(w,u.hero,p,u.id)
    case 'perch':{
      if(u.hero!=='Vesper'||u.build[1]<3)return 'Needs Perch Swap'
      const radius=catalogue.Vesper.footprint
      return locationError(p,radius,[...bases(w,u.id),{x:u.x,y:u.y,radius}])
    }
    case 'beacon':
      if(u.hero!=='Atlas'||u.build[0]<4)return 'Needs Beacon Pair'
      return unitAt(w,p)?'':locationError(p,10)
    case 'aim':return u.hero==='Atlas'?'':'Needs Atlas'
    case 'patrol':return u.hero==='Zip'&&patrolAt(u,p)?'':'Choose a lit stretch'
    case 'cast':return castError(w,u,cmd.second)||(castHasTarget(w,u,p)?'':'No eligible target')
  }
}
export function patrolAt(u:Unit,p:Vec){
  const {lane,d,distance}=nearest(p)
  if(distance>50)return
  const span=intervals({...u,patrol:undefined},lane).find(s=>s.start<=d&&d<=s.end)
  if(span)return {...span,lane}
}
// Principal is released only after a successful purchase. A player cannot
// use the previewed credit itself to finance Direct Delivery.
export function purchase(w:World,u:Unit,path:Path,tier?:number){
  const offer=preview(u.hero,u.build,path,w.wallet,tier)
  const credit=u.hero==='Mito'&&path===0&&offer.candidate[0]===1&&!offer.lock?schedule(w,u).principal:0
  return {...offer,credit,balance:offer.balance+(offer.reason?0:credit)}
}
export const heatSink=(w:World)=>!w.heatSinkUsed&&w.units.some(u=>u.hero==='Helio'&&u.build[1]>=4)
export function castError(w:World,u:Unit,second:boolean){
  if(w.state!=='running')return 'Start the wave first'
  if(w.captain!==u.id||u.hero==='Mito')return 'Captain only'
  if(w.locked)return 'Cooling this wave'
  if(w.casts>=2)return 'No casts left'
  if(w.casts===1){
    if(w.time-w.castAt<4-1e-6)return 'Recovering'
    if(!second)return 'Confirm second cast'
  }else if(second)return 'First cast is free'
  return ''
}
function assign(w:World,cmd:Extract<Command,{type:'recall'}>){
  const {lane,counter,second}=cmd
  if(w.state!=='planning')return 'Between waves only'
  if(!lanes.includes(lane))return 'Choose a gate'
  const slot=second?1:0
  if(!counter){w.recall.splice(slot);return ''}
  const hero=w.available[counter]
  if(!hero)return 'Memory unavailable'
  if(second){
    if(!w.recall[0]||!w.units.some(u=>u.stats.secondGate))return 'Needs The Archivist'
    if(lane===w.recall[0].lane||counter===w.recall[0].counter)return 'Choose the other lane and a different memory'
  }else if(w.recall[1]&&(counter===w.recall[1].counter||lane===w.recall[1].lane))w.recall.splice(1)
  w.recall[slot]={lane,counter,hero,charges:3}
  refreshGates(w)
  return ''
}

/** The single writer. The controller queues intents, never prices or IDs to allocate.
 * Commands are validated in arrival order against the result of the previous one. */
function apply(w:World,cmd:Command):string {
  if(w.state!=='planning'&&w.state!=='running')return 'Run ended'
  const planning=w.state==='planning'
  if('p' in cmd){
    const error=validPlacement(w,cmd)
    if(error)return error
  }
  switch(cmd.type){
    case 'undo':return 'No planning changes'
    case 'launch':
      if(!planning)return 'Wave in progress'
      launch(w)
      return ''
    case 'draw':
      if(!drawAmount(w,cmd.method))return 'No payout available'
      draw(w,cmd.method)
      return ''
    case 'recall':return assign(w,cmd)
    case 'place':{
      const u=makeUnit(cmd.hero,cmd.p,w.nextId++)
      u.spent=catalogue[cmd.hero].price
      w.wallet-=u.spent
      w.units.push(u)
      if(planning&&!w.captain&&u.hero!=='Mito')w.captain=u.id
      if(u.hero==='Helio')u.links=linkable(w,u).slice(0,1).map(v=>v.id)
      fx(w,'place',u,u,.45,30,cmd.hero)
      return ''
    }
  }
  const u=findUnit(w,cmd.id)
  if(!u)return 'Unit missing'
  switch(cmd.type){
    case 'upgrade':{
      const next=purchase(w,u,cmd.path,cmd.tier)
      if(next.reason)return next.reason
      const cost=next.next.cost
      w.wallet-=cost
      u.spent+=cost
      u.stats=next.stats
      u.build=next.candidate
      u.evolvedAt=w.anim
      if(u.hero==='Mito'&&cmd.path===0&&cmd.tier===1)convert(w,u)
      if(u.hero==='Pip'&&cmd.path===2&&cmd.tier===4&&!planning&&w.recall[0]&&
          !w.units.some(v=>v!==u&&v.stats.charges))w.recall[0].charges++
      if(planning)refreshGates(w)
      fx(w,'evolve',u,u,.64,cmd.tier,u.hero)
      break
    }
    case 'sell':
      if(!planning)return 'Between waves only'
      if(u.hero==='Mito')return 'Mito stays for the run'
      w.wallet+=refund(u.spent)
      w.units=w.units.filter(v=>v!==u)
      if(w.captain===u.id)w.captain=w.units.find(v=>v.hero!=='Mito')?.id
      for(const ally of w.units){
        ally.links=ally.links.filter(id=>id!==u.id)
        if(ally.beaconId===u.id)ally.beaconId=undefined
      }
      refreshGates(w)
      fx(w,'sell',u,u)
      break
    case 'policy':
      if(!policies.includes(cmd.policy)||!u.stats.cycle)return 'No weapon'
      u.policy=cmd.policy
      break
    case 'link':{
      const i=u.links.indexOf(cmd.ally)
      if(!u.stats.links||!['Helio','Atlas'].includes(u.hero))return 'No link'
      if(i>=0){u.links.splice(i,1);break}
      const ally=linkable(w,u).find(v=>v.id===cmd.ally)
      if(!ally)return 'Ally out of reach'
      if(u.links.length>=u.stats.links)u.links.shift()
      u.links.push(ally.id)
      fx(w,'boost',u,home(ally),.45,0,u.hero)
      break
    }
    case 'aim':u.aim=Math.atan2(cmd.p.y-u.y,cmd.p.x-u.x);break
    case 'patrol':u.patrol=patrolAt(u,cmd.p);break
    case 'beacon':{
      const base=unitAt(w,cmd.p)
      u.beacon=point(base??cmd.p)
      u.beaconId=base?.id
      break
    }
    case 'perch':
      u.perch=point(cmd.p)
      u.atPerch=false
      break
    case 'move':
      Object.assign(u,point(cmd.p))
      for(const v of w.units)if(v.beaconId===u.id)v.beacon=point(u)
      break
    case 'captain':
      if(!planning||u.hero==='Mito')return 'Choose a fighter between waves'
      w.captain=u.id
      break
    case 'cast':
      if(!activate(w,u,cmd.p))return 'No eligible target'
      if(w.casts===1){
        if(heatSink(w))w.heatSinkUsed=true
        else w.heat++
      }
      w.castAt=w.time
      w.casts++
      fx(w,'cast',u,cmd.p,.52,37,u.hero)
      break
  }
  return ''
}

export class Battle {
  w:World
  private history:World[]=[]
  private before?:World
  constructor(seed?:number){this.w=newWorld(seed)}
  get canUndo(){return this.w.state==='planning'&&this.history.length>0}
  get canRetry(){return !!this.before&&['lost','running'].includes(this.w.state)}
  command(cmd:Command){
    if(cmd.type==='undo'&&this.canUndo){
      this.w=this.history.pop()!
      return ''
    }
    const prior=this.w.state==='planning'?structuredClone(this.w):undefined
    const reason=apply(this.w,cmd)
    if(!reason&&prior){
      if(cmd.type==='launch'){this.before=prior;this.history=[]}
      else this.history.push(prior)
    }
    return reason
  }
  advance(assist=false){
    step(this.w,assist)
    if(this.w.state==='planning')this.before=undefined
  }
  retry(){
    if(!this.canRetry)return false
    this.w=structuredClone(this.before!)
    this.before=undefined
    this.history=[]
    return true
  }
}
