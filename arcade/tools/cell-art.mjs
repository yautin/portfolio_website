// Build-time artwork only. The two supplied design sheets remain outside public/.
// Run from the repository root with sharp in the sibling Arcade-Studio/Tools.
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {mkdir} from 'node:fs/promises'

const sharp=createRequire(resolve('../Arcade-Studio/Tools/package.json'))('sharp')
const out='public/arcade/cell-sentinels'
await mkdir(out,{recursive:true})

// Separate the ten inked contours from each sheet's paper and contact shadows.
// Keep all enclosed colours, even a light reflection that matches the paper.
async function portraits(sheet, order){
  const {data,info:{width,height}}=await sharp('arcade/docs/Cell-Sentinels/'+sheet+'.png')
    .removeAlpha().raw().toBuffer({resolveWithObject:true})
  const mask=new Uint8Array(width*height)
  for(let i=0;i<mask.length;i++){
    const r=data[3*i],g=data[3*i+1],b=data[3*i+2]
    const paper=sheet==='Sentinels'
      ? r>=100 && g-r>=8 && g-r<=56 && Math.abs(g-b)<20 && b-r>4
      : r>=119 && g>=112 && b>=161 && b-r>10 && b-r<84 && g-r>=-32 && g-r<=25
    const light=Math.min(r,g,b)
    if(!paper && !(light>150 && Math.max(r,g,b)-light<50))mask[i]=1
  }
  const parts=[]
  for(let i=0;i<mask.length;i++){
    if(!mask[i])continue
    const points=[i]
    mask[i]=0
    let left=width,right=0,top=height,bottom=0
    for(let j=0;j<points.length;j++){
      const p=points[j],x=p%width,y=Math.floor(p/width)
      left=Math.min(x,left)
      right=Math.max(x,right)
      top=Math.min(y,top)
      bottom=Math.max(y,bottom)
      for(const k of [p-1,p+1,p+width,p-width])if(mask[k]){
        mask[k]=0
        points.push(k)
      }
    }
    if(points.length>20000)parts.push({left,right,top,bottom,points})
  }
  if(parts.length!==10)throw Error('Check contours of '+sheet)
  parts.sort((a,b)=>Number(a.top>420)-Number(b.top>420)||a.left-b.left)
  const art={}
  for(const [index,{points,left,right,top,bottom}] of parts.entries()){
    const w=right-left+5,h=bottom-top+5
    const opaque=new Uint8Array(w*h)
    for(const p of points)opaque[(Math.floor(p/width)-top+2)*w+p%width-left+2]=1
    const outside=[0]
    opaque[0]=2
    for(let i=0;i<outside.length;i++){
      const p=outside[i]
      for(const k of [p-1,p+1,p+w,p-w])if(opaque[k]===0){
        opaque[k]=2
        outside.push(k)
      }
    }
    const rgba=Buffer.alloc(w*h*4)
    for(let p=0;p<w*h;p++){
      if(opaque[p]===2)continue
      const k=((Math.floor(p/w)+top-2)*width+p%w+left-2)*3
      const r=data[k],g=data[k+1],b=data[k+2]
      rgba[4*p]=r
      rgba[4*p+1]=g
      rgba[4*p+2]=b
      const edge=opaque[p-1]===2||opaque[p+1]===2||opaque[p+w]===2||opaque[p-w]===2
      rgba[4*p+3]=edge?Math.min(255,Math.max(0,315-(r+g+b)*.46)):255
    }
    art[order[index]]=await sharp(rgba,{raw:{width:w,height:h,channels:4}}).png().toBuffer()
  }
  return art
}

const allies=await portraits('Sentinels',['Gulp','Zip','Pip','Raze','Mito','Vesper','Atlas','Boomi','Helio','Rocco'])
const foes=await portraits('Invaders',['Blip','Dashbug','Splitzy','Sporeball','Sludge','Wriggles','Capsulo','Mimic','Hijack','Prince'])

async function atlas(name,collection){
  const size=192
  const tiles=[]
  for(const [i,source] of collection.entries()){
    const input=await sharp(source).resize(size-8,size-8,{fit:'contain',background:'#0000'}).png().toBuffer()
    tiles.push({input,left:i%5*size+4,top:Math.floor(i/5)*size+4})
  }
  await sharp({create:{width:size*5,height:size*2,channels:4,background:'#0000'}})
    .composite(tiles).webp({quality:93,alphaQuality:96,effort:6}).toFile(out+'/'+name+'.webp')
}

