import * as T from 'three'
import {clamp,smooth} from '../platform/math'
import type {Launch,View} from '../platform/types'
import {backdrop,discardTree,lighting,loadScene,skyFunctions} from './graphics'
import {tarmac} from './asphalt'
import {structures} from './harbour'
import {cityMaterial,glows,Block} from './scenery'
import {commuter,gate,tailLights,trails} from './roadside'
import {express} from './districts'
import {signAtlas} from './signs'
import {rig} from './vehicle'
import {models} from './routes'
import type {Track} from './routes'
import type {CarState,Race} from './physics'
import {interpolate} from './physics'
import weather from './shaders/weather.frag?raw'

function effect(uniforms:ReturnType<typeof lighting>){
  const mesh=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    transparent:true,depthTest:false,depthWrite:false,uniforms,
    vertexShader:`varying vec2 st;void main(){st=position.xy;gl_Position=vec4(st,0.,1.);}`,
    fragmentShader:weather
  }))
  mesh.renderOrder=50
  mesh.frustumCulled=false
  return mesh
}
function clearGeometry(node:T.Object3D){
  node.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose()})
  node.removeFromParent()
}
export async function buildCity(host:HTMLElement,track:Track,launch:Launch,signal:AbortSignal,loaded:(p:number)=>void){
  const {sky,model,skies,trees}=await loadScene(launch.vehicle,signal,loaded,track.course.area,!!track.course.transfers)
  signal.throwIfAborted()
  const renderer=new T.WebGLRenderer({alpha:false,antialias:true,powerPreference:'high-performance'})
  renderer.setClearColor(0x181329)
  host.append(renderer.domElement)
  const lights=lighting(sky,launch.paint)
  const atlas=signAtlas()
  const mat=cityMaterial(lights,atlas,trees)
  const glow=glows(lights)
  const road=tarmac(track,lights)
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(54,1,.14,545)
  const ghost=launch.ghost?rig(model,lights,launch.vehicle,true):null
  const vehicle=rig(model,lights,launch.vehicle)
  const tail=tailLights(track,glow,models[launch.vehicle].length*.5,mat)
  vehicle.car.add(tail)
  const dust=trails(launch.vehicle)
  const arch=gate(track,lights,mat,glow)
  const sea=new T.Mesh(new T.PlaneGeometry(1140,1140),new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:{...lights,ripples:{value:road.noise}},
    vertexShader:`
      varying vec3 p;
      void main(){
        p=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:skyFunctions+`
      varying vec3 p;
      uniform sampler2D ripples;
      uniform float clock;
      void main(){
        vec3 d=normalize(p-cameraPosition);
        float wave=texture2D(ripples,p.xz*vec2(.0012,.019)+vec2(0.,clock*.03)).r-.5;
        vec3 c=panorama(vec3(d.x+wave*.02,.045-d.y*.244+wave*.18,d.z));
        vec3 color=mix(vec3(.104,.086,.224),c,.63+wave*.31);
        gl_FragColor=vec4(mix(color,panorama(d),smoothstep(104.,337.,length(p-cameraPosition))),1.);
      }`
  }))
  sea.rotation.x=-Math.PI/2
  scene.add(sea)
  const skyPlane=backdrop(lights)
  scene.add(skyPlane,vehicle.car,dust.mesh,arch,effect(lights))
  if(ghost)scene.add(ghost.car)
  const traffic=Array.from({length:6},(_,i)=>commuter(track,i,mat,glow))
  scene.add(...traffic)
  const train=track.course.area===1||track.course.transfers?express(track,mat,glow):null
  if(train)scene.add(train.group)
  const districts=new Map<number,T.Group>()
  let settings:View={width:1,height:1,ratio:1,reduce:false,low:false}
  function resize(view:View){
    settings=view
    renderer.setPixelRatio(view.ratio)
    renderer.setSize(view.width,view.height)
    camera.aspect=view.width/view.height
    camera.updateProjectionMatrix()
    lights.reduced.value=+view.reduce
    lights.low.value=+view.low
  }
  const section=192
  function stream(s:number){
    const index=Math.floor(s/section)
    const max=index+(settings.low?2:3)
    const min=Math.max(-1,index-1)
    for(const [key,group] of districts){
      if(key<min||key>max){
        clearGeometry(group)
        districts.delete(key)
      }
    }
    for(let i=min;i<=max;i++)if(!districts.has(i)){
      const start=i*section
      const end=start+section
      const parts=new Block(track)
      structures(parts,start,end)
      const group=parts.mesh(mat,glow)
      group.add(road.strip(start,end))
      scene.add(group)
      districts.set(i,group)
    }
  }
  stream(0)
  loaded(.92)
  lights.wetness.value=track.course.wet
  const target=new T.Vector3()
  function frame(race:Race,alpha:number,replay=false,shadow?:CarState){
    const c=interpolate(race.previous,race.car,alpha)
    const a=track.at(c.s,c.u)
    stream(c.s)
    sea.position.set(a.x,-12,a.z)
    const elapsed=race.elapsed
    train?.update(elapsed,c.s)
    const area=track.area(c.s)
    lights.bay.value=track.course.transfers?skies[area]:sky
    lights.district.value=area
    sea.visible=area===0
    const aspect=camera.aspect
    const speed=clamp(c.speed/60)
    const reduce=settings.reduce
    const motion=reduce?0:1
    const narrow=smooth(1.43,.55,aspect)
    const turn=track.at(c.s+19).h-a.h
    const y=a.y+1.918+narrow*.84+speed*.268*motion
    const boom=6.81+Math.max(0,1/aspect-.846)*2.56+speed*.181
    const swing=motion*(-.936*c.yaw-.128*c.slip+1.28*turn)
    const offset=clamp(swing,-1.41,1.41)
    const h=a.h
    const shake=motion*c.hit*.097*Math.sin(elapsed*65)
    const x=a.x-boom*Math.sin(h)+Math.cos(h)*offset
    const z=a.z+boom*Math.cos(h)+Math.sin(h)*offset
    camera.position.set(x+shake,y-a.grade*boom+shake,z)
    const reveal=narrow*.085+.079
    const guide=h+turn*.34-offset/boom
    target.set(x+Math.sin(guide)*22,camera.position.y+22*(a.grade-reveal),z-Math.cos(guide)*22)
    let fov=49.75+narrow*15.7+motion*(speed*2.8+c.jet*4.86)
    if(replay&&!reduce){
      const cut=Math.floor(elapsed/7)%4
      if(cut===1){
        const edge=track.half(c.s)-1
        const q=track.at(c.s-4.68,clamp(c.u*.7+3.038+.77*Math.sin(elapsed*.8),-edge,edge))
        camera.position.set(q.x,q.y+1.18,q.z)
        target.set(a.x,.75+a.y,a.z)
        fov=51+narrow*32
      }else if(cut===2){
        const q=track.at(c.s-8.4,c.u*.65)
        camera.position.set(q.x,q.y+5.51,q.z)
        target.set(a.x+Math.sin(h)*3,a.y,a.z-Math.cos(h)*3)
        fov=51+narrow*19
      }else if(cut===3){
        const edge=track.half(c.s)-1
        const q=track.at(c.s+6.55,clamp(c.u*.78-2.7,-edge,edge))
        camera.position.set(q.x,q.y+1.47,q.z)
        target.set(a.x,a.y+.95,a.z)
        fov=41+narrow*37
      }
    }
    camera.fov=fov
    camera.updateProjectionMatrix()
    camera.lookAt(target)
    camera.rotateZ(motion*(c.roll*.46+shake*.12))
    const tunnel=track.tunnel(c.s)
    lights.shade.value=tunnel?1:0
    lights.clock.value=elapsed
    lights.distanceS.value=c.s
    lights.yaw.value=c.yaw
    lights.roadWidth.value=track.half(c.s)
    if(area===0){
      lights.sunset.value.setRGB(1,1,1)
      lights.haze.value.setRGB(.507,.395,.655)
    }else if(area===1){
      lights.sunset.value.setRGB(.88,.954,1.09)
      lights.haze.value.setRGB(.328,.285,.493)
    }else{
      lights.sunset.value.setRGB(1.03,1,.974)
      lights.haze.value.setRGB(.663,.535,.62)
    }
    vehicle.pose(c,a)
    if(ghost){
      ghost.car.visible=!!shadow&&Math.abs(c.s-shadow.s)<167
      if(shadow)ghost.pose(shadow,track.at(shadow.s,shadow.u))
    }
    const signalGate=track.course.signals[race.nextSignal]
    arch.visible=!!signalGate&&Math.abs(c.s-signalGate[0])<236
    if(signalGate){
      const [s,u]=signalGate
      const q=track.at(s,u)
      arch.position.set(q.x,q.y+.062,q.z)
      arch.rotation.set(q.grade,-q.h,0,'YXZ')
      road.signal.set(u,s)
    }else road.signal.set(0,-1000)
    dust.draw(c,track,settings.height*settings.ratio,settings.low,reduce)
    const local=camera.position.clone().sub(vehicle.car.position)
    road.cameraLocal.set(c.u+local.x*Math.cos(h)+local.z*Math.sin(h),local.y,c.s+local.x*Math.sin(h)-local.z*Math.cos(h))
    for(let i=0;i<traffic.length;i++){
      traffic[i].visible=false
      road.cars[i].set(0,-777)
    }
    let k=0
    for(const car of race.traffic){
      const s=car.s-car.speed*(1-alpha)/60
      if(s<c.s-32||s>c.s+234||k===6)continue
      const g=traffic.find((g,i)=>!g.visible&&i===car.type)||traffic.find(g=>!g.visible)!
      const q=track.at(s,car.u)
      g.visible=true
      g.position.set(q.x,q.y,q.z)
      g.rotation.set(q.grade,-q.h,0,'YXZ')
      road.cars[k++].set(car.u,s)
    }
    renderer.render(scene,camera)
  }
  function destroy(){
    discardTree(scene)
    road.noise.dispose()
    atlas.dispose()
    for(const texture of skies){texture.dispose();texture.image.close()}
    renderer.dispose()
    renderer.forceContextLoss()
    renderer.domElement.remove()
  }
  const stats=()=>({...renderer.info.render,...renderer.info.memory,programs:renderer.info.programs?.length})
  return {frame,resize,destroy,stats}
}
