import {chromium} from 'playwright'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import {execFileSync} from 'node:child_process'
const base=process.env.ARCADE_BASE||'http://127.0.0.1:4196'
if(new URL(base).hostname!=='127.0.0.1')throw Error('Capture locally')
const dir=resolve(process.env.ARCADE_STUDIO||'../Arcade-Studio/Long-Dog-Grand-Prix/pocket','art')
await mkdir(dir,{recursive:true})
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage({viewport:{width:1200,height:1680}})
 await p.routeWebSocket('**/*',()=>{})
 await p.goto(base+'/arcade/apps/playground/?royal')
 await p.waitForFunction(()=>window.poster)
 await p.evaluate(()=>window.poster({
  station:12.3,dist:6.37,fov:44,eye:1.32,fy:.343,roll:.14,lean:.778,slide:-.545,steer:-.7,
  left:-2.036,right:2.065,gap:3.8
 }))
 const file=resolve(dir,'Mochi.png')
 await p.screenshot({path:file})
 execFileSync('cwebp',['-quiet','-q','91','-resize','960','0',file,'-o','public/arcade/long-dog-grand-prix/cover.webp'])
}finally{await b.close()}
