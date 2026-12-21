import * as T from 'three'
import {offset,type Kingdom} from './course'
import {rng} from '../../platform/math'
import {sunbeam} from './light'

/** The window projections follow the floor across each cambered bay. Sparkles
 * live inside the light cones. All of the light, including the awning lamps
 * in the woods, is drawn in a single depth-tested pass behind the VFX. */
export function lanterns(c:Kingdom,bulbs:number[][],atlas:T.Texture){
 const pos:number[]=[],colour:number[]=[],style:number[]=[],indices:number[]=[]
 const tex=new T.Color()
 const random=rng(701)
 type XYZ={x:number;y:number;z:number}
 function vertex(p:XYZ,u:number,v:number,kind:number,scale:number,alpha:number){
  pos.push(p.x,p.y,p.z)
  colour.push(tex.r,tex.g,tex.b,alpha);style.push(u,v,kind,scale)
 }
 function quad(base:number,top:number){
  indices.push(base,base+1,top,base+1,top+1,top)
 }
 function bloom(x:number,y:number,z:number,tint:number,size:number,alpha:number,kind=0){
  tex.set(tint)
  const corner=pos.length/3
  for(let i=0;i<4;i++)vertex({x,y,z},i&1,i>>1,kind,size,alpha)
  quad(corner,corner+2)
 }
 for(const [x,y,z,tint,size,alpha] of bulbs)bloom(x,y,z,tint,size,alpha)
 for(let j=0;j<16;j++){
  const s=644.5+j*17
  const side=j%5===2?1:-1
  const point=c.at(s)
  const start=offset(point,13.111*side)
  start.y=point.y+10.72
  const shift=1.2+Math.sin(j*1.2)*2.23
  const reach=s+4.14
  const fade=j===0||j===15?.41:1
  tex.set(j%3===0?0xf39d56:j%3===1?0x72c6ff:0x83eeff)
  const light=tex.getHex()
  const end=c.level(reach,shift)
  // Fine ribbons taper gently along the transverse shaft.
  const theta=c.at(s).yaw
  const head=pos.length/3
  for(let i=0;i<=9;i++){
   const t=i/9,n=1-t
   for(let k=0;k<2;k++){
    const w=(k-.5)*(7.17+t*2)
    vertex({x:start.x*n+end.x*t+w*Math.sin(theta),z:start.z*n+end.z*t-w*Math.cos(theta),
     y:start.y*n+(end.y-.3)*t},k,t,1,0,.208*fade)
   }
   if(i)quad(head+(i-1)*2,head+i*2)
  }
  const base=pos.length/3
  for(let row=0;row<=10;row++)for(let col=0;col<=6;col++){
   const u=col/6,v=row/10
   const p=c.level(reach+(v-.5)*9.71-side*(u-.5)*2.71,shift+(u-.5)*11.32)
   p.y+=.117
   vertex(p,u,v,2,0,.43*fade)
   if(col&&row)quad(base+(row-1)*7+col-1,base+row*7+col-1)
  }
  for(let k=0;k<19;k++){
   const t=random()*.76+.16,n=1-t
   bloom(start.x*n+end.x*t+5*(random()-.5),start.y*n+end.y*t+2*(random()-.5),
    start.z*n+end.z*t+3.8*(random()-.5),k%2?light:0xffefb7,.023+random()*.081,.803,3)
  }
 }
 // The tide breaks against the aqueduct. The arcs of spray stay well
 // below the flight path, with just a thin veil in front of the falls.
 for(const side of [-1,1]){
  const frost=side<0?0xd5fbff:0xb2ecff
  for(let j=0;j<51;j++){
   const x=126+random()*63
   bloom(x,random()*4.37+1.266,93+side*(21.42+random()*4.24),frost,4.3+random()*3.8,.016,4)
   for(let k=0;k<3;k++)bloom(x,1,93+side*(20.51+random()*3.11),frost,.047+random()*.166,.669,5)
  }
 }
 // Narrow breaks between the crowns throw shafts in the same direction
 // as the sun. Ground stamps follow the camber, so a sweep of the camera
 // never moves the light across the road. Leave the apex and pickups free.
 for(const [s,d,r] of [[292,4,3.3],[313,-6.3,4.4],[328,3.2,4],[337,6.6,2.4],
    [357,-4.6,4.9],[380,5.3,4],[392,-5,2.7],[404,5.7,3.1]]){
  const base=c.level(s,d)
  const yaw=c.at(s).yaw
  const bright=s%2?0xffe68f:0xffedb2
  tex.set(bright)
  const left=pos.length/3
  for(let row=0;row<=5;row++){
   const v=row/5,h=16*(1-v)
   for(const u of [0,1]){
    const width=(u*2-1)*r*(.64+v*.31)
    vertex({x:base.x+h*sunbeam.x/sunbeam.y+width*Math.cos(yaw),y:base.y+h,
     z:base.z+h*sunbeam.z/sunbeam.y+width*Math.sin(yaw)},u,v,1,1,.146)
   }
   if(row)quad(left+row*2-2,left+row*2)
  }
  const start=pos.length/3
  for(let row=0;row<=6;row++)for(let col=0;col<=4;col++){
   const u=col/4,v=row/6
   const p=c.level(s+2.61*r*(v-.5),d+2*r*(u-.5))
   p.y+=.076
   vertex(p,u,v,2,1,.32)
   if(row&&col)quad(start+(row-1)*5+col-1,start+row*5+col-1)
  }
  for(let j=0;j<10;j++){
   const h=.7+random()*8.42
   bloom(base.x+h*sunbeam.x/sunbeam.y+(random()-.5)*r,base.y+h,
    base.z+h*sunbeam.z/sunbeam.y+(random()-.5)*r,bright,.026+random()*.053,.73,3)
  }
 }
 // Small pools of warm fireflies over the bluebells, well outside the line.
 for(let s=276;s<=415;s+=4.78){
  for(const sign of [-1,1]){
   const p=c.at(s)
   const v=offset(p,sign*(p.width+1+random()*4))
   bloom(v.x,v.y+1.51+random()*3.63,v.z,0xffde68,.29+.216*random(),.95,6)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('lightTint',new T.Float32BufferAttribute(colour,4))
 g.setAttribute('stamp',new T.Float32BufferAttribute(style,4))
 g.setIndex(indices)
 const mat=new T.ShaderMaterial({
  uniforms:{clock:{value:0},atlas:{value:atlas},lightweight:{value:false}},
  blending:T.AdditiveBlending,depthWrite:false,transparent:true,side:T.DoubleSide,forceSinglePass:true,
  vertexShader:`
  attribute vec4 lightTint,stamp;
  varying vec4 pigment;
  varying vec3 uvk;
  varying float wood;
  uniform float clock;
  uniform bool lightweight;
  void main(){
   vec4 p=modelViewMatrix*vec4(position,1.);
   float a=1.-smoothstep(46.,95.,-p.z);
   uvk=stamp.xyz;pigment=lightTint;
   wood=stamp.w;
   if(uvk.z<.5||uvk.z>2.5){
    if(uvk.z>3.5){
     float seed=position.x*5.31+position.z*2.67;
     if(uvk.z>5.5){
      float phase=seed+clock*(.99+.69*fract(seed*.57));
      p.xy+=vec2(.57*cos(phase),.51*sin(phase*.86));
      a*=smoothstep(.07,.92,.47+.53*sin(phase*1.95))*(1.-smoothstep(21.,51.,-p.z));
      if(lightweight)a=0.;
     }else if(uvk.z>4.5){
      float flight=fract((.74+.39*fract(seed*.21))*clock+seed);
      float lift=4.*flight*(1.-flight);
      p.y+=uvk.y*stamp.w*(1.-2.*flight)*1.667;
      p.y+=lift*(1.+4.96*fract(seed*.734));
      p.x+=(-sign(position.z-93.)*3.4+sin(seed)*1.35)*flight;
      a*=.5+.5*lift;
      if(lightweight)a=0.;
     }else{
      p.y+=sin(seed+clock*2.)*1.13;
      p.x+=sin(seed+clock*1.331)*1.72;
     }
    }else if(uvk.z>2.5){
     a*=smoothstep(.17,.97,.5+.5*sin(clock*2.16+position.y*4.54));
     p.xyz+=vec3(.45*sin(1.4*clock+position.z),.67*cos(.76*clock+position.x),0.);
     if(lightweight)a=0.;
    }else{
     p.z+=min(stamp.w*.197,.741);
     a*=.948+.052*sin(clock*5.+position.x*5.);
    }
    p.xy+=(uvk.xy*2.-1.)*stamp.w;
   }
   pigment.a*=a*smoothstep(1.36,5.79,-p.z);
   gl_Position=projectionMatrix*p;
   if(a<.001&&(uvk.z<.5||uvk.z>2.5))gl_Position=vec4(-2.,0.,0.,1.);
  }`,
  fragmentShader:`
  varying vec4 pigment;
  varying vec3 uvk;
  varying float wood;
  uniform sampler2D atlas;
  void main(){
   vec2 st=uvk.xy;
   vec2 p=st*2.-1.;
   vec4 c=pigment;
   float radius=dot(p,p);
   if(uvk.z<.5){
    c.a*=max(.0,1.-radius)*exp(-5.9*radius);
   }else if(uvk.z<1.5){
    float ray=texture2D(atlas,vec2(.125+p.x*.12,.626)).b;
    float shafts=.68+.32*sin(73.*p.x+cos(p.x*37.));
    if(wood>.5){
     // Broad ribbons split again at the edge of a leaf. A second, finer
     // scale breaks up the shafts without a regular screen-door pattern.
     float gap=sin(11.46*p.x+1.51*cos(3.86*p.x));
     float tips=sin(28.7*p.x+2.15*cos(7.3*p.x));
     shafts=.29+.47*smoothstep(-.62,.92,gap)+.22*smoothstep(-.46,.99,tips)+.11*shafts;
    }
    c.a*=mix(.71,1.,ray)*shafts*max(.0,1.-p.x*p.x)*smoothstep(.0,.18,st.y)*(1.-smoothstep(.4,1.,st.y));
   }else if(uvk.z<2.5){
    if(wood>.5){
     float dapple=textureLod(atlas,vec2(.125,.375)+p*.12,2.2).g;
     float tips=textureLod(atlas,vec2(.375,.875)+p*.117,2.8).r;
     c.a*=smoothstep(.36,.68,dapple)*(.32+.68*smoothstep(.39,.83,tips))*(1.-smoothstep(.012,1.,radius));
    }else{
     vec3 g=textureLod(atlas,vec2(.125,.625)+p*.121,1.86).rgb;
     c.rgb*=g*.66+.34;
     c.a*=1.-smoothstep(.585,1.,radius);
    }
   }else if(uvk.z>5.5){
    c.a*=.94*(1.-smoothstep(.004,.027,radius))+.36*max(.0,1.-radius)*exp(-4.7*radius);
   }else if(uvk.z>3.5&&uvk.z<4.5){
    c.a*=max(0.,1.-radius)*exp(-2.93*radius);
   }else{
    c.a*=1.-smoothstep(.08,.94,radius);
   }
   gl_FragColor=c;
   #include <colorspace_fragment>
  }`
 })
 const draw=new T.Mesh(g,mat)
 draw.renderOrder=-2
 return draw
}
