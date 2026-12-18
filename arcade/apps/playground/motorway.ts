import {buildCity} from '../../packages/after-midnight/visual'
import {Race} from '../../packages/after-midnight/physics'
import {drive,testDrive,defaults} from '../../tests/drive'

const query=new URLSearchParams(location.search)
const launch=testDrive(Number(query.get('level')),Number(query.get('car')))
launch.paint=Number(query.get('paint'))
const stage=document.getElementById('stage')!
let race=new Race(launch,()=>{})
const city=await buildCity(stage,race.track,launch,new AbortController().signal,()=>{})
function resize(){
  city.resize({width:innerWidth,height:innerHeight,ratio:1,low:query.has('low'),reduce:query.has('reduce')})
}
resize()
window.addEventListener('resize',resize)
function draw(sec:number,cut=false){
  if(sec<race.elapsed)race=new Race(launch,()=>{},race.track)
  while(race.ticks<Math.round(sec*60)&&race.state==='playing'){
    race.step(drive(race,query.has('cruise')?'cruise':'slide'),defaults)
  }
  city.frame(race,1,cut)
  return {s:race.car.s,t:race.elapsed,speed:race.car.speed,yaw:race.car.yaw,stats:city.stats()}
}
draw(Number(query.get('sec')))
Object.assign(window,{draw,city})
