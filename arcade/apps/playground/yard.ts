import * as T from 'three'
import {machines} from '../../packages/long-dog-grand-prix/crown/fleet'
import {Motor} from '../../packages/long-dog-grand-prix/crown/drive'
import {Stable,Rider} from '../../packages/long-dog-grand-prix/crown/stable'
import {Clock} from '../../packages/platform/math'
import {lightScene} from '../../packages/long-dog-grand-prix/crown/light'

const controller=new AbortController()
const stable=await new Stable().load(controller.signal)
const scene=new T.Scene()
const renderer=new T.WebGLRenderer({antialias:true})
document.querySelector('#stage')!.appendChild(renderer.domElement)
const camera=new T.PerspectiveCamera(54,1,.05,430)
const light=lightScene(scene,renderer)
const material=(color:string)=>new T.MeshLambertMaterial({color})
const asphalt=new T.Mesh(new T.PlaneGeometry(388,388).rotateX(-Math.PI/2),material('#927973'))
asphalt.receiveShadow=true
scene.add(asphalt,new T.GridHelper(376,47,0xffedc4,0xffd9a9))
const colors=[material('#f02811'),material('#ffefc4')]
const poles=new T.CylinderGeometry(.12,.27,1.3,12)
for(let i=0;i<22;i++)for(const j of [-1,1]){
 const mesh=new T.Mesh(poles,colors[i%2])
 mesh.position.set(i>5?32-Math.cos((i-5)*.26)*(32-j*8):8*j,.65,i>5?-49-Math.sin((i-5)*.26)*(32-j*8):-i*9)
 mesh.castShadow=true;scene.add(mesh)
}
const ramp=new T.Mesh(new T.BoxGeometry(10,1,12),material('#0cc4db'))
ramp.position.set(0,-.029,-84);ramp.rotation.x=.166
scene.add(ramp)
scene.background=new T.Color('#69c7f2')
const keys=new Set<string>()
let i=0,m=new Motor(i),rider=new Rider(stable,i),t=0
const overlay=document.createElement('div')
overlay.style.cssText='position:absolute;top:22px;left:22px;white-space:pre;font:17px monospace;text-shadow:0 1px 3px black;'
document.body.append(overlay)
function reset(id:number){
 scene.remove(rider.root)
 rider.dispose()
 rider=new Rider(stable,id)
 m=new Motor(machines[id].family)
 scene.add(rider.root)
 t=0;i=id
}
reset(0)
const clock=new Clock()
onresize=()=>{
 camera.aspect=innerWidth/innerHeight
 renderer.setSize(innerWidth,innerHeight)
 camera.updateProjectionMatrix()
}
window.dispatchEvent(new Event('resize'))
onkeydown=e=>{
 if(e.code=='KeyR')reset(i)
 if(e.code.startsWith('Digit')&&+e.key>=1&&+e.key<=machines.length)reset(+e.key-1)
 keys.add(e.code)
}
onkeyup=e=>keys.delete(e.code)
onblur=()=>{keys.clear();m.cancel()}
function tick(){
 const forward=keys.has('KeyW')||keys.has('ArrowUp'),back=keys.has('KeyS')||keys.has('ArrowDown')
 const stop=keys.has('KeyH')||forward&&back
 const turn=+(keys.has('KeyD')||keys.has('ArrowRight'))-+(keys.has('KeyA')||keys.has('ArrowLeft'))
 m.advance({gas:+forward,turn,brake:+(stop||back),pedal:stop?'stop':back?'reverse':undefined,drift:keys.has('Space'),item:false})
 const z=-m.z
 const up=Math.abs(m.x)<5&&z>78&&z<=89.5
 if(up&&z>88&&m.speed>12)m.jump(14.4,true)
 const floor=up?(z-78)*.166:0
 m.surface(floor,up?.166:0)
 for(const axis of ['x','z'] as const){
  if(Math.abs(m[axis])>175){
   m[axis]=Math.sign(m[axis])*174.99
   m.impact(.76,1)
   m.heading=axis==='x'?-m.heading:Math.PI-m.heading
   m.speed*=.5
  }
 }
 t++
}
renderer.setAnimationLoop(now=>{
 clock.advance(now,tick)
 rider.pose(m,t/60)
 light.move(m.x,m.y,m.z)
 const d=8.36
 camera.position.set(m.x-Math.sin(m.heading)*d,m.y+3.44+m.flight*1.18,m.z+Math.cos(m.heading)*d)
 camera.lookAt(m.x+12*Math.sin(m.heading),m.y-.76,m.z-12*Math.cos(m.heading))
 renderer.render(scene,camera)
 overlay.textContent='Crownpaw | 1–'+machines.length+'  '+machines[i].name+'   W A S D / H Brake / Space / R\n'+Math.round(m.speed*3.6)+' km/h  '+(m.wing?'Glide':m.boost?'Boost':m.side?'Drift '+m.stage:'')
})
Object.assign(window,{yard:()=>({t,x:m.x,z:m.z,heading:m.heading,drifts:m.drifts,boosts:m.boosts,launches:m.launched,speed:m.speed,wing:m.wing,side:m.side,charge:m.charge,lift:m.lift})})
