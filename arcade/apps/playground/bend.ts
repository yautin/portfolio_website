import {Display,type Shot} from '../../packages/long-dog-grand-prix/render'
import {Race} from '../../packages/long-dog-grand-prix/race'
import {Course} from '../../packages/long-dog-grand-prix/track'
const q=new URLSearchParams(location.search)
const c=new Course(Number(q.get('level'))),r=new Race(c,Number(q.get('dog')??1))
const display=new Display(document.getElementById('stage')!,r)
function resize(){display.resize({width:innerWidth,height:innerHeight,ratio:1,low:q.has('low'),reduce:false})}
resize();window.addEventListener('resize',resize)
function draw(shot:Shot='play',charge=0,t=1,s=104){
 Object.assign(r.me,{s,x:1.84,v:31,banked:charge,carving:!!charge,heading:charge*.38,lean:charge})
 for(const o of r.field.slice(1))Object.assign(o,{s:s+o.id*12,x:o.id%2?-4:3})
 if(shot==='menu'||shot==='portrait')Object.assign(r.me,{s:-6,x:0,v:2})
 display.last=-100;display.render(r,r.field,t,shot)
 return display.canvas.info.render
}
draw()
Object.assign(window,{draw})
