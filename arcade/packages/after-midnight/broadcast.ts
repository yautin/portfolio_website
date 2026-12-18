import {clamp} from '../platform/math'
import {filter,line,smoothTo,hz} from '../audio/rack'
import type {Score} from '../audio/rack'

// Midnight Broadcast. Minor ninths in the harbour give way to a chromatic
// turnaround, then an octave answer at the peak of a sustained drift chain.
const harmony=[
  [38,53,57,60,64],[34,53,57,62,65],[41,53,57,60,67],[36,52,55,62,64],
  [31,50,53,58,65],[38,53,57,60,64],[34,53,57,62,65],[33,52,55,61,64]
]
const sequence=[0,1,2,3,0,1,4,7,1,3,0,5,4,6,3,7,0,1,2,3,5,6,4,7,4,6,0,5,1,3,4,7]
const tune=[
  [[0,76,4],[5,74,3],[9,69,2],[12,72,4]],[[2,69,2],[4,65,4],[10,67,2],[12,69,4]],
  [[0,72,6],[7,76,3],[11,77,2],[14,76,2]],[[2,74,6],[10,67,2],[13,64,3]],
  [[1,70,3],[5,69,2],[8,67,5],[14,65,2]],[[0,69,5],[7,72,2],[10,74,5]],
  [[0,77,4],[5,76,3],[10,74,4],[14,70,2]],[[2,73,2],[5,76,2],[8,81,4],[14,76,2]]
]
export const broadcast:Score=r=>{
  const ctx=r.ctx
  const engine=line(ctx,0,r.buses.fx)
  const engineFilter=filter(ctx,'lowpass',842,1.34)
  engineFilter.connect(engine)
  const pipes=[r.osc('bass',47),r.osc('wire',94),r.osc('sine',23),r.osc('lead',148)]
  pipes.forEach((osc,i)=>{
    osc.connect(line(ctx,[.68,.31,.32,.073][i],engineFilter))
    r.sustain(osc)
  })
  const chamber=line(ctx,0,r.room)
  engine.connect(chamber)
  const noiseLoop=(freq:number,q:number,bus:AudioNode)=>{
    const src=r.noiseSource()
    const amp=line(ctx,0,bus)
    const band=filter(ctx,'bandpass',freq,q)
    src.connect(band);band.connect(amp);r.sustain(src)
    return {gain:amp.gain,cut:band.frequency}
  }
  const tyre=noiseLoop(940,5.2,r.buses.fx)
  const air=noiseLoop(617,.61,r.buses.ambience)
  const rain=noiseLoop(4480,.72,r.buses.ambience)
  const intake=noiseLoop(223,.93,engine)
  let lastRpm=0
  let bpm=116,step=15/bpm
  return {
    get bpm(){return bpm},
    automate(frame,t){
      bpm=[116,131,103][frame.area]
      step=15/bpm
      const {rpm=.17,gas=0,speed=0,tunnel=false,skid=0}=frame
      const pitch=(19+rpm*94)*[1,1.17,.83][frame.model??0]
      const base=pitch*(1+.0033*Math.sin(t*37))
      const load=clamp(.34+.19*rpm+.29*gas-.15*speed+.072*skid)
      if(lastRpm-rpm>.031&&lastRpm>.72&&gas>.35){
        r.hiss(1450,t,.154,.064,.71,{bus:'fx',end:270})
      }
      lastRpm=rpm
      for(let i=0;i<pipes.length;i++)smoothTo(pipes[i].frequency,base*[1,2.009,.504,3.001][i],t,.025)
      smoothTo(engineFilter.frequency,394+gas*841+rpm*516,t)
      smoothTo(engine.gain,rpm?.111*load:0,t)
      smoothTo(intake.cut,91+rpm*339,t)
      smoothTo(intake.gain,.42+gas*.371,t)
      smoothTo(chamber.gain,tunnel?1.43:.132,t,.16)
      smoothTo(tyre.cut,639+skid*770+Math.sin(t*27)*62,t,.077)
      smoothTo(tyre.gain,skid*.176,t,.035)
      smoothTo(air.cut,273+speed*685,t)
      smoothTo(air.gain,.01+speed*.082,t)
      smoothTo(rain.gain,(.017+speed*.019)*(tunnel?.29:1),t)
    },
    beat(index,t,frame){
      const i=index%16,bar=Math.floor(index/16)%32
      const city=frame.area===1, ridge=frame.area===2
      const local=sequence[(bar+(city?8:ridge?18:0))%32],d=harmony[local]
      const transpose=[0,3,5][frame.area]
      const intensity=clamp(frame.energy*1.24)
      const half=(bar>=24&&bar<28)||(ridge&&bar<4)
      const lift=(bar%8>=6)
      const kick=city?[0,3,7,10,14].includes(i):(!half&&i%4===0)||(half&&(i===0||i===7||i===11))||(i===14&&bar%4===3)
      if(kick){
        r.tone(176,t,.303,.365,{end:45,attack:.001,decay:.19})
        r.tone(75,t,.324,.19,{end:43,attack:.003,decay:.26})
        r.hiss(4900,t,.034,.087,.99)
      }
      if((!half&&i%8===4)||(half&&i===8)){
        r.tone(258,t,.187,.137,{end:146,tone:'triangle',attack:.001})
        r.hiss(1986,t,.276,.218,.71,{end:970,attack:.001})
        r.hiss(6940,t+.006,.144,.103,.5,{pan:.12})
        r.hiss(2801,t+.033,.404,.108,.94,{pan:-.16,send:.38})
      }
      if(i%2===0||intensity>.47||lift){
        const accent=i%4===2
        const swing=i%2?.015:0
        r.hiss(8511-i*53,t+swing,accent?.172:.064,(accent?.074:i%2?.021:.037)*(.86+.31*intensity),.72,{pan:i%4<2?-.36:.41})
      }
      if(i===0&&bar%8===0)r.hiss(6913,t,2.4,.076,.67,{end:3200,pan:-.35})
      if(bar%8===7&&i>=12){
        r.hiss(1700,t,.14,(i-11)*.027,.92,{pan:(i-14)*.2})
        if(i%2)r.tone(196,t,.19,.054,{end:79,tone:'triangle'})
      }
      if(city&&[1,6,9,13].includes(i)){
        const b=d[0]+transpose+12
        r.note(b,t,step*2.42,.078,{tone:'wire',cut:i===6?3428:1471,pan:.24,send:.52})
      }
      if((ridge||frame.finale)&&[0,3,6,8,10,12,15].includes(i)){
        const j=[1,3,4,2,1,4,2,3][Math.floor(i/2)]
        r.note(d[j]+transpose+12,t,.664,.039,{tone:'glass',pan:.44*Math.cos(bar*1.99),send:.89})
      }
      const bass=city?[0,3,5,7,10,13,14]:half?[0,6,8,13]:[0,3,6,8,11,14]
      if(bass.includes(i)){
        const midi=d[0]+transpose+(i===6||i===14?12:0)
        r.note(midi,t+.013,step*(i%4?1.79:2.76),.18,{tone:'bass',cut:779+intensity*680,attack:.009,decay:.54})
        r.note(midi-12,t+.022,.278,.067)
      }
      if(i===0||i===8){
        d.slice(1).forEach((m,j)=>{
          const f=hz(m+transpose)
          const vol=(i===0?.043:.039)*(half?1.07:1)
          r.tone(f,t+j*.006,step*10.6,vol,{tone:'pad',pan:j%2?.51:-.51,attack:.117,vibrato:4,send:.55,decay:.61})
          r.tone(f*1.006,t+j*.006,step*10,.51*vol,{tone:'triangle',pan:j%2?-.63:.63,attack:.16,decay:.51})
        })
      }
      // Countermelody lights up with the first signal or near pass.
      if([2,5,7,10,13,15].includes(i)){
        const voice=d[1+[0,2,1,3,2,1,3,0][Math.floor(i/2)]]+12+transpose
        r.note(voice,t,step*1.64,.016+.045*intensity,{tone:'pluck',pan:Math.sin(index*.65)*.57,cut:3007,send:.86})
      }
      const phrase=tune[local].find(n=>n[0]===i)
      if(phrase&&(bar%8<6||lift)){
        const [,midi,n]=phrase
        const vol=.069+.032*intensity
        const f=hz(midi+transpose+((bar>=16&&bar<24)||ridge?0:-12))
        const length=(n+1.11)*step
        r.tone(f*.986,t,length,vol,{tone:ridge?'breath':city?'wire':'lead',end:f,cut:2200+intensity*2300,send:1.11,vibrato:8,attack:.025,decay:.59})
        r.tone(f*1.003,t+.018,length*1.11,.041,{tone:'pad',pan:.42,send:.72,attack:.044,decay:.62})
        if(intensity>.39){
          r.tone(f*2,t+.016,length*.99,.042*intensity,{tone:'glass',pan:-.38,send:1.12,attack:.022,decay:.56})
          r.tone(f*.5,t,length,.042*intensity,{tone:'wire',cut:2540,pan:.21})
        }
      }
    },
    play(event,t,pan,frame){
      const offset=[0,3,5][frame.area]
      const fx={bus:'fx' as const,pan}
      const chime=(m:number,at:number,d=.51,v=.108)=>{
        r.note(m+offset,at,d,v,{...fx,tone:'glass'})
        r.note(m+offset+12,at+.012,d*.6,v*.18,{...fx,tone:'sine'})
      }
      if(event==='go'||event==='count'){
        const go=event==='go'
        r.note(go?81:69,t,go?.45:.16,.103,{...fx,tone:'lead',attack:.003})
        r.hiss(2700,t,.1,.083,.7,fx)
      }else if(event==='scrape'||event==='stumble'){
        r.tone(160,t,.36,.256,{...fx,end:53,tone:'triangle',attack:.001})
        r.hiss(804,t,.479,.388,.67,{...fx,end:172})
        r.hiss(5312,t,.227,.169,.88,fx)
        for(let i=0;i<4;i++)r.hiss(3170-i*321,t+i*.059,.098,.083,2.6,fx)
      }else if(event==='near'||event==='pass'){
        r.hiss(217,t,.44,.158,.89,{...fx,attack:.12,end:1424})
        r.hiss(1512,t+.13,.512,.118,.89,{...fx,end:248})
        if(event==='near')chime(81,t+.12,.32,.074)
      }else if(event==='boost'){
        r.hiss(384,t,.92,.194,.68,{...fx,end:3704})
        r.tone(75,t,.84,.146,{...fx,tone:'bass',end:278,attack:.054})
      }else if(event==='gate'||event==='link'){
        const at=Math.max(t,Math.ceil(t/step)*step)
        const phrase=event==='link'?[74,77,81,86]:[69,74,81]
        phrase.forEach((m,j)=>chime(m,at+j*step*.48,.61,.091))
        r.hiss(4603,t,.306,.085,.79,fx)
      }else if(event==='win'||event==='lose'){
        const notes=event==='win'?[62,69,74,76,81,86]:[62,57,53,50]
        notes.forEach((m,j)=>chime(m,t+j*step,1.5,.12))
      }
    }
  }
}
