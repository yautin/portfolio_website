import {theatre} from '../../packages/last-lantern/theatre'
import {Journey} from '../../packages/last-lantern/journey'
import {Walker,visit} from '../../tests/walker'
import {neutral} from '../../packages/input/controls'
const q=new URLSearchParams(location.search)
const launch=visit(Number(q.get('level')))
const scene=document.getElementById('stage')!
let g=new Journey(launch,()=>{})
let walker=new Walker(!q.has('miss'))
const view=await theatre(scene,g,new AbortController().signal,()=>{})
function resize(){
  view.resize({width:innerWidth,height:innerHeight,ratio:1,low:q.has('low'),reduce:q.has('reduce')})
}
resize()
window.addEventListener('resize',resize)
function draw(sec:number){
  if(sec*60<g.ticks){
    g=new Journey(launch,()=>{})
    walker=new Walker(!q.has('miss'))
    view.tick(g,true)
  }
  while(g.ticks<Math.round(sec*60)&&!g.won){
    g.step(q.has('idle')?neutral():walker.choose(g),{assist:false})
    view.tick(g)
  }
  view.frame(1)
  return {x:g.p.x,y:g.p.y,stats:view.stats(),hud:g.hud()}
}
draw(Number(q.get('sec')))
Object.assign(window,{draw,view})
