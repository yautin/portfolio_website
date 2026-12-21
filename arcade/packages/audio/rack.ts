import {clamp,rng} from '../platform/math'
import type {AudioSettings,DriverCue,SoundFrame} from '../platform/types'

export const hz=(midi:number)=>440*2**((midi-69)/12)
export type Timbre='sine'|'triangle'|'square'|'sawtooth'|'glass'|'pluck'|'pad'|'lead'|'bass'|'wire'|'bow'|'breath'
export type Bus='fx'|'music'|'ambience'
type Voice={
  tone?:Timbre;end?:number;attack?:number;pan?:number;bus?:Bus;cut?:number;send?:number;vibrato?:number;decay?:number
}
export type Instrument={
  bpm:number
  // Optional post-limiter trim for scores with a dense engine bed.
  softTrim?:number
  dispose?:()=>void
  beat:(step:number,t:number,frame:SoundFrame)=>void
  play:(event:DriverCue,t:number,pan:number,frame:SoundFrame)=>void
  automate:(frame:SoundFrame,t:number)=>void
}
export type Score=((rack:Rack)=>Instrument)&{
  // Optional, non-blocking pickup. The engine owns the signal for the
  // whole session, including restarts that share the same audio context.
  prepare?:(ctx:BaseAudioContext,signal:AbortSignal,enabled:boolean)=>void
}
const waves={
  glass:[1,.08,.018,.159,0,.02,.055,.009],
  pluck:[1,.62,.22,.18,.114,.091,.043,.12,.014,.006,.012,.024],
  wire:[.68,.22,.32,.47,.09,.16,.17,.042,.033,.101,.018,.03,.011,.008,.022],
  pad:[1,.36,.191,.087,.06,.045,.016,.009,.007,.004],
  lead:[1,.484,.31,.18,.093,.12,.05,.068,.041,.04,.007,.012,.009],
  bass:[1,.68,.32,.1,.03,.06,.02],
  bow:[1,.57,.413,.26,.09,.15,.238,.038,.046,.021,.015,.011,.023,.018,.022,.009],
  breath:[1,.181,.26,.018,.071,.012,.002]
}

export function line(ctx:BaseAudioContext,amount:number,dest?:AudioNode){
  const bus=ctx.createGain()
  bus.gain.value=amount
  if(dest)bus.connect(dest)
  return bus
}
export function filter(ctx:BaseAudioContext,type:BiquadFilterType,cut:number,q=.68){
  const f=ctx.createBiquadFilter()
  f.type=type; f.frequency.value=cut; f.Q.value=q
  return f
}
export function smoothTo(param:AudioParam,value:number,t:number,rate=.042){
  param.setTargetAtTime(value,t,rate)
}

/** Audio graph for one play session. Nothing is instantiated on the launcher.
    A BaseAudioContext allows identical instrument code in offline mix tests. */
