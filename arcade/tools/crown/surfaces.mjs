// The Crownpaw print shop. Build the game's sixteen reusable surface tiles,
// from their own mathematical and vector masters. No imported art or fonts.
// Run beside Arcade-Studio with the same offline Sharp install as clouds.mjs.
import {createRequire} from 'node:module'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'

const studio=resolve(process.env.ARCADE_STUDIO||'../Arcade-Studio/Long-Dog-Grand-Prix')
const sharp=createRequire(resolve(studio,'../Tools/package.json'))('sharp')
const dir=resolve(studio,'enamel/press')
const size=496,pad=8,cell=size+2*pad,sheet=cell*4
const rgb=Buffer.alloc(sheet*sheet*3)
const {floor,abs,sin,cos,min,max,hypot,PI}=Math
const mix=(a,b,t)=>a+(b-a)*t
const mod=(x,n)=>x-floor(x/n)*n
const frac=x=>x-floor(x)
const clamp=x=>min(1,max(0,x))
const ease=q=>q*q*(3-2*q)
const smooth=(a,b,x)=>ease(clamp((x-a)/(b-a)))
const rng=seed=>()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
const rand=rng(297002)
const values=Float32Array.from({length:65536},()=>rand()*2-1)
const at=(i,j)=>values[(j*391+i*127)&65535]
// Every octave closes at one full tile. The eight pixels of edge bleed are
// wrapped *after* illustrating, so mip levels carry the same joint and colour.
function noise(u,v,n,m=n){
 const x=u*n,y=v*m,i=floor(x),j=floor(y)
 const t=ease(x-i),s=ease(y-j)
 const a=mod(i,n),b=mod(j,m),c=mod(i+1,n),d=mod(j+1,m)
 return mix(mix(at(a,b),at(c,b),t),mix(at(a,d),at(c,d),t),s)
}
const pixel=(colour,light,tone=0)=>[colour[0]+light+tone,colour[1]+light,colour[2]+light-tone]
const rgbAt=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)]
function tile(id,ink){
 const ox=(id-1)%4*cell,oy=floor((id-1)/4)*cell
 for(let y=0;y<cell;y++)for(let x=0;x<cell;x++){
  const i=mod(x-pad,size),j=mod(y-pad,size)
  const c=ink((i+.5)/size,(j+.5)/size,i,j)
  const k=((oy+y)*sheet+ox+x)*3
  for(let channel=0;channel<3;channel++)rgb[k+channel]=min(255,max(0,Math.round(c[channel])))
 }
}

