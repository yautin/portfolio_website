// Paint Crownpaw's 360-degree cloud layer. Each bank is sculpted out of
// overlapping soft volumes and lit in its own tangent plane, then collapsed
// to a single panorama for the sky and the sea. Run from the portfolio root.
// The default output is private. --check compares the installed artwork.
// Pass --out=/path/to/sky.webp to paint or verify a private proof instead.
import {createRequire} from 'node:module'
import {dirname,resolve} from 'node:path'
import {mkdir,readFile,writeFile} from 'node:fs/promises'

const studio=resolve(process.env.ARCADE_STUDIO||'../Arcade-Studio/Long-Dog-Grand-Prix')
const tools=createRequire(resolve(studio,'../Tools/package.json'))
const sharp=tools('sharp')

// The altitude scale is shared with crown/firmament.ts.
const width=4096,height=576,degree=width/360,rad=Math.PI/180
const texture=new Float32Array(width*height*3)
const {sin,cos,max,min,exp,floor,abs,sqrt}=Math
const clamp=x=>min(1,max(0,x))
const ease=t=>t*t*(3-2*t)
const smooth=x=>ease(clamp(x))
const mix=(a,b,t)=>a+(b-a)*t
let seed=1197
function random(){
 seed=(1664525*seed+1013904223)>>>0
 return seed/4294967296
}
const range=(a,b)=>mix(a,b,random())
const table=Float32Array.from({length:64*64*64},()=>range(-1,1))
function noise(x,y,z){
 const i=floor(x),j=floor(y),k=floor(z)
 const u=ease(x-i),v=ease(y-j),w=ease(z-k)
 const a=(i+64*j+4096*k)&262143,b=(a+4096)&262143
 return mix(mix(mix(table[a],table[(a+1)&262143],u),mix(table[(a+64)&262143],table[(a+65)&262143],u),v),
  mix(mix(table[b],table[(b+1)&262143],u),mix(table[(b+64)&262143],table[(b+65)&262143],u),v),w)
}
function lay(x,y,opacity,light){
 if(y<=0||y>=height)return
 const i=((height-y-1)*width+((x+width)%width))*3
 opacity*=smooth(y/25)*smooth((height-y)/40)
 texture[i]=mix(texture[i],.166+.834*light,opacity)
 texture[i+1]=mix(texture[i+1],.362+.638*light,opacity)
 texture[i+2]=mix(texture[i+2],1,opacity)
}

// High wind combs out a few dry brush strokes over the open sky.
function cirrus(az,alt,span,rise){
 const base=(az+180)*degree,x0=Math.floor(base),y0=alt*degree,w=span*degree*.5
 for(let x=-Math.ceil(w);x<w;x++){
  const u=x/w,head=y0+rise*degree*u-1.8*degree*u*u+2*noise(x*.018,alt,3)
  for(let y=-42;y<42;y++){
   const t=y/(1+.33*u)
   const cone=smooth(1-u*u-t*t/1440)
   const wisps=noise(x*.013,t*.136,az)+.43*noise(x*.019,t*.331,alt)
   lay(x0+x,Math.round(head+y),cone*smooth(.45+wisps*.68)*.087,.88)
  }
 }
}
for(const brush of [[-10,24,67,6],[57,20,45,4],[104,10,27,2],[134,36,55,-7],
 [192,18,68,2],[-85,23,53,-5],[-44,33,41,-7],[-144,9,51,3],[123,6,47,-2]])cirrus(...brush)

