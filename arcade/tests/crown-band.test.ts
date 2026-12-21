import {test} from 'node:test'
import assert from 'node:assert/strict'
import type {Rack} from '../packages/audio/rack'
import {Kingdom} from '../packages/long-dog-grand-prix/crown/course'
import {Race} from '../packages/long-dog-grand-prix/crown/race'
import {Film} from '../packages/long-dog-grand-prix/crown/film'
import {stride} from '../packages/long-dog-grand-prix/crown/recording'
import {band,prepareBand,prepareOpening,tempo} from '../packages/long-dog-grand-prix/crown/score-band'

const intro=3*(240/tempo)
const loop=40*(240/tempo)
const frame={area:0,energy:0}
const wav=async()=>new Response(new ArrayBuffer(8))

test('real and replayed positions carry the drift stage without controlling the score',()=>{
 const course=new Kingdom(),race=new Race(course,0,false)
 race.tick=0
 race.me.place=1
 race.me.stage=2
 const first=race.sound()
 const film=new Film()
 film.push(race)
 race.me.place=4
 assert.deepEqual(race.sound(),first)
 race.tick=stride
 race.me.stage=0
 film.push(race)
 assert.equal(race.sound(film.at(0).frames[0]).driftStage,2)
 assert.equal(race.sound(film.at(stride).frames[0]).driftStage,0)
 assert.ok(!('leading' in first))
 assert.ok(!('leading' in film.at(0)))
})

// The test rack intentionally has no oscillator, noise or sequencer API.
function studio(){
 const rates:number[][]=[],starts:number[][]=[],gains:number[][]=[]
 const sources:{loop:boolean;loopEnd:number;playbackRate:{value:number}}[]=[]
 let disposed=0
 const ctx={
  createGain:()=>({
   gain:{value:0,setValueAtTime:(...v:number[])=>gains.push(v),
    setTargetAtTime:(...v:number[])=>gains.push(v),linearRampToValueAtTime:(...v:number[])=>gains.push(v)},
   connect(){},disconnect(){disposed++}
  }),
  createBufferSource:()=>{
   const source={loop:false,loopEnd:0,
    playbackRate:{value:1,setValueAtTime:(...v:number[])=>rates.push(v)},
    start:(...v:number[])=>starts.push(v),connect(){},disconnect(){},stop(){}}
   sources.push(source)
   return source
  },
  async decodeAudioData(){return {duration:72}}
 } as unknown as BaseAudioContext
 const rack={ctx,buses:{},musicEnabled:true,track:(node:AudioBufferSourceNode)=>node} as unknown as Rack
 return {ctx,rack,rates,starts,sources,gains,disposals:()=>disposed}
}

test('only the recorded pickup and loop play, unchanged in first place and on lap three',async t=>{
 const requests:string[]=[]
 t.mock.method(globalThis,'fetch',async url=>{requests.push(String(url).split('/').at(-1)!);return wav()})
 for(const fps of [30,60,120]){
  const {ctx,rack,rates,starts,gains,sources,disposals}=studio()
  const controller=new AbortController()
  requests.length=0
  prepareOpening(ctx,controller.signal,false)
  assert.deepEqual(requests,[])
  prepareOpening(ctx,controller.signal,true)
  assert.deepEqual(requests,['special-delivery-intro.mp3'])
  await prepareBand(ctx)
  const song=band(rack)
  song.arrange({...frame,area:-1},0)
  assert.equal(starts.length,0)
  for(let i=0;i<175*fps;i++){
   const s=i/fps
   const telemetry={...frame,leading:s>7&&s<92||s>131,finale:s>=100}
   song.arrange(telemetry,s+2.2)
  }
  assert.equal(starts.length,2)
  assert.equal(starts[0][2],intro)
  assert.equal(starts[1][0],starts[0][0]+intro)
  assert.deepEqual(sources.map(n=>[n.loop,n.loopEnd]),[[false,0],[true,loop]])
  assert.deepEqual(rates,[])
  assert.deepEqual(gains,[])
  assert.equal(song.finish(178,true),true)
  assert.equal(starts[2][1],loop+.25)
  assert.ok(starts[2][0]>=gains.at(-1)![1])
  song.dispose()
  assert.equal(disposals(),1)
  const next=band(rack)
  next.arrange(frame,180)
  assert.equal(next.finish(200,false),true)
  assert.equal(starts.at(-1)?.[1],loop+5)
  assert.ok(sources.every(s=>s.playbackRate.value===1))
  assert.deepEqual(requests,['special-delivery-intro.mp3','special-delivery-loop.mp3'])
  next.dispose()
 }
})

test('muted start fetches nothing and a late unmute starts a single recording pair',async t=>{
 const {ctx,rack,starts}=studio()
 const loader=t.mock.method(globalThis,'fetch',wav)
 const song=band(rack)
 rack.musicEnabled=false
 song.arrange(frame,0)
 assert.equal(loader.mock.callCount(),0)
 rack.musicEnabled=true
 song.arrange(frame,2)
 await prepareBand(ctx)
 song.arrange(frame,2.03)
 rack.musicEnabled=false
 song.arrange(frame,4)
 rack.musicEnabled=true
 song.arrange(frame,14)
 assert.equal(starts.length,2)
 assert.equal(loader.mock.callCount(),2)
 song.dispose()
})

test('a missing pickup cannot cause another layer to start over the loop',async t=>{
 const {ctx,rack,starts,sources}=studio()
 let missing=true
 t.mock.method(globalThis,'fetch',async url=>missing&&String(url).includes('intro')?new Response(null,{status:503}):wav())
 await assert.rejects(prepareBand(ctx))
 const song=band(rack)
 song.arrange(frame,1)
 assert.ok(sources[0].loop)
 missing=false
 await prepareBand(ctx)
 song.arrange(frame,2)
 assert.equal(starts.length,1)
 song.dispose()
})

test('failed, cancelled and post-finish requests do not introduce substitute music',async t=>{
 const loader=t.mock.method(globalThis,'fetch',async()=>new Response(null,{status:503}))
 const {ctx,rack,starts}=studio()
 const song=band(rack)
 song.arrange(frame,0)
 await assert.rejects(prepareBand(ctx))
 song.arrange(frame,12)
 assert.equal(song.finish(13,true),false)
 assert.equal(starts.length,0)
 loader.mock.mockImplementation(wav)
 await prepareBand(ctx)
 song.arrange(frame,14)
 assert.equal(starts.length,0)
 song.dispose()
 const other=studio(),controller=new AbortController()
 prepareOpening(other.ctx,controller.signal,true)
 controller.abort()
 await assert.rejects(prepareBand(other.ctx))
 const stopped=band(other.rack)
 stopped.arrange(frame,2)
 assert.deepEqual(other.starts,[])
 stopped.dispose()
})