function aggregate(u,v,x,y){
 // A warm washed fine aggregate with flecks of pale quartz. Group the larger
 // chips in the islands between the two worn wheel bands on the road mesh.
 const q=noise(u,v,8,13)*4.5+noise(u,v,28,32)*3.21+noise(u,v,89)*3.28
 const chip=noise(u,v,174)
 const pearl=smooth(.66,.86,chip)*31-smooth(-.62,-.91,chip)*25
 const grit=at(x+17,y+12)
 const light=q+pearl+6.2*grit+(abs(grit)>.975?grit*19:0)
 return pixel([199,168,137],light,noise(u,v,9)*3.5)
}
const sand=[232,203,159],plaster=[244,227,211],chalk=[234,225,218]
function blocks(tint,n,m){
 const paver=tint===sand,flooring=tint===chalk
 const w=size/n,h=size/m
 const grout=paver?[147,111,97]:flooring?[161,148,162]:[174,144,140]
 return (u,v,i,j)=>{
  const b=floor(v*m),a=mod(floor(u*n+.5*(b%2)),n)
  const x=(frac(u*n+.5*(b%2))-.5)*w,y=(frac(v*m)-.5)*h
  const seed=at(a+9,b+79)
  // Hand-cut sandstone, small eased corners and a double bevel. Add wear
  // sparsely at the arris, without a regular grid of outlined dark seams.
  const nick=noise(u,v,57)*.32+noise(u,v,93)*.23
  const r=(paver?6.04:3.6)+seed*1.12
  const s=abs(x)-w*.5+r,t=abs(y)-h*.5+r
  const rim=r-hypot(max(0,s),max(0,t))-min(0,max(s,t))+nick
  const core=smooth(.08,1.6,rim)
  const flake=noise(u,v,116)
  const light=s>t?-Math.sign(x)*.61:-Math.sign(y)
  const roll=(1-smooth(1.07,3.75,rim))*(light*24-7)-13*(1-smooth(1.32,1.73,rim))
  const cut=(1-smooth(1.6,2.06,rim))*smooth(1.03,1.59,rim)*23
  const dust=at(i,j)*3+noise(u,v,37)*3.9+3.7*flake+(flake<-.82?-12:0)
  let hue=seed*(paver?10:7)+at(b+37,a)*2+2*noise(u,v,7)+dust
  if(paver){
   // Stamp a little four-point airmail star into a few corner stones.
   const d=abs(x+w*.29)+abs(y+h*.21)
   if(at(b+32,a+51)>.691)hue+=12*(1-smooth(4.7,5.6,d))-21*(1-smooth(3.1,4.1,d))
  }else if(flooring)hue+=3.8*noise(u+.018*noise(u,v,6),v,4,21)
  return rgbAt(pixel(grout,dust),pixel(tint,hue+roll+cut,at(a+7,b)*4.7),core)
 }
}
function shipwright(u,v,i,j){
 // Quarter-sawn larch. The grain bends around pin knots. Paired copper
 // fasteners are sunk into the wood and the long edges are slightly rolled.
 const n=10,row=floor(v*n),t=frac(v*n),a=at(row,9),x=u*size,y=t*size/n
 const cx=u-.5-.24*at(row,14),cy=t-.5-.21*a
 const r=hypot(cx*(6.8+2*a),cy*1.82)*(1+.08*noise(u,v,20))
 const drift=.0031*sin(2*PI*u+a*18)+.00143*noise(u,v,7,13)+.0091*cy*(1-smooth(.05,1.32,r))
 const g=v+drift
 const wave=noise(u,g,4,120)*6+noise(u,g,11,233)*3.9+2.9*noise(u,g,35,85)
 let l=11*a+wave+2*at(i,j)+2*noise(u,v,20,81)-6*smooth(.72,1,noise(u,g,6,172))
 if(row===2||row===6||row===9)l-=(9+9*cos(r*32))*(1-smooth(.09,.54,r))
 const d=min(t,1-t)*size/n
 l+=smooth(.2,1.7,d)*(1-smooth(1.7,3.32,d))*(t<.5?17:-18)
 const colour=rgbAt([136,88,72],pixel([224,178,126],l,2*a),smooth(.25,1.32,d))
 const px=abs(x-size*.5)-size*.415,py=abs(y-size/(2*n))-size*.024
 const rad=hypot(px,py)
 if(rad>3.9)return colour
 const nail=rgbAt([104,74,74],pixel([186,143,94],-py*22-px*15),1-smooth(1.93,2.4,rad))
 return rgbAt(nail,colour,smooth(2.68,3.74,rad))
}
function slate(u,v,i,j){
 // Fish-scale roof tiles. A two-lip scallop catches the sun under the eaves.
 const row=floor(v*12),x=u*8
 for(let k=row-1;k<=row;k++){
  const a=x+k*.5,p=frac(a)*2-1,b=v*12-k
  const h=1.04+.53*Math.sqrt(max(0,1-p*p))
  if(b>h)continue
  const d=min((h-b)*39,(1-abs(p))*28)
  const per=at(mod(floor(a)-6*floor(k/12),8),mod(k,12))
  const face=206+10*per-14*(1-b)-10*(p*.5+.5)+at(i,j)*2.1
  const light=face+smooth(1.15,2.7,d)*(1-smooth(2.7,4.2,d))*29
  return rgbAt([115,117,146],[light+5,light+10,light+17],smooth(.1,1.59,d))
 }
 return [116,116,129]
}
function soil(u,v,i,j){
 const q=.49+noise(u,v,6)*.192+noise(u,v,19)*.1+noise(u,v,63)*.058+at(i,j)*.018
 const a=rgbAt([101,173,62],[212,243,83],q)
 const x=floor(33*u),y=floor(33*v)
 const px=(frac(u*33)-.5)*2+.21*at(y,x),py=(frac(v*33)-.5)*2+.2*at(x,y)
 const h=.31*at(x+6,y)-.17
 const z=py+h*px
 const cut=1-smooth(.4,.68,abs(px)+3.7*abs(z-.165*abs(px)))
 return pixel(a,cut*at(x+9,y+11)*36)
}
function strata(u,v,i,j){
 const r=v+.044*noise(u,v,4)+.016*noise(u,v,11)
 const wash=.53+.187*noise(u,r,6,13)+.109*noise(u,r,12,24)+.061*noise(u,r,27,83)
 const cut=frac(r*7)
 const bands=3.8*smooth(.8,1,cut)-6*(1-smooth(.02,.16,cut))
 return pixel(rgbAt([153,110,99],[246,217,173],wash),bands+at(i,j)*2.8)
}
tile(1,aggregate)
tile(2,blocks(sand,6,8))
tile(3,shipwright)
tile(4,slate)
tile(5,soil)
tile(6,blocks(plaster,5,8))
tile(7,blocks(chalk,4,4))
tile(16,strata)


