import {clamp,approach,smooth,mix,rng,DT} from '../platform/math'
import type {Controls,Cue,Launch,Preferences,Result,ScoreDisplay,SoundFrame} from '../platform/types'
import {Track,courses,models} from './routes'

export type CarState={
  s:number; u:number; speed:number; slip:number; yaw:number; steer:number; roll:number
  brake:number; jet:number; hit:number; slide:number; gear:number; rpm:number; gas:number
}

export const idle=():CarState=>({
  s:0,u:0,speed:0,slip:0,yaw:0,steer:0,roll:0,brake:0,jet:0,hit:0,slide:0,gear:1,rpm:.16,gas:0
})
export function interpolate(a:CarState,b:CarState,t:number){
  const pose=idle()
  for(const key of Object.keys(pose) as (keyof CarState)[]) pose[key]=mix(a[key],b[key],t)
  return pose
}

type Motorist={s:number,u:number,start:number; lane:number; speed:number; type:number; passed:boolean; lastContact:number}
function trafficFor(track:Track){
  const r=rng(track.course.seed)
  const cars:Motorist[]=[]
  // Leave a passing lane. Neighbouring cars may bunch, but never cover all three.
  for(let s=300;s<track.length;s+=track.course.spacing*(.8+.5*r())){
    const lane=(Math.floor(3*r())-1)*4.5
    const v=16+6*r()
    cars.push({s,start:s,lane,u:lane,speed:v,type:Math.floor(6*r()),passed:false,lastContact:-4})
  }
  return cars
}

export type DrivePrefs=Pick<Preferences,'assist'|'throttle'|'sensitivity'>
export class Race {
  track:Track
  vehicle:typeof models[number]
  car=idle()
  previous=idle()
  traffic:Motorist[]
  state:'playing'|'won'|'lost'='playing'
  ticks=-144
  elapsed=0
  charge=.34
  combo=1
  drifting=false
  points=0
  driftPoints=0
  link=0
  energy=0
  passCount=0
  crashCount=0
  note=''
  noteTime=0
  private gearTimer=0
  private linkedSide=0
  private lastDrift=0
  private impactLock=0
  private burnout=false
  private heldBoost=false
  caught=0
  nextSignal=0
  private lastGate=0
  private grip=1
  constructor(public launch:Launch,private cue:Cue,track=new Track(courses[launch.level])){
    this.track=track
    this.vehicle=models[launch.vehicle]
    this.traffic=trafficFor(this.track)
  }
  noteFor(text:string,t=1.2){
    this.note=text
    this.noteTime=t
  }
  get limit(){ return this.track.course.cutoff }
  get target(){return this.track.course.target}
  private impact(side:number,magnitude:number,traffic=false){
    const car=this.car
    const strength=clamp(magnitude*.07,.16,1)
    car.slip=-side*(2.4+4*strength)
    car.yaw=-side*(.035+.085*strength)
    car.steer=0
    this.grip=1
    if(this.impactLock>0)return
    car.speed*=traffic?.51:.59-.29*strength
    car.hit=strength
    this.impactLock=traffic?.7:.48
    this.crashCount++
    this.charge=Math.max(0,this.charge*.74-.04)
    this.energy*=.34
    this.link=0
    this.combo=1
    this.burnout=false
    this.cue(traffic?'stumble':'scrape',side)
    this.noteFor(traffic?'Contact':'Barrier',.8)
  }
  private engine(keys:Controls,prefs:DrivePrefs,dt:number){
    const v=this.vehicle,c=this.car
    const gas=Math.max(prefs.throttle?1:0,keys.up)
    const brake=keys.down
    c.gas=gas*(1-brake)
    c.brake=approach(c.brake,Math.max(brake,keys.a*.84),19,dt)
    if(keys.b&&!this.heldBoost&&this.charge>.11&&c.speed>4) {
      this.burnout=true
      this.cue('boost')
    }
    this.heldBoost=!!keys.b
    if(!keys.b||this.charge<=0||brake)this.burnout=false
    if(this.burnout)this.charge=clamp(this.charge-.323*dt)
    c.jet=approach(c.jet,this.burnout?1:0,this.burnout?12:5,dt)
    const grade=this.track.at(c.s).grade
    const ratio=c.speed/v.top
    const force=(this.impactLock>0?.38:1)*v.power*(c.gas*(this.gearTimer>0?.57:1)-ratio*ratio*.82)+c.jet*12.4
    const scrub=c.slide*(.7+1.5*keys.a)+Math.abs(c.slip)*.056
    const roll=1.28+1.3*(1-gas)+ratio*ratio*.8
    c.speed=clamp(c.speed+dt*(force-roll-scrub-21*brake-10*grade),0,v.top+15)
    this.gearTimer-=dt
    const shifts=[0,11,20,30,41,51,75]
    const wheel=c.speed*v.shift
    if(this.gearTimer<=0&&wheel>shifts[c.gear]){
      c.gear++
      this.gearTimer=.135
    }else if(c.gear>1&&wheel<shifts[c.gear-1]-2.6){
      c.gear--
      this.gearTimer=.06
    }
    const idleSpeed=c.gear===1?.165:.556
    const relative=(wheel-shifts[c.gear-1])/(shifts[c.gear]-shifts[c.gear-1])
    c.rpm=approach(c.rpm,clamp(mix(idleSpeed,.98,relative)+.08*c.slide+.038*c.gas,.15,1),13,dt)
  }

