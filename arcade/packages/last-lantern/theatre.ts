import {CANVAS,Game,GameObjects,Scene,type Renderer,type Cameras} from 'phaser'
import type {View} from '../platform/types'
import {clamp} from '../platform/math'
import type {Journey} from './journey'
import {portrait} from './chapters'
import {Follow,type Angle} from './art/camera'
import {type Pen} from './art/pen'
import {Silk} from './art/cloth'
import {depth,floors,type Paintings} from './art/land'
import {hero} from './art/hero'
import {charms,thread} from './art/charms'
import {enemies} from './art/enemies'
import {action} from './art/effects'
import {season} from './art/weather'

/** Keep Phaser's scene, render, textures and camera. The host owns elapsed
    time, pause, focus and visibility for both games, so don't start an
    independent timestep or install the stock window.onblur handlers. */
class Performance extends Game {
  protected override start(){this.events.emit('performance-ready')}
  dispose(){
    this.destroy(true)
    this.step(0,0)
  }
}
type Draw=(context:Pen,g:Journey,v:Angle,pics:Paintings)=>void
class Woodcut extends GameObjects.GameObject {
  constructor(scene:PaperTheatre,private draw:Draw,private still=false){
    super(scene,'Woodcut')
    scene.add.existing(this)
  }
  renderCanvas(renderer:Renderer.Canvas.CanvasRenderer,_src:this,camera:Cameras.Scene2D.Camera){
    const scene=this.scene as PaperTheatre
    const c=renderer.currentContext
    c.save()
    c.setTransform(camera.zoomX,0,0,camera.zoomY,0,0)
    if(!this.still)c.translate(-camera.scrollX,-camera.scrollY)
    c.lineCap=c.lineJoin='round'
    this.draw(c,scene.story,scene.view,scene.pics)
    c.restore()
  }
}
class PaperTheatre extends Scene {
  story!:Journey
  pics!:Paintings
  view!:Angle
  sky!:GameObjects.Image
  scarf=new Silk()
  constructor(){super('city')}
  create(){
    this.textures.addImage('city',this.pics.sky)
    this.sky=this.add.image(0,0,'city').setOrigin(0,0).setScrollFactor(0)
    const weather=season()
    new Woodcut(this,depth,true)
    new Woodcut(this,weather.frame,true)
    new Woodcut(this,floors)
    new Woodcut(this,charms)
    new Woodcut(this,enemies)
    new Woodcut(this,thread)
    new Woodcut(this,(c,g,v)=>hero(c,g,v,this.scarf))
    new Woodcut(this,action)
    new Woodcut(this,weather.atmosphere,true)
  }
  compose(){
    const {width:w,height:h,x,y,zoom}=this.view
    const stage=this.story.launch.level
    const cam=this.cameras.main
    cam.setOrigin(0,0).setZoom(zoom).setScroll(x,y)
    const fw=this.pics.sky.width/this.pics.sky.height
    const height=Math.max(h*1.04,w/fw*1.087)
    const width=height*fw
    // Keep the moon visible on a narrow display.
    const focus=[.72,.228,.32,.725,.5,.213,.51,.5,.417,.56,.611,.5][stage]
    const l=clamp((width-w)*focus-18,0,width-w)
    const shift=clamp(l+Math.sin(x*.000261)*Math.min(62,(width-w)*.24),0,width-w)
    this.sky.setPosition(-shift,-(height-h)*.41).setDisplaySize(width,height)
  }
}

export async function theatre(host:HTMLElement,game:Journey,signal:AbortSignal,progress:(p:number)=>void){
  let done=0
  const load=async(url:string)=>{
    const pic=new Image()
    pic.src=url
    await pic.decode()
    signal.throwIfAborted()
    progress(++done*.238)
    return pic
  }
  const level=game.launch.level
  const [sky,spire,eaves]=await Promise.all([
    load(portrait(level)),
    [0,1,2,8,9,10].includes(level)?load('/arcade/last-lantern/spire.webp'):undefined,
    load('/arcade/last-lantern/eaves.webp')
  ])
  signal.throwIfAborted()
  const scene=new PaperTheatre()
  scene.pics={sky,spire,eaves}
  scene.story=game
  const rig=new Follow()
  const performance=new Performance({
    type:CANVAS,parent:host,scene,autoFocus:false,banner:false,clearBeforeRender:false,
    backgroundColor:'#092633',scale:{width:600,height:400,expandParent:false},
    input:{keyboard:false,touch:false,mouse:false,gamepad:false},
    audio:{noAudio:true},disableContextMenu:false
  })
  await new Promise<void>(resolve=>performance.events.once('performance-ready',resolve))
  if(signal.aborted){performance.dispose();signal.throwIfAborted()}
  const canvas=performance.canvas
  canvas.setAttribute('aria-hidden','true')
  let last=0,frame=0
  function tick(g:Journey,reset=false){
    scene.story=g
    rig.tick(g,reset)
    scene.scarf.step(g.p,g.clock,reset)
  }
  tick(game,true)
  progress(.97)
  return {
    tick,
    resize(view:View){
      const w=Math.round(view.width*view.ratio),h=Math.round(view.height*view.ratio)
      if(canvas.width!==w||canvas.height!==h)performance.scale.resize(w,h)
      canvas.style.width=canvas.style.height='100%'
      rig.size(view)
      rig.tick(scene.story,true)
    },
    frame(alpha:number){
      scene.view=rig.shot(scene.story,alpha)
      scene.compose()
      const now=scene.story.clock*1000
      performance.step(now,clamp(now-last,0,100))
      frame++
      last=now
    },
    stats:()=>({frame,draws:scene.children.length,textures:scene.textures.getTextureKeys().length,objects:scene.story.bursts.length,shot:scene.view}),
    destroy:()=>performance.dispose()
  }
}
