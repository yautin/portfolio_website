// Offline filming only. A take is a full-rate slice of a real race. Re-centre the
// display on any entrant without moving the cars or changing their animation.
import * as T from 'three'
import { Display, Theatre, blend, type Frame } from '../../packages/long-dog-grand-prix/crown/display'
import { between, expose, type Exposure } from '../../packages/long-dog-grand-prix/crown/film'
import { Race } from '../../packages/long-dog-grand-prix/crown/race'
import { controller } from '../../tests/crownPilot'

type Point=[number, number, number, number, number, number, number, number]
type Take={
  model:number; seat:number; start:number; end:number
  from:Point; to:Point; cadence?:number; phase?:number; aperture:number; pace:number
}

// The production shaders write linear light into an oversampled film gate.
// Focus on a whole chassis. Preserve its silhouette when collecting the
// background through the aperture, even at the fastest point of a pan.
function lens(){
  const negative=new T.WebGLRenderTarget(innerWidth,innerHeight,{
    type:T.HalfFloatType,samples:4,depthTexture:new T.DepthTexture(innerWidth,innerHeight)
  })
  const scene=new T.Scene(),projector=new T.OrthographicCamera(-1,1,1,-1,0,2)
  const uniforms={
    film:{value:negative.texture},depth:{value:negative.depthTexture},
    pixel:{value:new T.Vector2(1/innerWidth,1/innerHeight)},focus:{value:0},
    aperture:{value:0},travel:{value:new T.Matrix4()},clip:{value:new T.Vector2()}
  }
  const material=new T.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,
    vertexShader:`
      varying vec2 st;
      void main(){
        st=uv;
        gl_Position=vec4(position.xy,0.,1.);
      }`,
    fragmentShader:`
      uniform sampler2D film,depth;
      uniform vec2 pixel,clip;
      uniform mat4 travel;
      uniform float focus,aperture;
      varying vec2 st;
      float metres(float z){
        return clip.x*clip.y/mix(clip.y,clip.x,z);
      }
      float softness(float d){
        float error=max(0.,abs(d-focus)-1.65);
        return clamp(1.4*error/max(d,focus),0.,1.);
      }
      void main(){
        float z=texture2D(depth,st).r;
        float d=metres(z),blur=softness(d);
        vec3 light=texture2D(film,st).rgb;
        if(blur>.005){
          vec4 previous=travel*vec4(st*2.-1.,z*2.-1.,1.);
          vec2 offset=(previous.xy/previous.w*.5+.5-st)*vec2(1280.,720.);
          vec2 trail=offset*min(1.,(24.*aperture)/max(.001,length(offset)));
          // One exposure. Sample around the centre of the shutter interval
          // so the background doesn't lag a frame behind the subject.
          float weight=1.;
          vec2 blade=vec2(0.,1.);
          for(int j=0;j<32;j++){
            blade=mat2(-.737369,.675490,-.675490,-.737369)*blade;
            float q=(float(j)+.5)/32.;
            vec2 disc=blade*sqrt(fract(q*13.))*aperture*6.;
            vec2 tap=st+(trail*(q-.5)+disc)*blur*pixel/(720.*pixel.y);
            float test=metres(texture2D(depth,tap).r);
            float w=smoothstep(blur*.08,blur*.59,softness(test));
            light+=texture2D(film,tap).rgb*w;
            weight+=w;
          }
          light/=weight;
        }
        float luma=dot(light,vec3(.213,.715,.072));
        light=mix(vec3(luma),light,1.067);
        light=pow(max(vec3(0.),light),vec3(1.066,1.056,1.044))*1.035;
        vec2 gate=(st-.5)*vec2(1.14,1.);
        light*=1.0-.20*dot(gate,gate);
        gl_FragColor=vec4(light,1.);
        #include <colorspace_fragment>
      }`
  })
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),material)
  quad.frustumCulled=false
  scene.add(quad)
  return {negative,uniforms,scene,projector}
}

