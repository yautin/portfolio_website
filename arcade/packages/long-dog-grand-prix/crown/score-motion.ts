import {filter,line,smoothTo,type Rack} from '../../audio/rack'
import {clamp,smooth} from '../../platform/math'
import type {SoundFrame} from '../../platform/types'
import {machines} from './fleet'

// Separate acoustic profiles from steering. Borrowing a tram should sound
// like a tram, even when the driver normally rides a bike. Harmonics cover
// two revolutions. The transmission and intake reuse the existing voices.
const motors={
 colomba:{ratio:1,level:.072,cut:620,belt:1.992,intake:1,partials:[.25,1,.24,.51,.11,.32,.13,.24,.08,.13,.067,.14,.04,.07]},
 firefly:{ratio:1.47,level:.068,cut:1040,belt:2.52,intake:1,partials:[.09,1,.1,.78,.06,.57,.12,.46,.12,.12,.03,.22,.05,.1]},
 bramble:{ratio:.84,level:.08,cut:490,belt:1.992,intake:1,partials:[.63,1,.56,.41,.43,.28,.31,.37,.24,.22,.13,.1,.12,.09]},
 // Two electric motors. A round orbital hum, then the lower alternating
 // pulse of the tram with higher gear whine under traction.
 orbit:{ratio:1.72,level:.05,cut:817,belt:2.996,intake:.32,partials:[.23,1,.035,.18,.019,.055,.02,.144,.01,.044]},
 dingding:{ratio:.96,level:.074,cut:760,belt:3.96,intake:.63,partials:[.085,1,.2,.17,.4,.61,.06,.32,.02,.22,.045,.074]},
 // A rasp under the ninja bike's throttle and a soft, low bakery runabout.
 kage:{ratio:1.34,level:.073,cut:1165,belt:2.98,intake:.77,partials:[.12,.82,.49,1,.06,.33,.28,.26,.156,.25,.09,.14,.03,.08]},
 shortcake:{ratio:1.148,level:.063,cut:593,belt:1.496,intake:.96,partials:[.52,1,.07,.35,.36,.078,.17,.293,.07,.142,.042,.054]}
} satisfies Record<(typeof machines)[number]['key'],{
 ratio:number;level:number;cut:number;belt:number;intake:number;partials:number[]
}>

// One patch of broadband scrub and two different tyre resonances. A pair
// of lightly detuned squeals carry the steering load above the engine.
function tyres(r:Rack,noise:AudioBufferSourceNode){
 const {ctx,buses}=r
 const road=filter(ctx,'bandpass',1480,1.32)
 const grip=line(ctx,0)
 const centre=r.pan(grip,0,buses.fx)
 const scrub=filter(ctx,'bandpass',515,6)
 const inside=line(ctx,0)
 const left=r.pan(inside,0,buses.fx)
 const bite=filter(ctx,'bandpass',1330,19)
 const outside=line(ctx,0)
 const right=r.pan(outside,0,buses.fx)
 noise.connect(road).connect(grip)
 noise.connect(scrub).connect(inside)
 noise.connect(bite).connect(outside)

 // Friction pulls the pitch around slightly, even at a constant lock.
 // Compensate for the smaller fraction of noise passed at higher rates.
 const rubber=r.osc('wire',600),mate=r.osc('sine',693)
 const squeal=line(ctx,0,left),second=line(ctx,0,right)
 const shoulder=filter(ctx,'lowpass',47)
 const scale=Math.sqrt(ctx.sampleRate/48000)
 noise.connect(shoulder)
 shoulder.connect(line(ctx,1120*scale)).connect(rubber.frequency)
 shoulder.connect(line(ctx,730*scale)).connect(mate.frequency)
 rubber.connect(filter(ctx,'lowpass',1660)).connect(squeal)
 mate.connect(second)
 r.sustain(rubber)
 r.sustain(mate)

 let slideAt=-1,fullAt=-1,active=false
 return (frame:SoundFrame,t:number,travel:number,u:number,contact:number)=>{
  const skid=clamp(frame.skid||0),brake=clamp(frame.brake||0)
  // Set release targets once, then leave the silent graph alone.
  if(!active&&!skid&&!brake)return
  active=!!(skid||brake)
  if(skid&&slideAt<0)slideAt=t
  else if(!skid)slideAt=-1
  // A short pitch drop at turn-in settles into a sound that climbs with
  // the actual sparks, even when another turbo is pinning energy at one.
  const heat=frame.driftStage===undefined?frame.energy:frame.driftStage/3
  const pan=clamp(frame.pan||0,-1,1)
  const load=Math.abs(pan)
  const onset=slideAt<0?0:1-smooth(.062,.303,t-slideAt)
  const slip=skid*contact
  // Only ease the whistle back after the Royal spark has rung out.
  if(heat<1||!skid)fullAt=-1
  else if(fullAt<0)fullAt=t
  const pressure=slip*(fullAt<0?1:1-.21*smooth(.78,2,t-fullAt))
  const ripple=Math.sin(.93*travel+.95*Math.sin(.26*travel))+.53*Math.sin(1.42*travel)
  const pitch=306+174*u+155*heat+170*load
  smoothTo(centre.pan,pan*.45,t)
  // The richer left voice needs less width than its sine partner.
  smoothTo(left.pan,pan*.45-.21,t)
  smoothTo(right.pan,pan*.45+.43,t)
  smoothTo(grip.gain,(.048*slip+.032*brake*u*contact)*(1+.16*heat+.094*ripple),t,.022)
  smoothTo(road.frequency,1020+635*u+359*heat+176*ripple,t,.027)
  smoothTo(inside.gain,slip*(.231+.047*heat+.04*ripple),t,.028)
  smoothTo(scrub.frequency,pitch*.706+36*ripple,t,.019)
  smoothTo(outside.gain,slip*(.164+.048*heat-.023*ripple),t,.025)
  smoothTo(bite.frequency,pitch*1.96-75*ripple,t,.023)
  smoothTo(rubber.frequency,pitch+237*onset+14*ripple,t,.026)
  smoothTo(squeal.gain,pressure*(.064+.011*heat+.007*ripple+.012*load),t,.024)
  smoothTo(mate.frequency,pitch*1.109+145*onset-11*ripple,t,.031)
  smoothTo(second.gain,pressure*(.032+.007*heat-.004*ripple),t,.027)
 }
}

