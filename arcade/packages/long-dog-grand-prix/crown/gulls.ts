import * as T from 'three'
import {sunbeam} from './light'

// Three small families over open water. Their orbits stay outboard of the
// whole course, including the high lane, and clear of the boats' masts.
const currents=[
 // centre x/y/z, radii, angular velocity, reference time, phase
 [-4,26,246,28,12,.327,33.6,1.99],
 [-268,48.5,141,18,34,-.273,38.7,1.14],
 [-13,56,161,19,23,.33,42.5,2.91]
]
export const gullCount=currents.length*3
export function soar(i:number,t:number,body:T.Object3D){
 const [x,y,z,rx,rz,w,epoch,angle]=currents[Math.floor(i/3)]
 const wing=[0,1,-1][i%3]
 const a=(t-epoch)*w+angle-(i%3)*.36*Math.sign(w)
 const c=Math.cos(a),s=Math.sin(a),roll=t*1.043+i*1.159
 const vx=-(rx+wing*3)*w*s,vz=(rz+wing*3)*w*c
 body.position.set(x+(rx+wing*3)*c,y+wing*1.675+1.59*Math.sin(2*a)+.37*Math.sin(roll),z+(rz+wing*3)*s)
 body.rotation.set(-.082*Math.cos(2*a),Math.atan2(vx,vz),Math.sign(w)*.268+.16*Math.sin(roll),'YXZ')
 body.scale.setScalar([1.23,.924,1.046][i%3])
 body.updateMatrix()
}

function tern(){
 const pos:number[]=[],ink:number[]=[],indices:number[]=[]
 const colour=new T.Color()
 function point(x:number,y:number,z:number,c:number){
  colour.set(c)
  pos.push(x,y,z)
  ink.push(colour.r,colour.g,colour.b)
 }
 function grid(cols:number,rows:number,draw:(i:number,j:number)=>void){
  let k=pos.length/3
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++,k++){
   draw(i,j)
   if(i&&j)indices.push(k-cols-2,k-1,k,k-cols-2,k,k-cols-1)
  }
 }
 const white=0xfffbea,blue=0xbacfe1,navy=0x203656
 // A single tapered breast and a round forehead, with a little
 // amber beak. Keep the dark tips readable against high white cloud.
 const cross=[[.98,.007,.014,.245],[.693,.105,.073,.232],[.663,.177,.154,.252],
  [.493,.265,.262,.201],[.238,.272,.299,.09],[-.117,.354,.315,0],
  [-.472,.234,.192,.009],[-.852,.116,.067,.11],[-1.129,.411,.031,.145]]
 grid(10,cross.length-1,(i,j)=>{
  const [z,w,h,y]=cross[j],a=i*Math.PI/5
  point(Math.sin(a)*w,y+Math.cos(a)*h,z,j<=1?0xff9c18:j===8?blue:white)
 })
 for(const side of [-1,1]){
  grid(6,3,(i,j)=>{
   const a=i*Math.PI/3,b=(j/3-.5)*Math.PI
   point(side*(.237+.038*Math.cos(a)*Math.cos(b)),.252+.057*Math.sin(b),.519+.046*Math.sin(a)*Math.cos(b),navy)
  })
  // Swept primaries, bowed secondaries and a rounded shoulder.
  const span=[[.13,.04,.38,-.56],[.54,.184,.34,-.464],[.956,.364,.4,-.317],
   [1.255,.425,.372,-.209],[1.504,.341,.237,-.257],[1.78,.207,.07,-.396],
   [1.87,.136,-.03,-.442],[2.032,.006,-.219,-.511],[2.237,-.201,-.572,-.621]]
  grid(4,span.length-1,(i,j)=>{
   const [x,y,nose,tail]=span[j],f=i/4
   const feather=(j>3?.057:0)*Math.sin((j-4)*2.48)*f
   point(side*x,y+.112*Math.sin(f*Math.PI)*(1-j/9),nose+(tail-nose)*f+feather,
    j>6||j===6&&i<3?navy:i===4||j===0?white:blue)
  })
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(ink,3))
 g.setIndex(indices)
 g.computeVertexNormals()
 return g
}

export function gulls(){
 const material=new T.ShaderMaterial({
  side:T.DoubleSide,vertexColors:true,uniforms:{clock:{value:0},key:{value:sunbeam}},
  vertexShader:`
   varying vec3 plumage;
   uniform vec3 key;
   uniform float clock;
   void main(){
    float id=float(gl_InstanceID),wind=clock+.31*id;
    float reach=max(0.,abs(position.x)-.28);
    float glide=smoothstep(-.71,.46,sin(1.48*wind+id));
    float flap=wind*11.46-.36*reach;
    float arch=.24*sin(2.92*wind)+(.92-.83*glide)*sin(flap);
    vec3 p=position;
    p.x-=sign(p.x)*reach*.227*arch*arch;
    p.y+=reach*.537*arch+max(.0,reach-1.06)*.268*cos(flap)*(1.-glide);
    vec4 world=instanceMatrix*vec4(p,1.);
    vec3 n=normalize(mat3(instanceMatrix)*normal);
    float sun=abs(dot(n,key));
    vec3 diffuse=mix(vec3(.65,.715,.903),vec3(1.15,1.113,1.08),sun);
    plumage=mix(color*diffuse,vec3(.63,.78,.931),.84*smoothstep(52.,181.,distance(cameraPosition,world.xyz)));
    gl_Position=projectionMatrix*viewMatrix*world;
   }`,
  fragmentShader:`
   varying vec3 plumage;
   void main(){
    gl_FragColor=vec4(plumage,1.);
    #include <colorspace_fragment>
   }`
 })
 const body=new T.Object3D()
 const mesh=new T.InstancedMesh(tern(),material,gullCount)
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 mesh.frustumCulled=false
 return {mesh,
  update(pos:T.Vector3,time:number){
   mesh.visible=pos.z>28&&pos.x<144
   if(!mesh.visible)return
   material.uniforms.clock.value=time
   for(let j=0;j<gullCount;j++){
    soar(j,time,body)
    mesh.setMatrixAt(j,body.matrix)
   }
   mesh.instanceMatrix.needsUpdate=true
  },
  dispose(){
   mesh.dispose()
   mesh.geometry.dispose()
   material.dispose()
  }}
}
