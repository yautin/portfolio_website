import {articulation,durations} from '../packages/long-dog-grand-prix/crown/lines'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {dancePulse,quarter,leadIn,loopDuration,loopStart,validBank} from '../packages/long-dog-grand-prix/crown/menu-track'
import {nextSubdivision} from '../packages/long-dog-grand-prix/crown/menu-score'

// Use native sample counts without requiring an output device in Node.
function buffer(channels:number,length:number,sampleRate:number){
 const tracks=Array.from({length:channels},()=>new Float32Array(length))
 return {numberOfChannels:channels,length,sampleRate,duration:length/sampleRate,
  getChannelData(i:number){return tracks[i]}} as AudioBuffer
}

test('one guitar take keeps the film cuts and the half-time solos on a common pulse',()=>{
 const origin=13.113
 assert.equal(loopDuration,51.2)
 assert.equal(loopDuration/dancePulse,64)
 assert.equal(Math.round(19.2/quarter),48)
 const tick=quarter/4
 for(let k=0;k<loopDuration/tick;k++){
  const edge=origin+k*tick
  assert.ok(Math.abs(nextSubdivision(edge-.017,origin)-edge)<1e-9)
  assert.ok(Math.abs(nextSubdivision(edge,origin)-edge)<1e-9)
  assert.ok(Math.abs(nextSubdivision(edge+.017,origin)-(edge+tick))<1e-9)
 }
 assert.equal(nextSubdivision(0,origin),origin)
})

test('reject short files and mono takes, detect a decoder that keeps the MP3 priming samples',()=>{
 for(const rate of [44100,48000]){
  const len=Math.round(rate*51.44)
  assert.equal(validBank(buffer(1,len,rate)),false)
  assert.equal(validBank(buffer(2,rate*51,rate)),false)
  assert.equal(validBank(buffer(2,rate*52,rate)),false)
  const audio=buffer(2,len,rate),ch=audio.getChannelData(0)
  assert.ok(validBank(audio))
  ch[Math.round(1105/48000*rate)]=.3
  assert.equal(leadIn(audio),1105/48000)
  ch[12]=.032
  assert.equal(leadIn(audio),0)
  const taps=buffer(1,Math.round(.43*rate),rate)
  taps.getChannelData(0)[Math.round(1105/24000*rate)]=.6
  assert.equal(leadIn(taps,24000),1105/24000)
 }
})

test('the stereo seam uses the natural pickup and touches only the final 18 milliseconds',()=>{
 for(const rate of [44100,48000])for(const padding of [0,Math.round(1105/48000*rate)]){
  const take=buffer(2,Math.round(rate*51.44)+padding,rate)
  const first=padding+Math.round(.12*rate)
  const last=first+Math.round(rate*loopDuration)
  for(const c of [0,1]){
   const x=take.getChannelData(c)
   x.fill(.21+c*.06,padding,first)
   x.fill(.48+c*.03,first,last)
   x.fill(.86,last)
  }
  const start=loopStart(take)
  assert.equal(Math.round(start*rate),first)
  assert.equal(Math.round((start+loopDuration)*rate),last)
  for(const c of [0,1]){
   const x=take.getChannelData(c)
   assert.equal(x[first],Math.fround(.48+c*.03))
   assert.equal(x[last],Math.fround(.86))
   assert.equal(x[last-1],x[first-1])
   assert.equal(x[last-Math.round(rate*.018)],x[first])
   for(let j=last-Math.round(rate*.018);j<last;j++){
    assert.ok(Number.isFinite(x[j])&&Math.abs(x[j]-x[j-1])<.001)
   }
  }
 }
})

test('each spoken line opens and closes inside one clip and falls back to the neutral face',()=>{
 assert.equal(durations.length,7)
 for(const [id,end] of durations.entries()){
  assert.ok(end>.55&&end<.97)
  assert.equal(articulation(id),0)
  assert.equal(articulation(id,-.06),0)
  assert.equal(articulation(id,1),0)
  let high=0,low=0,last=0
  for(let i=-100;i<=1000;i++){
   const k=articulation(id,i/1000)
   low=Math.min(low,k);high=Math.max(high,k)
   assert.ok(Math.abs(k)<=1&&Math.abs(last-k)<.06)
   last=k
  }
  assert.ok(high>.44&&low<-.37)
 }
})
