import * as T from 'three'
import type {CarState} from './physics'
import type {Lights} from './graphics'
import {discardTree,skyFunctions} from './graphics'
import type {Point} from './routes'
import {models} from './routes'
import carShader from './shaders/car.frag?raw'

const surfaces=['Pearl','Carbon','Alloy','Chrome','Tyre','Glazing','Brake','Reflector','Stripe','Headlight','Amber','Tag']
function combine(node:T.Object3D){
  const verts:number[]=[],norms:number[]=[],surface:number[]=[],indices:number[]=[]
  for(const child of node.children){
    if(!(child instanceof T.Mesh))continue
    const geom:T.BufferGeometry=child.geometry
    const pos=geom.getAttribute('position')
    const norm=geom.getAttribute('normal')
    const offset=verts.length/3
    const kind=surfaces.indexOf(child.material.name)
    for(let i=0;i<pos.count;i++){
      verts.push(pos.getX(i),pos.getY(i),pos.getZ(i))
      norms.push(norm.getX(i),norm.getY(i),norm.getZ(i))
      surface.push(kind)
    }
    if(geom.index)for(let i=0;i<geom.index.count;i++)indices.push(offset+geom.index.getX(i))
    else for(let i=0;i<pos.count;i++)indices.push(offset+i)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(norms,3))
  g.setAttribute('surface',new T.Float32BufferAttribute(surface,1))
  g.setIndex(indices)
  return g
}
export function rig(model:T.Group,lights:Lights,vehicle:number,ghost=false){
  const car=new T.Group()
  const chassis=new T.Group()
  car.add(chassis)
  const material=new T.ShaderMaterial({
    uniforms:lights,side:T.DoubleSide,
    vertexShader:`
      attribute float surface;
      varying vec3 world, nrm, localPos;
      varying float kind;
      void main(){
        world=(modelMatrix*vec4(position,1.)).xyz;
        nrm=normalize(mat3(modelMatrix)*normal);
        localPos=position;
        kind=surface;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:ghost?`
      varying vec3 nrm, world;
      void main(){
        float f=abs(dot(normalize(nrm),normalize(cameraPosition-world)));
        gl_FragColor=vec4(.62,.91,1.,.09+.34*pow(1.-f,2.));
      }`:skyFunctions+carShader,transparent:ghost,depthWrite:!ghost
  })
  const wheels:T.Mesh[]=[]
  for(const part of model.children){
    const mesh=new T.Mesh(combine(part),material)
    mesh.position.copy(part.position)
    mesh.name=part.name
    if(part.name.startsWith('Wheel')){
      car.add(mesh)
      wheels.push(mesh)
    }else chassis.add(mesh)
  }
  if(!ghost)discardTree(model)
  const pose=(c:CarState,p:Point)=>{
    car.position.set(p.x,p.y+.014,p.z)
    car.rotation.set(p.grade,-p.h-c.yaw,0,'YXZ')
    chassis.rotation.z=c.roll
    chassis.rotation.x=.009*c.gas-.018*c.brake+.015*c.jet
    for(const wheel of wheels){
      const front=wheel.name.startsWith('WheelF')
      const correction=front?(c.steer*-.26+c.slide*c.yaw*.84):0
      wheel.rotation.set(-c.s/wheel.position.y,correction,0,'YXZ')
    }
    if(ghost)return
    lights.lights.value.set(c.brake,c.jet,c.hit,models[vehicle].length*.5)
    lights.car.value.copy(car.position)
    lights.right.value.set(Math.cos(p.h+c.yaw),0,Math.sin(p.h+c.yaw))
  }
  return {car,pose}
}
