import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {finishes} from './routes'

export const sceneRoot='/arcade/after-midnight/'
export async function loadScene(vehicle:number,signal:AbortSignal,onload:(p:number)=>void){
  let done=0
  async function file(name:string){
    const response=await fetch(sceneRoot+name,{signal})
    if(!response.ok)throw new Error('Missing game asset '+name)
    const bytes=await response.arrayBuffer()
    onload(++done*.32)
    return bytes
  }
  const model=['arc','kite','tempest'][vehicle]
  const [body,plate]=await Promise.all([file(model+'.glb'),file('bay.webp')])
  signal.throwIfAborted()
  const gltf=await new GLTFLoader().parseAsync(body,'')
  const bg=await createImageBitmap(new Blob([plate],{type:'image/webp'}),{imageOrientation:'flipY'})
  if(signal.aborted){bg.close();signal.throwIfAborted()}
  const sky=new T.Texture(bg)
  sky.wrapS=T.MirroredRepeatWrapping
  sky.needsUpdate=true
  onload(.76)
  return {model:gltf.scene,sky}
}
/** Shader colours are authored in display space for our hand-painted lighting. */
export function palette(hex:string){
  return new T.Color(hex).convertLinearToSRGB()
}
export function lighting(texture:T.Texture,paint:number){
  return {
    bay:{value:texture},sunset:{value:new T.Color(1,1,1)},haze:{value:new T.Color(.46,.37,.64)},
    clock:{value:0},low:{value:0},shade:{value:0},wetness:{value:.83},roadWidth:{value:8.15},
    distanceS:{value:0},yaw:{value:0},car:{value:new T.Vector3()},right:{value:new T.Vector3()},
    lights:{value:new T.Vector4()},paint:{value:palette(finishes[paint].hex)},reduced:{value:0}
  }
}
export type Lights=ReturnType<typeof lighting>

export function discardTree(root:T.Object3D){
  const geometries=new Set<T.BufferGeometry>(),materials=new Set<T.Material>()
  root.traverse(child=>{
    if(child instanceof T.Mesh||child instanceof T.Points||child instanceof T.Line)geometries.add(child.geometry)
    if(child instanceof T.Mesh||child instanceof T.Points||child instanceof T.Line||child instanceof T.Sprite){
      for(const m of Array.isArray(child.material)?child.material:[child.material])materials.add(m)
    }
  })
  geometries.forEach(g=>g.dispose())
  materials.forEach(m=>m.dispose())
  root.clear()
}
export const skyFunctions=`
  uniform sampler2D bay;
  uniform vec3 sunset;
  uniform vec3 haze;
  vec3 panorama(vec3 d){
    d=normalize(d);
    vec2 uv=vec2(.406+atan(d.x,-d.z)*.337,.232+asin(clamp(d.y,-1.,1.))*1.02);
    vec3 c=texture2D(bay,uv).rgb*sunset;
    c=mix(c,vec3(.047,.055,.144),smoothstep(.88,1.1,uv.y));
    return mix(c,.29*haze,smoothstep(.045,.23,-d.y));
  }
`
export function backdrop(lights:Lights){
  const shader=new T.ShaderMaterial({
    uniforms:lights,depthWrite:false,depthTest:false,
    vertexShader:`
      varying vec3 vRay;
      void main(){
        vRay=vec3(position.xy/vec2(projectionMatrix[0][0],projectionMatrix[1][1]),-1.)*mat3(viewMatrix);
        gl_Position=vec4(position.xy,1.,1.);
      }`,
    fragmentShader:skyFunctions+`
      varying vec3 vRay;
      void main(){
        gl_FragColor=vec4(panorama(vRay),1.);
      }`
  })
  const mesh=new T.Mesh(new T.PlaneGeometry(2,2),shader)
  mesh.frustumCulled=false
  mesh.renderOrder=-1000
  return mesh
}
