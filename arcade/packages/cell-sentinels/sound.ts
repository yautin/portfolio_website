import {hz,type Score} from '../audio/rack'
import type {DriverCue} from '../platform/types'

/** Pulse Garden · four bars of answer and four bars of variation. The
 * marimba keeps time between waves, with bass, hand drum and reed answers
 * joining in combat. No samples, media requests or secondary audio clock. */
const chords=[
  [50,57,62,66,69,76],[47,54,59,62,66,73],[43,50,59,62,66,69],[45,52,57,61,64,71],
  [50,57,62,66,69,74],[42,49,57,61,64,69],[43,50,59,62,66,74],[45,52,59,61,64,69]
]
const phrase=[
  [2,4,5,4],[3,2,4,3],[2,3,4,5],[4,3,2,1],
  [2,4,5,3],[2,3,4,2],[2,3,5,4],[3,4,2,1]
]
export const voices:Partial<Record<string,DriverCue>>={
  Peel:'shatter',Reveal:'light',Extract:'link',start:'go',hit:'hit',bite:'near',dash:'swift',
  burst:'land',cast:'cast',evolve:'bell',place:'step',leak:'hurt',win:'win',lose:'lose',
  pearl:'chime',payout:'delivered',clear:'settle',transform:'warn',recall:'memory',boost:'boost',
  sell:'return',shield:'block',snare:'gate'
}
export const score:Score=(rack)=>{
  const bpm=108,step=15/bpm
  const last=new Map<DriverCue,number>()
  return {
    bpm,
    // Compensate the compressor's make-up gain in Quiet listening, so
    // overlapping bell tails are also softer than the normal mix.
    softTrim:.72,
    automate(){},
    beat(n,t,frame){
      const bar=Math.floor(n/16)%8,i=n%16,playing=frame.energy>.1
      const chord=chords[bar],part=phrase[bar]
      const boss=frame.finale
      const back=playing?.73:.53
      const odd=(Math.floor(n/128)+frame.area)%2===1
      if(i===0){
        rack.note(chord[2]+12,t,step*15,.028,{tone:'pad',attack:.17,bus:'ambience',cut:1350,pan:-.38})
        rack.note(chord[3],t+.09,step*12,.032,{tone:'sine',attack:.23,bus:'ambience',pan:.28})
      }
      if(i%4===0){
        const note=chord[part[i/4]]+(odd&&i===12?0:12)
        rack.note(note,t,.39,.066*back,{tone:'pluck',cut:2600,send:.085,pan:-.15})
        if(i===0||i===8)rack.note(chord[i===0?0:1]-12,t,.63,.068*back,{tone:'bass',cut:680,decay:.54})
      }
      if(!playing)return
      if([2,7,10,15].includes(i)){
        const degree=i===2?2:i===7?3:i===10?1:4
        rack.note(chord[degree],t,.18,.032,{tone:'wire',cut:1900,pan:.24,attack:.014})
      }
      if(i===0||i===3||i===8||boss&&i===11){
        rack.tone(i===3?131:158,t,.22,.079,{end:58,decay:.23})
      }
      if(i===4||i===12)rack.hiss(1900,t,.098,.048,1.4,{end:710,pan:.13})
      if(i%4===2)rack.hiss(6110,t,.07,.017,.86,{pan:-.18})
      if(boss&&i%2===1)rack.note(chord[i%3]-12,t,.29,.043,{tone:'bow',cut:840})
      if((bar===3||bar===7)&&i===9){
        for(let j=0;j<3;j++)rack.note(chord[odd?j+2:4-j]+12,t+j*step*1.42,.28,.031,{tone:'glass',pan:.32,send:.15})
      }
    },
    play(event,t,pan){
      const gap=event==='hit'?.085:event==='near'||event==='boost'?.14:.04
      if(t-(last.get(event)??-1)<gap)return
      last.set(event,t)
      const opts={bus:'fx' as const,pan:pan*.67}
      const pop=(midi:number,end:number,length=.16,gain=.11)=>
        rack.note(midi,t,length,gain,{...opts,end:hz(end),tone:'sine',decay:.18})
      function bell(notes:number[],level=.085,spacing=.074){
        notes.forEach((m,i)=>rack.note(m,t+i*spacing,.36,level,{...opts,tone:'glass',send:.12,cut:4400}))
      }
      switch(event){
        case 'shatter':
          rack.hiss(3300,t,.15,.12,1.2,{...opts,end:1100})
          bell([82,74],.086,.053);break
        case 'light':
          rack.hiss(1350,t,.2,.062,.76,{...opts,end:6300})
          bell([69,76,81],.07,.044);break
        case 'link':pop(56,82,.23);bell([74,86],.069,.15);break
        case 'near':pop(67,38,.18,.087);break
        case 'hit':pop(69,52,.066,.042);break
        case 'land':rack.hiss(540,t,.18,.08,.86,{...opts,end:160});pop(61,38,.17,.068);break
        case 'step':pop(56,74,.14,.1);bell([74],.052);break
        case 'cast':bell([50,62,69,78]);break
        case 'chime':bell([81,88]);break
        case 'delivered':bell([74,78,81,86],.095,.085);break
        case 'settle':bell([62,69,74]);break
        case 'go':bell([62,66,69,74],.085,.055);break
        case 'bell':bell([62,69,78,81]);break
        case 'memory':bell([86,78,86],.08,.1);break
        case 'swift':rack.hiss(1700,t,.18,.045,1.5,{...opts,end:4200});break
        case 'hurt':pop(52,33,.34,.18);bell([64,58],.08);break
        case 'warn':bell([57,50,61,52],.085,.12);break
        case 'gate':case 'block':pop(72,58);break
        case 'return':pop(71,59);break
        case 'boost':pop(64,74,.12,.044);break
        case 'win':bell([62,66,69,74,76,81,86],.105,.106);break
        case 'lose':bell([62,59,55,50],.095,.18);break
      }
    }
  }
}
