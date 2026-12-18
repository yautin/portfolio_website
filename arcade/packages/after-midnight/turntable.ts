import * as T from 'three'
import {clamp} from '../platform/math'
import {openScene,lighting,palette,backdrop,discardTree,skyFunctions} from './graphics'
import {rig} from './vehicle'
import {idle} from './physics'
import {finishes,models} from './routes'

function deck(uniforms:ReturnType<typeof lighting>){
  const floor=new T.Mesh(new T.PlaneGeometry(170,26.82),new T.ShaderMaterial({
    transparent:true,uniforms,
    vertexShader:`
      varying vec3 world;
      void main(){world=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}
    `,
    fragmentShader:skyFunctions+`
      varying vec3 world;
      uniform vec3 right;
      uniform vec4 lights;
      float h(vec2 p){
        vec3 q=fract(p.xyx*vec3(.0984,.147,.103));
        q+=dot(q,q.yzx+33.33);return fract((q.z+q.x)*q.y);
      }
      void main(){
        vec2 loc=world.xz;
        vec3 v=normalize(world-cameraPosition);
        float grain=h(floor(loc*103.))-.5;
        float water=h(floor(loc*vec2(132.,28.)))-.5;
        vec3 reflected=panorama(vec3(v.x+water*.058,-v.y*.48+grain*.09,v.z));
        vec3 color=vec3(.075,.061,.124)+reflected*(.174+.14*water+.37*pow(1.+v.y,2.));
        color+=.031*grain;
        float lip=abs(length(loc)-3.48);
        float ring=1.-smoothstep(.018,.029,lip);
        float rem=1.-smoothstep(.002,.009,abs(lip-.065));
        color=mix(color,vec3(.62,.476,.427),ring*.51+rem*.28);
        vec2 xy=vec2(dot(world,right),dot(world,cross(right,vec3(0.,1.,0.))));
        float shadow=length(max(vec2(0.),abs(xy)-vec2(.947,lights.w-.14)));
        color*=.064+.94*smoothstep(.06,.57,shadow);
        float away=abs(abs(xy.x+water*.21)-.56);
        color+=vec3(.72,.019,.031)*(1.+water*.67)*exp(-away*4.2-abs(xy.y-2.63)*.87)*smoothstep(1.96,2.67,xy.y);
        color+=vec3(.67,.456,.267)*exp(-away*2.12-abs(xy.y+3.)*.48);
        gl_FragColor=vec4(color,.69+.301*smoothstep(1.5,3.9,length(loc)));
      }`
  }))
  floor.rotation.x=-Math.PI/2
  floor.renderOrder=2
  return floor
}
function dock(){
  const group=new T.Group()
  const make=(n:number,size:[number,number,number],color:string,pos:(i:number)=>[number,number,number])=>{
    const mesh=new T.InstancedMesh(new T.BoxGeometry(...size),new T.MeshBasicMaterial({color}),n)
    const transform=new T.Matrix4()
    for(let i=0;i<n;i++)mesh.setMatrixAt(i,transform.makeTranslation(...pos(i)))
    group.add(mesh)
  }
  make(2,[124,.061,.071],'#695367',i=>[0,.47+i*.4,-13])
  make(45,[.064,.987,.064],'#241d34',i=>[i*2.73-61,.447,-13])
  make(45,[.191,.065,.095],'#ffb369',i=>[i*2.73-61,.853,-12.92])
  make(2,[124,.126,.38],'#171328',i=>[0,.056,-12.97-i*.34])
  make(2,[123,.015,.033],'#ff975e',i=>[0,.124,-12.63-.71*i])
  return group
}

/** Stationary garage display. Render on a change or a short drag glide only. */
export async function turntable(host:HTMLElement,model:number,paint:number,reduce:boolean,signal:AbortSignal){
  const {sky,model:source,renderer}=await openScene('low-power',model,signal,()=>{})
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(39,1,.12,348)
  const light=lighting(sky,paint)
  const body=rig(source,light,model)
  const mirror=body.car.clone(true)
  const boundary=dock()
  scene.add(body.car,mirror,deck(light),backdrop(light),boundary)
  let current=reduce?-.744:-.52,goal=-.744
  let raf=0,down=false,previous=0
  const canvas=renderer.domElement
  canvas.setAttribute('aria-hidden','true')
  host.append(canvas)
  const draw=()=>{
    const width=host.clientWidth,height=host.clientHeight
    if(!width||!height||signal.aborted)return
    current=reduce?goal:current+(goal-current)*.155
    const pose={...idle(),yaw:-current,steer:-.217}
    body.pose(pose,{x:0,y:0,z:0,h:0,grade:0,k:0})
    light.distanceS.value=20+Math.sin(current*.89)*3.5
    mirror.rotation.copy(body.car.rotation)
    mirror.position.y=-.024
    mirror.scale.y=-1
    const aspect=width/height
    const centered=getComputedStyle(host).getPropertyValue('--center-car').trim()==='1'
    const fraction=centered?.682:Math.min(.464,.842/aspect)
    const depth=7.17
    camera.position.set(0,1.38,depth)
    camera.aspect=aspect
    camera.fov=clamp(2*Math.atan((models[model].length*.97)/(fraction*aspect*depth*2))*180/Math.PI,25,67)
    camera.setViewOffset(width,height,centered?-width*.021:-width*.198,centered?-height*.072:height*(height<530?.056:.004),width,height)
    camera.lookAt(0,.739,0)
    camera.updateProjectionMatrix()
    renderer.render(scene,camera)
    if(Math.abs(current-goal)>.0007)raf=requestAnimationFrame(draw)
    else raf=0
  }
  function update(){
    if(!raf)raf=requestAnimationFrame(draw)
  }
  const resize=()=>{
    const w=host.clientWidth,h=host.clientHeight
    if(!w||!h)return
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.72,Math.sqrt(3050000/(w*h))))
    renderer.setSize(w,h)
    update()
  }
  const watch=new ResizeObserver(resize)
  watch.observe(host)
  const opts={signal}
  host.addEventListener('pointerdown',e=>{
    if(e.button!==0)return
    previous=e.clientX
    down=true
    host.setPointerCapture(e.pointerId)
  },opts)
  host.addEventListener('pointermove',e=>{
    if(down){
      goal+=(e.clientX-previous)*.009
      previous=e.clientX
      update()
    }
  },opts)
  host.addEventListener('lostpointercapture',()=>{down=false},opts)
  host.addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault()
      goal+=e.key==='ArrowRight'?.36:-.36
      update()
    }
  },opts)
  let disposed=false
  const release=()=>{
    if(disposed)return
    disposed=true
    cancelAnimationFrame(raf)
    watch.disconnect()
    boundary.traverse(o=>{if(o instanceof T.InstancedMesh)o.dispose()})
    discardTree(scene)
    sky.dispose()
    sky.image.close()
    renderer.dispose()
    if(!renderer.getContext().isContextLost())renderer.forceContextLoss()
    canvas.remove()
  }
  if(signal.aborted){release();signal.throwIfAborted()}
  signal.addEventListener('abort',release,{once:true})
  try{resize()}catch(error){release();throw error}
  return {
    changePaint(i:number){
      light.paint.value.copy(palette(finishes[i].hex))
      update()
    }
  }
}
