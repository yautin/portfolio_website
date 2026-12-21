import * as T from 'three'
import type {Props} from './tokens'

// Each exterior triangle comes off the crystal as one solid sliver. Both
// the cut and the sparkle rosettes are immutable, shared across the grid.
function breakApart(g:T.BufferGeometry){
 const pos=g.getAttribute('position')
 const pieces=new T.BufferGeometry()
 const points:number[]=[],origin:number[]=[],index:number[]=[],edges:number[]=[]
 let id=0
 function triangle(o:T.Vector3,a:T.Vector3,b:T.Vector3,c:T.Vector3){
  for(const v of [a,b,c]){
   points.push(v.x,v.y,v.z)
   origin.push(o.x,o.y,o.z)
   index.push(id)
  }
  edges.push(1,0,0,0,1,0,0,0,1)
 }
 const v=(i:number)=>new T.Vector3().fromBufferAttribute(pos,i)
 for(let i=0;i<pos.count;i+=3,id++){
  const a=v(i),b=v(i+1),c=v(i+2)
  const mid=a.clone().add(b).add(c).divideScalar(3)
  const back=mid.clone().multiplyScalar(.43)
  triangle(mid,a,b,c)
  triangle(mid,a,back,b)
  triangle(mid,b,back,c)
  triangle(mid,c,back,a)
 }
 const zero=new T.Vector3()
 const star=Array.from({length:8},(_,i)=>{
  const r=i%2?.232:1
  return new T.Vector3(.82*r*Math.cos(i*Math.PI/4),r*Math.sin(i*Math.PI/4),0)
 })
 for(let j=0;j<14;j++){
  id=-1-j
  const a=j*2.399
  const spot=new T.Vector3(Math.cos(a),Math.sin(a),.71*Math.sin(a*3))
  for(let i=0;i<8;i++)triangle(spot,zero,star[i],star[(i+1)%8])
 }
 pieces.setAttribute('position',new T.Float32BufferAttribute(points,3))
 pieces.setAttribute('rim',new T.Float32BufferAttribute(edges,3))
 pieces.setAttribute('sourceFace',new T.Float32BufferAttribute(origin,3))
 pieces.setAttribute('part',new T.Float32BufferAttribute(index,1))
 pieces.computeVertexNormals()
 return pieces
}

function material(){
 return new T.ShaderMaterial({
  uniforms:{age:{value:0},across:{value:new T.Vector3()},quiet:{value:0}},
  vertexShader:`
   attribute vec3 rim,sourceFace;
   attribute float part;
   uniform vec3 across;
   uniform float age,quiet;
   varying vec3 tint,edge;
   varying float star;
   vec3 spin(vec3 v,vec3 axis,float angle){
    float c=cos(angle);
    return c*v+cross(axis,v)*sin(angle)+axis*dot(axis,v)*(1.-c);
   }
   void main(){
    float a=fract((part+.7)*.618034),b=fract((part+.21)*.414214);
    vec3 o=mat3(modelMatrix)*sourceFace;
    vec3 dir=normalize(o);
    float side=dot(dir,across)>0.?1.:-1.;
    star=float(part<0.);
    float f=age/(.32+.145*a+.064*star);
    float live=1.-smoothstep(.42,1.,f);
    float impulse=(1.-exp(-age*9.4))*(1.-quiet*.88);
    vec3 push=dir*(.66+1.09*b)+across*side*(1.36-.77*b);
    vec3 centre=o+impulse*push;
    centre.y+=age*(5.37*a+.95-13.*age)*(1.-quiet);
    centre.y=max(-1.19,centre.y);
    vec3 p=modelViewMatrix[3].xyz+mat3(viewMatrix)*centre;
    // A rival can collect just beside or behind the chase lens. Scale
    // in view depth so a passing shard can never fill the screen.
    live*=smoothstep(.86,5.7,-p.z);
    edge=rim;
    vec3 hue=clamp(abs(fract(.153+part*.38196+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.);
    if(star>.5){
     float size=live*smoothstep(.0,.18,f)*(.113+.164*b)*(1.-quiet*.36);
     p.xy+=position.xy*size;
     tint=.56*hue+vec3(1.,.94,.72);
    }else{
     vec3 axis=normalize(vec3(.2+a,b-.5,a-b));
     float angle=side*age*(6.+a*10.)*(1.-quiet);
     float size=live*mix(1.,.179+.22*a,smoothstep(0.,.061,age))*(1.-quiet);
     p+=mat3(modelViewMatrix)*spin(position-sourceFace,axis,angle)*size;
     vec3 n=normalMatrix*spin(normal,axis,angle);
     float light=dot(n,vec3(-.43,.735,.52));
     float shine=smoothstep(-.47,.88,light);
     tint=hue*mix(.22,1.24,shine)+vec3(.043,.011,.118);
     tint+=vec3(.09,.22,.53)*pow(1.-abs(n.z),3.);
     tint+=vec3(.81,.92,1.)*smoothstep(.82,.979,light);
     tint+=vec3(.91,.74,.64)*.33*(1.-smoothstep(.0,.042,age));
    }
    gl_Position=projectionMatrix*vec4(p,1.);
   }`,
  fragmentShader:`
   varying vec3 tint,edge;
   varying float star;
   void main(){
    float d=min(min(edge.x,edge.y),edge.z);
    float polish=(1.-smoothstep(.009,.042+.54*fwidth(d),d))*(1.-star);
    vec3 c=tint+vec3(.66,.69,.88)*polish;
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
   }`
 })
}

// Reconstruct the same rotation and bob from the moment of contact on a
// live run, a paused frame or any seek along a recording.
export function floatAt(object:T.Object3D,y:number,i:number,a:number){
 object.position.y=y+1.4+.126*Math.sin(a*3.72+i*1.371)
 object.rotation.set(.071*Math.sin(a*1.87+i),a*1.13+i*1.574,.086*Math.cos(a*1.412-i),'ZXY')
}

type Jewel={y:number;token:T.Object3D;s:number}
export class Splinters{
 group=new T.Group()
 private bursts:T.Mesh<T.BufferGeometry,ReturnType<typeof material>>[]=[]
 constructor(g:T.BufferGeometry){
  const cut=breakApart(g)
  // One prize per crossing and a 0.53s tail. Even a six-wide group
  // cannot reach the next bank before these pieces have cleared.
  for(let i=0;i<6;i++){
   const mesh=new T.Mesh(cut,material())
   mesh.frustumCulled=false
   mesh.visible=false
   this.bursts.push(mesh)
   this.group.add(mesh)
  }
 }
 show(r:Props,prizes:Jewel[],t:number,reduce:boolean){
  let count=0
  if(!r.trial)for(const event of r.breaks){
   const {at,k,vx,vy,vz}=event
   const start=at/60
   const age=Math.max(0,t-start)
   if(age>(reduce?.162:.53)||count>=this.bursts.length)continue
   const mesh=this.bursts[count++]
   const {y,token}=prizes[k]
   mesh.visible=true
   const u=mesh.material.uniforms
   u.age.value=reduce?.12+.39*age:age
   u.quiet.value=Number(reduce)
   if(Math.abs(vx)+Math.abs(vz)<.05)u.across.value.set(1,0,0)
   else u.across.value.set(-vz,0,vx).normalize()
   const drag=age*(.96-.36*age)
   floatAt(mesh,y,k,reduce?0:start)
   mesh.position.x=token.position.x+vx*drag
   mesh.position.z=token.position.z+vz*drag
   mesh.position.y+=vy*drag
  }
  for(;count<this.bursts.length;count++)this.bursts[count].visible=false
 }
}
