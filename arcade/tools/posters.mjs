// Capture link artwork directly from the live marks, the licensed fonts,
// the three covers and the opening frame of the in-game film. Run with Vite on 4196.
import {chromium} from 'playwright'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import {entry,slug} from '../packages/platform/catalogue.ts'

const folder=resolve('public/arcade/links')
const base=process.env.ARCADE_BASE||'http://127.0.0.1:4196'
if(new URL(base).hostname!=='127.0.0.1')throw Error('Capture locally')
await mkdir(folder,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-webgl']})
const page=await browser.newPage({viewport:{width:1200,height:630},reducedMotion:'reduce'})
await page.route(/^https?:\/\/(?!127\.0\.0\.1:)/,r=>r.abort())
await page.routeWebSocket('**/*',()=>{})
const print=`
  .arcade *{animation:none!important;transition:none!important}
  .ar-title-tools,.cp-marquee .cp-go,.cp-extras,.cp-film video,.ll-strand,.ll-front>:not(h1),
  .af-top,.af-credits,.af-ticket,.af-print p{display:none!important}
  .cp-start,.ll-chapters{height:630px!important;min-height:630px!important;display:block!important}
  .cp-marquee,.ll-front{padding:0!important;margin:0!important;position:absolute;top:48%;left:65px;transform:translateY(-50%)}
  .cp-marquee{translate:none!important;width:527px!important;top:51%;height:auto!important;min-height:auto!important}
  .cp-marquee h1{width:100%!important;margin:0!important}
  .ll-front h1{font-size:109px!important;margin:0!important}
  .ll-front{top:50%;left:66px}
  .ll-plate::after{background:linear-gradient(90deg,#071416dc 3%,#042126be 32%,transparent 58%),
    linear-gradient(0deg,#031819aa 0%,transparent 24%)}
  .af-lobby{padding:0!important}
  .af-bill{width:100%!important;gap:4px!important;min-height:630px!important}
  .af-art{mask-image:none;border-radius:0}
  .af-art img{object-position:50% 30%}
  .af-race .af-art img{object-position:50% 10%}
  .af-art::before{border:0}
  .af-poster{border-radius:0;filter:none}
  .af-race .af-print h2{font-size:93px!important}
  .af-tale .af-print h2{font-size:68px!important}
  .af-race .af-art::after{background:linear-gradient(0deg,#100b20ee 3%,#211129cf 21%,transparent 48%)}
  .af-tale .af-art::after{background:linear-gradient(0deg,#071a1aff 3%,#0b2120d3 23%,transparent 47%)}
  .af-print{padding-bottom:42px!important}
`
const cellPrint=`
  .af-bill{grid-template-columns:1fr}
  .af-bill article:not(.af-cell){display:none}
  .af-cell{justify-content:center}
  .af-cell .af-art img{left:auto;width:65%;object-position:50% 9%}
  .af-cell .af-art::after{background:linear-gradient(90deg,#052137 35%,transparent 57%)}
  .af-cell .af-print{width:600px;transform:rotate(-4deg);padding:0 0 0 47px!important}
`
try{
  for(const [label,ready] of [['arcade','.af-bill'],['long-dog-grand-prix','.cp-film img'],['cell-sentinels','.af-cell-mark']]){
    const race=label==='long-dog-grand-prix'
    if((label==='cell-sentinels'&&process.argv.includes('--race-only'))||(race&&process.argv.includes('--cell-only')))continue
    await page.goto(base+entry(race?label:'arcade').path)
    await page.locator(ready).waitFor({timeout:9000})
    await page.addStyleTag({content:print+(label==='cell-sentinels'?cellPrint:'')})
    await page.evaluate(async()=>{
      await Promise.all([...document.querySelectorAll('main img')].map(e=>e.decode()))
      await document.fonts.ready
    })
    await page.waitForTimeout(400)
    await page.screenshot({path:resolve(folder,slug(label)+'.jpg'),quality:90,timeout:8000})
  }
}finally{await browser.close()}
