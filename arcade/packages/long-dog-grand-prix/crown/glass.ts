import * as T from 'three'
import {firmamentGLSL} from './firmament'
import {sunbeam,sunProjection} from './light'
import {rng} from '../../platform/math'

// Fixed local views, photographed using arcade/tools/crown/reflections.mjs.
// Scene pixels go in one atlas. Sky pixels are left clear for live clouds.
export const probes=[
 [0,23,-48],[62,15,-123],[123,12,-131],[266,36,-161],
 [376,42,11],[162,39,94],[36,14,136],[-13,13,186]
].map(([x,y,z])=>new T.Vector3(x,y,z))

export function nearestProbe(x:number,y:number,z:number){
 let distance=Infinity,best=0
 for(const [i,p] of probes.entries()){
  const d=(x-p.x)**2+(y-p.y)**2+(z-p.z)**2
  if(d<distance){best=i;distance=d}
 }
 return best
}

// Cut only triangles tagged by the artist. Windows share the cell's vertex
// buffers and lifetime but sort after their solid frames and recessed rooms.
export function cutGlass(shell:T.BufferGeometry,anchors:readonly number[][],counts:readonly number[]){
 const src=shell.index!.array,coat=shell.getAttribute('paint').array
 const indices:number[]=[]
 let k=0
 for(let i=0;i<src.length;i+=3){
  const tag=coat[2*src[i]+1]
  if(tag>=237&&tag<=242)indices.push(src[i],src[i+1],src[i+2])
  else{
   if(k<i){src[k]=src[i];src[k+1]=src[i+1];src[k+2]=src[i+2]}
   k+=3
  }
 }
 if(!indices.length)return
 shell.setDrawRange(0,k)
 const pane=new T.BufferGeometry()
 for(const name of ['position','normal','uv','paint','color'])pane.setAttribute(name,shell.getAttribute(name))
 pane.setIndex(indices)
 // Assign whole buildings to a single exposure. Per-vertex nearest lookup
 // can split a pane along its triangle diagonal at a district boundary.
 const view=new Uint8Array(shell.getAttribute('position').count)
 let cursor=0
 for(const [id,x,y,z] of anchors){
  const next=cursor+counts[id]
  view.fill(nearestProbe(x,y,z),cursor,next)
  cursor=next
 }
 pane.setAttribute('viewId',new T.BufferAttribute(view,1))
 pane.boundingSphere=shell.boundingSphere
 return pane
}

// The cast-glass texture stores normal slopes, roughness and a thicker
// green edge. Keep it separate from the town's opaque colour atlas.
export function blownGlass(){
 const side=128,r=rng(3917)
 const pixels=new Uint8Array(side*side*4)
 const phase=Float32Array.from({length:12},()=>r()*Math.PI*2)
 for(let y=0,i=0;y<side;y++)for(let x=0;x<side;x++){
  const u=(x+.5)/side,v=(y+.5)/side
  const a=2*Math.PI*u,b=2*Math.PI*v
  const edge=Math.min(u,v,1-u,1-v)
  let s=0,t=0
  for(let k=0;k<6;k++){
   s+=Math.sin((k+1)*a+k*b+phase[k])/(k+2)
   t+=Math.sin(k*a-(k+2)*b+phase[k+6])/(k+2)
  }
  const thickness=Math.exp(-36*edge)
  pixels[i++]=128+56*s+Math.sign(u-.5)*Math.exp(-51*Math.min(u,1-u))*45
  pixels[i++]=128+54*t+Math.sign(v-.5)*Math.exp(-51*Math.min(v,1-v))*45
  pixels[i++]=Math.round(37+33*r()+31*thickness+16*s)
  pixels[i++]=Math.round(255*thickness)
 }
 const tex=new T.DataTexture(pixels,side,side)
 tex.name='Handblown • normal / roughness / thickness'
 tex.generateMipmaps=true
 tex.magFilter=T.LinearFilter
 tex.minFilter=T.LinearMipmapLinearFilter
 tex.needsUpdate=true
 return tex
}

