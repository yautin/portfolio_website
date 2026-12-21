// Local print & trailer unit. Both cameras use the live rig and village.
import {Display,Theatre,pose} from '../../packages/long-dog-grand-prix/crown/display'
import {Race} from '../../packages/long-dog-grand-prix/crown/race'
import {Film} from '../../packages/long-dog-grand-prix/crown/film'
import {raceTake} from './take'

const options=new URLSearchParams(location.search)
const theatre=await new Theatre().load(new AbortController().signal)
const c=theatre.course
const reset=()=>new Race(c,Number(options.get('level')),false,undefined,false,
 options.has('dog')?Number(options.get('dog')):undefined)
let race=reset()
const duel=options.has('duel')
const take=()=>raceTake(race,duel,Number(options.get('cadence')))
let step=take(),strip=new Film()
const display=new Display(document.querySelector('#stage')!,c,theatre,race.vehicles,true,false,race.rider)
const {camera:cam,cars}=display
const size=()=>display.resize({width:innerWidth,height:innerHeight,ratio:devicePixelRatio,low:false,reduce:false})
size();window.addEventListener('resize',size)

// Position the chassis at the centre of a moving virtual view camera.
// Shift the lens vertically to reserve the lower half for the two tickets.
function poster({station=4.7,offset=0,reverse=true,dist=6.7,pan=0,eye=2.35,focus=1.06,
 fov=43,roll=-.12,fx=.5,fy=.292,slide=.69,lean=-.62,steer=.64,pack=3,
 gap=4.82,left=-3.67,right=3.35,t=1.7,wind=30}={}){
 const actors=reset().field
 const dir=reverse?-1:1
 const frames=actors.slice(0,pack).map((actor,i)=>{
  const depth=i===0?0:gap+(i-1)*2.01
  actor.move(station-dir*depth,dir*(offset+(i===0?0:i%2?left:right)))
  const f=pose(actor)
  f.yaw+=reverse?Math.PI:0;f.heading=f.yaw
  f.yaw+=i?(i%2?.22:-.17):slide
  f.speed=29;f.spin=29*t;f.steer=i?-i*.29:steer;f.lean=i?.23*i:lean
  f.bank*=dir;f.tilt*=dir
  f.slide=i?-.14:slide;f.side=i?-1:1;f.stage=i?1:3
  f.thrust=i?.84:0
  return f
 })
 display.reset()
 display.tokens.group.visible=false
 const f=frames[0],a=f.heading+pan+Math.PI
 cam.position.set(f.x-dist*Math.sin(a),f.y+eye,f.z+dist*Math.cos(a))
 cam.lookAt(f.x,f.y+focus,f.z)
 display.angle=a
 cam.rotateZ(roll)
 cam.fov=fov;cam.updateProjectionMatrix()
 cam.projectionMatrix.elements[8]=1-2*fx;cam.projectionMatrix.elements[9]=2*fy-1
 cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
 cars.forEach((car,i)=>{
  car.root.visible=i<frames.length
  if(car.root.visible)car.pose(frames[i],t)
 })
 for(let i=wind;i>=0;i--){
  const current=frames.map(p=>({...p,z:p.z+i*.355*Math.cos(p.heading),x:p.x-i*.355*Math.sin(p.heading)}))
  display.effects.draw(current,t-i/60,false,false,cars)
 }
 display.paint(t,f.s)
}

let old=-500
function draw(sec:number,portrait=false){
 const tick=Math.round(60*sec)-132
 if(portrait){
  old=-500
  poster({fy:.485,dist:4.83-.21*sec,fov:41,eye:1.62+.3*Math.sin(sec*1.5),slide:.62,pan:.347-.204*sec,
    lean:-.46,station:38-sec*13,gap:4,left:-3.17,right:3.82,roll:-.116+.044*sec,t:sec})
  return
 }
 if(tick<race.tick){
  race=reset();step=take();strip=new Film()
 }
 const jump=old<tick-7||old>tick
 if(jump)display.reset()
 while(race.tick<tick&&!race.me.finish){
  step()
  if(duel&&race.me.goal-race.me.s<64)strip.push(race)
  if(jump&&race.tick<tick&&race.tick>=tick-31){
   const frames=race.field.map(pose)
   display.chase(frames[0],race.tick/60)
   display.effects.draw(frames,race.tick/60,false,false,cars)
  }
 }
 if(duel&&race.me.finish){
  const finish=race.me.finish*60
  const t=finish-Math.max(0,10-(tick-finish)*.48)
  display.finish(strip.at(t,true).frames,t/60,strip.at(finish,true).frames)
 }else display.render(race,race.field.map(pose),tick/60)
 old=tick
 return {s:race.me.s,tick}
}
const mark=new Image(1540,536)
mark.src='/arcade/long-dog-grand-prix/crown/royal-mark.svg'
await mark.decode()
const card=document.createElement('canvas')
const endCard=(phase:number)=>{
 const canvas=display.renderer.domElement
 const w=card.width=canvas.width,h=card.height=canvas.height
 const ctx=card.getContext('2d')!
 ctx.drawImage(canvas,0,0)
 ctx.fillStyle='rgba(12,17,59,'+Math.min(.56,phase*2.72)+')'
 ctx.fillRect(0,0,w,h)
 const a=Math.min(1,phase*4.5)
 const prop=.628*(1+Math.sin(Math.PI*a)*.135-.281*(1-a)**3+.044*phase)
 ctx.translate(w*.5,h*.48)
 ctx.scale(prop*w,prop*w)
 ctx.rotate(-.15*(1-a))
 ctx.globalAlpha=a
 const aspect=268/770
 ctx.drawImage(mark,-.5,-aspect/2,1,aspect)
 return card.toDataURL('image/jpeg',.969)
}
Object.assign(window,{draw,poster,endCard})
export {}
