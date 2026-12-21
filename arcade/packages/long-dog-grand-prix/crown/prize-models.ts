import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const pi=Math.PI,tau=2*pi,both=[-1,1]
const gold=0xffbb25,brass=0xc76b17,cream=0xfff4d2,white=0xf8ffff,ink=0x30213f
const red=0xf82745,ruby=0xa5053c,blue=0x1261cd,mint=0x2fedcd,leaf=0x36bb45
const glass=0x72eefe

// Studio reflections stay the same on a dark HUD, in sunlight and under
// cover. Three's normal and project chunks also handle instanced pickups.
function enamel(){
 return new T.ShaderMaterial({
  vertexShader:`
   attribute vec4 glaze;
   varying vec4 paint;
   varying vec3 n,eye;
   void main(){
    #include <beginnormal_vertex>
    #include <defaultnormal_vertex>
    #include <begin_vertex>
    #include <project_vertex>
    n=transformedNormal;
    eye=-mvPosition.xyz;
    paint=glaze;
   }`,
  fragmentShader:`
   varying vec4 paint;
   varying vec3 n,eye;
   void main(){
    vec3 N=normalize(n),V=normalize(eye),L=normalize(vec3(-.47,.72,.53));
    vec3 R=reflect(-V,N);
    float rim=1.-max(0.,dot(N,V));
    float light=smoothstep(-.32,.87,dot(N,L));
    float stripe=smoothstep(.93,1.,abs(R.x+.16*R.y));
    float sparkle=pow(max(0.,dot(N,normalize(L+V))),72.);
    vec3 bounce=mix(vec3(.49,.23,.38),vec3(.37,.55,.86),.5+.5*N.y);
    vec3 base=paint.rgb*(bounce+light*vec3(1.,.93,.77));
    float horizon=smoothstep(-.06,.16,R.y);
    vec3 env=mix(vec3(.53,.23,.18),vec3(1.66,1.51,1.29),horizon);
    env+=vec3(.66,.83,1.)*(stripe+.71*smoothstep(.47,.97,-R.y));
    vec3 color=mix(base,paint.rgb*env,max(0.,paint.a)*.75);
    color=mix(color,color*.69+vec3(.79,.94,1.)*(rim*rim+.26*horizon),max(0.,-paint.a));
    color+=vec3(1.,.96,.83)*(sparkle+stripe*.13);
    color+=vec3(.43,.74,1.)*(.27*rim*rim*rim+.031*horizon);
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
   }`
 })
}

/** One indexed mesh in a centred unit box. +Y up, +Z toward the portrait
 * camera. The caller owns both resources and can share them across clones. */
