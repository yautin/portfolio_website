// Seven demonstration frames from the game's local studio. A single image is
// requested when the optional guide first opens, never at the title or in play.
import {chromium} from 'playwright'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'

const sharp=createRequire(resolve('../Arcade-Studio/Tools/package.json'))('sharp')
const url='http://127.0.0.1:'+(process.env.ARCADE_PORT||4196)+'/arcade/apps/playground/?royal'
const width=640,height=320
const photos=[]
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:width*2,height:height*2}})
 // A neighbouring Vite edit must not reload a scene midway through a take.
 await page.routeWebSocket('**/*',()=>{})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e);console.error(e)})
 page.on('response',r=>{if(r.status()>=400)console.error(r.status(),r.url())})
 await page.route('**/*',route=>route.request().url().startsWith(new URL(url).origin+'/')?route.continue():route.abort())
 // One posed closeup with live exhaust effects. The other six are race footage.
 for(const [vehicle,rider,second,duel] of [
  [0,0,0],[4,3,18.05],[3,2,30.53],[1,1,5.03],[2,6,160.62,true],[5,4,7.15],[6,5,68.91]
 ]){
  await page.goto(url+'&level='+vehicle+'&dog='+rider+(duel?'&duel':''))
  await page.waitForFunction(()=>!!window.draw)
  const data=await page.evaluate(sec=>{
   if(sec)window.draw(sec)
   else window.poster({station:19,pack:1,dist:5.25,eye:1.72,pan:-.2,focus:1,fy:.454,roll:-.12,slide:.86,lean:-.58,steer:.86})
   return document.querySelector('#stage canvas').toDataURL().split(',')[1]
  },second)
  const input=await sharp(Buffer.from(data,'base64')).resize(width,height).png().toBuffer()
  photos.push({input,left:0,top:height*photos.length})
 }
 if(errors.length)throw errors[0]
}finally{await browser.close()}
const plate=sharp({create:{width,height:height*photos.length,channels:3,background:'#172552'}})
await plate.composite(photos).webp({quality:84,effort:6}).toFile('public/arcade/long-dog-grand-prix/crown/guide.webp')
