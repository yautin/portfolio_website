// Start Vite on 4367. Example: node arcade/tools/cell-models.mjs gulp 'model=Gulp&yaw=16'
// --audit compares models at game scale across all 1,014 legal purchases.
// Use the sorted list to find occluded attachments for a visual review.
import {chromium} from 'playwright'
import {mkdir,writeFile} from 'node:fs/promises'

const dir=process.env.CELL_STUDY||'/private/tmp/cell-models'
const url=(process.env.CELL_SERVER||'http://127.0.0.1:4367')+'/arcade/apps/playground/cell-models/'
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true})

function measure(){
  const canvas=document.querySelector('canvas'), gl=canvas.getContext('webgl2')
  const columns=Number(canvas.dataset.columns), labels=canvas.dataset.builds.split(' ')
  const size=canvas.width/columns, stride=canvas.width*4
  const rgba=new Uint8Array(canvas.height*stride)
  gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,rgba)
  function compare(a,b){
    // Read identically offset pixels from each model square. The buffers
    // are bottom-up. Use premultiplied colours to count silhouettes too.
    const base=i=>(canvas.height-(1+Math.floor(i/columns))*size)*stride+(i%columns)*size*4
    let changed=0,visible=0,silhouette=0
    for(let y=0;y<size;y++){
      let x=base(a)+y*stride,z=base(b)+y*stride
      for(let k=0;k<size;k++,x+=4,z+=4){
        if(Math.max(rgba[x+3],rgba[z+3])<120)continue
        visible++
        if((rgba[x+3]<120)!==(rgba[z+3]<120))silhouette++
        for(let c=0;c<4;c++)if(Math.abs(rgba[x+c]-rgba[z+c])>58){
          changed++
          break
        }
      }
    }
    return {changed,visible,silhouette}
  }
  const changes=[]
  for(const [i,build] of labels.entries()){
    const index=i*2
    for(let path=0;path<3;path++){
      const tuple=build.split('').map(Number)
      if(!tuple[path])continue
      tuple[path]--
      const from=tuple.join(''), last=labels.indexOf(from)*2
      if(last<0)throw Error('Missing comparison for '+from)
      const front=compare(last,index),rear=compare(last+1,index+1)
      const delta=front.changed+rear.changed
      changes.push({from,build,front:front.changed,rear:rear.changed,delta,
        silhouette:front.silhouette+rear.silhouette,
        percent:Math.round(10000*delta/(front.visible+rear.visible))/100})
    }
  }
  return changes
}

try{
 const page=await browser.newPage({viewport:{width:2304,height:2048}})
 // Ignore hot updates while another arcade desk is active.
 await page.routeWebSocket(/.*/,()=>{})
 const errors=[]
 page.on('pageerror',e=>errors.push(String(e)))
 page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('404'))errors.push(m.text())})
 const args=process.argv.slice(2).filter(a=>a!=='--audit')
 if(!args.length)args.push('base','form=base','rear','form=behind','evolved','form=final','enemies','form=enemies',
   'silhouettes','form=around&size=84&silhouette=1','wells','form=wells&size=136','poses','form=base&poses=3&size=129')
 for(let i=0;i<args.length;i+=2){
  const name=args[i], query=args[i+1]||''
  await page.goto(url+'?'+query)
  if(errors.length)break
  const canvas=page.locator('canvas')
  await canvas.screenshot({path:dir+'/'+name+'.png',omitBackground:query.includes('clear')})
  console.log(name,await page.locator('output').textContent())
 }
 if(process.argv.includes('--audit')){
  const changes=[]
  const heroes=(await page.locator('nav a').allTextContents()).slice(4)
  for(const hero of heroes){
    await page.goto(url+'?size=96&box=122&reduce=1&model='+hero+'&form=collection')
    if(errors.length)break
    await page.locator('canvas').screenshot({path:dir+'/'+hero+'-all.png'})
    const differences=await page.evaluate(measure)
    for(const delta of differences)changes.push({hero,...delta})
  }
  changes.sort((a,b)=>a.delta-b.delta)
  console.table(changes.slice(0,24))
  console.log(changes.length,'comparisons')
  await writeFile(dir+'/equipment.json',JSON.stringify(changes,null,2))
  if(changes.length!==1014)errors.push('Expected all 1,014 legal purchases')
  for(const row of changes){
    const name=row.hero+' '+row.from+' to '+row.build
    if(!row.front||!row.rear)errors.push('Check occlusion on '+name)
    const upgraded=[...row.build].find((digit,index)=>digit!==row.from[index])
    if((upgraded==='3'||upgraded==='5')&&!row.silhouette)errors.push('Check silhouette on '+name)
  }
 }
 if(errors.length)throw Error(errors.join('\n'))
}finally{await browser.close()}