// Match the runtime catalogue order without including any sheets on the foyer.
await atlas('heroes',['Gulp','Zip','Pip','Raze','Vesper','Atlas','Boomi','Helio','Rocco','Mito'].map(name=>allies[name]))
await atlas('invaders',Object.values(foes))

// Cover illustration. The folded vessel and warm reflected light frame Gulp's
// outstretched mitts. The lower third is quiet under the live ticket and mark.
const paths=[
  ['M-145 152C93 -130 232 -73 357 -16C191 -49 35 196 -145 454Z','#ffc294','#d55677'],
  ['M1098 385C881 223 885 9 586 -89C878 -137 1034 -4 1098 82Z','#ffb58c','#cc4671'],
  ['M-88 355C72 154 163 128 302 29C153 214 37 350 -88 725Z','#ffb192','#e85b72'],
  ['M1010 146C894 209 881 305 946 477C902 247 1072 76 1098 60Z','#ffe0a8','#c5426a'],
]
const rim=paths.map(([path,light,dark])=>
  `<path d="${path}" fill="${dark}" stroke="${dark}" stroke-width="30"/>
   <path d="${path}" fill="url(#fold)" stroke="${light}" stroke-width="12"/>
   <path d="${path}" fill="none" stroke="#fff0ce" stroke-width="4" opacity=".7"/>`).join('')
