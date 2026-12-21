import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {clamp} from '../platform/math'

export const red='#ff3045',cream='#fff6dc',ink='#212139',blue='#009bd3',lemon='#ffcb32',pink='#ff8192'
export const pi=Math.PI
// A rounded triangular ear loft, asymmetric from root to tip.
function ear(){
 const vertices=[],indices=[]
 for(let i=0;i<=14;i++){
  const t=i/14,r=(1-t)**.52*(.86+.58*Math.sin(pi*(t+.11)))
  for(let k=0;k<16;k++){
   const a=k*pi/8
   vertices.push(Math.sin(a)*r*.45,t-.5,.23*r*Math.cos(a)+.14*t*t)
   const j=i*16+k,b=i*16+(k+1)%16
   if(i)indices.push(j-16,b-16,j,b-16,b,j)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals()
 return g
}
export class Studio {
 geo={
  hoop:new T.TorusGeometry(.465,.035,8,44),
  bubble:new T.SphereGeometry(.5,24,16),round:new T.SphereGeometry(.5,16,11),
  pearl:new T.SphereGeometry(.5,24,16),
  small:new T.SphereGeometry(.5,9,6),
  ear:ear(),box:new T.BoxGeometry(),loaf:new RoundedBoxGeometry(1,1,1,2,.225),
  tin:new T.CylinderGeometry(.5,.5,1,16),ring:new T.TorusGeometry(.39,.11,8,24),
  cap:new T.CylinderGeometry(.04,.5,1,12),shadow:new T.PlaneGeometry()
 }
 // Studio highlights without the global DFG texture. In r184 its disposal
 // listeners retain a WebGL context for every retired racing surface.
 gloss=new T.MeshPhongMaterial({shininess:32,specular:0x3a363b})
 flat=new T.MeshLambertMaterial()
 film=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:`varying float rim;
   void main(){
    vec4 pos=modelViewMatrix*instanceMatrix*vec4(position,1.);
    rim=1.-max(0.,dot(normalize(-pos.xyz),normalize(normalMatrix*mat3(instanceMatrix)*normal)));
    gl_Position=projectionMatrix*pos;
   }`,
  fragmentShader:`varying float rim;
   void main(){
    gl_FragColor=vec4(mix(vec3(.2,.84,1.),vec3(.93,1.,1.),smoothstep(.55,1.,rim)),.079+.82*rim*rim);
   }`
 })
 shadow:T.MeshBasicMaterial
 constructor(){
  const data=new Uint8Array(64*64*4)
  for(let i=0;i<4096;i++){
   const r=Math.hypot(i%64-31.5,Math.floor(i/64)-31.5)/32
   data.set([255,255,255,Math.round(139*clamp(1-r*r)**2)],4*i)
  }
  const map=new T.DataTexture(data,64,64);map.magFilter=T.LinearFilter;map.needsUpdate=true
  this.shadow=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2})
 }
 dispose(){
  Object.values(this.geo).forEach(g=>g.dispose());this.gloss.dispose();this.film.dispose();this.flat.dispose();this.shadow.map?.dispose();this.shadow.dispose()
 }
}
type Shape=keyof Studio['geo']
const local=new T.Object3D(),mat=new T.Matrix4(),color=new T.Color()
const colours=new Map<string,T.Color>()
export function tint(c:string){
 if(!colours.has(c))colours.set(c,new T.Color(c))
 return colours.get(c)!
}
export class Batch extends T.Group{
 pool=new Map<Shape,T.InstancedMesh>()
 basis=new T.Matrix4()
 constructor(public kit:Studio,public live=false){super()}
 reset(){
  for(const m of this.pool.values())m.count=0
  this.basis.identity()
 }
 place(x:number,y:number,z:number,angle=0,roll=0,pitch=0){
  this.basis.makeRotationFromEuler(local.rotation.set(pitch,-angle,roll,'YXZ')).setPosition(x,y,z)
 }
 part(shape:Shape,c:string,x:number,y:number,z:number,w:number,h=w,d=w,rx=0,ry=0,rz=0){
  let m=this.pool.get(shape)
  if(!m||m.count===m.instanceMatrix.count){
   const dest=new T.InstancedMesh(this.kit.geo[shape],shape==='bubble'?this.kit.film:shape==='shadow'?this.kit.shadow:this.live?this.kit.gloss:this.kit.flat,m?m.count*2:64)
   dest.count=0
   if(m){
    dest.instanceMatrix.array.set(m.instanceMatrix.array)
    dest.setColorAt(0,color)
    dest.instanceColor!.array.set(m.instanceColor!.array)
    dest.count=m.count;this.remove(m);m.dispose()
   }
   this.add(dest);m=dest;this.pool.set(shape,m)
   m.frustumCulled=!this.live
   if(this.live)m.instanceMatrix.setUsage(T.DynamicDrawUsage)
   m.receiveShadow=shape!=='shadow';m.castShadow=shape!=='shadow'&&shape!=='small'&&shape!=='bubble'
  }
  local.position.set(x,y,z);local.rotation.set(rx,ry,rz,'YXZ');local.scale.set(w,h,d);local.updateMatrix()
  m.setMatrixAt(m.count,mat.multiplyMatrices(this.basis,local.matrix))
  m.setColorAt(m.count++,tint(c))
 }
 blob(x:number,z:number,w:number,h:number,y=.028){this.part('shadow','#4a2947',x,y,z,w,h,1,-pi/2)}
 flush(){
  for(const m of this.pool.values()){
   m.instanceMatrix.needsUpdate=true
   if(m.instanceColor)m.instanceColor.needsUpdate=true
  }
 }
 dispose(){for(const m of this.pool.values())m.dispose();this.pool.clear();this.clear()}
}
