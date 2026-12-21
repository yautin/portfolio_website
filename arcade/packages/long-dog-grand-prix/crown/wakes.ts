import * as T from 'three'
import {shelfX,shelfZ,waterVertex} from './sea'

export type Hull={mesh:T.Mesh;yaw:number;size:number;ferry:boolean}

function span(axis:Float32Array,centre:number,radius:number){
 let first=0,last=axis.length-1
 while(first<last&&axis[first+1]<=centre-radius)first++
 while(first<last&&axis[last-1]>=centre+radius)last--
 return [first,last]
}

// Clip a single sheet of foam to the part of the water each hull can touch.
// Match the shelf vertices and diagonals exactly, including on the outer shoal.
// The paddle steamer travels along X. The ketches point along their local Z.
function patches(hulls:Hull[]){
 const pos:number[]=[],axes:number[]=[],indices:number[]=[]
 const ends:number[]=[]
 hulls.forEach(({mesh,yaw,size,ferry},id)=>{
  const {x,z}=mesh.position
  const dx=ferry?1:Math.sin(yaw),dz=ferry?0:Math.cos(yaw)
  const length=ferry?40:9*size,width=ferry?19:6.5*size
  const rx=length*Math.abs(dx)+width*Math.abs(dz)
  const rz=length*Math.abs(dz)+width*Math.abs(dx)
  const [west,east]=span(shelfX,x,rx),[north,south]=span(shelfZ,z,rz)
  const stride=east-west+1
  for(let j=north;j<=south;j++)for(let i=west;i<=east;i++){
   const k=pos.length/3
   pos.push(shelfX[i],0,shelfZ[j])
   axes.push(dx,dz,ferry?-3:size,id)
   if(i===east||j===south)continue
   // Exclude the outside corners on a diagonally moored boat.
   const hx=(shelfX[i+1]-shelfX[i])*.5,hz=(shelfZ[j+1]-shelfZ[j])*.5
   const u=shelfX[i]+hx-x,v=shelfZ[j]+hz-z
   if(Math.abs(u*dx+v*dz)>length+Math.abs(dx)*hx+Math.abs(dz)*hz)continue
   if(Math.abs(u*dz-v*dx)>width+Math.abs(dz)*hx+Math.abs(dx)*hz)continue
   indices.push(k,k+stride,k+1,k+stride,k+stride+1,k+1)
  }
  ends.push(indices.length)
 })
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('axis',new T.Float32BufferAttribute(axes,4))
 const source=new Uint16Array(indices)
 const index=new T.Uint16BufferAttribute(source.length,1).setUsage(T.DynamicDrawUsage)
 geo.setIndex(index)
 geo.setDrawRange(0,0)
 const pieces=ends.map((end,i)=>source.subarray(ends[i-1]??0,end))
 return {geo,index,pieces}
}

