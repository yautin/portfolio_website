// Offline, dust-free environment exposures for the shop and palace glass.
import * as T from 'three'
import {Kingdom} from '../../packages/long-dog-grand-prix/crown/course'
import {lightScene} from '../../packages/long-dog-grand-prix/crown/light'
import {Village} from '../../packages/long-dog-grand-prix/crown/village'
import {horizon} from '../../packages/long-dog-grand-prix/crown/sky'
import {probes} from '../../packages/long-dog-grand-prix/crown/glass'

const renderer=new T.WebGLRenderer({alpha:true,preserveDrawingBuffer:true})
const scene=new T.Scene(),lights=lightScene(scene,renderer)
const signal=new AbortController().signal,village=new Village()
const [sky]=await Promise.all([horizon(signal),village.load(signal,new Kingdom())])
sky.bind(village)
scene.add(village.group,sky.sea)
const size=384
const target=new T.WebGLCubeRenderTarget(size,{minFilter:T.LinearFilter})
const lens=new T.CubeCamera(.19,314,target)
const stage=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,10)
camera.position.z=2
const surface=new T.ShaderMaterial({
 uniforms:{probe:{value:target.texture}},
 vertexShader:`varying vec2 st;
 void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`uniform samplerCube probe;
 varying vec2 st;
 void main(){
  vec2 a=(st-.5)*vec2(6.2831853,2.3561945);
  vec3 dir=vec3(sin(a.x)*cos(a.y),sin(a.y),-cos(a.x)*cos(a.y));
  gl_FragColor=textureCube(probe,dir);
  #include <colorspace_fragment>
 }`
})
stage.add(new T.Mesh(new T.PlaneGeometry(2,2),surface))
renderer.setSize(1024,384,false)
renderer.setClearColor(0,0)
village.glazing.visible=false
village.ambient!.visible=false
function panorama(i:number){
 const pos=probes[i]
 lens.position.copy(pos)
 lights.move(pos.x,pos.y,pos.z)
 village.update(pos,3,false,i===4?1:0)
 // Static scene only. The real sky reflection is evaluated in the window
 // shader. The moving ships and couriers should never appear twice.
 for(const {mesh,level} of village.propellers)if(level===7||level===9||level===10||level===15)mesh.visible=false
 lens.update(renderer,scene)
 renderer.render(stage,camera)
 return renderer.domElement.toDataURL().split(',')[1]
}
Object.assign(window,{panorama})
window.addEventListener('pagehide',()=>{
 surface.dispose()
 target.dispose()
 stage.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose()})
 lights.dispose()
 village.dispose();sky.dispose()
 renderer.dispose()
},{once:true})
export {}