  /** A damped lateral tyre force in road coordinates. In a slide the body can
      rotate beyond the velocity vector. Countersteering catches the rear. */
  private wheels(keys:Controls,prefs:DrivePrefs,dt:number){
    const c=this.car, v=this.vehicle
    const raw=clamp((keys.right-keys.left)*prefs.sensitivity,-1,1)
    const steer=raw?raw:0
    const k=this.track.at(c.s).k
    const load=c.speed*c.speed*k
    const pace=smooth(3,22,c.speed)
    const corner=clamp(load/14,-1,1)
    const reversing=raw*c.yaw<-.045
    const handbrake=keys.a*smooth(9,20,c.speed)*clamp(Math.abs(steer)*1.22+Math.abs(c.yaw)*2.3+Math.abs(corner))
    const drop=clamp(handbrake+smooth(23,41,Math.abs(load))*.36*pace)
    this.grip=approach(this.grip,1-drop*.72,drop>.6?7.5:((reversing?4.3:2.8)*v.catch),dt)
    c.steer=approach(c.steer,steer,((!steer||reversing)?11:6.6)*v.yaw,dt)
    const angle=clamp(c.steer*.65+corner*.58,-1,1)
    const slide=clamp((1-this.grip)/.72)
    const lock=(pace*.62+.38)*c.steer
    const traction=(24+7*pace)*v.grip*(1-slide*.22)
    const assist=prefs.assist?.25:.04
    const correction=(assist+(slide*.31))*load
    const edge=this.track.half(c.s)-1.06
    const avoid=prefs.assist?Math.sign(c.u)*smooth(.69,.98,Math.abs(c.u)/edge)*3.1:0
    const lateral=lock*traction+correction-load-avoid
    const drag=mix(2.45,1.98,slide)*v.catch
    c.slip=clamp(c.slip+dt*(lateral-c.slip*drag),-c.speed*.38,c.speed*.38)
    const direction=Math.atan2(c.slip,Math.max(c.speed,15))
    const driftAngle=(angle*.48+c.yaw*.18)*slide*v.yaw
    c.yaw=approach(c.yaw,clamp(direction+.074*c.steer+driftAngle,-.72,.72),mix(10,5,slide)*v.catch,dt)
    c.roll=approach(c.roll,clamp((-load*.0014-c.steer*.025),-.052,.052),5,dt)
    c.slide=slide
    c.u+=c.slip*dt
    c.s+=Math.sqrt(Math.max(0,c.speed**2-c.slip**2))*dt/(1-clamp(c.u*k,-.09,.09))
    // Use projected half length as well as width to catch a sideways tail.
    const boundary=edge-Math.abs(Math.sin(c.yaw))*1.24
    if(Math.abs(c.u)>boundary){
      const side=Math.sign(c.u)
      c.u=side*(boundary-.10)
      this.impact(side,Math.abs(c.slip)+Math.abs(c.yaw)*6)
    }
  }
  private passTraffic(){
    const c=this.car
    for(const obj of this.traffic){
      obj.s=obj.start+this.elapsed*obj.speed
      if(c.s<obj.s-7||c.s>obj.s+13)continue
      const lateral=obj.u-c.u
      const separation=Math.abs(lateral)
      const delta=obj.s-c.s
      const footprint=1.92+Math.abs(c.yaw)*.67
      if(Math.abs(delta)<4.18&&separation<footprint){
        obj.passed=true
        const side=Math.abs(obj.u)>3&&Math.abs(lateral)<1.32?Math.sign(obj.u):Math.sign(lateral)||Math.sign(c.u)||1
        if(this.elapsed-obj.lastContact>.69)this.impact(side,Math.max(3,Math.abs(c.speed-obj.speed)*.67),true)
        if(Math.abs(delta)>3.49&&separation<1.812){
          // Keep longitudinal contact at the bumpers. A strike transfers
          // momentum without teleporting the driver across a lane.
          const rear=delta>0
          c.s=obj.s+(rear?-4.19:4.19)
          c.speed=rear?Math.min(c.speed,obj.speed*.91):Math.max(c.speed,obj.speed*1.04)
          if(rear)c.slip=-side*7.4
        }else{
          c.u=obj.u-side*(footprint+.08)
          c.slip=-side*3.3
        }
        obj.lastContact=this.elapsed
      }
      if(!obj.passed&&obj.s<c.s){
        obj.passed=true
        const close=separation<3.42&&c.speed-obj.speed>7
        this.cue(close?'near':'pass',clamp(lateral/4,-1,1))
        if(close){
          this.points+=150*this.combo
          this.charge=clamp(this.charge+.16)
          this.energy=clamp(this.energy+.18)
          this.passCount++
          this.noteFor('Close call  +'+150*this.combo)
        }
      }
    }
  }
  private score(){
    const c=this.car
    this.drifting=this.impactLock<=0&&Math.abs(c.yaw)>.14&&c.speed>15&&c.slide>.26
    if(this.drifting){
      const side=Math.sign(c.yaw)
      if(this.link>0&&side!==this.linkedSide&&this.elapsed-this.lastDrift>.58){
        this.combo=Math.min(5,this.combo+1)
        this.cue('link')
        this.noteFor('Linked  ×'+this.combo,1.05)
        this.lastDrift=this.elapsed
        this.linkedSide=side
      }
      if(!this.link){
        this.lastDrift=this.elapsed
        this.linkedSide=side
      }
      this.link=2.55
      const reward=clamp((Math.abs(c.yaw)-.1)*1.83,.15,.82)*(c.speed/39)
      const credit=DT*reward*330*this.combo
      this.points+=credit
      this.driftPoints+=credit
      if(!this.burnout)this.charge=clamp(this.charge+DT*(.09+reward*.25))
      this.energy=clamp(this.energy+DT*(.15+reward*.32))
    }else{
      this.link=Math.max(0,this.link-DT)
      if(!this.link)this.combo=1
      this.energy=Math.max(0,this.energy-(this.link?.019:.055)*DT)
    }
    const signal=this.track.course.signals[this.nextSignal]
    if(signal&&c.s>=signal[0]){
      this.nextSignal++
      if(Math.abs(c.u-signal[1])<3.15){
        this.caught++
        this.charge=clamp(this.charge+.26)
        this.points+=275*this.combo
        this.energy=clamp(this.energy+.25)
        this.cue('gate',signal[1]/6)
        this.noteFor('Signal locked',.85)
      }else if(this.track.course.required>this.caught){
        this.noteFor('Signal missed',.85)
      }
    }
    const gate=Math.floor(clamp(c.s/this.track.length)*4)
    if(gate>this.lastGate&&gate<4){
      this.lastGate=gate
      if(this.noteTime<.1)this.noteFor(gate*25+'%  ·  '+Math.round(this.limit-this.elapsed)+'s left',1.65)
    }
  }
  step(keys:Controls,prefs:DrivePrefs){
    if(this.state!=='playing')return
    this.ticks++
    this.previous={...this.car}
    if(this.ticks<=0){
      this.car.rpm=approach(this.car.rpm,.15+keys.up*.48,6,DT)
      if(this.ticks===0)this.cue('go')
      else if(this.ticks%48===0)this.cue('count')
      return
    }
    this.elapsed=this.ticks*DT
    this.impactLock=Math.max(0,this.impactLock-DT)
    this.noteTime-=DT
    this.car.hit=Math.max(0,this.car.hit-2.6*DT)
    for(let j=0;j<2;j++){
      this.engine(keys,prefs,DT*.5)
      this.wheels(keys,prefs,DT*.5)
    }
    this.passTraffic()
    this.score()
    if(this.car.s>=this.track.length||this.elapsed>=this.limit){
      const clear=this.car.s>=this.track.length&&this.driftPoints>=this.target&&this.caught>=this.track.course.required
      this.state=clear?'won':'lost'
      this.cue(clear?'win':'lose')
    }
  }
  hud():ScoreDisplay{
    const c=this.car
    let msg=this.noteTime>0?this.note:''
    if(this.ticks<=0)msg=String(Math.max(1,Math.ceil(-this.ticks/48)))
    else if(this.elapsed<.6)msg='GO'
    else if(c.speed<2)msg='Accelerate'
    const turn=this.track.at(c.s+Math.max(c.speed*1.42,43)).h-this.track.at(c.s).h
    const signal=this.track.course.signals[this.nextSignal]
    return {signals:this.caught,signal:signal?[signal[0]-c.s,signal[1]-c.u]:undefined,time:this.elapsed,score:Math.floor(this.target?this.driftPoints:this.points),progress:clamp(c.s/this.track.length),message:msg,
      speed:Math.round(c.speed*3.6),boost:this.charge,rpm:c.rpm,gear:c.gear,
      combo:this.combo,sliding:this.drifting,chain:this.link/2.55,limit:this.limit,charge:this.burnout,turn}
  }
  sound():SoundFrame{
    const c=this.car
    return {area:this.track.area(c.s),model:this.launch.vehicle,finale:this.launch.level===9,energy:this.energy,rpm:c.rpm,gas:c.gas,
      skid:clamp(c.slide*Math.abs(c.yaw)*2.5),speed:c.speed/60,tunnel:this.track.tunnel(c.s)}
  }
  result():Result{
    const e=this.track.course
    const gold=e.target?this.driftPoints>=e.gold:this.elapsed<=e.gold
    const silver=e.target?this.driftPoints>=e.silver:this.elapsed<=e.silver
    return {score:Math.floor(this.target?this.driftPoints:this.points),time:this.elapsed,medal:this.state==='won'?(gold?3:silver?2:1):0}
  }
}