export function wakes(hulls:Hull[],sea:T.ShaderMaterial['uniforms']){
 const poses=hulls.map(()=>new T.Vector4())
 const wheel=new T.Vector2()
 const {geo:geometry,index,pieces}=patches(hulls)
 const material=new T.ShaderMaterial({
  depthWrite:false,transparent:true,polygonOffset:true,polygonOffsetUnits:-1,
  uniforms:{poses:{value:poses},wheel:{value:wheel},clock:sea.clock,ripples:sea.ripples,key:sea.key},
  vertexShader:`
   uniform vec4 poses[${hulls.length}];
   uniform float clock;
   uniform vec3 key;
   attribute vec4 axis;
   varying vec4 local;
   varying vec3 world;
   varying vec2 sun;
   ${waterVertex}
   void main(){
    vec2 swell;
    world=tideAt(position.xz,swell);
    vec4 pose=poses[int(axis.w)];
    vec2 offset=world.xz-pose.xy;
    vec2 p=vec2(dot(offset,axis.xy),dot(offset,vec2(axis.y,-axis.x)));
    sun=vec2(dot(key.xz,axis.xy),dot(key.xz,vec2(axis.y,-axis.x)))/key.y;
    float height=world.y-pose.z-offset.x*pose.w;
    local=vec4(vec3(p,height)/abs(axis.z),axis.z<0.?1.:0.);
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
   }`,
  fragmentShader:`
   varying vec4 local;
   varying vec3 world;
   varying vec2 sun;
   uniform sampler2D ripples;
   uniform float clock;
   uniform vec2 wheel;

   float band(float d,float width,float aa){
    return 1.-smoothstep(max(0.,width*.43-aa*.42),width+aa,abs(d));
   }

   void main(){
    vec2 p=local.xy;
    float t=clock,ship=local.w;
    float range=distance(cameraPosition,world);
    float fade=1.-smoothstep(71.,162.,range);
    vec4 a=texture2D(ripples,world.xz*.043+vec2(-.023,.036)*t);
    vec4 b=texture2D(ripples,p*.197+vec2(.19,.035)*t+.032*a.gb);
    vec4 c=texture2D(ripples,p*.521+vec2(.336,-.083)*t+.024*b.rg);
    float spray=clamp(.61*b.a+.47*c.a+.47*c.b+.33*b.b-.23,0.,1.);
    float chop=.39*(a.g-.5)+.279*(b.b-.5)+.146*(c.r-.5);
    float aa=min(.42,.36*length(fwidth(p)));

    // Intersect the two hull profiles at the displaced surface. A ketch tapers
    // towards its bow, while Daffodil has a symmetric oval waterline.
    float q=clamp(p.x*.201,-1.,1.);
    float q2=q*q,q8=q2*q2*q2*q2;
    float ketch=.693+.406*(1.277-.956*q2+local.z)/2.767;
    float liner=.763+.238*(1.8-.42*q8+3.*local.z)/(6.+1.32*q8);
    float bow=mix(6.383*ketch,6.*liner,ship);
    float beam=mix(2.352*ketch*(1.-.49*q),2.44*liner,ship);
    float hull=(length(p/vec2(bow,beam))-1.)*mix(beam,bow,smoothstep(.71,1.,q2));
    float shadeRadius=length((p+sun*1.42)/vec2(bow,beam));
    float shade=.53*(1.-smoothstep(-.11,1.84,hull+.58*chop));
    shade+=.31*(1.-smoothstep(.94,1.64,shadeRadius+.13*chop));
    float edge=hull-.052+chop;
    float rim=band(edge,.109+.224*spray,aa);
    float surge=smoothstep(.16,.66,.67*b.b+.64*a.g+.39*c.a-.36);
    float foam=rim*(.17+.39*spray+.31*surge+.033*ship);
    float wash=(1.-smoothstep(.02,.53,edge))*(.25+.47*surge);

    // The little boats tug at their moorings. The ferry meets the current
    // in either direction, easing out of the bow wave as it turns around.
    float side=abs(p.y),drive=mix(1.,wheel.x,ship);
    float run=max(.0,5.08-sign(drive)*p.x);
    float motion=mix(.57,abs(wheel.x),ship);
    float swing=sin(t*1.98-.84*run+.31*p.y+2.*a.g);
    float wake=side-(.49+1.15*sqrt(run)+.115*run+.112*swing)+chop*1.57;
    float tail=smoothstep(.0,1.78,run)*(1.-smoothstep(4.38,13.,run))*motion;
    float lace=smoothstep(.26,.689,spray+.193*swing);
    float curl=band(wake,.131+.34*spray,aa);
    float crest=band(wake+.5-.157*swing,.133+.21*spray,aa);
    foam+=(curl*(.41+.81*lace)+crest*(.14+.4*lace))*tail;
    wash+=band(wake+.21,.83,aa)*.87*tail;
    shade+=band(wake-.341,.72,aa)*.37*tail;

    float pulse=.5+.5*sin(5.31*edge-2.54*t+.49*p.x+2.84*a.b);
    float ripple=smoothstep(.76,.976,pulse);
    ripple*=smoothstep(.1,.44,hull)*(1.-smoothstep(.63,2.78,hull));
    foam+=ripple*(.173+.47*lace)*(.79+.21*ship);
    wash+=ripple*.32;

    if(ship>.5){
     vec2 shaft=vec2(p.x+1.2,side-2.722);
     float beat=.5+.5*cos(wheel.y*12.-6.26*shaft.x+2.86*shaft.y);
     float wheelGap=length(shaft*vec2(.74,1.29));
     float froth=(1.-smoothstep(.26,1.31,wheelGap+.47*chop))*(.48+.52*motion);
     shade+=.59*(1.-smoothstep(.63,1.67,wheelGap));
     float kick=max(0.,-sign(drive)*shaft.x);
     float trail=shaft.y-.099*kick+.194*swing+chop*1.69;
     float stream=band(trail,max(.3,.84-.04*kick),aa);
     stream*=smoothstep(.0,1.0,kick)*(1.-smoothstep(1.,7.21,kick))*motion;
     foam+=froth*(.17+.29*beat+.64*spray)+stream*(.17+.74*lace);
     wash+=froth+.94*stream;
    }

    // Combine the cool occlusion, aerated water and broken white crest
    // before blending so the existing distorted reflection still shows.
    float film=min(1.,wash)*.4;
    float white=min(1.,foam);
    shade=min(shade,.72);
    vec3 rgb=vec3(.001,.024,.099)*shade;
    float opacity=shade;
    rgb=mix(rgb,vec3(.049,.847,.803),film);
    opacity=mix(opacity,1.,film);
    rgb=mix(rgb,vec3(.814,.982,1.),white);
    opacity=mix(opacity,1.,white);
    gl_FragColor=vec4(rgb/max(.001,opacity),clamp(opacity,0.,1.)*fade);
    #include <colorspace_fragment>
   }`
 })
 const mesh=new T.Mesh(geometry,material)
 mesh.name='Harbour wakes'
 // Only upload a new index list when boats enter or leave the visible bay.
 const active=hulls.map(()=>false)
 return {
  mesh,
  update(camera:T.Vector3,speed:number,stroke:number){
   let changed=false
   for(let i=0;i<hulls.length;i++){
    const {position,rotation}=hulls[i].mesh
    poses[i].set(position.x,position.z,position.y,rotation.z)
    const radius=hulls[i].ferry?200:162+12*hulls[i].size
    const close=position.distanceToSquared(camera)<radius*radius
    if(active[i]!==close){active[i]=close;changed=true}
   }
   if(changed){
    let count=0
    for(let i=0;i<hulls.length;i++)if(active[i]){
     index.array.set(pieces[i],count)
     count+=pieces[i].length
    }
    geometry.setDrawRange(0,count)
    index.needsUpdate=true
   }
   mesh.visible=geometry.drawRange.count>0
   wheel.set(speed,stroke)
  },
  dispose(){geometry.dispose();material.dispose()}
 }
}

