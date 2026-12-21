// Photograph the course itself for the small, curved glass surfaces. The
// images are taken once, never during a race. The clear sky stays transparent
// so live clouds and highlights can move through the reflections.
import {chromium} from 'playwright'
import {createRequire} from 'node:module'
import {resolve,dirname} from 'node:path'
import {mkdir,writeFile} from 'node:fs/promises'
const studio=resolve(process.env.ARCADE_STUDIO||'../Arcade-Studio/Long-Dog-Grand-Prix')
const tools=createRequire(resolve(studio,'../Tools/package.json'))
const sharp=tools('sharp')
const origin='http://127.0.0.1:'+(process.env.ARCADE_PORT||4196)
const output=resolve(process.argv.find(a=>a.startsWith('--out='))?.slice(6)||
 resolve(studio,'tides/reflections.webp'))
const width=512,height=192
const images=[]
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:640,height:360}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
 await page.routeWebSocket('**/*',()=>{})
 await page.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort())
 if(process.env.PACK)await page.route('**/kingdom.pack*',r=>r.fulfill({path:resolve(process.env.PACK)}))
 const black=await sharp({create:{width:1,height:1,channels:4,background:'#0000'}}).webp().toBuffer()
 await page.route('**/reflections.webp*',r=>r.fulfill({body:black,contentType:'image/webp'}))
 await page.goto(origin+'/arcade/apps/playground/?mirrors')
 await page.waitForFunction(()=>!!window.panorama)
 for(let i=0;i<8;i++){
  const encoded=await page.evaluate(i=>window.panorama(i),i)
  const input=await sharp(Buffer.from(encoded,'base64')).resize(width,height).png().toBuffer()
  images.push({input,left:i%2*width,top:Math.floor(i/2)*height})
 }
 if(errors.length)throw Error(errors.join('\n'))
}finally{await browser.close()}
const plate=sharp({create:{width:width*2,height:height*4,channels:4,background:'#0000'}})
const bytes=await plate.composite(images).webp({quality:76,alphaQuality:66,effort:6}).toBuffer()
await mkdir(dirname(output),{recursive:true})
await writeFile(output,bytes)
console.log(output,bytes.byteLength,'bytes')