export async function camera(){
  const world=await new Theatre().load(new AbortController().signal)
  const {course}=world
  const optics=lens()
  let display: Display
  let shot: Take, reel: Exposure[], origin=0, previous=-1
  const host=document.getElementById('stage')!
  function open(take: Take){
    shot=take
    const race=new Race(course,shot.model,false)
    const advance=controller(race,shot.cadence??5,true,shot.phase)
    if(!display||display.cars[0].vehicle!==shot.model){
      display?.destroy()
      display=new Display(host,course,world,race.vehicles,true,false,race.rider)
      display.resize({width:innerWidth,height:innerHeight,ratio:1,low:false,reduce:false})
    }else display.reset()
    // Negative in/out points count back from the driver's actual crossing.
    // Allow the finish to move when handling or item timing changes.
    const ending=shot.end<0
    const last=ending?60*200:Math.ceil(shot.end*60)+20
    if(ending)while(race.me.goal-race.me.s>100&&race.tick<last)advance()
    origin=ending?race.tick+1:Math.floor(shot.start*60)-48
    reel=[]
    while(race.tick<last&&!race.me.finish){
      advance()
      if(race.tick>=origin)reel.push(expose(race))
    }
    if(ending){
      if(!race.me.finish)throw Error('Missed the finish')
      shot={...take,start:race.me.finish+take.start,end:race.me.finish+take.end}
    }
    if(shot.start*60<origin+32||shot.end*60>race.tick)throw Error('Shot outside the recorded take')
    previous=-1
  }
  function at(tick:number){
    const a=Math.max(0,tick-origin)
    const i=Math.floor(a)
    const snap=reel[i],next=reel[i+1]??snap
    const players=snap.frames.map((frame,j)=>blend(frame,next.frames[j],a-i))
    return {players,props:between(snap.props,next.props,a-i)}
  }
  function move(tick:number){
    const {players,props}=at(tick)
    const {cars,tokens,effects}=display
    const t=tick/60,focus=players[shot.seat]
    const inShot=[focus,...players.filter(p=>p!==focus)]
    const cast=[cars[shot.seat],...cars.filter((_,i)=>i!==shot.seat)]
    for(let j=0;j<players.length;j++){
      const actor=cars[j],p=players[j]
      actor.root.visible=Math.abs(focus.s-p.s)<98
      if(actor.root.visible)actor.pose(p,t)
    }
    // The camera can lead any competitor. Re-index attached effects
    // for the same seat order without changing the race recording.
    const casts=props.casts.map(e=>({...e,owner:e.owner===shot.seat?0:e.owner<shot.seat?e.owner+1:e.owner}))
    tokens.show({...props,casts},inShot,t,false)
    effects.draw(inShot,t,false,false,cast)
    return focus
  }
  function setLens(p:Frame,u:number){
    const {camera:cam}=display
    const v=u*(1+u*(3-2*u))*.5
    const [yaw,dist,eye,y,fov,roll,x,height]=shot.from.map((n,i)=>T.MathUtils.lerp(n,shot.to[i],v))
    const a=p.heading+T.MathUtils.degToRad(yaw)
    const target=new T.Vector3(p.x,p.y+y,p.z)
    cam.position.set(p.x+Math.sin(a)*dist,p.y+eye,p.z-Math.cos(a)*dist)
    cam.lookAt(target)
    cam.rotateZ(T.MathUtils.degToRad(roll))
    cam.fov=fov;cam.updateProjectionMatrix()
    cam.projectionMatrix.elements[8]=1-2*x
    cam.projectionMatrix.elements[9]=2*height-1
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
    display.angle=a+Math.PI
    cam.updateMatrixWorld()
    optics.uniforms.focus.value=cam.position.distanceTo(target)
    return new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
  }
  function exposeFrame(tick:number,p:Frame,u:number){
    const {renderer,camera:cam}=display
    const {uniforms,negative,scene,projector}=optics
    const shutter=.4*(shot.end-shot.start)/shot.pace
    const before=at(tick-shutter*60).players[shot.seat]
    const prev=setLens(before,u-shutter/(shot.end-shot.start))
    const current=setLens(p,u)
    uniforms.travel.value.multiplyMatrices(prev,current.invert())
    uniforms.clip.value.set(cam.near,cam.far)
    uniforms.aperture.value=shot.aperture
    renderer.setRenderTarget(negative)
    display.paint(tick/60,p.s,false,course.length*3-p.s,p.route)
    renderer.setRenderTarget(null)
    renderer.render(scene,projector)
  }
  function frame(u:number){
    const tick=T.MathUtils.lerp(shot.start,shot.end,u)*60
    if(previous<0||tick<previous||tick>previous+5){
      display.reset()
      for(let i=32;i>0;i--)move(tick-i)
    }
    const focus=move(tick)
    exposeFrame(tick,focus,u)
    previous=tick
    return display.renderer.domElement.toDataURL('image/jpeg',.982).split(',')[1]
  }
  return {open,frame}
}
