import * as T from 'three'
import {machines} from '../../packages/long-dog-grand-prix/crown/fleet'
import {Stable,Rider,atRest} from '../../packages/long-dog-grand-prix/crown/stable'
import {lightScene} from '../../packages/long-dog-grand-prix/crown/light'

const host=document.querySelector('#stage')!
const options=new URLSearchParams(location.search)
const controller=new AbortController()
const stable=await new Stable().load(controller.signal)
const cars=machines.map((_,i)=>new Rider(stable,i,0,false,Number(options.get("driver")||0)))
const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
host.appendChild(renderer.domElement)
const scene=new T.Scene()
const lights=lightScene(scene,renderer)
const camera=new T.PerspectiveCamera(29,1,.1,100)
lights.move(0,0,0)
lights.detail(false)
if(!options.has('cutout')){
 scene.background=new T.Color(0xffedc4)
 const ground=new T.Mesh(new T.PlaneGeometry(60,60).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0xffedc4}))
 scene.add(ground)
}
function shot(vehicle=0,yaw=143,turn=0,t=0,angle=.31,dist=6.3,center=Number(options.get("y")||1),flight=Number(options.get("flight")||0)){
 renderer.setSize(innerWidth,innerHeight)
 camera.aspect=innerWidth/innerHeight
 camera.updateProjectionMatrix()
 const a=yaw/180*Math.PI
 camera.position.set(dist*Math.sin(a)*Math.cos(angle),1+dist*Math.sin(angle),dist*Math.cos(a)*Math.cos(angle))
 camera.position.y+=center-1
 camera.lookAt(0,center,0)
 for(const car of cars)car.root.removeFromParent()
 const car=cars[vehicle]
 if(options.has('solo')){
  for(const part of car.body.children)part.visible=part===car.pilot
  for(const part of car.root.children)part.visible=part===car.body
 }
 scene.add(car.root)
 car.pose({...atRest(),flight,lean:turn,steer:turn,speed:Math.abs(turn)*26,spin:t*3},t,false,
  options.has('victory')?1:0,options.has('hello')?t:undefined)
 renderer.render(scene,camera)
}
// Only exposed on the local model turntable for fit and skeleton checks.
Object.assign(window,{shot,rigs:cars,atRest})
shot()
export {}