export class Rack {
  master:GainNode
  buses:Record<Bus,GainNode>
  room:GainNode
  echo:GainNode
  duck:GainNode
  private output:GainNode
  private clip:DynamicsCompressorNode
  private noise:AudioBuffer
  private bank=new Map<string,PeriodicWave>()
  private loops:AudioScheduledSourceNode[]=[]
  private rng=rng(6502)
  private score:Instrument
  private beatAt=0
  private step=0
  musicEnabled=true
  private initial=true
  private done=false
  private last:SoundFrame={area:0,energy:0}
  constructor(public ctx:BaseAudioContext,compose:Score,dest:AudioNode=ctx.destination){
    this.output=line(ctx,.91,dest)
    const limiter=ctx.createDynamicsCompressor()
    limiter.threshold.value=-6.4
    limiter.knee.value=3
    limiter.ratio.value=14
    limiter.attack.value=.002
    limiter.release.value=.112
    limiter.connect(this.output)
    this.clip=ctx.createDynamicsCompressor()
    this.clip.threshold.value=-17
    this.clip.knee.value=12
    this.clip.ratio.value=2.64
    this.clip.attack.value=.006
    this.clip.release.value=.18
    this.clip.connect(limiter)
    const hp=filter(ctx,'highpass',32)
    hp.connect(this.clip)
    this.master=line(ctx,0,hp)
    this.duck=line(ctx,1,this.master)
    this.buses={music:line(ctx,1,this.duck),fx:line(ctx,1,this.master),ambience:line(ctx,1,this.master)}
    this.noise=this.buffer(2.84,1,()=>this.rng()*2-1)
    const room=ctx.createConvolver()
    const tail=1.94
    room.buffer=this.buffer(tail,2,(sec)=>Math.min(1,sec*220)*(this.rng()*2-1)*((1-sec/tail)**3.6))
    this.room=line(ctx,.38,room)
    room.connect(this.buses.fx)
    // Filtered stereo cross-delay. Returns are pre-fader at each source.
    this.echo=line(ctx,.319)
    const l=ctx.createDelay(1),r=ctx.createDelay(1)
    l.delayTime.value=.259
    r.delayTime.value=.388
    const merger=ctx.createChannelMerger(2)
    this.echo.connect(l)
    this.echo.connect(r)
    l.connect(merger,0,0)
    r.connect(merger,0,1)
    const tape=filter(ctx,'lowpass',3400)
    merger.connect(tape)
    tape.connect(this.buses.music)
    tape.connect(line(ctx,.349,this.echo))
    const hall=ctx.createConvolver()
    hall.buffer=room.buffer
    tape.connect(hall)
    hall.connect(line(ctx,.52,this.buses.music))
    for(const [name,amplitudes] of Object.entries(waves)){
      const real=new Float32Array(amplitudes.length+1)
      const imag=Float32Array.from([0,...amplitudes])
      this.bank.set(name,ctx.createPeriodicWave(real,imag))
    }
    this.score=compose(this)
    this.beatAt=ctx.currentTime+.04
  }
  private buffer(seconds:number,channels:number,f:(t:number)=>number){
    const b=this.ctx.createBuffer(channels,Math.ceil(this.ctx.sampleRate*seconds),this.ctx.sampleRate)
    for(let c=0;c<channels;c++){
      const vals=b.getChannelData(c)
      for(let i=0;i<vals.length;i++)vals[i]=f(i/this.ctx.sampleRate)
    }
    return b
  }
  settings(p:AudioSettings,time=this.ctx.currentTime){
    this.musicEnabled=!p.mute&&p.master>0&&p.music>0
    const level=(v:number)=>clamp(v)**1.43
    const set=(param:AudioParam,v:number)=>{
      if(this.initial)param.setValueAtTime(v,time)
      else smoothTo(param,v,time,.018)
    }
    if(this.score.softTrim!==undefined)set(this.output.gain,.91*(p.soft?this.score.softTrim:1))
    set(this.master.gain,p.mute?0:level(p.master)*.91)
    for(const k of ['music','fx','ambience'] as const)set(this.buses[k].gain,level(p[k]))
    this.initial=false
    this.clip.threshold.setTargetAtTime(p.soft?-25:-17,time,.03)
    this.clip.ratio.setTargetAtTime(p.soft?5.8:2.64,time,.03)
  }
  osc(wave:Timbre,f:number){
    const o=this.ctx.createOscillator()
    const periodic=this.bank.get(wave)
    if(periodic)o.setPeriodicWave(periodic)
    else o.type=wave as OscillatorType
    o.frequency.value=f
    return o
  }
  noiseSource(){
    const source=this.ctx.createBufferSource()
    source.buffer=this.noise
    source.loop=true
    return source
  }
  track<T extends AudioScheduledSourceNode>(source:T):T{
    this.loops.push(source)
    return source
  }
  sustain(source:AudioScheduledSourceNode){
    this.track(source).start()
  }
  send(input:AudioNode,dest:AudioNode,amount:number){
    input.connect(line(this.ctx,amount,dest))
  }
  pan(input:AudioNode,pan:number,dest:AudioNode){
    const p=this.ctx.createStereoPanner()
    p.pan.value=clamp(pan,-1,1)
    input.connect(p)
    p.connect(dest)
    return p
  }
  private envelope(t:number,d:number,level:number,input:AudioNode,params:Voice){
    const a=t+(params.attack??.006)
    const amp=this.ctx.createGain()
    amp.gain.setValueAtTime(.00001,t)
    amp.gain.linearRampToValueAtTime(level,a)
    const sustain=t+d*(params.decay??.34)
    if(sustain>a)amp.gain.exponentialRampToValueAtTime(level*.58,sustain)
    amp.gain.exponentialRampToValueAtTime(.00003,Math.max(a+.009,t+d))
    input.connect(amp)
    const bus=params.bus??'music'
    const output=params.pan?this.pan(amp,params.pan,this.buses[bus]):amp
    if(!params.pan)amp.connect(this.buses[bus])
    if(params.send&&bus==='music')this.send(output,this.echo,params.send)
    else if(params.send&&bus==='fx')this.send(output,this.room,params.send)
    return amp
  }
  tone(f:number,t:number,d:number,level:number,p:Voice={}){
    if(level<.0001||d<=0)return
    const o=this.osc(p.tone??'sine',f)
    if(p.end){
      o.frequency.setValueAtTime(f,t)
      o.frequency.exponentialRampToValueAtTime(p.end,t+Math.min(d*.63,.24))
    }
    if(p.vibrato){
      const lfo=this.osc('sine',4.83)
      const mod=line(this.ctx,p.vibrato)
      lfo.connect(mod)
      mod.connect(o.detune)
      lfo.start(t)
      lfo.stop(t+d+.018)
    }
    let source:AudioNode=o
    if(p.cut){
      const f=filter(this.ctx,'lowpass',p.cut)
      o.connect(f)
      source=f
    }
    this.envelope(t,d,level,source,p)
    o.start(t)
    o.stop(t+d+.018)
  }
  note(midi:number,t:number,d:number,level:number,p:Voice={}){
    this.tone(hz(midi),t,d,level,p)
  }
  hiss(cut:number,t:number,d:number,level:number,q=.72,p:Voice={}){
    if(level<.0001)return
    const src=this.noiseSource(), filterNode=filter(this.ctx,'bandpass',cut,q)
    if(p.end){
      filterNode.frequency.setValueAtTime(cut,t)
      filterNode.frequency.exponentialRampToValueAtTime(p.end,t+d*.8)
    }
    src.connect(filterNode)
    this.envelope(t,d,level,filterNode,p)
    src.start(t,this.rng()*1.8)
    src.stop(t+d+.017)
  }
  /** Schedule notes on the sample clock with a short lookahead, independent
      of the renderer's frame rate. Skip expired beats after a context stall. */
  update(frame:SoundFrame,time=this.ctx.currentTime){
    this.last=frame
    if(this.done)return
    this.score.automate(frame,time)
    const seconds=15/this.score.bpm
    if(this.beatAt<time-.03)this.beatAt=time+.017
    while(this.beatAt<=time+.118){
      this.score.beat(this.step++,this.beatAt,frame)
      this.beatAt+=seconds
    }
  }
  cue(event:DriverCue,pan=0,time=this.ctx.currentTime){
    if(this.done)return
    const t=time+.006
    if(event==='scrape'||event==='hurt'||event==='stumble'){
      this.duck.gain.cancelScheduledValues(t)
      this.duck.gain.setTargetAtTime(.46,t,.026)
      this.duck.gain.setTargetAtTime(1,t+.127,.156)
    }
    this.score.play(event,t,pan,this.last)
    if(event==='win'||event==='lose'){
      this.done=true
      for(const source of this.loops)source.stop(t+.42)
      this.score.automate({area:this.last.area,energy:0,speed:0,rpm:0,gas:0},t+.013)
      smoothTo(this.buses.ambience.gain,.001,t,.053)
      smoothTo(this.buses.music.gain,.001,t,.17)
    }
  }
  destroy(){
    const t=this.ctx.currentTime
    this.master.disconnect()
    this.score.dispose?.()
    for(const source of this.loops){
      source.stop(t+.005)
      source.disconnect()
    }
    this.loops=[]
    this.echo.disconnect()
    this.room.disconnect()
    this.bank.clear()
  }
}