function cloud(az,alt,span,rise,alpha,lean){
 // Local X points right, Y up and Z toward the camera. The base height,
 // width, depth and the bend of the updraft all vary between formations.
 const w=span*degree,h=rise*degree
 const xmax=Math.ceil(w*1.38+12),ymax=Math.ceil(h*1.58+14),zmax=Math.ceil(h*1.09+7)
 const pitch=xmax*zmax
 const volume=new Float32Array(pitch*ymax).fill(-99)
 const x0=xmax*.5,y0=.26*h+5,z0=zmax*.5
 function puff(x,y,z,rx,ry,rz){
  const cx=x0+x*w,cy=y0+y*h,cz=z0+z*h
  const sx=rx*w,sy=ry*h,sz=rz*h,r=min(sx,sy,sz)
  const extra=1+min(1,.12*h/r)
  const ax=max(0,floor(cx-sx*extra)),bx=min(xmax,cx+sx*extra)
  const ay=max(0,floor(cy-sy*extra)),by=min(ymax,cy+sy*extra)
  const az=max(0,floor(cz-sz*extra)),bz=min(zmax,cz+sz*extra)
  const blend=.28*r
  for(let j=ay;j<by;j++){
   const u=1-((j-cy)/sy)**2
   for(let k=az;k<bz;k++){
    const a=u-((k-cz)/sz)**2
    let i=(j*zmax+k)*xmax+ax
    for(let q=ax;q<bx;q++){
     const d=(a-((q-cx)/sx)**2)*r*.5,old=volume[i]
     const t=clamp(.5+.5*(d-old)/blend)
     volume[i++]=mix(old,d,t)+blend*t*(1-t)
    }
   }
  }
 }
 puff(lean*.37,.154,0,.391,.17,.244)
 for(let j=0;j<12;j++){
  const x=(j/11-.5)*.84
  const a=range(.082,.157)*(1.27-abs(x))
  puff(x,a*(1.1+.39*sin(12*x+az)),range(-.158,.143),range(.058,.117),a,range(.094,.207))
 }
 // A hierarchy of ascending lobes gives each tower a clear silhouette.
 for(let i=0;i<7;i++){
  const x=(i-3)*.118+range(-.03,.03)
  const peak=max(0,1-abs(x-lean)*2.44)
  const y=.28+peak*range(.492,.802),r=range(.175,.238)*(.659+.621*peak)
  const rx=max(.091,min(.213,r*h/w*range(1.03,1.31))),z=range(-.126,.184)
  puff(x,.45*y,z,rx*.93,.43*y,r)
  puff(x,y-r,z,rx,r,r)
  for(let k=0;k<11;k++){
   const a=range(0,Math.PI*2),v=range(-.92,.97),u=sqrt(1-v*v)
   const size=range(.239,.515)
   puff(x+.93*rx*u*cos(a),y-r+.94*v*r,z+.993*r*u*sin(a),rx*size,r*size,r*size)
  }
 }
 // A broken shelf of closer billows in front of each tower.
 // This foreground detail must not move the next bank.
 const priorSeed=seed
 for(let i=0;i<8;i++){
  const x=range(-.364,.364),r=range(.047,.153)
  const y=.147+.218*random()*(1-abs(x-lean))
  puff(x,y,.265,r*h/w*1.59,r,r)
  puff(x-r*h/w,y-r*.41,.297,r*h/w*.87,r*.71,r*.84)
 }
 // Smaller windward heads curl over the broad faces. Stagger their
 // heights and recessed bases to preserve a broken band of skylight.
 if(rise>=7)for(let i=0;i<6;i++){
  const x=(i-2.5)*.105+range(-.06,.06),r=range(.075,.139)
  const y=.207+range(.103,.35)*max(0,1-abs(x-lean)*2.1)
  const z=range(.209,.32)
  puff(x,y,z,r*h/w*1.32,r,r)
  puff(x+.96*r*h/w,y-r*.18,z-.04,r*h/w*.85,r*.76,r*.82)
 }
 seed=priorSeed
 // March from the top of the bank. Bilinear transport of optical depth
 // produces soft self-shadowing beneath the overlapping cauliflower heads.
 const yaw=az*rad,elev=(alt+.4*rise)*rad
 const zLight=.655*sin(yaw)+.26*cos(yaw)
 const up=.89*cos(elev)+zLight*sin(elev)
 const sx=(-.655*cos(yaw)+.26*sin(yaw))/up,sz=(zLight*cos(elev)-.89*sin(elev))/up
 const ix=floor(sx),iz=floor(sz),fx=sx-ix,fz=sz-iz
 let prior=new Float32Array(pitch),current=new Float32Array(pitch)
 const shadowScale=16/h,opacityScale=47/h
 // A second, broader light enters from the upper sky. In backlight
 // the sun sees only the rim, but the overlapping faces still read.
 const skylight=new Float32Array(pitch)
 for(let y=ymax-1;y>=0;y--){
  const density=y*pitch
  const screenY=Math.round(alt*degree+y-y0)
  const light=new Float32Array(xmax),trans=new Float32Array(xmax).fill(1)
  for(let z=0;z<zmax;z++){
   const q=(z+iz)*xmax
   const valid=z+iz>=0&&z+iz<zmax-1
   for(let x=0;x<xmax;x++){
    const i=z*xmax+x,j=q+x+ix
    const sun=valid&&x+ix>=0&&x+ix<xmax-1?
     mix(mix(prior[j],prior[j+1],fx),mix(prior[j+xmax],prior[j+xmax+1],fx),fz):0
    current[i]=sun
    const sky=z<zmax-1?mix(skylight[i],skylight[i+xmax],.45):0
    skylight[i]=sky
    const field=volume[density+i]
    if(field<-.103*h)continue
    let s=field/h
    if(s<.077){
     const a=x/h,b=y/h,c=z/h
     s+=.037*noise(6*a,6*b,6*c)+.012*noise(17*a,17*b,17*c)+.004*noise(52*a,52*b,52*c)
    }
    const mass=smooth(.5+26*s)
    if(mass===0)continue
    current[i]+=mass*shadowScale
    skylight[i]+=mass*shadowScale
    const tau=sun+.5*mass*shadowScale
    const t=exp(-mass*opacityScale)
    const sunlight=.542*exp(-tau*.87)+.328*exp(-tau*.224)
    const scatter=.069+.079*smooth((y-y0)/h)+.25*exp(-sky*.56)
    light[x]=light[x]*t+clamp(.875*sunlight+scatter)*(1-t)
    trans[x]*=t
   }
  }
  for(let x=0;x<xmax;x++){
   const amount=1-trans[x]
   if(amount>.001)lay(Math.round((180+az)*degree+x-x0),screenY,alpha*amount,light[x]/amount)
  }
  const tmp=prior
  prior=current
  current=tmp
 }
}

