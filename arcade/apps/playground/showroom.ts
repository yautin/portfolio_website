import * as T from 'three'
import {backdrop,lighting,loadScene} from '../../packages/after-midnight/graphics'
import {rig} from '../../packages/after-midnight/vehicle'
import {idle} from '../../packages/after-midnight/physics'
const query=new URLSearchParams(location.search)
const vehicle=Number(query.get('car'))
const resources=await loadScene(vehicle,new AbortController().signal,()=>{})
const lights=lighting(resources.sky,Number(query.get('paint')))
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
const camera=new T.PerspectiveCamera(42,innerWidth/innerHeight,.05,1000)
renderer.setSize(innerWidth,innerHeight)
document.getElementById('stage')!.append(renderer.domElement)
const scene=new T.Scene()
const vehicleRig=rig(resources.model,lights,vehicle)
scene.add(vehicleRig.car,backdrop(lights))
const floor=new T.Mesh(new T.PlaneGeometry(100,100),new T.MeshBasicMaterial({color:0x29243c}))
floor.rotation.x=-Math.PI/2
scene.add(floor)
vehicleRig.pose(idle(),{x:0,y:0,z:0,h:0,grade:0,k:0})
function draw(a:number){
  camera.position.set(Math.sin(a)*5.7,1.56,Math.cos(a)*5.7)
  camera.lookAt(0,.73,0)
  renderer.render(scene,camera)
}
Object.assign(window,{draw})
draw(.62)
