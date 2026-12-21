import {OrthographicCamera,Scene,WebGLRenderer} from 'three'
import {createWorkshop,type Rig,type Pose} from '../models'
import {at,clamp,fit,height,inspectionWidth,lerp,width,type Vec} from '../geometry'
import {home,type Unit,type World} from '../world'
import type {Desk} from '../desk'
import type {View} from '../../platform/types'
import type {Build,Hero} from '../content'
import {tissue,heart} from './tissue'
import {accents,floorEffects,shadows} from './effects'
import {Ranges} from './coverage'

const tilt=Math.PI/3,sine=Math.sin(tilt)
// Extra transparent space for posed tools and wings. This is outside the
// interactive field, including for a base tangent to a corner. The projection
// through the foot stays identical on the terrain and both actor layers.
const side=36,top=44,bottom=25
const sceneWidth=width+2*side,sceneHeight=height+top+bottom
function extend(el:HTMLCanvasElement){
  Object.assign(el.style,{
    left:-100*side/width+'%',top:-100*top/height+'%',right:'auto',bottom:'auto',
    width:100*sceneWidth/width+'%',height:100*sceneHeight/height+'%'
  })
}
const rest:Pose={time:0,attack:0,anticipation:0,evolve:0,hit:0,move:0,pearls:0,spent:false,reduce:false}
function plane(parent:HTMLElement,name:string){
  const el=document.createElement('canvas')
  el.setAttribute('aria-hidden','true')
  el.className='cs-layer cs-'+name
  parent.append(el)
  return el
}
function layer(parent:HTMLElement,name:string){
  const ctx=plane(parent,name).getContext('2d')
  if(!ctx)throw Error('2D canvas unavailable')
  return ctx
}
function poseRig(rig:Rig,pos:Vec,pose:Pose,yaw:number,size=1){
  rig.root.position.set(pos.x-width/2,0,(pos.y-height/2)/sine)
  rig.root.rotation.y=yaw
  rig.root.scale.setScalar(size)
  rig.pose(pose)
}
function facing(u:Unit,p:Vec){
  if(u.hero==='Atlas')return Math.atan2(Math.cos(u.aim),Math.sin(u.aim))
  const to=u.attackPoint
  if(to&&u.hero!=='Mito')return Math.atan2(to.x-p.x,to.y-p.y)
  return u.hero==='Mito'?-.27:u.id%2===0?.29:-.25
}
export class Stage{
  private workshop=createWorkshop()
  private scene=new Scene()
  private camera=new OrthographicCamera(-sceneWidth/2,sceneWidth/2,height/2+top,-height/2-bottom,1,4096)
  private geo=new Map<string,{key:string;rig:Rig;seen:number}>()
  private serial=0
  private floor
  private ground
  private effects
  private renderer:WebGLRenderer
  private scale=1
  private ranges=new Ranges()
  private field=document.createElement('div')
  private reduce=false
  private low=false
  private portraits=new WeakMap<HTMLCanvasElement,string>()
  private detail?:{surface:HTMLCanvasElement;stamp:string}
  private detailCamera?:OrthographicCamera
  constructor(host:HTMLElement,private desk:Desk,signal:AbortSignal){
    const parent=this.field
    parent.className='cs-field'
    parent.setAttribute('role','application')
    parent.setAttribute('aria-label','Capillary Crossing battlefield. Arrows move, Space selects, X switches to controls and C cancels.')
    parent.tabIndex=-1
    host.append(parent)
    this.floor=layer(parent,'map')
    this.ground=layer(parent,'ground')
    const canvas=plane(parent,'actors')
    this.effects=layer(parent,'effects')
    extend(canvas)
    extend(this.effects.canvas)
    if(!canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true}))throw Error('WebGL 2 required')
    this.renderer=new WebGLRenderer({canvas,alpha:true,antialias:true})
    this.renderer.setClearColor(0,0)
    this.camera.position.set(0,2000*sine,2000*Math.cos(tilt))
    this.camera.lookAt(0,0,0)
    desk.bind(parent,signal)
  }
  resize(view:View){
    this.desk.resized()
    this.detail=undefined
    const scale=Math.min(view.width/sceneWidth,view.height/sceneHeight)
    const box=fit({width:view.width-2*side*scale,height:view.height-(top+bottom)*scale,left:side*scale,top:top*scale})
    this.scale=box.scale
    const pixels=box.scale*view.ratio
    const w=Math.max(2,Math.round(width*pixels)),h=Math.max(2,Math.round(height*pixels))
    this.reduce=view.reduce;this.low=view.low
    Object.assign(this.field.style,{
      width:box.width+'px',height:box.height+'px',left:box.left+'px',top:box.top+'px'
    })
    for(const ctx of [this.floor,this.ground]){
      ctx.canvas.width=w;ctx.canvas.height=h
      ctx.setTransform(w/width,0,0,h/height,0,0)
      ctx.lineCap=ctx.lineJoin='round'
    }
    tissue(this.floor)
    const sw=Math.max(2,Math.round(sceneWidth*pixels)),sh=Math.max(2,Math.round(sceneHeight*pixels))
    this.effects.canvas.width=sw;this.effects.canvas.height=sh
    this.effects.setTransform(sw/sceneWidth,0,0,sh/sceneHeight,side*sw/sceneWidth,top*sh/sceneHeight)
    this.effects.lineCap=this.effects.lineJoin='round'
    this.renderer.setSize(sw,sh,false)
  }
  private rig(id:string,key:string,bake:()=>Rig){
    let item=this.geo.get(id)
    if(!item||item.key!==key){
      item?.rig.dispose()
      item={key,rig:bake(),seen:this.serial}
      this.geo.set(id,item)
      this.scene.add(item.rig.root)
    }
    item.seen=this.serial
    return item.rig
  }
  private character(w:World,u:Unit,ghost?:Pose['ghost']){
    const p=home(u),rig=this.rig('u'+u.id,u.hero+u.build.join(''),()=>this.workshop.hero(u.hero,u.build))
    const elapsed=w.time-u.attackAt
    const a=ghost||this.reduce?0:clamp(1-elapsed/.4,0,1)
    let pos=p
    if(a&&u.attackPoint){
      const reach=u.hero==='Zip'?.91:u.hero==='Raze'?.87:u.hero==='Gulp'?.28:0
      if(reach)pos=lerp(p,u.attackPoint,reach*Math.sin(Math.PI*(1-a)**.57))
    }
    const pose={
      ...rest,time:this.reduce?0:w.anim+u.id*.32,reduce:this.reduce,attack:a,move:a,
      anticipation:this.reduce||u.cooldown<=0?0:clamp(1-u.cooldown*u.stats.cycle/.17,0,1),
      evolve:ghost||this.reduce?0:clamp(1-(w.anim-u.evolvedAt)/.58,0,1),
      pearls:u.hero==='Mito'?w.bank.pearls:0,spent:w.bank.spent,ghost
    }
    poseRig(rig,pos,pose,facing(u,p))
  }
  private actors(w:World){
    const d=this.desk,ghost=d.ghost,candidate=d.candidate
    this.serial++
    for(const u of w.units){
      const replacement=ghost&&ghost.id===u.id&&['aim','patrol'].includes(d.intent!.kind)?ghost:
        candidate?.id===u.id?candidate:u
      this.character(w,replacement)
    }
    if(ghost&&['place','perch','move'].includes(d.intent!.kind)){
      this.character(w,{...ghost,id:-1},d.error?'invalid':'valid')
    }
    for(const e of w.enemies){
      if(e.hp<=0)continue
      const prop=e.immuneUntil>w.time+.55?null:e.protection
      const key=[e.kind,prop,e.act,e.segment].join(':')
      const rig=this.rig('e'+e.id,key,()=>this.workshop.enemy(e.kind,prop,e.act,e.segment))
      const ahead=at(e.lane,e.d+6)
      const angle=Math.atan2(ahead.x-e.x,Math.max(1,ahead.y-e.y))
      const yaw=e.kind==='Prince'?angle*.17:angle*.35
      const pose={...rest,time:this.reduce?0:w.anim+e.id*.51,reduce:this.reduce,
        move:this.reduce||e.stunUntil>w.time?0:e.dashUntil>w.time?1:.55,
        hit:this.reduce?0:clamp(1-(w.time-e.hitAt)/.19,0,1),
        evolve:!this.reduce&&e.immuneUntil>w.time?.6:0}
      poseRig(rig,e,pose,yaw)
    }
    for(const f of w.effects){
      if(f.type!=='recall'||!f.hero)continue
      const rig=this.rig('memory'+f.id,f.hero,()=>this.workshop.hero(f.hero!,[0,0,0]))
      const t=(w.anim-f.start)/f.duration
      const p={x:f.from.x+60,y:f.from.y-(this.reduce?0:t*24)}
      poseRig(rig,p,{...rest,time:w.anim,attack:1-t,ghost:'recall',reduce:this.reduce},-1.07,.68)
    }
    for(const [id,item] of this.geo)if(item.seen!==this.serial){item.rig.dispose();this.geo.delete(id)}
  }
  // Thumbnail views reuse the live rig factory, render context and build
  // tuple. There is no second renderer, animation timer or pose snapshot.
  private portraitsForSelection(){
    const parent=this.field.closest('.ar-cell')
    const canvases=parent?.querySelectorAll<HTMLCanvasElement>('canvas[data-cs-portrait]')
    if(!canvases?.length)return
    const gl=this.renderer,source=gl.domElement
    const size=Math.min(160,source.width,source.height)
    for(const canvas of canvases){
      const key=canvas.dataset.csPortrait!+'-'+this.desk.w.bank.pearls+Number(this.desk.w.bank.spent)
      if(this.portraits.get(canvas)===key)continue
      const [name,bits]=key.split('-')
      const rig=this.workshop.hero(name as Hero,bits.split('').map(Number) as Build)
      const stage=new Scene(),cam=new OrthographicCamera(-51,51,51,-51,1,800)
      cam.position.set(60,212,300);cam.lookAt(0,16,0)
      stage.add(rig.root)
      rig.root.rotation.y=.42
      rig.pose({...rest,reduce:true,pearls:this.desk.w.bank.pearls,spent:this.desk.w.bank.spent})
      gl.setScissorTest(true)
      gl.setScissor(0,0,size,size)
      gl.setViewport(0,0,size,size)
      gl.render(stage,cam)
      const ctx=canvas.getContext('2d')!
      ctx.clearRect(0,0,canvas.width,canvas.height)
      ctx.drawImage(source,0,source.height-size,size,size,0,0,canvas.width,canvas.height)
      gl.setScissorTest(false);gl.setViewport(0,0,source.width,source.height)
      this.portraits.set(canvas,key)
      rig.dispose()
    }
  }
  // The phone sheet borrows the same camera, draw context, poses and ground
  // pivot for a closer look. The main field never zooms or changes scale.
  private inspectPlacement(w:World){
    const d=this.desk
    if(!d.touch||!d.adjusting||d.intent?.kind!=='place'){
      this.detail=undefined
      return
    }
    const surface=this.field.closest('.ar-cell')?.querySelector<HTMLCanvasElement>('.cs-detail')
    if(!surface)return
    const {x,y}=d.cursor,stamp=[x,y,d.intent.hero,d.error,Math.floor(w.tick/6)].join(':')
    if(this.detail?.surface===surface&&this.detail.stamp===stamp)return
    const c=surface.getContext('2d')!
    const half=inspectionWidth/2,k=surface.width/inspectionWidth
    c.fillStyle='#215f70';c.fillRect(0,0,surface.width,surface.height)
    c.save()
    c.scale(k,k);c.translate(half-x,half-y)
    c.beginPath();c.rect(0,0,width,height);c.clip()
    c.lineCap=c.lineJoin='round'
    tissue(c)
    floorEffects(c,w,this.reduce)
    this.ranges.paint(c,d)
    heart(c,0,w.hearts<4)
    shadows(c,d)
    c.restore()
    const cam=this.detailCamera??=this.camera.clone()
    cam.setViewOffset(sceneWidth,sceneHeight,x+side-half,y+top-half,inspectionWidth,inspectionWidth)
    const gl=this.renderer,source=gl.domElement
    const size=Math.min(surface.width,source.width,source.height)
    gl.setScissorTest(true);gl.setScissor(0,0,size,size);gl.setViewport(0,0,size,size)
    gl.render(this.scene,cam)
    c.drawImage(source,0,source.height-size,size,size,0,0,surface.width,surface.height)
    gl.setScissorTest(false);gl.setViewport(0,0,source.width,source.height)
    this.detail={surface,stamp}
  }
  render(){
    const w=this.desk.w
    const ctx=this.ground
    ctx.clearRect(0,0,width,height)
    floorEffects(ctx,w,this.reduce)
    this.ranges.paint(ctx,this.desk)
    heart(ctx,this.reduce?0:w.anim,w.hearts<4)
    shadows(ctx,this.desk)
    this.actors(w)
    this.portraitsForSelection()
    this.inspectPlacement(w)
    this.renderer.render(this.scene,this.camera)
    this.effects.clearRect(-side,-top,sceneWidth,sceneHeight)
    accents(this.effects,this.desk,this.reduce,this.low,this.scale)
  }
  debug(){
    const r=this.renderer.info
    return {calls:r.render.calls,triangles:r.render.triangles,geometries:r.memory.geometries,rigs:this.geo.size}
  }
  dispose(){
    for(const item of this.geo.values())item.rig.dispose()
    this.geo.clear()
    this.workshop.dispose()
    this.renderer.dispose()
    this.renderer.forceContextLoss()
    this.field.remove()
  }
}
