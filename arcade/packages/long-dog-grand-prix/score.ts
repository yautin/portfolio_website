import {filter,line,smoothTo,type Score} from '../audio/rack'
import {clamp} from '../platform/math'

// "Hot on your Heels" – a swung sixteen-bar call and response. One tick = a sixteenth.
export const score:Score=r=>{
 const air=filter(r.ctx,'bandpass',660),wheels=r.noiseSource(),wind=line(r.ctx,0,r.buses.ambience)
 wheels.connect(air);air.connect(wind);r.sustain(wheels)
 const twang=r.osc('wire',200),gain=line(r.ctx,0,r.buses.fx)
 twang.connect(gain);r.sustain(twang)
 const engine=r.osc('bass',68),motor=line(r.ctx,0,r.buses.ambience)
 engine.connect(motor);r.sustain(engine)
 const rubber=filter(r.ctx,'bandpass',1800),skid=line(r.ctx,0,r.buses.fx)
 wheels.connect(rubber);rubber.connect(skid)
 const chord=[53,55,48,57,50,55,48,48,53,52,50,55,53,55,48,55]
 const call=[12,16,19,21,19,16,14,12,14,17,21,24,23,19,17,14]
 return {
  bpm:136,
  beat(step,t,frame){
   const n=step%16,bar=(step>>4)%16,root=chord[bar],off=t+(n%4===2?.027:0)
   const key=[0,2,5,7][frame.area]||0
   if([0,6,8,11,14].includes(n))r.note(root-12+key+(n===6||n===11?7:0),off,.19,.165,{tone:'bass',cut:620})
   if(n%8===0||n===11)r.tone(126,t,.173,.19,{end:41})
   if(n%8===4){r.hiss(1870,t,.092,.093,1);r.tone(174,t,.083,.075,{end:137})}
   if(n%2===0)r.hiss(n%4?8130:6240,off,.053,.034,1.3,{pan:.32})
   if(n===2||n===10||n===13)for(const note of [0,root===50||root===57||root===52?3:4,7,14]){
    r.note(root+note+key,off+note*.002,.126,.044,{tone:'pluck',pan:-.26,send:.15})
   }
   const motif=call[(bar%4*4+(n>>2))%16]+60+key-(bar%8<4?12:0)
   if([0,3,6,8,14].includes(n)&&!(bar%4===3&&n>7))r.note(motif,off,n===8?.38:.165,.071,{tone:bar%8<4?'lead':'glass',vibrato:3,cut:2890,send:.24})
   if(frame.energy>.62&&n%4===2)r.note(motif+7,off,.14,.066,{tone:'glass',pan:.52,send:.25})
  },
  automate(frame,t){
   const pace=clamp((frame.speed||0)/26)
   smoothTo(engine.frequency,48+pace*59+frame.energy*15,t,.078)
   smoothTo(motor.gain,.041*pace,t)
   smoothTo(skid.gain,(frame.skid||0)*.14,t,.043)
   smoothTo(rubber.frequency,980+frame.energy*1660,t)
   smoothTo(wind.gain,clamp((frame.speed||0)/22)*.059,t)
   smoothTo(air.frequency,434+(frame.speed||0)*22,t)
   smoothTo(gain.gain,frame.energy*.047,t,.025)
   smoothTo(twang.frequency,192+560*frame.energy**2,t,.019)
  },
  play(e,t,pan){
   const fx={bus:'fx' as const,pan,send:.18}
   if(e==='count'||e==='go'){r.note(e==='go'?84:72,t,.213,.182,{...fx,tone:'glass'});return}
   if(e==='win'||e==='lose'){
    for(const [i,n] of [60,64,67,72,74,79,76,84].entries())r.note(n,t+i*.085,.47,.17,{...fx,tone:'lead',send:.46})
   }else if(e==='boost'||e==='jump'||e==='near'){
    r.hiss(980,t,.45,.163,1.4,{...fx,end:4200})
    for(let i=0;i<(e==='boost'?4:2);i++)r.tone(250+123*i,t+.043*i,.198,.113,{...fx,end:611+i*214,tone:'pluck'})
   }else if(e==='hurt'||e==='stumble'||e==='scrape'||e==='hit'){
    r.tone(291,t,.247,.185,{...fx,end:72,tone:'wire'});r.hiss(1510,t,.225,.17,1,fx)
   }else if(e==='strike'){
    for(let i=0;i<2;i++)r.tone(780,t+.126*i,.118,.12,{...fx,tone:'lead',end:441})
   }else if(e==='land')r.tone(144,t,.1,.164,{...fx,end:69})
   else for(let n=0;n<2;n++)r.note((e==='link'?83:72)+n*7,t+.048*n,.218,.113,{...fx,tone:'glass'})
  }
 }
}
