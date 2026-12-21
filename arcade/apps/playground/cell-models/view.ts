import {OrthographicCamera,Scene,WebGLRenderer} from 'three'
import {createWorkshop, type Rig} from '../../../packages/cell-sentinels/models'
import {heroes,kinds,lockReason,paths,type Hero,type Build,type Counter,type Kind} from '../../../packages/cell-sentinels/content'

const search=new URLSearchParams(location.search), host=document.querySelector('main')!
const model=search.get('model'), form=search.get('form')||'base'
const angle=Number(search.get('angle')||60)*Math.PI/180
const turn=Number(search.get('yaw')||0)*Math.PI/180
const size=Number(search.get('size')||164)
const workshop=createWorkshop()
const poses=Number(search.get('poses')||1)
const time=Number(search.get('time')||0)
const list:Rig[]=[]
let columns:number
const build=(path:number,tier:number,secondary=0)=>{
  const tuple:Build=[0,0,0]
  tuple[path]=tier
  tuple[(path+1)%3]=secondary
  return tuple
}
for(const label of ['base','behind','final','enemies',...heroes]){
  const a=document.createElement('a')
  a.href='?'+(heroes.includes(label as Hero)?'model=':'form=')+label
  a.textContent=label
  document.querySelector('nav')!.append(a)
}

function actor(hero:Hero,tuple:Build,yaw=0){
  for(let i=0;i<poses;i++){
    const rig=workshop.hero(hero,tuple)
    rig.root.rotation.y=turn+yaw
    list.push(rig)
  }
}
function enemy(kind:Kind,shield:Counter|null=null,act=0,segment=0){
  const rig=workshop.enemy(kind,shield,act,segment)
  rig.root.rotation.y=turn
  list.push(rig)
}
// Both views of the same build share geometry, lighting and a local origin.
const labels:string[]=[]
if(form==='collection'&&model){
  columns=12
  const pending:Build[]=[[0,0,0]], seen=new Set(['000'])
  for(const tuple of pending){
    labels.push(tuple.join(''))
    for(const yaw of [0,Math.PI])actor(model as Hero,tuple,yaw)
    for(const path of paths){
      if(lockReason(model as Hero,tuple,path))continue
      const next:Build=[...tuple]
      next[path]++
      if(seen.has(next.join('')))continue
      pending.push(next)
      seen.add(next.join(''))
    }
  }
}else if(form==='secondary'&&model&&model!=='Mito'){
  columns=6
  for(let p=0;p<3;p++){
    for(let branch=1;branch<=2;branch++)for(const yaw of [0,Math.PI]){
      for(let t=0;t<3;t++){
        const tuple=build(p,5)
        tuple[(p+branch)%3]=t
        actor(model as Hero,tuple,yaw)
      }
    }
  }
}else if(model) {
  columns=6
  for(const p of [0,1,2]){
    for(let t=0;t<=5;t++)actor(model as Hero,build(p,t))
    for(let t=0;t<=5;t++)actor(model as Hero,build(p,t),Math.PI)
  }
}else if(form==='wells'){
  columns=5
  for(const tuple of [[0,0,0],[5,0,0],[0,5,0],[0,0,5]] as Build[])for(let i=0;i<5;i++)actor('Mito',tuple)
}else if(form==='around'){
  columns=10
  for(let j=0;j<4;j++)for(const h of heroes)actor(h,[0,0,0],j*Math.PI/2)
}else if(form==='enemies'){
  columns=6
  for(const kind of kinds.slice(0,6))enemy(kind)
  for(const kind of kinds.slice(6,9)){
    enemy(kind,kind==='Capsulo'?'Peel':kind==='Hijack'?'Extract':'Reveal')
    enemy(kind)
  }
  for(const [j,c] of (['Peel','Reveal','Extract'] as const).entries()){
    enemy('Prince',c,j)
    enemy('Prince',null,j)
  }
}else if(form==='final'){
  columns=6
  for(const h of heroes)for(const p of [0,1,2]){
    actor(h,build(p,5,h==='Mito'?0:2))
    actor(h,build(p,5,h==='Mito'?0:2),Math.PI)
  }
}else {
  columns=5
  for(const h of heroes)actor(h,[0,0,0],form==='behind'?Math.PI:0)
}

columns*=poses
const rows=Math.ceil(list.length/columns), box=Number(search.get('box')||105)
const width=columns*box,height=rows*box
const scene=new Scene()
const camera=new OrthographicCamera(-width/2,width/2,height/2,-height/2,1,7000)
camera.position.set(0,3000*Math.sin(angle),3000*Math.cos(angle))
camera.lookAt(0,0,0)
const renderer=new WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
renderer.setSize(size*columns,size*rows)
const canvas=renderer.domElement
host.append(canvas)
if(labels.length){
  canvas.dataset.builds=labels.join(' ')
  canvas.dataset.columns=String(columns)
}
for(const [i,r] of list.entries()){
  const x=(i%columns-(columns-1)/2)*box, y=(Math.floor(i/columns)-(rows-1)/2)*box
  r.root.position.set(x,-14,y/Math.sin(angle))
  scene.add(r.root)
}
function draw(t:number) {
  list.forEach((r,i)=>r.pose({
    time:t,attack:i%poses===2?1:0,anticipation:i%poses===1?1:0,move:0,evolve:0,hit:0,
    reduce:search.has('reduce'),spent:form==='wells'&&i%5===4&&i>=10&&i<15,pearls:form==='wells'?Math.min(3,i%5):3,
    ghost:search.has('ghost')?(['valid','invalid','recall'] as const)[i%3]:undefined
  }))
  renderer.render(scene,camera)
}
draw(time)
if(search.has('silhouette'))canvas.style.filter='brightness(0)'
if(!search.has('clear'))host.style.background='#9ce3cb'
const metrics=document.querySelector('output')!
metrics.textContent=`${list.length} actors · ${renderer.info.render.calls} draws · ${renderer.info.render.triangles.toLocaleString()} triangles · ${renderer.info.memory.geometries} shared mesh buffers`
if(search.has('play'))renderer.setAnimationLoop(t=>draw(t*.001))
window.addEventListener('pagehide',()=>{
  renderer.setAnimationLoop(null)
  for(const r of list)r.dispose()
  workshop.dispose()
  renderer.dispose()
},{once:true})