// Vectors below share the same die as the royal pennants and the gallery's
// projected rosettes. Work at three samples across each pixel before filtering.
const path=(d,fill,ink='none',w=0)=>`<path d="${d}" fill="${fill}" stroke="${ink}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`
const disc=(r,c,x=0,y=0,h=r)=>`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${h}" fill="${c}"/>`
const place=(x,y,s,a,element)=>`<g transform="translate(${x} ${y}) scale(${s}) rotate(${a})">${element}</g>`
const draw=(n,fn)=>Array.from({length:n},(_,k)=>fn(k)).join('')
const radial=(n,shape)=>draw(n,k=>place(0,0,1,k*360/n,shape(k)))
const die=(fill,edge)=>path('M-122 -58L-59 -13L0 -90L59 -13L122 -58L93 31H-93Z',fill,edge,5)
 +path('M-88 49H88','none',fill,18)+disc(13,'#fff3b6',0,-85)+disc(12,'#fff3b6',-122,-58)+disc(12,'#fff3b6',122,-58)
 +path('M-16 -5L0 -31L16 -5L0 18Z',edge)
const paw=fill=>path('M0 -31 Q20 -31 37 -11 L81 42C115 90 86 121 42 111Q0 96 -42 111C-86 121 -115 90 -81 42L-37 -11 Q-20 -31 0 -31Z',fill)
 +[-1,1].map(i=>place(46*i,-91,1,i*9,disc(32,fill,0,0,43))+place(114*i,-36,1,i*31,disc(29,fill,0,0,38))).join('')
async function press(id,background,vector,texture){
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${size*3}" height="${size*3}" viewBox="0 0 500 500"><rect width="500" height="500" fill="${background}"/>${vector}</svg>`
 const ink=await sharp(Buffer.from(svg)).resize(size,size).removeAlpha().raw().toBuffer()
 tile(id,(u,v,i,j)=>{
  const k=(j*size+i)*3,c=[ink[k],ink[k+1],ink[k+2]]
  return texture?texture(c,u,v,i,j):c
 })
}
// Reeded window panes. Architectural glass adds its own panorama on top.
await press(8,'#25436a',draw(4,k=>place(13+242*(k%2),13+242*floor(k/2),1,0,
 path('M0 0H230V230H0Z','#89cdde')+path('M0 0H230V90L0 161Z','#5999ba')
 +path('M0 0H230V25L0 94Z','#305479')+path('M0 0L19 19V210L0 230Z','#def5f0')
 +path('M22 159L230 91V112L22 181ZM22 194L230 124V132L22 201Z','#c6e8dc')
 +path('M0 230L20 212H211L230 230Z','#68adb0'))))
const pane=(c,u,v)=>pixel(c,noise(u,v,31)*5+noise(u,v,12)*5)
const tracery=path('M0 -182Q-56 -87 0 -13Q56 -87 0 -182Z','#39cfe2','#235292',6)
 +path('M0 -162L15 -110L0 -57L-15 -110Z','#abf6ea')
const crownGlass=radial(16,k=>path('M0 -278L-49 -226L0 -163L49 -226Z',k%2?'#7564db':'#329ad9','#1f3174',7)
 +path('M0 -249L16 -219L0 -195L-16 -219Z',k%2?'#ffd769':'#ff986d'))
 +disc(204,'#1c387a')+disc(196,'#ffc449')+disc(184,'#fff29c')+disc(175,'#195c9f')
 +disc(165,'#068ac0')+radial(12,()=>tracery)+disc(122,'#62dae3')+place(0,8,.8,0,paw('#fffbc9'))
 +radial(8,()=>disc(8,'#fff',0,-186))
await press(9,'#222e66',place(250,250,1,0,crownGlass),pane)
const ring=(colours,radii)=>colours.map((c,i)=>disc(radii[i],c)).join('')
await press(10,'#d93140',place(250,250,1,0,ring(['#6f2940','#ffb429','#ffe77e','#fff6c3','#137a99','#034780'],[241,232,217,207,200,184])
 +radial(8,()=>disc(6,'#ffedba',0,-219))+place(0,44,.872,0,paw('#ffed9c'))+place(0,-103,.65,0,die('#ffc842','#f4683e'))))
