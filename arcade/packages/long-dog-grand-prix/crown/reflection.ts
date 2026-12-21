import * as T from 'three'
import type {Village} from './village'
import {sunbeam} from './light'

// A second, low resolution view of the shoreline. The mirrored objects share
// the original vertex buffers. No road shadows, riders, particles or HUD enter
// this pass. Alpha distinguishes a covered pixel from the moving sky.
export class LookingGlass {
 private readonly target=new T.WebGLRenderTarget(4,4,{stencilBuffer:false})
 private readonly scene=new T.Scene()
 private readonly clear=new T.Color()
 private readonly pairs:{source:T.Mesh;image:T.Mesh;level:number;range:number}[]=[]
 private readonly material=new T.ShaderMaterial({
  vertexColors:true,side:T.DoubleSide,uniforms:{key:{value:sunbeam}},
  vertexShader:`
   attribute vec2 paint;
   attribute float occlusion;
   varying vec3 tint;
   varying float above;
   uniform vec3 key;
   void main(){
    vec4 p=modelMatrix*vec4(position,1.);
    above=-p.y;
    vec3 n=normalize(mat3(modelMatrix)*normal)*vec3(1.,-1.,1.);
    float sun=.21+.79*smoothstep(-.29,.8,dot(n,key));
    tint=color*color*(.35+vec3(.75,.58,.46)*sun)*(1.-.61*occlusion);
    if(paint.y==204.||paint.y==214.)tint=vec3(.28,.79,.99);
    gl_Position=projectionMatrix*viewMatrix*p;
   }`,
  fragmentShader:`
   varying vec3 tint;
   varying float above;
   void main(){
    if(above<-.07)discard;
    float a=1.-smoothstep(103.,216.,1./gl_FragCoord.w);
    gl_FragColor=vec4(tint*a,a);
   }`
 })
 readonly mirror={value:this.target.texture}
 readonly strength={value:0}
 constructor(){
  this.scene.scale.y=-1
  this.target.texture.name='Harbour reflection'
 }
 bind(village:Village){
  for(const {mesh:source,level,range} of village.blocks){
   if(level===2||level===3||level===4||level===8)continue
   const center=level>=5?source.position:source.geometry.boundingSphere!.center
   if(center.z+range<-32||center.y+range<-.1)continue
   const image=new T.Mesh(source.geometry,this.material)
   image.matrixAutoUpdate=false
   this.scene.add(image)
   this.pairs.push({source,image,level,range})
  }
 }
 draw(renderer:T.WebGLRenderer,camera:T.PerspectiveCamera,low:boolean){
  const p=camera.position
  this.strength.value=T.MathUtils.smoothstep(p.z,9,64)*(1-T.MathUtils.smoothstep(p.x,216,277))
  if(this.strength.value<.001)return
  const size=low?224:480,aspect=camera.aspect
  this.target.setSize(Math.ceil(Math.min(1,aspect)*size),Math.ceil(Math.min(1,1/aspect)*size))
  for(const {source,image,level,range} of this.pairs){
   const center=level>=5?source.position:source.geometry.boundingSphere!.center
   image.visible=source.visible&&center.distanceTo(p)-range<(low?111:202)
   if(!image.visible)continue
   if(level>=5)source.updateMatrix()
   image.matrix.copy(source.matrix)
  }
  const old=renderer.getRenderTarget()
  const opacity=renderer.getClearAlpha()
  renderer.getClearColor(this.clear)
  try{
   renderer.setClearColor(0,0)
   renderer.setRenderTarget(this.target)
   renderer.render(this.scene,camera)
  }finally{
   renderer.setRenderTarget(old)
   renderer.setClearColor(this.clear,opacity)
  }
 }
 dispose(){
  this.scene.clear()
  this.pairs.length=0
  this.target.dispose()
  this.material.dispose()
 }
}