export function prizeModel(id:number):T.Mesh<T.BufferGeometry,T.ShaderMaterial>{
 const parts:T.BufferGeometry[]=[]
 function add(g:T.BufferGeometry,tint:number){
  const c=new T.Color(tint),finish=tint===gold||tint===brass?1:tint===glass?-1:0
  const colors=new Float32Array(4*g.attributes.position.count)
  for(let j=0;j<colors.length;j+=4){
   c.toArray(colors,j)
   colors[j+3]=finish
  }
  g.deleteAttribute('uv')
  g.setAttribute('glaze',new T.BufferAttribute(colors,4))
  parts.push(g)
 }
 function oval(c:number,x:number,y:number,z:number,w:number,h=w,d=w,a=0,steps=w<=4?6:w<=9||h<8?8:10){
  add(new T.SphereGeometry(1,steps,Math.ceil(steps*.55)).scale(w,h,d).rotateZ(a).translate(x,y,z),c)
 }
 function turn(c:number,profile:number[],steps=20,start=0,arc=tau){
  const points:T.Vector2[]=[]
  for(let j=0;j<profile.length;j+=2)points.push(new T.Vector2(profile[j],profile[j+1]))
  const g=new T.LatheGeometry(points,steps,start,arc)
  add(g,c)
  return g
 }
 function band(c:number,y:number,r:number,t:number,z=0){
  add(new T.TorusGeometry(r,t,5,r<17?16:22).rotateX(z?0:pi/2).translate(0,y,z),c)
 }
 // Tuck each domed setting into the body. A tapered socket keeps the
 // outside edge attached even at a grazing angle.
 function setting(c:number,y:number,z:number,w:number,h:number,d:number){
  turn(c,[.46,-1.58,.88,-.62,1,0,.9,.52,.62,.82,.28,.98,0,1],20)
   .rotateX(Math.sign(z)*pi/2).scale(w,h,d).translate(0,y,z)
 }
 function lens(c:number,y:number,z:number,r:number){
  setting(ink,y,z,r*1.29,r*1.29,3)
  band(gold,y,r,r*.178,z+Math.sign(z)*1.94)
  setting(c,y,z,r*.92,r*.92,5)
  oval(white,-r*.32,y+r*.36,z+Math.sign(z)*4.4,r*.24,r*.12,.55,.64,8)
 }
 switch(id){
  case 1:{
   // Racing rocket with rolled fins, matching sight glasses and a hot core.
   turn(red,[0,-29,13,-29,18,-21,22,-6,23,6,21,19,17,28,11,37,5,43,1,45,0,45])
   band(gold,25,18.4,1.65)
   band(cream,-18,18.9,2.7)
   turn(brass,[0,-36,15,-36,16,-34,13,-29,14,-24])
   band(gold,-34,14.8,2)
   turn(0xff7a12,[0,-53,6,-47,11,-40,11,-35,0,-35],14)
   for(const s of both){
    oval(0xffe331,0,-42,8*s,6,7,3)
    oval(gold,s*23,-20,0,8.4,21,6,s*.63)
    oval(ruby,s*25,-22,0,7,20,7,s*.63)
    oval(red,s*30,-29,0,5.8,12,5,s*.38)
    lens(mint,5,s*22,11.5)
   }
   break
  }
  case 2:{
   // Pearl-glass flask, a stoppered neck and a spray of escaping bubbles.
   turn(0x09b7f6,[0,-41,13,-40,23,-34,31,-25,35,-13,35,-5,33,4],26)
   turn(glass,[33,4,32,6,26,14,15,22,13,25,13,33,0,33],26)
   band(0x64fced,4,33,1.5)
   band(0x73f3ff,26,14,3)
   band(gold,31,14,3)
   turn(brass,[0,32,11,32,14,42,13,45,0,45],16)
   band(0xc06226,40,13,1.1)
   oval(0xffb34c,0,44,0,13,3,13)
   for(const s of both){
    oval(white,-17,6,25*s,9,3,2,.72)
    oval(white,-23,-2,s*25,2.5)
    oval(glass,11,-20,s*31,6.5)
    oval(white,9,-18,s*36,1.55)
    oval(0xacfdff,-5,-28,s*28,3)
    oval(0x8beeff,20,-3,s*28,2.7)
   }
   oval(glass,30,24,0,8,8,8,0,12)
   oval(glass,-28,32,1,6,6,6,0,12)
   break
  }
  case 3:{
   // A real gingham band wraps all the way around the preserves.
   turn(0xe00944,[0,-39,23,-39,30,-37,34,-31,34,12,32,18,26,22,26,26,0,26])
   band(ruby,-34,30,3.4)
   band(gold,21,27,2)
   for(let i=0;i<20;i++)for(let j=0;j<2;j++){
    const y=24+8*j
    turn((i+j)%2?red:cream,[33,y,33,y+8],2,i*pi/10,pi/10)
   }
   turn(ruby,[0,23,32,23,34,24,34,25,32,25],40)
   turn(red,[32,39,34,39,34,41,32,44,28,45,0,45],40)
   for(const s of both){
    setting(gold,-8,34*s,24,22,5)
    setting(cream,-8,36*s,22,20,5)
    oval(red,0,-10,41*s,12,12,4)
    for(const x of both)oval(leaf,4*x,1,42*s,8,3.6,2,.54*x)
    for(const x of [-5,0,5])oval(cream,x,x?-8:-14,45*s,1.25,1.7,1)
   }
   break
  }
  case 4:{
   // Squeeze bulb and the deep, flared bell of a brass fanfare horn.
   oval(0xb975ff,0,-28,0,21,23,21,0,18)
   band(0x8244ce,-29,20.3,1.85)
   band(0xe6baff,-26,20.5,.95)
   turn(brass,[0,-14,10,-14,12,-10,9,-5,8,8,0,8])
   band(gold,-9,12,2.5)
   band(ink,-3,8.9,1.6)
   turn(gold,[8,-5,8,4,11,12,15,18,22,24,30,29,32,31],24)
   turn(0xed7e14,[30,32,26,30,20,26],24)
   turn(0x993133,[20,26,11,19,7,12],24)
   turn(ink,[7,12,5,8,0,8],20)
   band(gold,32,30,3.7)
   for(const g of parts)g.rotateZ(-1.31).rotateY(-.39)
   break
  }
  case 5:{
   // A dimpled acorn with a spring-green cap and sprouting leaves.
   turn(0x8aea28,[0,-39,3,-38,7,-34,18,-31,26,-24,31,-11,33,4,31,13,0,13])
   turn(0x864120,[0,9,34,9,35,15,31,23,21,29,10,32,0,32])
   band(brass,10,33,3.1)
   for(let j=0;j<12;j++){
    const a=tau*j/12
    oval(0xd58026,31*Math.sin(a),18,31*Math.cos(a),4,5,4)
   }
   oval(brass,-2,34,0,4,11,4,.27)
   oval(leaf,11,39,0,18,7,7,.4,12)
   oval(0x8bf62f,-14,38,0,11,5,5,-.54,10)
   for(const s of both){
    add(new T.TorusGeometry(4,1.25,5,10,2.56).rotateZ(-2.85).translate(0,-10,30*s),ink)
    for(const x of both){
     oval(ink,x*11,-5,s*29,4,6,3)
     oval(white,x*11-1,-3,s*31.6,1.4)
     oval(0xff8939,x*17,-12,s*25,4,2.4,2)
    }
   }
   break
  }
  case 6:{
   // Scarlet flight feathers and a gold seal distinguish the pursuit
   // item from the electric blue face of the leader's storm.
   for(const s of both)for(let i=0;i<3;i++){
    const x=s*(38-2*i),y=13-11*i,a=s*(.69-i*.22)
    oval(ruby,x,y,0,18-3*i,7,4,a)
    oval(red,x,y+2,0,18-3*i,6.6,4.6,a)
    oval(cream,x,y+4,0,13-3*i,2.2,5,a)
   }
   // Roll the painted edges of the folded card.
   function card(c:number,w:number,h:number,z:number){
    const g=new T.BoxGeometry(2*w,2*h,7,4,4,2)
    const a=g.attributes.position,n=g.attributes.normal,v=new T.Vector3(),core=new T.Vector3()
    const max=new T.Vector3(w-3,h-3,.5),min=max.clone().negate()
    for(let j=0;j<a.count;j++){
     v.fromBufferAttribute(a,j)
     v.sub(core.copy(v).clamp(min,max)).normalize()
     n.setXYZ(j,v.x,v.y,v.z)
     v.multiplyScalar(3).add(core)
     a.setXYZ(j,v.x,v.y,v.z+z)
    }
    add(g,c)
   }
   card(ruby,31,22,0)
   for(const s of both){
    card(red,29.6,20.7,2.5*s)
    card(cream,26,16,3.6*s)
    for(const j of both){
     oval(ruby,j*12,8,7.2*s,15.8,1.76,1.33,j*.592)
     for(let i=0;i<3;i++)oval(i%2?blue:red,j*(4+i*7.6),-12.3,7.2*s,3.1,1.6,.89,.59)
    }
    oval(ruby,0,-1,7*s,10,10,2)
    oval(red,0,0,8*s,9,9,2)
    oval(gold,0,0,10*s,4,4,1)
   }
   break
  }
  case 7:{
   // The velvet cap sits inside a continuous scalloped gold coronet.
   oval(ruby,0,2,0,37,26,37,0,16)
   const g=turn(gold,[0,-29,33,-29,36,-23,38,-9,42,2,44,5,41,7,37,4,33,-9,0,-10],48)
   const p=g.attributes.position
   for(let j=0;j<p.count;j++){
    const y=p.getY(j)
    if(y>0){
     const a=Math.atan2(p.getX(j),p.getZ(j))
     p.setY(j,y+26*(.5+.5*Math.cos(4*a))**2)
    }
   }
   g.computeVertexNormals()
   band(gold,-28,35,4)
   turn(red,[36,-26,38,-13])
   band(gold,-11,38,2.35)
   for(let j=0;j<4;j++){
    const a=tau*j/4,x=Math.sin(a),z=Math.cos(a)
    oval(gold,43*x,32,43*z,7)
    oval(red,45*x,35,45*z,5.3)
    oval(gold,36*Math.sin(a+.785),-19,36*Math.cos(a+.785),5)
   }
   for(const s of both)lens(blue,-9,38*s,12.8)
   for(const g of parts)g.scale(1,1,.81)
   break
  }
  case 11:{
   // A pocket thunderhead. Two brows, an enamel lightning bolt and a
   // rolled tuft at each cheek keep the face legible from either lane.
   const deep=0x383093,indigo=0x5144da,azure=0x4969fd
   oval(deep,0,-1,0,42,19,21,0,16)
   oval(indigo,-5,13,0,26,25,22,0,17)
   oval(azure,13,16,0,18,17,17,0,14)
   oval(indigo,0,1,0,29,21,24,0,18)
   for(const s of both){
    oval(azure,s*32,4,0,17,16,16,s*.22,13)
    oval(indigo,s*25,-4,0,14,13,15,0,12)
    for(const z of both){
     oval(ink,12*s,3,21.3*z,7.05,8.8,3,-s*.4,12)
     oval(0xffea46,12*s,3,23.25*z,4.56,6.87,2.3,-s*.4,10)
     oval(white,10*s,5,25.24*z,1.51,2.4,1.03,-s*.47)
     oval(deep,12*s,10,22.53*z,10.4,3.76,3.44,s*.42)
     oval(0x91dfff,s*29,-3,14.45*z,5.8,1.92,1.75,s*.28)
    }
   }
   // A bevel catches the highlight on each segment of the crooked fork.
   const points=[[1,-11],[-14,-33],[-1,-31],[-8,-50],[16,-24],[3,-25],[12,-11]]
   const bolt=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
   const bevel=new T.ExtrudeGeometry(bolt,{depth:6,bevelThickness:1.75,bevelSize:1.45,bevelSegments:2})
   const panel=new T.BufferGeometry()
   panel.setAttribute('position',bevel.attributes.position)
   panel.setAttribute('normal',bevel.attributes.normal)
   panel.setIndex(Array.from({length:panel.attributes.position.count},(_,i)=>i))
   add(panel.translate(0,0,-3),gold)
   bevel.dispose()
   break
  }
  default: throw new RangeError('Unknown prize')
 }
 const geometry=mergeGeometries(parts)
 for(const part of parts)part.dispose()
 geometry.center()
 const size=geometry.boundingBox!.getSize(new T.Vector3())
 const scale=1/Math.max(size.x,size.y,size.z)
 geometry.scale(scale,scale,scale)
 return new T.Mesh(geometry,enamel())
}
