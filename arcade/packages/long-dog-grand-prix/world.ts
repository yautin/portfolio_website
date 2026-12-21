import * as T from 'three'
import {festival} from './festival'
import {Batch,Studio,tint,cream,pi,red,lemon,ink} from './vinyl'
import {rng} from '../platform/math'
import {type Course as Bay,hazardX,mod,moving} from './track'
import {type Race} from './race'
import {palette,nocturne,prop,finishMap} from './biomes'
const coral='#ff5645',paper='#fff7df'
const roofs=['#df4d3f','#ea713d','#2f80ab','#eeb52b','#059b96']
const plaster=['#ffe8b2','#ffb783','#fff3e3','#e28a72','#a7e1ce']
export function pose(b:Batch,c:Bay,s:number,x:number,h=0,angle=0,tilt=0){
 const p=c.at(s,x)
 b.place(p.x,p.y+h,p.z,p.angle+angle,p.bank,tilt)
}
function road(c:Bay){
 const uv:number[]=[]
 const coords:number[]=[],colors:number[]=[],ix:number[]=[]
 for(let i=0;i<c.length;i+=2){
  const pier=(i>c.length*.57&&i<c.length*.69)&&[0,1,4,6].includes(c.id)
  const [tone,rim]=palette[c.id]
  const asphalt=pier?'#cd9768':tone
  const edge=tint(asphalt).clone().multiplyScalar(.68).getHexString()
  const lamps=c.id===14||c.id===7
  function ribbon(x:number,x1:number,y:number,y1:number,color:string,col2=color){
   const n=coords.length/3
   for(const s of [i,i+2])for(const v of [x,x1]){
    const p=c.at(s,v*c.width(s))
    uv.push(2+v*2,s/8)
    coords.push(p.x,p.y+(v===x?y:y1),p.z)
    tint(v===x?color:col2).toArray(colors,colors.length)
   }
   ix.push(n,n+1,n+2,n+2,n+1,n+3)
  }
  ribbon(-.76,.76,0,0,asphalt)
  for(const side of [-1,1]){
   ribbon(.76*side,.91*side,0,0,asphalt,'#'+edge)
   if(lamps)ribbon(side*.83,side*.847,.017,.017,rim)
   if(pier&&i%4===0)ribbon(0,.91*side,.02,.02,'#cc8c53')
  }
  if(i%8===0)for(const x of [-.361,.361])ribbon(x,x+.014,.024,.024,paper)
  for(const m of [-1,1]){
   ribbon(m*.91,m*.94,0,0,paper)
   ribbon(m*.94,m,0,.12,i%8<4?c.id===0?coral:rim:paper)
   ribbon(m,m*1.25,.12,.12,pier?'#be7549':c.id===0?'#dcc8a6':tone)
   ribbon(m*1.25,m*1.251,.12,-6,'#f7d098','#744c46')
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('position',new T.Float32BufferAttribute(coords,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(ix);g.computeVertexNormals()
 const n=g.attributes.normal
 for(let j=0;j<n.count;j++)if(n.getY(j)<0)n.setXYZ(j,-n.getX(j),-n.getY(j),-n.getZ(j))
 const mesh=new T.Mesh(g,new T.MeshLambertMaterial({map:finishMap(c.id),vertexColors:true,side:T.DoubleSide}))
 mesh.receiveShadow=true
 return mesh
}

function beacon(b:Batch,tall:boolean){
 const f=b.part.bind(b)
 f('tin',cream,0,.21,0,10.4,.53,10.4)
 f('tin',ink,0,.75,0,9.75,.93,9.75)
 const count=tall?7:3
 for(let i=0;i<count;i++){
  const w=7-i*.47
  f('tin',i%2?cream:coral,0,2.88+3.5*i,0,w,3.62,w)
  if(i%2)for(const m of [-1,1])f('loaf',ink,0,2.77+i*3.5,m*w/2,1.2,1.73,.18)
 }
 const h=count*3.5+1
 f('tin',ink,0,h,0,7.15,.66,7.15)
 f('ring',paper,0,h+1,0,7,7,.56,pi/2)
 f('tin',lemon,0,h+2,0,4,3,4)
 f('cap',coral,0,h+4.81,0,6.2,3.5,6.2)
 f('round',lemon,0,h+6.56,0,.86)
}
function palm(b:Batch,r:()=>number){
 const f=b.part.bind(b),h=8+r()*6
 f('tin','#af683d',0,h*.5,0,.78,h,.78,0,0,.126)
 for(let j=0;j<8;j++){
  const a=j*.785
  f('round',j%2?'#12af88':'#75cd52',Math.sin(a)*2.3-h*.125,h+r(),Math.cos(a)*2.3,2,.74,6,.24,a)
 }
 for(const side of [-1,1])f('round','#e99536',-h*.125+side*.63,h-.65,0,1.37)
}
function villa(b:Batch,r:()=>number){
 const f=b.part.bind(b),h=5+5*Math.floor(r()*4)
 const wall=plaster[Math.floor(r()*5)],roof=roofs[Math.floor(r()*5)]
 f('box',wall,0,h*.5-4,0,11,h+8,11)
 f('box',cream,0,h-.36,0,11.41,.74,11.43)
 for(const side of [-1,1])f('box',roof,0,h+1.24,side*3,12,.84,6.71,side*.43)
 for(let y=h-3;y>0;y-=4)for(const x of [-3.2,0,3.2]){
  f('box',paper,x,y,-5.54,1.96,2.71,.25)
  f('box','#265065',x,y,-5.71,1.43,2.24,.18)
  f('box',roof,x,y+.16,-5.84,.16,2.22,.13)
  f('box',cream,x,y-1.3,-5.91,2.45,.26,.86)
 }
 for(let i=-5;i<=5;i++)f('box',i%2?cream:roof,i,3.8,-6.74,1,.29,2.6,-.24)
}
function horizon(scene:T.Scene,kit:Studio,c:Bay){
 const b=new Batch(kit),f=b.part.bind(b),r=rng(87)
 const [,,fog,zenith,water,land]=palette[c.id]
 const color=(s:string)=>new T.Color(s).convertLinearToSRGB()
 const night=nocturne(c.id)
 scene.fog=new T.Fog(fog,129,535)
 const dome=new T.Mesh(new T.SphereGeometry(900,44,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{zenith:{value:color(zenith)},dawn:{value:color(fog)}},
 vertexShader:`varying vec3 dir;
 void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 dir;uniform vec3 zenith;uniform vec3 dawn;
 void main(){
 vec3 d=normalize(dir);
 float t=smoothstep(-.08,.45,d.y);
 vec3 c=mix(dawn,zenith,pow(t,.62));
 float sun=distance(d,normalize(vec3(.55,.25,-1.)));
 c+=vec3(.6,.41,.2)*exp(-sun*6.);
 gl_FragColor=vec4(mix(c,vec3(1.,1.,.92),1.-smoothstep(.073,.076,sun)),1.);
 }`}))
 scene.add(dome,b)
 const sea=new T.Mesh(new T.PlaneGeometry(4000,4000),new T.ShaderMaterial({
 uniforms:{clock:{value:0},water:{value:color(water)},mist:{value:color(fog)}},vertexShader:`varying vec3 v;void main(){vec4 p=modelMatrix*vec4(position,1.);v=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
 fragmentShader:`varying vec3 v;uniform float clock;uniform vec3 water;uniform vec3 mist;
 void main(){
 vec3 ray=v-cameraPosition;float d=length(ray);
 float w=sin(v.z*1.22+sin(v.x*.35+clock)+clock*1.9)+sin(v.z*1.745+v.x*.17-clock);
 vec3 col=mix(water,water*vec3(.84,.76,.97),.5+.5*sin(.033*v.x+.01*v.z));
 col+=smoothstep(1.79,1.92,w)*.39;
 col=mix(col,mist,smoothstep(125.,737.,d));
 gl_FragColor=vec4(col,1.);
 }`}))
 sea.rotation.x=-pi/2;scene.add(sea)
 for(let i=0;i<94;i++){
  const a=i*2.4,R=279+124*r(),x=R*Math.cos(a)+130,z=R*Math.sin(a)
  const h=38+r()*89
  b.place(x,-14,z)
  f('round',land,0,-16,0,105,h*2,99)
  if(!night&&i%3===0)for(let j=-2;j<=2;j++)f('round','#fff9ef',j*13,130+50*Math.cos(a)+8*Math.sin(j),8,40,33-j*j*4,28)
  else if(night)for(let j=0;j<6;j++)f('small',cream,r()*25,120+r()*160,j*11,1.16)
 }
 if([0,3,4,6,14].includes(c.id))for(let i=0;i<80;i++){
  b.place(r()*730-220,0,350-r()*700,r()*5)
  f('loaf',cream,0,1,0,6,3,15)
  f('loaf',coral,0,1.7,0,6.28,.8,15.08)
  f('tin',ink,0,7,0,.19,14,.19)
  f('cap',i%3?paper:lemon,0,8,0,.38,12,10)
 }
 b.flush()
 return {update(t:number,camera:T.Camera){dome.position.copy(camera.position);sea.material.uniforms.clock.value=t},dispose(){
  for(const m of [dome,sea]){m.geometry.dispose();m.material.dispose()}
  b.dispose()
 }}
}
export class World {
 sections:{b:Batch;s:number;island?:boolean}[]=[]
 sea:ReturnType<typeof horizon>
 asphalt:T.Mesh<T.BufferGeometry,T.MeshLambertMaterial>
 constructor(scene:T.Scene,c:Bay,kit:Studio){
  this.sea=horizon(scene,kit,c)
  this.asphalt=road(c);scene.add(this.asphalt)
  const r=rng(44+c.id)
  const {length:distance,ramps,islands,id}=c
  const lagoon=palette[id][1]
  const clear=(s:number,x:number)=>{
   const p=c.at(s,x)
   for(let k=0;k<c.points.length;k+=10){
    const q=c.points[k]
    if((p.x-q.x)**2+(p.z-q.z)**2<22**2)return false
   }
   return true
  }
  for(let i=0;i<distance;i+=48){
   const b=new Batch(kit),f=b.part.bind(b)
   scene.add(b);this.sections.push({b,s:i+24})
   for(let s=i;s<Math.min(distance,i+48);s+=4){
    const w=c.width(s),side=s<401||s>911&&s<1211?-1:1
    const pier=(s>distance*.57&&s<distance*.69)&&[0,1,4,6].includes(c.id)
    const slope=Math.atan2(c.at(s+1).y-c.at(s-1).y,2)
    for(const x of [-1,1]){
     pose(b,c,s,w*x,0,0,slope)
     f('loaf',s%16<8?paper:lagoon,0,.46,0,.72,.93,4.22)
     if(s%8===0){
      f('tin',cream,0,1.2,0,.21,2.5,.21)
      f('round',lemon,0,2.47,0,.47)
     }
     const turn=c.turn(s,9)
     if(Math.abs(turn)>.198&&turn*x<0&&s%12===0){
      f('loaf',ink,0,2.45,0,3.71,2.88,.32,0,-x*.4)
      for(const m of [-1,1])f('loaf',lemon,0,2.45+m*.46,.48,1.84,.54,.36,0,0,-Math.sign(turn)*m*.64)
     }
    }
    if(s%24===0){
     pose(b,c,s,0)
     f('tin','#b98d75',0,-60,0,8,112,8)
     f('tin','#b2ede4',0,-c.at(s).y+.1,0,13,.2,13)
    }
    if(!pier){
     const theme=id===15?[0,1,10,3][Math.floor(s*4/distance)]:id
     if((theme===0||theme===6)&&s%16===0){
      pose(b,c,s,-side*(w+1.77));palm(b,r)
     }
     if(s%12===0&&clear(s,side*(w+13))){
      pose(b,c,s,side*(w+13),-1,theme===0?-side*pi/2:side*pi/2)
      if(theme===0) villa(b,r)
      else if(theme===6)palm(b,r)
      else prop(b,theme,r,s/12)
      f('box',palette[theme][5],0,-48,0,17,90,18)
      f('round',palette[theme][5],0,-3,0,22,6,22)
     }
     if(s%24===0&&theme!==0&&clear(s,-side*(w+14))){
      pose(b,c,s,-side*(w+14),-1,-side*pi/2)
      if(theme===6)palm(b,r)
      else prop(b,theme,r,s/24+1)
      f('round',palette[theme][5],0,-29,0,25,59,26)
     }
    }
    // Each long straight has a landmark that frames the sight line.
    if(s%8===0&&s>distance*.316&&s<distance*.381){
     pose(b,c,s,0)
     if(id===1||id===12){
      for(const m of [-1,1]){
       f('tin',red,m*(w+.7),7,0,.92,17,.92)
       f('tin',ink,m*(w+.7),1.5,0,1.14,3,1.14)
      }
      f('box',red,0,13,0,2*w+5,.68,.93)
      f('box',ink,0,15.85,0,2*w+8,.81,1.58)
      f('box',red,0,15,0,2*w+6,1.1,1.41)
     }else if(id===3&&s%16===0){
      for(const m of [-1,1])f('tin',ink,w*m,7,0,.33,14,.33)
      f('box',ink,0,14,0,2*w,.21,.22)
      for(let j=-4;j<=4;j++){
       const shade=j%2?red:'#ffab34'
       f('tin',lemon,2.56*j,13.31,0,.09,1.4,.09)
       f('round',shade,2.56*j,11.8,0,1.75,2.37,1.75)
       f('tin',cream,2.56*j,11.83,0,1.81,.24,1.81)
       f('tin',lemon,2.56*j,10.31,0,.24,.94,.24)
      }
     }else if([5,8,13,14].includes(id)){
      const col=id===8?[red,lemon,'#55d997','#7f91ff'][s/8%4]:lagoon
      f('ring',id===5?'#c1fbff':col,0,-.36,0,3.51*w,3.51*w,2.55)
      f('ring',paper,0,-.36,.18,3.4*w,3.4*w,.81)
     }else if([4,6,7,9,11].includes(id)){
      for(const m of [-1,1]){
       f('box',palette[id][5],m*(w+3),7,0,5,18,9)
       f('box',lagoon,m*w,13.75,0,1.4,.74,8)
      }
      f('box',palette[id][5],0,18,0,2*w+11,5,9)
      if(s%16===0)for(const m of [-1,1])f('loaf',cream,m*w*.5,15.35,0,w*.43,.34,1.07)
     }
    }
    if(s%64===0){
     for(const x of [-1,1]){
      pose(b,c,s,w*x)
      f('tin',paper,0,4,0,.18,8,.18)
      f('loaf',x===1?red:lagoon,-x*1.52,6.75,0,3.18,2.12,.2,0,x*.12)
      f('round',paper,-x*1.57,6.54,.19,1.08,.77,.15)
      for(let k=-1;k<=1;k++)f('small',paper,-x*1.57+k*.46,7.19-.13*k*k,.19,.39,.49,.15)
     }
    }
   }
   for(const s of islands)if(s>=i&&s<i+48){
    const b=new Batch(kit),f=b.part.bind(b)
    scene.add(b);this.sections.push({b,s,island:true})
    pose(b,c,s,0);if(id===0||id===15)beacon(b,s===c.islands[0])
    else{
     f('tin',ink,0,.45,0,10,1,10)
     f('tin',lemon,0,.95,0,10.15,.26,10.15)
     b.basis.scale(new T.Vector3(.6,.83,.6))
     if(id===6)palm(b,r)
     else prop(b,id,r,id===2?1:0)
    }
    b.flush()
   }
   for(const [s,x,w] of ramps)if(s>=i&&s<i+48){
    for(let j=0;j<5;j++){
     pose(b,c,s-j*2,x)
     const y=1.42-j*.32
     f('box',j===0?lemon:'#0893ab',0,y*.5,0,w*2,y,2.08)
     for(const m of [-1,1])f('box',cream,m*w*.42,y+.042,0,w*.96,.06,.34,0,-m*.27)
    }
   }
   for(const [s,x] of c.hoops)if(s>=i&&s<i+48){
    pose(b,c,s,x,[8,13,6].includes(id)?5.72:4.46)
    f('hoop',lemon,0,0,0,8.81,8.81,9)
    f('hoop',cream,0,0,.215,8.83,8.83,4.42)
    for(let j=0;j<8;j++){
     const a=j*pi/4
     f('loaf',coral,4.08*Math.sin(a),4.08*Math.cos(a),0,.79,.81,.85,0,0,-a)
    }
   }
   for(const line of [0])if(line>=i&&line<i+48){
    pose(b,c,line,0)
    const w=c.width(line)
    for(const m of [-1,1])f('tin',red,w*m,6,0,1.14,12,1.14)
    for(let j=-10;j<10;j++)for(let k=0;k<2;k++)
     f('box',(j+k)%2?cream:ink,(j+.5)*w/10,.035,-.6*k-.3,w/10,.05,.6)
    f('loaf',ink,0,11,0,w*2+2.4,3.84,1.5)
    for(let k=-10;k<10;k++)for(let j=0;j<2;j++){
     if((k+j)%2)f('box',paper,(k+.5)*w/10,10.26+j*1.48,.82,w/10,1.48,.23)
    }
   }
   b.flush()
  }
 }
 update(b:Batch,r:Race,s:number,t:number,camera:T.Camera,low:boolean,reduce:boolean){
  const c=r.course,f=b.part.bind(b)
  for(const a of this.sections){
   const gap=mod(a.s-s,c.length)
   a.b.visible=gap<(low?223:354)||gap>c.length-(a.island?4:79)
  }
  if(!r.trial)for(const q of c.boxes)for(const x of [-6,0,6]){
   pose(b,c,q,x,0,t*1.9)
   const h=1.5+.19*Math.sin(t*3+x)
   b.blob(0,0,2.6,2.6)
   f('loaf','#08b9db',0,h,0,1.67,1.67,1.67,.096)
   f('loaf',lemon,0,h,0,.25,1.78,1.78,.096)
   f('loaf',lemon,0,h,0,1.78,1.78,.25,.096)
   for(const m of [-1,1])f('ring',lemon,m*.24,h+1,0,.73,.57,.5,0,0,m*.42)
  }
  for(const sock of r.socks){
   pose(b,c,sock.s,sock.x)
   f('loaf','#ff5575',0,.29,0,2.18,.56,.92)
   f('loaf',cream,.58,.64,0,.92,1.27,.97)
   f('ring',red,0,.09,0,3.31,3.31,.27,pi/2)
  }
  if(moving.includes(c.id)){
   pose(b,c,c.feature,hazardX(t,c.id))
   if(c.id===14){
    f('loaf','#74fffd',0,.14,0,7,.244,4)
   }else{
    const style=c.id===15?[1,9,11][r.lap-1]:c.id
    f('ring',red,0,.089,0,5,5,.247,pi/2)
    if(style===1||style===3){
     f('pearl',red,0,1.69,0,3,3.6,3)
     f('tin',lemon,0,1.69,0,3.07,.35,3.07)
    }else if(style===7)f('cap',lemon,0,1,0,3.5,5+Math.sin(5*t)*2,3.5)
    else if(style===9)for(let j=0;j<8;j++)f('box',lemon,0,1,0,4,.54,.57,0,t*3+j*pi/8)
    else f('loaf',style===5?'#a2f7ff':red,0,1.36,0,2.93,2.93,2.93,t)
   }
  }
  festival(b,c,s,t,low,reduce)
  this.sea.update(reduce?0:t,camera)
 }
 dispose(){
  this.sea.dispose();this.asphalt.geometry.dispose();this.asphalt.material.map?.dispose();this.asphalt.material.dispose()
  for(const part of this.sections)part.b.dispose()
 }
}
