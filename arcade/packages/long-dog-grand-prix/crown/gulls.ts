import * as T from 'three'
import {sunbeam} from './light'

// Three small families over open water. Their orbits stay outboard of the
// whole course, including the high lane, and clear of the boats' masts.
const currents=[
 // centre x/y/z, radii, angular velocity, reference time, phase
 [-8,36,250,25,16,.327,33.6,4.55],
 [-258,69,81,18,34,-.273,38.7,2.13],
 [-13,66,161,19,23,.33,42.5,2.91]
]
export const gullCount=currents.length*3
export function soar(i:number,t:number,body:T.Object3D){
 const [x,y,z,rx,rz,w,epoch,angle]=currents[Math.floor(i/3)]
 const wing=[0,1,-1][i%3]
 const a=(t-epoch)*w+angle-(i%3)*.36*Math.sign(w)
 const c=Math.cos(a),s=Math.sin(a),roll=t*1.043+i*1.159
 const u=rx+wing*3,v=rz+wing*3
 const vx=-u*w*s,vz=v*w*c,vy=3.18*w*Math.cos(2*a)+.37*1.043*Math.cos(roll)
 const speed=Math.sqrt(vx*vx+vz*vz)
 // Follow the climb and bank into the tighter ends of each ellipse.
 // The signed lateral acceleration is (vx*az-vz*ax)/speed.
 const bank=Math.atan2(u*v*w*w*w,9.81*speed)
 body.position.set(x+u*c,y+wing*2.54+1.59*Math.sin(2*a)+.37*Math.sin(roll),z+v*s)
 body.rotation.set(-Math.atan2(vy,speed),Math.atan2(vx,vz),bank+.089*Math.sin(roll),'YXZ')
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
 function grid(cols:number,rows:number,draw:(i:number,j:number)=>void,wrap=false){
  let k=pos.length/3
  const stride=wrap?cols:cols+1
  for(let j=0;j<=rows;j++)for(let i=0;i<stride;i++,k++){
   draw(i,j)
   if(j&&(i||wrap)){
    const prev=i?k-1:k+stride-1
    if(!wrap||j<rows)indices.push(prev-stride,prev,k)
    if(!wrap||j>1)indices.push(prev-stride,k,k-stride)
   }
  }
 }
 const white=0xfffaed,blue=0x9fbdda,navy=0x203656
 // A single tapered breast and a round forehead, with a little
 // amber beak. Keep the dark tips readable against high white cloud.
 const cross=[[.986,0,0,.214],[.868,.076,.055,.232],[.71,.129,.088,.234],
  [.695,.166,.153,.253],[.579,.246,.237,.237],[.426,.28,.287,.188],
  [.238,.302,.3,.094],[.031,.347,.31,.019],[-.168,.328,.284,-.012],
  [-.5,.221,.167,.013],[-.771,.134,.065,.097],[-1.05,.355,.026,.163],[-1.062,0,0,.163]]
 grid(12,cross.length-1,(i,j)=>{
  const [z,w,h,y]=cross[j],a=i*Math.PI/6
  const tail=j===cross.length-2
  point(Math.sin(a)*w,y+Math.cos(a)*h,z-(tail?.112*Math.abs(Math.sin(a)):0),
   j<=2?0xff9c18:j>=cross.length-2?blue:white)
 },true)
 for(const side of [-1,1]){
  grid(6,3,(i,j)=>{
   const a=i*Math.PI/3,b=(j/3-.5)*Math.PI
   point(side*(.24+.049*Math.cos(a)*Math.cos(b)),.275+.063*Math.sin(b),.515+.059*Math.sin(a)*Math.cos(b),navy)
  },true)
  // Swept primaries, bowed secondaries and a rounded shoulder.
  const span=[[.13,.04,.38,-.54],[.45,.142,.357,-.544],[.869,.322,.383,-.405],
   [1.121,.397,.4,-.292],[1.31,.398,.375,-.265],[1.515,.335,.25,-.361],
   [1.725,.223,.103,-.463],[1.863,.118,-.012,-.508],
   [2.043,-.031,-.21,-.594],[2.219,-.207,-.535,-.635]]
  grid(4,span.length-1,(i,j)=>{
   const [x,y,nose,tail]=span[j],f=i/4
   const feather=(j>4?.053:0)*Math.sin((j-4)*2.48)*f
   point(side*x,y+.115*Math.sin(f*Math.PI)*(1-j/10),nose+(tail-nose)*f+feather,
    j>=8||j===7&&i<4||j===6&&i<2?navy:i===4||i===0||j===0?white:blue)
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
  side:T.DoubleSide,vertexColors:true,uniforms:{clock:{value:0},key:{value:sunbeam},visibility:{value:1}},
  vertexShader:`
   varying vec3 plumage,face;
   varying float haze;
   uniform float clock,visibility;
   void main(){
    float id=float(gl_InstanceID),wind=clock+.31*id;
    vec3 p=position,n=normal;
    // The wrist trails the shoulder. The two segments keep their span
    // as the bird changes from a short burst of strokes into a glide.
    float reach=abs(p.x)-.36;
    if(reach>0.){
     float beat=wind*(11.12+.42*sin(id));
     float lift=smoothstep(-.28,.92,sin(1.51*wind+id));
     float arch=.087*sin(2.39*wind)+lift*.46*sin(beat);
     vec2 angle=vec2(arch,arch+lift*.315*sin(beat-1.45));
     vec2 wing=vec2(min(.93,reach),max(.0,reach-.93));
     vec2 c=cos(angle),s=sin(angle);
     float side=sign(p.x);
     p.x=side*(.36+dot(wing,c));
     p.y+=dot(wing,s);
     vec2 axis=mix(vec2(c.x,s.x),vec2(c.y,s.y),smoothstep(.77,1.1,reach));
     n.xy=axis.x*n.xy+side*axis.y*vec2(-n.y,n.x);
    }
    vec4 world=instanceMatrix*vec4(p*visibility,1.);
    face=mat3(instanceMatrix)*n;
    haze=smoothstep(52.,181.,distance(cameraPosition,world.xyz));
    plumage=color;
    gl_Position=projectionMatrix*viewMatrix*world;
   }`,
  fragmentShader:`
   varying vec3 plumage,face;
   varying float haze;
   uniform vec3 key;
   void main(){
    vec3 n=normalize(face)*(gl_FrontFacing?1.:-1.);
    float light=smoothstep(-.28,.92,dot(n,key));
    vec3 diffuse=mix(vec3(.485,.61,.842),vec3(1.15,1.09,1.03),light);
    gl_FragColor=vec4(mix(plumage*diffuse,vec3(.568,.754,.941),.8*haze),1.);
    #include <colorspace_fragment>
   }`
 })
 const body=new T.Object3D()
 const mesh=new T.InstancedMesh(tern(),material,gullCount)
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 mesh.frustumCulled=false
 return {mesh,
  update(pos:T.Vector3,time:number){
   // At the harbour boundary let the distant silhouettes dwindle
   // before culling their shared draw.
   const visibility=T.MathUtils.smoothstep(Math.min(pos.z-28,144-pos.x),0,24)
   mesh.visible=visibility>0
   if(!mesh.visible)return
   material.uniforms.visibility.value=visibility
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