const brocade=(c,u,v,i,j)=>pixel(c,2.3*at(i,j)+1.8*sin(2*PI*(i-j)/8))
const diamond=path('M0 -118L118 0L0 118L-118 0Z','#108ca5','#37a6b4',4)
await press(11,'#08749d',draw(4,k=>place(125+250*(k%2),125+250*floor(k/2),1,0,diamond+place(0,6,.46,k>1?-9:9,paw('#f8ffdf')))),brocade)
const compass=path('M0 185L8 204L0 236L-8 204Z','#fff8b7')
await press(12,'#192e71',place(250,250,1,0,ring(['#399cea','#166acd','#57bcff','#449ce7','#68c9ff'],[242,227,197,182,148])
 +radial(16,()=>compass)+place(0,25,1.13,0,die('#ffcf3a','#ff632b'))))
// Woven runner. The central pile remains quiet enough for boost pads, item
// crystals and a dark bike. The palmettes and metallic braid live at the sides.
const ribbon=path('M-17 0H17V500H-17Z','#862051')+path('M-14 0V500M14 0V500','none','#ef9843',5)
 +draw(10,i=>place(0,25+50*i,1,0,path('M0 -21L9 0L0 21L-9 0Z','#faba55')+disc(4,'#ffe89a')))
const frond=path('M0 22Q-8 4 0 -23Q8 4 0 22M4 22Q9 -4 27 -4Q21 13 4 22M-4 22Q-10 -4 -27 -4 Q-20 13 -4 22','#db4762')
const lattice=draw(9,j=>draw(9,i=>place(i*62.5,j*62.5,1,0,path('M0 -30L30 0L0 30L-30 0Z','#b81e4a'))))
const drape=draw(2,k=>place(0,125+250*k,1,0,
 place(250,0,.533,0,die('#e84558','#b62744'))+place(250,82,.62,0,frond)
 +place(91,0,.9,90,frond)+place(409,0,.9,-90,frond)
 +place(250,-82,.62,180,frond)))
await press(13,'#a81443',lattice+drape+place(39,0,1,0,ribbon)+place(461,0,1,0,ribbon),brocade)
// Repeat the same edge cuttings on all four sides, including the paired
// edges where a round orchard tree pinches down to a point.
const leaves=['#e8f3d8','#e2efca','#eff6dc','#cfe2c1','#ddeac8','#c9e2cb','#c0dabb']
const leaf=draw(14,r=>draw(16,c=>{
 const l=r-2,k=c-2,next=rng(97549+mod(l,10)*1053+mod(k,12)*7663)
 const x=(k+mod(l,2)*.5+.48*(next()-.5))*500/12,y=(l+next()*.52-.28)*50
 const tone=leaves[floor(next()*leaves.length)]
 return place(x,y,.62+next()*.54,next()*142-71,
  path('M0 3Q-33 12 -33 -23Q0 -23 0 3','#c2d7c1')+path('M0 0Q-28 3 -33 -29Q-1 -28 0 0',tone)
  +path('M2 -2Q-1 -31 36 -43Q36 -11 2 -2',tone)+path('M4 -4Q18 -29 36 -43Q34 -11 4 -4',k%2?'#f2f9e6':'#e0f0d5'))
}))
await press(14,'#e0efd1',leaf)
await press(15,'#d32438',path('M105 36H268L420 250L268 464H105L258 250Z','#fffbe4'))

const src=sharp(rgb,{raw:{width:sheet,height:sheet,channels:3}})
const bytes=await src.webp({quality:89,smartSubsample:true,effort:6}).toBuffer()
const file=resolve('public/arcade/long-dog-grand-prix/crown/tiles.webp')
if(process.argv.includes('--check')){
 if(!bytes.equals(await readFile(file)))throw Error('The surface artwork differs from the installed tiles.webp')
 console.log('Verified',file,bytes.length,'bytes')
}else{
 await mkdir(dir,{recursive:true})
 await src.png().toFile(resolve(dir,'uncompressed.png'))
 await src.resize(860,860).png().toFile(resolve(dir,'study.png'))
 await writeFile(resolve(dir,'tiles.webp'),bytes)
 if(process.argv.includes('--install'))await writeFile(file,bytes)
 console.log('Crownpaw print run',bytes.length,'bytes',dir)
}