// Low haze at the horizon. Leave open blue directly behind the palace,
// the Windmill Heights air ring and the courier crossing the Sky Falls.
for(let i=0;i<26;i++)cloud(-173+i*13.85+range(-4,4),range(.49,2.3),range(8,23),range(1.3,3.2),range(.29,.55),range(-.19,.19))
// A few lower tufts trail behind the main bodies over open water.
const banks=seed
for(const shape of [
 [-131,5.95,8,2.2,.41,.13],[-102,6.8,9,2.1,.53,-.1],[-99,6.8,4,1.2,.43,.11],
 [143,5,11,3,.54,-.09],[151,4.6,4,1.2,.5,.13],[174,5.7,12,3.7,.48,.1],
 [22,11.6,8,2,.57,.02],[47,10.4,10,2.9,.52,-.11],[56,10,4,1.4,.48,.08]
])cloud(...shape)
seed=banks
for(const shape of [
 [-155,5,22,7,.68,.04],[-135,5.5,12,4,.67,.17],[-104,2,17,3,.5,-.17],[-77,3,11,3.5,.47,.02],
 [-60,16,27,9,.72,.22],[-28,3,24,6,.61,-.11],[5,6,9,3,.63,-.13],[28,3,19,6,.64,.12],
 [72,13,25,8,.62,-.18],[96,5,21,4,.61,.17],[127,4,16,4,.56,.17],[159,7,25,6,.69,.11],
 [-146,26,24,10,.86,-.15],[-118,7.5,39,19,.94,.065],[-65,6.5,23,12,.915,-.071],
 [-41,12,27,15,.91,.17],[-18,17.5,16,6,.78,-.12],[37,11,38,19,.946,.13],
 [85,4,19,6,.73,.16],[109,10,35,18,.91,-.075],[150,24,16,5,.72,.18],[166,6,33,17,.92,-.04]
])cloud(...shape)
const pixels=Uint8Array.from(texture,x=>Math.round(255*(x<.0031308?12.92*x:1.055*x**(1/2.4)-.055)))
const image=sharp(pixels,{raw:{width,height,channels:3}})
const bytes=await image.webp({quality:92,smartSubsample:true,effort:6}).toBuffer()
const check=process.argv.includes('--check')
const target=process.argv.find(a=>a.startsWith('--out='))?.slice(6)
const file=target?resolve(target):check?resolve('public/arcade/long-dog-grand-prix/crown/sky.webp'):resolve(studio,'tides/clouds/sky.webp')
if(check){
 if(!bytes.equals(await readFile(file)))throw Error('Crownpaw cloud painting differs from the installed sky.webp')
 console.log('Verified',file,bytes.length,'bytes')
}else{
 await mkdir(dirname(file),{recursive:true})
 await writeFile(file,bytes)
 console.log('Painted',file,bytes.length,'bytes')
}
