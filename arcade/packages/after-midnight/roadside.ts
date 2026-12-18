import * as T from 'three'
import type {Lights} from './graphics'
import type {Track} from './routes'
import {Block} from './scenery'
import {smooth} from '../platform/math'
import type {CarState} from './physics'

type Mat=T.ShaderMaterial
const origin=(x:number,y:number,z:number)=>new T.Vector3(x,y,z)
export function gate(track:Track,lights:Lights,mat:Mat,glow:Mat){
  const b=new Block(track)
  const gold='ffbc4a'
  for(const side of [-1,1]){
    const x=side*3.135
    b.beam(origin(x,.041,0),origin(x,3.41,0),.099,.12,gold,1,true)
    b.beam(origin(x,3.41,0),origin(x*.76,3.41,0),.166,.118,gold,1,true)
    b.beam(origin(x,.063,-.6),origin(x,.063,1.74),.088,.077,gold,1,true)
    b.glow(origin(x,3.41,.124),1.439,'ff8c14')
    b.glow(origin(x,.12,.124),1.741,'ffac2d')
    for(let j=0;j<3;j++){
      const v=2.7-.32*j
      b.beam(origin(v*side,1.82,0),origin((v-.276)*side,1.46,0),.104,.112,gold,1,true)
      b.beam(origin(v*side,1.114,0),origin((v-.276)*side,1.46,0),.104,.112,gold,1,true)
    }
  }
  for(let i=-4;i<=4;i++){
    const h=[.64,.36,.48,.285,.154][Math.abs(i)]
    b.beam(origin(i*.224,3.41-h,0),origin(i*.224,3.41+h,0),.121,.141,'ffe892',1,true)
  }
  b.glow(origin(0,3.41,.048),1.82,'ef7918')
  const group=b.mesh(mat,glow)
  const screen=new T.Mesh(new T.PlaneGeometry(6.23,3.45),new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,uniforms:lights,
    vertexShader:`
      varying vec2 st;
      void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
    fragmentShader:`
      varying vec2 st;
      uniform float clock,reduced;
      void main(){
        float rays=.48+.46*cos(st.x*62.8+mod(clock*(1.-reduced),6.28)*3.);
        float tint=pow(abs(st.x-.5)*2.,4.)*.24+(1.-st.y)*.16+.023*rays;
        gl_FragColor=vec4(1.,.631,.16,tint);
      }
    `
  }))
  screen.position.y=1.73
  group.add(screen)
  return group
}

/** Keep all six traffic silhouettes legible in mist. These cars have their own
    wheelbase, roof profile, lamp placement and paint, independent of the player. */
export function commuter(track:Track,type:number,mat:Mat,glow:Mat){
  const b=new Block(track)
  const body=['324678','93454d','647e89','bbaab1','c6824c','484560'][type]
  const van=type===2
  const tall=van?1.96:type===5?1.64:1.39
  b.box(0,0,.597,1.85,.656,4.39,body,7)
  b.box(0,0,.288,1.862,.17,4.431,'25243c')
  b.box(0,0,.801,1.862,.099,4.434,'1d1c35')
  for(const side of [-1,1]){
    for(const z of [-1.37,1.39]){
      b.box(z,.838*side,.31,.25,.616,.72,'140f23')
      b.box(z,.967*side,.31,.066,.388,.455,'656376')
    }
    b.box(-2.23,side*.62,.75,.464,.161,.06,'ff2a22',1)
    b.glow(origin(side*.62,.733,2.27),.956,'ff2113',1.47)
    b.box(2.21,side*.6,.72,.42,.157,.077,'ffe3ac',1)
  }
  b.box(-2.216,0,.542,.48,.143,.087,'d99b4e',1)
  const left=van?1.98:1.425
  const end=van?1.94:.801
  for(const side of [-1,1]){
    b.panel(origin(side*.885,.908,left),origin(side*.885,.908,-1.26),origin(side*.731,tall,-.448),origin(side*.731,tall,end),'292c48')
    b.beam(origin(side*.875,.906,left),origin(side*.722,tall,end),.123,.088,body)
    b.beam(origin(side*.885,.915,-1.26),origin(side*.722,tall,-.448),.098,.089,body)
    b.beam(origin(side*.881,.904,.188),origin(side*.731,tall,.188),.063,.067,body)
    b.box(.711,side*.975,1.02,.19,.103,.151,body)
  }
  b.panel(origin(-.885,.909,left),origin(.885,.909,left),origin(.731,tall,end),origin(-.731,tall,end),'222644')
  b.panel(origin(-.885,.909,-1.26),origin(.885,.909,-1.26),origin(.731,tall,-.448),origin(-.731,tall,-.448),'34304d')
  b.box((.448-end)/2,0,tall,1.528,.075,end+.552,body)
  if(type===1)b.box(0,0,tall+.168,.56,.26,.261,'ffc475',1)
  return b.mesh(mat,glow)
}
export function tailLights(track:Track,glow:Mat,half:number,mat:Mat){
  const b=new Block(track)
  for(const x of [-.582,.582]){
    b.glow(origin(x,.665,half+.154),.589,'f81104',1.37)
    b.glow(origin(x,.665,half+.16),.116,'ee1b03',5.41)
  }
  return b.mesh(mat,glow)
}
export function trails(vehicle:number){
  const count=160
  const g=new T.BufferGeometry()
  const pos=new Float32Array(count*3)
  const dif=new Float32Array(count*4)
  const attr=new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage)
  const style=new T.BufferAttribute(dif,4).setUsage(T.DynamicDrawUsage)
  g.setAttribute('position',attr)
  g.setAttribute('effects',style)
  const shader=new T.ShaderMaterial({
    depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    uniforms:{scale:{value:0}},
    vertexShader:`
      attribute vec4 effects;
      varying vec4 col;
      uniform float scale;
      void main(){
        vec4 v=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp(effects.x*scale/max(.3,-v.z),1.,108.);
        col=vec4(mix(mix(vec3(.39,.457,.72),vec3(1.,.12,.039),effects.z),vec3(.19,.528,.985),effects.w),effects.y);
      }`,
    fragmentShader:`
      varying vec4 col;
      void main(){
        float d=length(gl_PointCoord*2.-1.);
        gl_FragColor=vec4(col.rgb,col.a*pow(max(1.-d,0.),1.45));
      }`
  })
  const mesh=new T.Points(g,shader)
  mesh.frustumCulled=false
  mesh.renderOrder=2
  // Use travelled distance as the emitter clock. A paused frame has no drift.
  function draw(c:CarState,track:Track,scale:number,low:boolean,reduced:boolean){
    const n=low?74:count
    mesh.visible=c.speed>4&&!reduced
    if(!mesh.visible)return
    shader.uniforms.scale.value=scale
    const energy=smooth(4,49,c.speed)
    const radius=.097+energy*.3+.337*c.slide
    const src=track.at(c.s,c.u)
    const s=Math.sin(src.h+c.yaw),co=Math.cos(src.h+c.yaw)
    for(let i=0;i<n;i++){
      const t=(c.s*.157+i*.618034)%1
      const a=1234.21*i
      const jet=i%8<(vehicle===1?1:2)&&c.jet>.05
      const z=jet?2.36+c.jet*t*1.72:1.66+t*(2.72+.66*Math.sin(a))
      const x=(i%2===0?1:-1)*((jet?.553:.892)+t*radius*Math.cos(a)*1.79)+c.slip*t*.106
      const y=jet?.253+t*Math.cos(a*5)*.112:.061+t*radius*(.631+Math.sin(a*2.7)*.826)+Math.sin(a*2)*.063
      attr.setXYZ(i,src.x+co*x-s*z,src.y+y,src.z+s*x+co*z)
      style.setXYZW(i,jet?.289:.129+t*radius*1.596,
        jet?c.jet*(1.-t)*.377:energy*(.208+c.slide*.218)*(1.-t),jet?0:.38*(1.-t),jet?1:0)
    }
    g.setDrawRange(0,n)
    attr.needsUpdate=style.needsUpdate=true
  }
  return {mesh,draw}
}
