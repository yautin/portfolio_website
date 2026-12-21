import assert from 'node:assert/strict'
import {test} from 'node:test'
import {Diorama} from '../tools/crown/clay'
import {road} from '../tools/crown/road'
import {canopy,offset,rampHeight,rampRun,ribbon,takeoff} from '../packages/long-dog-grand-prix/crown/course'
import {boosterPaint} from '../packages/long-dog-grand-prix/crown/boosters'

test('the moving booster faces follow the entire physical deck from entry to takeoff',()=>{
 const world=new Diorama()
 road(world)
 const c=world.course
 const paint=new Set<number>(Object.values(boosterPaint))
 const points=[]
 for(const b of world.parts)for(let i=0;i<b.positions.length/3;i++){
  const kind=b.tiles[2*i+1]
  if(!paint.has(kind))continue
  const [x,y,z]=b.positions.slice(3*i,3*i+3)
  points.push({kind,x,y,z,u:b.paint[2*i],v:b.paint[2*i+1]})
 }
 // A reversed or repeated UV can make an otherwise correct ramp appear
 // to send a driver backward. Expect one UV rectangle per distinct deck.
 const decks=c.pads.map(pad=>({kind:boosterPaint[pad.kind],end:takeoff(pad),length:rampRun(pad),pad}))
 const surfaces=[...decks,
  {kind:boosterPaint.falls,end:c.launch,length:16,pad:null},
  {kind:boosterPaint.canopy,end:canopy.start+18,length:18,pad:null}]
 const corners=surfaces.map(()=>new Set<string>())
 for(const q of points){
  assert.ok(q.u>=0&&q.u<=1&&q.v>=0&&q.v<=1)
  const deck=surfaces.findIndex(({kind,end,length,pad})=>{
   if(kind!==q.kind)return false
   const p=c.at(end-length*q.v),branch=kind===boosterPaint.canopy?canopy:undefined
   const track=branch?ribbon(p,branch):undefined
   const side=2*q.u-1
   const d=pad?pad.d+side*pad.span*.5:track?track.d+side*.912*track.width:side*.92*p.width
   const {x,z}=offset(p,d),ground=c.surface(p,d,branch)+(pad?rampHeight(pad,p.s):0)
   // The thin luminous layer stays above the road and below the contact shadow.
   return Math.hypot(q.x-x,q.z-z)<.001&&q.y>ground&&q.y<ground+(branch?.068:.1)
  })
  assert.notEqual(deck,-1,'Misaligned boost vertex '+JSON.stringify(q))
  if((q.u===0||q.u===1)&&(q.v===0||q.v===1)){
   const code=q.u+','+q.v
   assert.ok(!corners[deck].has(code),'Repeated UV corner on deck '+deck)
   corners[deck].add(code)
  }
 }
 for(const [i,seen] of corners.entries())assert.equal(seen.size,4,'Incomplete boost surface '+i)
})
