import {Race} from '../../packages/long-dog-grand-prix/race'
import {Course} from '../../packages/long-dog-grand-prix/track'
import {drive,defaults} from '../../tests/drive'
import {Display} from '../../packages/long-dog-grand-prix/render'
const q=new URLSearchParams(location.search)
const c=new Course(Number(q.get('level'))),dog=Number(q.get('dog')??1)
const race=new Race(c,dog)
const display=new Display(document.getElementById('stage')!,race)
display.resize({width:innerWidth,height:innerHeight,ratio:1,low:false,reduce:false})
function draw(s:number,cover=false){
 while(race.tick<Math.round(s*60)-144)race.step(drive(race),defaults)
 display.render(race,race.field,cover?s:race.tick/60,cover?'portrait':'play',dog)
}
Object.assign(window,{draw})

// Studio-only headshots, rendered from the actual live mesh in a solid cyclorama.
import {Color,Vector3,Mesh,Group,MeshBasicMaterial} from 'three'
import {kart} from '../../packages/long-dog-grand-prix/kart'
import {dogs} from '../../packages/long-dog-grand-prix/grid'
const silhouette=new MeshBasicMaterial({color:0x080810})
function headshot(id:number,phase=0,black=false){

 const {scene,camera,world,batch,canvas}=display
 const d=race.me
 Object.assign(d,{s:-6,x:0,v:0})
 for(const tile of world.sections)tile.b.visible=false
 for(const child of scene.children)if(child!==batch&&(child instanceof Mesh||child instanceof Group))child.visible=false
 world.asphalt.visible=false
 scene.overrideMaterial=black?silhouette:null
 scene.background=black?new Color(0xffffff):new Color(dogs[id][5]).lerp(new Color('#ffefcf'),.39)
 batch.reset()
 const q=c.at(d.s)
 batch.place(q.x,q.y,q.z,q.angle)
 const steer=[0,1,.4,-.37,0][phase]
 const lean=[0,.32,1,.45,0][phase]
 const boost=[0,0,0,58,0][phase]
 kart(batch,{...d,steer,lean,boost},id,0,1.29+phase*.22,true)
 const shade=batch.pool.get('shadow')
 if(shade)shade.visible=!black
 batch.flush()
 const a=q.angle+.82-lean*.42
 const pos=new Vector3(q.x,q.y+1.46,q.z)
 camera.position.copy(pos).add(new Vector3(4.8*Math.sin(a),.79,-4.8*Math.cos(a)))
 camera.lookAt(pos);camera.fov=52;camera.updateProjectionMatrix()
 display.sun.target.position.copy(pos)
 display.sun.position.copy(pos).add(new Vector3(14,27,9))
 canvas.render(scene,camera)
}
Object.assign(window,{headshot})