export function windows(daylight:T.DataTexture,panorama?:T.Texture){
 return new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,vertexColors:true,
  uniforms:{
   key:{value:sunbeam},clock:{value:0},daylight:{value:daylight},district:{value:panorama??null},probes:{value:probes},
   photographed:{value:!!panorama},
   sky:{value:null as T.Texture|null},grain:{value:blownGlass()}
  },
  vertexShader:`
   attribute vec2 paint;
   attribute float viewId;
   uniform vec3 probes[8];
   varying vec2 coord;
   varying vec3 surface,face,ink;
   varying float kind,design;
   flat varying vec4 lens;
   void main(){
    surface=(modelMatrix*vec4(position,1.)).xyz;
    face=normalize(mat3(modelMatrix)*normal);
    kind=paint.y;design=paint.x;
    lens=vec4(probes[int(viewId)],viewId);
    coord=uv/256.;
    ink=color*color;
    gl_Position=projectionMatrix*viewMatrix*vec4(surface,1.);
   }`,
  fragmentShader:`
   uniform sampler2D sky,grain,district;
   uniform bool photographed;
   uniform vec3 key;
   uniform float clock;
   varying vec2 coord;
   varying vec3 surface,face,ink;
   varying float kind,design;
   flat varying vec4 lens;
   ${sunProjection}
   ${firmamentGLSL}
   void main(){
    vec3 eye=normalize(cameraPosition-surface);
    float d=length(cameraPosition-surface);
    vec3 n=normalize(face);
    if(dot(eye,n)<0.)n=-n;
    vec3 right=normalize(cross(abs(n.y)>.99?vec3(0.,0.,1.):vec3(0.,1.,0.),n));
    vec3 up=cross(n,right);
    vec4 etched=texture2D(grain,coord);
    vec2 ripple=(etched.rg-.5)*(.097+.318*etched.a);
    n=normalize(n+right*ripple.x-up*ripple.y);
    vec3 ray=reflect(-eye,n);
    float incidence=clamp(dot(n,eye),0.,1.);
    float fresnel=.043+.957*pow(1.-incidence,5.);
    float shade=visibilityAt(surface,n);
    vec3 air=readSky(sky,ray,key,clock);
    // The clear areas of the eight local panoramas admit the live sky.
    // Shift the reflected ray through the pane's centre to add parallax
    // between adjacent shop windows as the kart passes the street.
    vec3 local=surface-lens.xyz;
    float shift=min(.017, .57/max(.1,length(local)));
    vec3 lookup=normalize(ray+local*shift);
    vec2 centre=vec2(.5+atan(lookup.x,-lookup.z)*.15915494,.5-asin(clamp(lookup.y,-1.,1.))*.42441318);
    vec2 uv=(vec2(mod(lens.w,2.),floor(lens.w*.5))+clamp(centre,vec2(.006,.015),vec2(.994,.985)))*vec2(.5,.25);
    float blur=min(2.28,.286+.54*etched.b+d*.016);
    vec4 street=textureLod(district,uv,blur);
    float view=photographed?street.a*(1.-smoothstep(.802,.946,lookup.y)):0.;
    vec3 env=mix(air,street.rgb*vec3(1.33,1.281,1.183),view);
    float glint=pow(max(.0,dot(key,ray)),mix(638.,72.,etched.b))*shade;
    float gloss=1.-smoothstep(.012,.079,abs(ray.y+.223*ray.x-.096*ray.z-.219));
    float depth=etched.a;
    float upper=step(237.5,kind);
    float reflectivity=.212+.099*upper+.582*fresnel;
    float transmission=.817-.103*upper-.22*depth;
    vec3 tint=mix(vec3(.006,.252,.418),vec3(.012,.415,.464),depth);
    float alpha=1.-transmission*(1.-reflectivity);
    vec3 rgb=mix(tint*(1.-transmission),env*vec3(.821,.954,1.),reflectivity);
    rgb+=(.014+.045*shade)*gloss*vec3(.687,.91,1.)+vec3(1.1,.944,.62)*glint;
    if(kind>240.5){
     // The crest and floor projections stay on the luminous backing.
     // A rippled clear lens and leaded joints sit in front of them.
     rgb*=.583;
     alpha*=.616;
     if(kind<241.5){
      vec2 p=2.*coord-1.;
      float radius=length(p);
      float angle=atan(p.y,p.x+1e-6);
      float spokes=abs(fract(angle*2.546479+.5)-.5)*radius*.4;
      float rim=min(abs(radius-.682),abs(radius-.89));
      float lead=design>8.5&&design<9.5?min(rim,spokes+step(radius,.682)):1.;
      float seam=1.-smoothstep(.004,.008+min(.042,fwidth(radius)),lead);
      float jewel=sin(16.*angle)*step(.682,radius);
      rgb+=ink*(.042+.044*jewel)+vec3(.078,.085,.116)*(etched.b-.19);
      rgb=mix(rgb,vec3(.019,.029,.119),seam);
      alpha=mix(alpha,.83,seam);
     }
    }
    vec3 fog=vec3(.552,.795,.974);
    gl_FragColor=vec4(mix(rgb/max(.1,alpha),fog,1.-exp(-d*d*.000007)),min(1.,alpha+.19*glint));
    #include <colorspace_fragment>
   }`
 })
}