export function motion(r:Rack){
 const {ctx,buses}=r
 const noise=r.noiseSource()
 const engine=r.osc('bass',21),gearbox=r.osc('wire',80)
 const intake=filter(ctx,'bandpass',440,1.26)
 const exhaust=filter(ctx,'lowpass',370)
 const drive=line(ctx,0)
 const belt=line(ctx,.1,exhaust)
 const rasp=line(ctx,.24,exhaust)
 const motor=r.pan(drive,0,buses.ambience)
 engine.connect(exhaust).connect(drive)
 gearbox.connect(belt)
 noise.connect(intake).connect(rasp)
 // Filtered early reflections stay in the ambience fader, including in
 // solo music and effects tests. The shared room returns through effects.
 const stone=line(ctx,0)
 drive.connect(stone)
 for(const side of [-1,1]){
  const reflection=ctx.createDelay(.2)
  reflection.delayTime.value=side<0?.072:.117
  const wall=filter(ctx,'bandpass',side<0?580:940,.65)
  stone.connect(reflection).connect(wall)
  r.pan(wall,side*.79,buses.ambience)
 }
 const air=filter(ctx,'bandpass',550,1.16)
 const breeze=line(ctx,0)
 const sail=r.pan(breeze,0,buses.ambience)
 noise.connect(air).connect(breeze)
 const surf=filter(ctx,'lowpass',1410)
 const spray=line(ctx,0)
 const foam=ctx.createDelay(.15)
 foam.delayTime.value=.052
 noise.connect(foam).connect(surf).connect(spray)
 r.pan(spray,-.56,buses.ambience)
 const road=filter(ctx,'bandpass',310,1.22)
 const tread=line(ctx,0,buses.ambience)
 noise.connect(road).connect(tread)
 const stems=filter(ctx,'bandpass',2100,1.28)
 const brush=line(ctx,0)
 const verge=r.pan(brush,0,buses.ambience)
 noise.connect(stems).connect(brush)
 const slide=tyres(r,noise)
 for(const source of [engine,gearbox,noise])r.sustain(source)

 let gear=0,shiftAt=-1,model=-1,site=-1,lastBird=-3
 let previousTime=0,travel=0
 return (frame:SoundFrame,t:number)=>{
  const type=frame.model??Math.max(0,model)
  const car=motors[machines[type]?.key??'colomba']
  if(type!==model){
   const amplitudes=Float32Array.from([0,...car.partials])
   engine.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(amplitudes.length),amplitudes))
   model=type
  }
  // Calls stay on the scenery fader. The cooldown also covers reversing
  // repeatedly across the Wood boundary.
  if(frame.area===1&&site!==1&&t-lastBird>2){
   lastBird=t
   for(const [i,f] of [1450,1820,1690].entries()){
    const at=t+.13+i*.112
    r.tone(f,at,.155,.023,{bus:'ambience',pan:-.68+i*.07,end:i===2?1120:f*1.29,attack:.017})
   }
  }
  site=frame.area
  const speed=clamp(frame.speed||0,0,49)
  const u=clamp(speed/36)
  // Crownpaw's gas and rpm channels carry turbo thrust and wing deployment.
  const wing=clamp(frame.rpm||0),boost=clamp(frame.gas||0)
  // A short jump, open edge and glider all take the wheels off the
  // road. A recorded pose contains the same suspension height.
  const wheels=clamp(frame.roadContact??1)*(1-wing)
  const brake=clamp(frame.brake||0),grass=clamp(frame.offRoad||0)*wheels
  const throttle=clamp(frame.throttle??u)*(1-brake)
  const pan=clamp(frame.pan||0,-1,1)
  const load=Math.max(throttle,boost)
  // Separate upshift and downshift gates keep the clutch from chattering
  // when speed hovers around a threshold through a turn.
  if(wheels>.5&&t-shiftAt>.225){
   const previous=gear
   if(speed>[13,23,33,50][gear])gear++
   else if(speed<[-1,10,20,30][gear])gear--
   if(previous!==gear)shiftAt=t
  }
  const shift=1-smooth(.019,.153,t-shiftAt)
  const rev=36+speed*[4.25,2.97,2.39,1.9][gear]+10*load+8*boost-6*shift
  // The lower tyre rumble and the swish of stems move at different rates
  // per metre. Both stop on a stationary kart and fade out under a wing.
  travel+=speed*clamp(t-previousTime,0,.1)
  previousTime=t
  const tufts=grass?Math.sin(1.17*travel+1.44*Math.sin(.65*travel))+.61*Math.sin(2.15*travel):0
  const blades=grass?Math.sin(1.83*travel+.8*tufts):0
  const contact=grass*Math.sqrt(u)*smooth(0,4,speed)
  const flutter=1+.008*Math.sin(27*t)+.014*Math.sin(5.1*t)+.014*contact*tufts
  const rpm=rev*car.ratio*flutter*(1-.48*wing)
  const power=(.38+.44*u+.25*load+.176*boost)*(1-.82*wing)*(1-.31*shift)
  smoothTo(engine.frequency,rpm*.5,t,.039)
  smoothTo(gearbox.frequency,rpm*car.belt,t,.052)
  smoothTo(belt.gain,.045+.095*load+.042*boost,t,.036)
  smoothTo(intake.frequency,2.9*rpm+201+315*load,t)
  smoothTo(rasp.gain,car.intake*(.16+.27*load+.16*boost),t)
  smoothTo(exhaust.frequency,188+car.cut*(.24+.23*u+.56*load)+270*boost,t,.061)
  smoothTo(drive.gain,car.level*power,t,.037)
  smoothTo(motor.pan,pan*.16,t,.051)
  smoothTo(stone.gain,frame.tunnel?.81:0,t,.17)

  slide(frame,t,travel,u,wheels*(1-.78*grass))
  smoothTo(tread.gain,.017*u*wheels+contact*(.102+.034*tufts),t,.021)
  smoothTo(road.frequency,258+264*u+grass*(53*tufts-115),t,.026)
  smoothTo(brush.gain,contact*(.079+.021*tufts+.018*blades),t,.015)
  smoothTo(stems.frequency,1420+1260*u+282*blades,t,.017)
  smoothTo(verge.pan,.5*pan+.13*blades,t,.042)
  smoothTo(breeze.gain,.027*u+.086*wing+.014*boost,t,.087)
  smoothTo(air.frequency,433+speed*11+284*wing,t,.103)
  smoothTo(sail.pan,wing*(.29-.24*pan),t,.137)
  smoothTo(spray.gain,frame.area===3?.071:frame.area===4?.034:0,t,.43)
 }
}
