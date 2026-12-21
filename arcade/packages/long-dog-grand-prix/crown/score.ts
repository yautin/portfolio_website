import type {Score} from '../../audio/rack'
import {signals} from './score-cues'
import {motion} from './score-motion'
import {band,prepareOpening,tempo} from './score-band'
export {prepareBand} from './score-band'

export const score:Score=r=>{
 const music=band(r)
 const drive=motion(r)
 const signal=signals(r)
 return {
  bpm:tempo,
  softTrim:.59,
  beat(){}, // The recording owns the pulse. Never sequence extra notes.
  automate(frame,t){
   music.arrange(frame,t)
   drive(frame,t)
  },
  play(event,t,pan,frame){
   if((event==='win'||event==='lose')&&music.finish(t,event==='win'))return
   signal(event,t,pan,frame)
  },
  dispose:music.dispose
 }
}
score.prepare=prepareOpening
