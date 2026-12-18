import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {finishes} from './routes'

export const sceneRoot='/arcade/after-midnight/'
export async function loadScene(vehicle:number,signal:AbortSignal,onload:(p:number)=>void,area=0,all=false){
  let done=0
  async function file(name:string){
    const response=await fetch(sceneRoot+name,{signal})
    if(!response.ok)throw new Error('Missing game asset '+name)
    const bytes=await response.arrayBuffer()
    onload(++done*(all?.128:area===2?.213:.32))
    return bytes
  }
  const model=['arc','kite','tempest'][vehicle]
  const plates=['bay.webp','central.webp','summit.webp']
  const [body,...landscapes]=await Promise.all([file(model+'.glb'),...(all?[...plates,'pines.webp']:area===2?[plates[area],'pines.webp']:[plates[area]]).map(file)])
  signal.throwIfAborted()
  const gltf=await new GLTFLoader().parseAsync(body,'')
  const skies:T.Texture<ImageBitmap>[]=[]
  try{
    for(const plate of landscapes){
      const bg=await createImageBitmap(new Blob([plate],{type:'image/webp'}),{imageOrientation:'flipY'})
      const plateTexture=new T.Texture(bg)
      plateTexture.wrapS=T.MirroredRepeatWrapping
      plateTexture.needsUpdate=true
      skies.push(plateTexture)
      signal.throwIfAborted()
    }
    onload(.76)
    return {model:gltf.scene,sky:skies[0],skies,trees:skies.at(-1)!}
  }catch(error){
    for(const texture of skies)texture.image.close()
    discardTree(gltf.scene)
    throw error
  }
}
/** Shader colours are authored in display space for our hand-painted lighting. */
export function palette(hex:string){
  return new T.Color(hex).convertLinearToSRGB()
}
export function lighting(texture:T.Texture,paint:number){
  return {
    bay:{value:texture},district:{value:0},sunset:{value:new T.Color(1,1,1)},haze:{value:new T.Color(.46,.37,.64)},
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
  uniform float district;
  uniform vec3 haze;
  vec3 panorama(vec3 d){
    d=normalize(d);
    float base=district>1.5?.324:district>.5?.166:.232;
    float anchor=district>1.5?.57:.406;
    // One mirrored texture cycle per revolution. Remove the atan branch
    // jump from both derivatives so mip levels stay continuous behind us.
    vec2 uv=vec2(anchor+atan(d.x,-d.z)*.318309886,base+asin(clamp(d.y,-1.,1.))*1.02);
    vec2 dx=dFdx(uv),dy=dFdy(uv);
    dx.x-=2.*round(dx.x*.5);
    dy.x-=2.*round(dy.x*.5);
    vec3 c=textureGrad(bay,uv,dx,dy).rgb*sunset;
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
        vRay=vec3((position.xy+vec2(projectionMatrix[2][0],projectionMatrix[2][1]))/vec2(projectionMatrix[0][0],projectionMatrix[1][1]),-1.)*mat3(viewMatrix);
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

// Make the WebGL check on the actual drawing surface. Holding a second probe
// context can evict the garage on devices with a small context limit.
export async function openScene(powerPreference:WebGLPowerPreference,...args:Parameters<typeof loadScene>) {
  const signal=args[1]
  signal.throwIfAborted()
  const canvas=document.createElement('canvas')
  const options:WebGLContextAttributes={alpha:false,antialias:true,powerPreference}
  const context=canvas.getContext('webgl2',options) as WebGL2RenderingContext|null
  if(!context)throw new DOMException('WebGL 2 is unavailable','NotSupportedError')
  let renderer:T.WebGLRenderer|undefined
  try{
    renderer=new T.WebGLRenderer({canvas,context,...options})
    const data=await loadScene(...args)
    if(signal.aborted||context.isContextLost()){
      discardTree(data.model)
      for(const texture of data.skies){texture.dispose();texture.image.close()}
      throw new Error('Renderer interrupted')
    }
    return {...data,renderer}
  }catch(error){
    renderer?.dispose()
    if(!context.isContextLost())context.getExtension('WEBGL_lose_context')?.loseContext()
    throw error
  }
}
