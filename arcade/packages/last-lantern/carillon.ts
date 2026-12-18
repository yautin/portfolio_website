import {filter,hz,line,smoothTo,type Score} from '../audio/rack'
import {rng} from '../platform/math'

// The fifth bell. Twelve sixteenths in a bar, two groups of six. A high
// seventh settles on the fifth in the flute and descends again in the flame.
const air=[
  [[0,76,3],[3,74,2],[6,69,6]],
  [[1,67,4],[6,69,2],[8,72,4]],
  [[0,74,8],[9,72,2],[11,69,1]],
  [[0,67,6],[6,64,5]],
  [[0,62,4],[5,64,1],[6,67,6]],
  [[0,69,2],[3,72,2],[6,76,4],[10,79,2]],
  [[0,76,5],[5,74,1],[6,72,5]],
  [[1,69,9]],
  [[0,81,8],[9,79,3]],
  [[0,76,5],[6,72,2],[8,74,2],[10,76,2]],
  [[0,79,4],[5,76,1],[6,74,4]],
  [[0,72,6],[7,69,2],[10,67,2]],
  [[0,64,4],[5,67,5],[11,69,1]],
  [[0,72,7],[8,74,2],[10,76,1]],
  [[0,74,9],[9,69,2]],
  [[0,62,9]]
]
const modes=[
  [38,50,57,64,67],[36,52,55,62,67],[33,48,55,60,64],[31,50,55,62,69],
  [41,53,57,60,67],[43,50,57,59,67],[45,52,55,60,64],[40,52,55,62,64]
]
const chords=[
  [0,1,2,3,0,4,1,6,0,1,2,3,0,4,3,2,4,1,2,3,4,6,0,0,4,1,2,3,0,4,3,0],
  [2,2,4,7,2,1,4,3,2,6,0,1,2,4,0,7,3,4,2,6,0,3,1,7,2,1,2,0,4,1,2,2],
  [0,1,2,5,0,6,1,5,4,3,1,2,0,4,3,2,4,1,2,5,4,6,0,0,3,1,2,5,4,3,1,0]
]
const indexOfPitch=[0,2,5,3,1,3,4,2,7,4,2,1]
export const carillon:Score=r=>{
  const ctx=r.ctx
  const dice=rng(140)
  const hand=rng(273)
  function stream(freq:number,pan:number){
    const src=r.noiseSource()
    const band=filter(ctx,'bandpass',freq,.775)
    const gain=line(ctx,0)
    src.connect(band);band.connect(gain)
    r.pan(gain,pan,r.buses.ambience)
    r.sustain(src)
    return {gain:gain.gain,hz:band.frequency}
  }
  const breeze=stream(363,-.23),dust=stream(3600,.39)
  const ember=line(ctx,0)
  const emberPan=r.pan(ember,0,r.buses.ambience)
  for(const interval of [57,64]){
    const partial=r.osc('sine',hz(interval));partial.connect(ember);r.sustain(partial)
  }
  let bpm=78,pulse=15/bpm,strike=0,chain=0,previous=-2
  const tone=(midi:number,t:number,d:number,g:number,pan:number,bus:'music'|'fx'='music')=>{
    const f=hz(midi)
    const opt={bus,pan}
    r.tone(f*1.024,t,d,g,{...opt,tone:'pluck',end:f,attack:.004,decay:.153,cut:3170,send:.84})
    r.tone(f*.999,t+.014,d*.96,g*.285,{...opt,tone:'wire',pan:-pan*.5,attack:.019,cut:2069,send:.74})
    r.hiss(1287,t,.068,g*.34,2.61,opt)
    r.tone(f*.501,t,d*.586,g*.254,{...opt,attack:.019})
  }
  function bronze(note:number,t:number,d:number,vol:number,pan:number,bus:'fx'|'music'='fx'){
    for(const [mul,rel,time] of [[1,1,1],[2.001,.361,.58],[2.387,.187,.45],[3.16,.139,.184],[4.045,.098,.38],[5.78,.05,.45]]){
      r.tone(hz(note)*mul,t,d*time,vol*rel,{bus,pan,attack:.003,decay:.19,send:.83})
    }
    r.hiss(2140,t,.034,vol*.86,2.8,{bus,pan})
  }
  function flute(n:number,t:number,length:number,volume:number,side:number){
    const f=hz(n)
    const air=.8+hand()*.32
    const attack=.054+hand()*.05
    r.tone(f*(.975+.019*hand()),t,length,volume*air,{tone:'breath',end:f,attack,decay:.67,cut:2870,vibrato:7+hand()*8,pan:side,send:1.32})
    r.hiss(2*f,t,length*.84,volume*.51,4.2,{end:f*1.978,attack,decay:.47,pan:side,send:.92})
    r.hiss(f*3,t,attack*2.46,volume*.28,2.7,{end:f*2.14,attack:.016,pan:side})
    r.tone(f*2.008,t+.019,length*.985,volume*.125,{tone:'sine',attack:.08,vibrato:13,pan:side*.87,send:.72})
  }
  function drum(t:number,amp:number,pan:number,pitch=1){
    r.tone(149*pitch,t,.633,amp,{end:48*pitch,tone:'triangle',decay:.203,pan,send:.41})
    r.tone(212*pitch,t,.279,amp*.53,{end:95*pitch,pan,send:.57})
    r.hiss(1676,t,.214,amp*.846,.73,{end:316,attack:.002,pan})
    r.hiss(4719,t,.037,amp*.436,.68,{pan,send:.73})
  }
  return {
    get bpm(){return bpm},
    automate(frame,t){
      bpm=[78,69,88][frame.area]+(frame.finale?14:0)
      pulse=15/bpm
      const swell=Math.sin(t*.615)+.4*Math.sin(t*1.023)
      smoothTo(breeze.hz,342+68*swell+(frame.speed||0)*104,t,.27)
      smoothTo(breeze.gain,(frame.area===1?.102:.068)+swell*.019,t,.242)
      smoothTo(dust.gain,(frame.area===0?.035:.014)+swell*.006,t,.177)
      smoothTo(ember.gain,frame.model?.023:.0036,t,.132)
      smoothTo(emberPan.pan,frame.pan??0,t,.054)
    },
    beat(i,t,frame){
      const a=frame.area,boss=!!frame.finale
      const n=i%12,b=Math.trunc(i/12)%32
      const m=chords[a][b],ch=modes[m],shift=[0,-5,2][a]
      const drone=boss||a===2||b>=4
      const strong=boss||b>=16&&b<28
      const weight=.56+frame.energy*.51
      // The lower string arrives from one side and tiptoes off the other.
      if(!n){
        if(b%8===0)bronze(ch[0]+12+shift,t,4.8,.179,.22,'music')
        r.tone(hz(ch[0]+shift),t,16*pulse,.147,{tone:'pad',attack:.385,decay:.636,cut:472,vibrato:4,send:.373})
        const held=drone?[1,2,3]:[1,2]
        for(const j of held){
          r.note(ch[j]+shift,t+(j-1)*.045,15*pulse,.057*weight,{tone:'bow',pan:j%2?.56:-.58,
            vibrato:7,cut:j===1?1137:1377,attack:.363+j*.057,decay:.72,send:.911})
        }
        if(drone)drum(t,.23*weight,-.14,.91)
      }
      if([0,5,8].includes(n)||strong&&n%3===0){
        const s=indexOfPitch[n]+b%2
        const pick=n===0?ch[1]:ch[2+s%3]
        tone(pick+shift,t+dice()*.018,pulse*8,(n?.109:.159)*weight,n===5?-.31:.29)
      }
      if((n===4||n===10)&&b%4!==0){
        tone(ch[n===4?3:4]+shift+(b%3===2?0:12),t+.032,1.4,.07*weight,-.41)
      }
      if(b%8===7&&n>=8)tone([69,72,74,76][n-8]+shift,t+.019,.72,.062,-.33)
      const lineNo=(b+16-(a===1?4:0))%16
      if(a!==1&&b<2||b%8===7&&b<16){
        if(n===0||n===6)bronze(ch[n?3:4]+12+shift,t,2.27,.087,n?.34:-.38,'music')
      }else{
        for(const [pos,note,dur] of air[lineNo]){
          if(n!==pos)continue
          const length=dur*pulse+.135
          const f=note+shift
          flute(f,t+.031,length,(.115+(strong?.019:0))*weight,-.143)
          if(a===2||boss||b>19&&b<25){
            r.note(f-12,t+.112,length*1.19,.083,{tone:'bow',attack:.154,vibrato:12,pan:.32,send:.9,cut:1196,decay:.57})
          }
        }
      }
      if((drone&&n===6)||(strong&&[3,9,11].includes(n)))drum(t,.128*weight,n%2?.36:-.29,n%2?1.675:1.148)
      if(drone&&(n===4||n===9)||boss&&n%2===1){
        r.tone(603,t,.096,.029,{end:532,tone:'wire',pan:.54,send:.53})
        r.hiss(2432,t,.111,.059,.83,{pan:.449})
      }
      if(a===0&&dice()<.192){
        r.tone(826+dice()*439,t+.046,.094,.016,{end:1402,pan:dice()-.5,bus:'ambience'})
      }
    },

    play(event,t,pan,frame){
      const fx={bus:'fx' as const,pan}
      const low=[0,-5,2][frame.area]
      const swing=()=>{strike++;return strike%2?1:-1}
      const hit=(amp:number)=>{
        const ratio=.91+hand()*.18
        r.hiss(1780*ratio,t,.18,amp*.74,.936,{...fx,end:306,attack:.003,send:.72})
        r.tone(242*ratio,t,.18,amp*.43,{...fx,end:71,attack:.004,tone:'triangle'})
        r.tone(92*ratio,t+.01,.272,amp*.35,{...fx,end:49,tone:'pad',send:.47,cut:466})
      }
      switch(event){
        case 'cast':
          tone(76+low,t,1.49,.167,-.34,'fx')
          tone(74+low,t+.166,1.59,.146,-.155,'fx')
          r.hiss(693,t,.58,.068,1.4,{...fx,end:2396,send:.87})
          break
        case 'return':
          r.hiss(455,t,.542,.153,.85,{...fx,pan:frame.pan,end:3488,attack:.176,send:1})
          r.tone(hz(57+low),t,.486,.099,{...fx,pan:frame.pan,tone:'glass',end:hz(69+low),attack:.132})
          break
        case 'link':
        case 'light':
          bronze(69+low,t,1.44,.164,0)
          if(event==='link')tone(81+low,t+.081,1.64,.134,.13,'fx')
          break
        case 'jump':
          r.hiss(630,t,.243,.064,.84,{...fx,end:2090,send:.47})
          r.tone(161,t,.139,.053,{...fx,end:197,tone:'triangle'})
          break
        case 'step':
          r.hiss(1078+dice()*407,t,.067,.048,.83,{...fx,end:579,pan:swing()*.15})
          r.tone(290+dice()*98,t,.049,.029,{...fx,end:134,tone:'pluck',cut:1517})
          break
        case 'land':
          r.tone(176,t,.157,.059,{...fx,tone:'pluck',cut:686,end:119,send:.75})
          r.hiss(1116,t+.009,.168,.071,.72,{...fx,pan:.17,end:564,send:.39})
          r.hiss(3850,t+.026,.139,.038,1.47,{...fx,pan:-.18,end:1834})
          break
        case 'dash':
          r.hiss(2705,t,.329,.19,.97,{...fx,end:124,attack:.024})
          r.tone(284,t,.297,.071,{...fx,tone:'pad',end:64,cut:492})
          break
        case 'strike':{
          const rate=.91+hand()*.19
          r.hiss(466,t,.193,.176,1.19,{...fx,end:3214*rate,attack:.041,send:.97})
          r.hiss(2756*rate,t+.062,.154,.094,.83,{...fx,end:189})
          r.tone(422*rate,t+.018,.214,.048,{...fx,tone:'wire',end:177,attack:.039,cut:1210,send:.91})
          break
        }
        case 'block':
          // A blade against armour has a hollow ring, distinct from injury.
          for(const [f,d,v] of [[376,.37,.12],[889,.25,.085],[2256,.16,.061],[2874,.083,.054]]){
            r.tone(f*(.988+.024*hand()),t,d,v,{...fx,attack:.004,decay:.16,send:.75})
          }
          hit(.16)
          break
        case 'warn':
          for(const delay of [0,.112]){
            r.tone(delay?782:614,t+delay,.302,.127,{...fx,tone:'wire',cut:1831,end:delay?753:633,send:.68})
            r.tone(delay?391:307,t+delay,.196,.057,{...fx,tone:'glass',attack:.003,send:.71})
          }
          break
        case 'hit':
        case 'hurt':
        case 'stumble':
          hit(.289)
          if(event!=='hit'){
            r.tone(186,t,.615,.245,{...fx,tone:'bow',end:57,cut:970})
            r.hiss(433,t,.427,.123,.674,{...fx,end:87})
          }
          break
        case 'faint':
          r.note(45+low,t,1.19,.16,{...fx,tone:'pad',end:hz(38+low),send:1.44})
          break
        case 'parry':
          bronze(81+low,t,1.19,.161,pan)
          r.hiss(4907,t,.186,.103,.91,{...fx,send:.68})
          r.tone(1322,t+.024,.756,.074,{...fx,tone:'glass',decay:.14,cut:3764,send:1.06})
          hit(.24)
          break
        case 'shatter':
          for(let i=0;i<5;i++){
            r.tone(1161+dice()*2400,t+dice()*.14,.297,.034,{...fx,send:1.14,pan:pan+(dice()-.5)*.45})
          }
          hit(.127)
          break
        case 'pass':
          chain=t-previous<.951?(chain+1)%8:0
          previous=t
          tone([69,72,74,76,79,81,84,81][chain]+low,t,.68,.078,pan*.47,'fx')
          break
        case 'bell':
        case 'gate':
          bronze((event==='gate'?62:50)+low,t,2.94,.203,pan)
          tone(69+low,t+.175,1.88,.123,.21,'fx')
          break
        case 'memory':
        case 'win':{
          const song=event==='win'?[69,76,74,69,62,74,81,86]:[76,81,79,76,74]
          song.forEach((n,i)=>tone(n+low,t+.163*i,2.47,.122,Math.sin(i*1.43)*.42,'fx'))
          bronze(event==='win'?38+low:62+low,t,4.56,.213,0)
          if(event==='win')bronze(62+low,t+1.16,3.6,.154,.14)
          break
        }
      }
    }
  }
}
