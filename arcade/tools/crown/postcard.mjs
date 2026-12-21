// Menu artwork from the live course. No model or audio fetch needed to browse.
// Use the private Sky Falls camera master and installed track geometry.
import {createRequire} from 'node:module'
import {writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {tsImport} from 'tsx/esm/api'
const sharp=createRequire(resolve('../Arcade-Studio/Tools/package.json'))('sharp')
const {Kingdom}=await tsImport('../../packages/long-dog-grand-prix/crown/course.ts',import.meta.url)
const {outline}=await tsImport('../../packages/long-dog-grand-prix/crown/compass.ts',import.meta.url)
const dest='public/arcade/long-dog-grand-prix/crown/'
const source=process.argv[2]??'../Arcade-Studio/Long-Dog-Grand-Prix/enamel/approved/post-30.22.jpg'
const {path:road,forks}=outline(new Kingdom())
const cuts=forks.join('')
const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-217 -280 636 532" fill="none" stroke-linejoin="round" stroke-linecap="round">
 <defs><path id="ground" d="${road}"/><path id="bypass" d="${cuts}"/></defs>
 <g stroke="#142450" stroke-width="45"><use href="#ground"/><use href="#bypass"/></g>
 <use href="#ground" stroke="#fff9e7" stroke-width="26"/><use href="#bypass" stroke="#ffda38" stroke-width="20"/>
 <circle cx="0" cy="0" r="32" fill="#e32142" stroke="#142450" stroke-width="10"/>
 <circle cx="0" cy="0" r="10" fill="white"/>
</svg>\n`
await writeFile(dest+'route.svg',svg)
await sharp(source).resize(1416).webp({quality:89,effort:6}).toFile(dest+'postcard.webp')
