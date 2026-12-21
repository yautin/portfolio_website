import assert from 'node:assert/strict'
import {test} from 'node:test'
import {compassDot,outline} from '../packages/long-dog-grand-prix/crown/compass'
import {Kingdom,canopy,court,forks,lane,mod,offset,ribbon,type Fork} from '../packages/long-dog-grand-prix/crown/course'
import {pose} from '../packages/long-dog-grand-prix/crown/display'
import {decode,encode,sampleGhost} from '../packages/long-dog-grand-prix/crown/film'
import {Run} from '../packages/long-dog-grand-prix/crown/race'
import {stride} from '../packages/long-dog-grand-prix/crown/recording'

const course=new Kingdom(),map=outline(course)
type Position={x:number;z:number}
const distance=(a:Position,b:Position)=>Math.hypot(a.x-b.x,a.z-b.z)
function drive(f:Fork,s:number,trim=0){
 const d=new Run(0,0,course)
 const p=course.at(mod(s,course.length))
 d.move(s,ribbon(p,f).d+trim,f)
 return d
}

test('the main loop keeps its start, scale and upper bridge at the crossing',()=>{
 assert.match(map.path,/^M0,0L0,-10.*Z$/)
 assert.deepEqual(map.box.split(' ').map(Number).map(Math.round),[-206,-272,611,511])
 const bridge=course.points.filter((p,i)=>!(i%12)&&p.s>course.marks[33]&&p.s<course.marks[35])
 assert.equal(map.overpass,'M'+bridge.map(p=>Math.round(p.x)+','+Math.round(p.z)).join('L'))
 assert.ok(map.path.includes(map.overpass.slice(1)))
 const d=new Run(0,0,course)
 for(const s of [-13,0,166,195,225,772,1290,1610,course.length]){
  d.move(s,-3.2)
  assert.deepEqual(compassDot(course,d,4),{x:d.x,z:d.z,yaw:d.heading,rider:4})
 }
})

test('each fork moves the centre but keeps lateral travel, heading and rider on every lap',()=>{
 for(const [f,u,scale,side] of [[canopy,168,2.16,1],[canopy,196,2.16,0],
   [canopy,225,2.16,-1],[court,770,1.29,1]] as const){
  const p=course.at(u),centre=ribbon(p,f).d
  assert.equal(Math.sign(centre),side)
  for(const lap of [-1,0,1,2])for(const trim of [-2,0,2]){
   const d=drive(f,u+lap*course.length,trim)
   const dot=compassDot(course,d,3)
   assert.ok(distance(dot,offset(p,centre*scale+trim))<1e-8)
   assert.equal(dot.yaw,d.heading)
   assert.equal(dot.rider,3)
   d.x+=.4;d.z-=.15
   assert.ok(distance(compassDot(course,d,3),{x:dot.x+.4,z:dot.z-.15})<1e-8)
  }
 }
})

test('the dotted centre follows each actual SVG branch within one map unit',()=>{
 for(const [i,f] of forks.entries()){
  const points=map.forks[i].slice(1).split('L').map(pair=>pair.split(',').map(Number))
  for(let s=f.start;s<=f.end;s++){
   const dot=compassDot(course,drive(f,s),0)
   let nearest=Infinity
   for(let j=1;j<points.length;j++){
    const [x,z]=points[j-1],dx=points[j][0]-x,dz=points[j][1]-z
    const t=Math.min(1,Math.max(0,((dot.x-x)*dx+(dot.z-z)*dz)/(dx*dx+dz*dz)))
    nearest=Math.min(nearest,distance(dot,{x:x+dx*t,z:z+dz*t}))
   }
   assert.ok(nearest<1,f.id+' at '+s+' missed the map by '+nearest)
  }
 }
})

test('entering or reversing through either fork end never snaps to the other route',()=>{
 for(const f of forks)for(const lap of [0,1,2])for(const end of [false,true]){
  const s=(end?f.end:f.start)+lap*course.length
  const shift=(inside:number)=>{
   const d=drive(f,s+(end?-inside:inside))
   return distance(compassDot(course,d,2),d)
  }
  assert.equal(shift(-.5),0)
  assert.ok(shift(0)<1e-9)
  assert.ok(shift(.01)<.0001)
  assert.ok(shift(1)<shift(4)&&shift(4)<shift(7))
 }
})

test('a saved ghost uses its own route and station, including on the third lap',()=>{
 for(const [i,f] of forks.entries()){
  const s=(f===canopy?223:763)+2*course.length
  const frames=[pose(drive(f,s,1)),pose(drive(f,s+1,1))]
  const ghost=decode(encode({type:0,rider:5,time:stride/60,frames}))
  assert.ok(ghost)
  const frame=sampleGhost(ghost,stride/2)
  assert.ok(frame)
  const dot=compassDot(course,frame,ghost.rider!)
  const p=course.at(mod(frame.s,course.length))
  const expected=ribbon(p,f).d*(i?1.29:2.16)+1
  assert.ok(Math.abs(lane(p,dot.x,dot.z)-expected)<.02)
  assert.equal(dot.rider,5)
  assert.equal(dot.yaw,frame.heading)
  for(const route of [0,i?1:2,9])assert.equal(distance(compassDot(course,{...frame,route},5),frame),0)
 }
})