const beams=Array.from({length:35},(_,i)=>{
  const angle=i*10.29,span=(i%3===0?45:18)
  return `<path transform="rotate(${angle} 490 425)" d="M487 418L${489-span} -330L${491+span} -404Z"/>`
}).join('')
function bubble(x,y,r,o=1){
  return `<g opacity="${o}" transform="translate(${x} ${y}) scale(${r/50})">
   <circle r="49" fill="url(#bubble)" stroke="#c5ffea" stroke-width="1.3"/>
   <path d="M-39 -12Q-32 -35 -14 -37" stroke="#fffbe8" stroke-width="7" fill="none"/>
   <ellipse cx="31" cy="28" rx="7" ry="3" transform="rotate(-12 31 28)" fill="#fff7d3" opacity=".74"/>
   <circle cx="2" cy="-40" r="3.6" fill="#fff"/>
  </g>`
}
function glint(x,y,r){
  return `<g transform="translate(${x} ${y}) scale(${r/20})">
    <circle r="42" fill="url(#shine)"/>
    <path fill="#fffde1" d="M0 -24Q2 -1 17 0Q2 2 0 24Q-1 3 -17 0Q-2 -1 0 -24Z"/>
  </g>`
}
function figure(name,x,y,size,angle){
  const src=(allies[name]??foes[name]).toString('base64')
  return `<g transform="translate(${x} ${y}) rotate(${angle})">
   <image x="${-size/2}" y="${-size/2}" width="${size}" height="${size}" xlink:href="data:image/png;base64,${src}"/>
  </g>`
}
const field=`<svg width="960" height="1400" viewBox="0 0 960 1400" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" stroke-linecap="round">
<defs>
 <radialGradient id="tissue" cx=".52" cy=".32" r=".55">
   <stop stop-color="#ffffcb"/><stop offset=".3" stop-color="#c4ffe3"/><stop offset=".49" stop-color="#54eed5"/>
   <stop offset=".65" stop-color="#13bcb1"/><stop offset=".86" stop-color="#127491"/><stop offset="1" stop-color="#103e60"/>
 </radialGradient>
 <linearGradient id="fold" x1=".32" y1=".86" x2=".66" y2=".15">
   <stop stop-color="#bd375f"/><stop offset=".43" stop-color="#f67379"/><stop offset=".64" stop-color="#ff9f82"/><stop offset="1" stop-color="#ffcd8e"/>
 </linearGradient>
 <linearGradient id="current" x1=".26" y1=".47" x2=".63" y2=".97">
   <stop stop-color="#ffdc9d"/><stop offset=".19" stop-color="#ff9985"/><stop offset=".54" stop-color="#e46a80"/>
   <stop offset=".8" stop-color="#83346d"/><stop offset="1" stop-color="#391f54"/>
 </linearGradient>
 <linearGradient id="shade" x2="0" y2="1">
   <stop stop-color="#123754" stop-opacity="0"/><stop offset="1" stop-color="#041f33"/>
 </linearGradient>
 <radialGradient id="bubble" cx=".42" cy=".38" r=".62">
   <stop stop-color="#0290bf" stop-opacity=".25"/><stop offset=".53" stop-color="#21bdd2" stop-opacity=".44"/>
   <stop offset=".78" stop-color="#79ffe2" stop-opacity=".69"/><stop offset=".92" stop-color="#fff7ba" stop-opacity=".68"/>
   <stop offset="1" stop-color="#25dbd6" stop-opacity=".77"/>
 </radialGradient>
 <radialGradient id="shine">
   <stop stop-color="#fff9a6"/><stop offset="1" stop-color="#ffeab3" stop-opacity="0"/>
 </radialGradient>
 <radialGradient id="shadow">
   <stop stop-color="#073969" stop-opacity=".78"/><stop offset="1" stop-color="#072a5d" stop-opacity="0"/>
 </radialGradient>
</defs>
<rect width="960" height="1400" fill="url(#tissue)"/>
<g fill="#e9ffc9" opacity=".2">${beams}</g>
<g fill="none">
 <path d="M-21 734C159 115 286 90 560 93C781 96 962 339 934 458" stroke="#0e7296" stroke-width="72" opacity=".27"/>
 <path d="M-35 781C156 147 277 105 531 102C786 86 949 382 925 481" stroke="#84ffee" stroke-width="8" opacity=".82"/>
 <path d="M-142 782C84 87 336 -51 524 -21C798 24 971 151 1000 489" stroke="#137688" stroke-width="116" opacity=".65"/>
 <path d="M-66 396C110 162 200 90 478 26C676 -12 904 128 1012 383" stroke="#49ecd8" stroke-width="18" opacity=".75"/>
 <path d="M275 734C-156 325 364 -89 710 183" stroke="#fffedb" stroke-width="5" opacity=".58"/>
</g>
${rim}
${[[497,64,19],[465,104,10],[556,76,6],[98,113,52],[854,314,35],[862,368,8],[97,398,21],[654,467,52],[867,491,23],[284,725,25],[152,480,12],[915,58,71],[752,506,42],[783,456,21]].map(([x,y,r])=>bubble(x,y,r,.74)).join('')}
<path d="M-36 540C143 831 708 965 1011 378L1011 1400H-36Z" fill="url(#current)" stroke="#ffd79a" stroke-width="15"/>
<path d="M-60 523C217 941 693 901 993 455" fill="none" stroke="#ffdda9" opacity=".69" stroke-width="8"/>
<path d="M-16 738C148 922 519 1049 1053 546V1400H-16Z" fill="#32234b" opacity=".56"/>
<path d="M-16 790C397 1054 878 758 1037 640L1037 1400H-16Z" fill="#09556a"/>
<path d="M-61 771C399 1104 849 789 1067 577" fill="none" stroke="#31c4b6" stroke-width="6"/>
<path d="M-34 789C294 1156 984 847 1094 615" fill="none" stroke="#99ffe3" stroke-width="2"/>
<g fill="#fffbb5" opacity=".8">
 ${Array.from({length:93},(_,i)=>`<circle cx="${(67*i+31)%956}" cy="${(241*i+3*i*i)%910}" r="${1+.66*(i%6)}"/>`).join('')}
</g>
<ellipse cx="443" cy="703" rx="384" ry="137" fill="url(#shadow)"/>
${figure('Zip',256,207,298,-3)}
${figure('Pip',713,204,305,13)}
${figure('Gulp',436,506,625,-10)}
${figure('Blip',789,633,183,17)}
${[[142,638,56],[872,795,72],[912,649,19],[104,547,15],[632,811,22],[669,830,13],[836,482,11],[40,689,24],[280,887,13],[378,942,21],[639,202,11],[73,987,88],[710,903,32]].map(([x,y,r])=>bubble(x,y,r)).join('')}
${[[390,162,24],[556,103,18],[111,298,27],[794,394,26],[695,602,23],[87,731,18],[298,821,31],[743,750,17],[429,348,14],[126,472,11],[452,80,6],[888,724,9],[225,636,10],[867,207,11]].map(([x,y,r])=>glint(x,y,r)).join('')}
<rect y="810" width="960" height="590" fill="url(#shade)"/>
</svg>`
await sharp(Buffer.from(field)).webp({quality:91,effort:6}).toFile(out+'/cover.webp')
