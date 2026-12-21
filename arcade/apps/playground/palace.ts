import {Clock} from '../../packages/platform/math'
import {Kingdom} from '../../packages/long-dog-grand-prix/crown/course'
import {Race,pilot} from '../../packages/long-dog-grand-prix/crown/race'
import {Display,Theatre,pose,blend} from '../../packages/long-dog-grand-prix/crown/display'
import {defaultPrefs} from '../../packages/platform/settings'
import {neutral} from '../../packages/input/controls'

const controller=new AbortController(),options=new URLSearchParams(location.search)
const c=new Kingdom(),world=await new Theatre().load(controller.signal)
const race=new Race(c,Number(options.get('vehicle')||0),options.has('solo'))
const display=new Display(document.querySelector('#stage')!,c,world,race.vehicles,true,false,race.rider)
function size(){
 display.resize({width:innerWidth,height:innerHeight,ratio:devicePixelRatio,low:options.has('low'),reduce:false})
}
size();addEventListener('resize',size)
const prefs=defaultPrefs(false)
const run=(s:number,d=0,heading=0)=>{
 const driver=race.me
 driver.move(s,d);driver.speed=29;driver.yaw+=heading;driver.heading+=heading
 const u=c.sky(s)
 if(u>0&&u<110){
  driver.flight=1;driver.y=37-15*u/110;driver.tilt=-.19
 }else driver.flight=0
 display.last=-100
 display.render(race,[pose(driver)],s/32)
 return display.renderer.info.render
}
const clocks=new Clock()
const step=()=>race.step(neutral(),prefs,pilot(race.me,race.field,race.tick))
const seek=(s:number)=>{
 while(race.me.s<s&&race.tick<12000)step()
 display.last=-100
 display.render(race,race.field.map(pose),race.tick/60)
 return {t:race.tick,s:race.me.s,d:race.me.d,speed:race.me.speed,rank:race.me.place,stats:display.renderer.info.render}
}
Object.assign(window,{run,seek,race,display})
display.render(race,race.field.map(pose),-2)
let prev=race.field.map(pose)
if(options.has('auto'))display.renderer.setAnimationLoop(ms=>{
 const a=clocks.advance(ms,()=>{prev=race.field.map(pose);step()})
 display.render(race,race.field.map((d,j)=>blend(prev[j],d,a)),(race.tick+a-1)/60)
})
export {}
