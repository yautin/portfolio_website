import {Clay,Diorama,pi,cream,white,gold,red,navy,rise,shade,tint,type V} from './clay'
import {banner,crown} from './royal'
import {corgi} from './pageant'
import {mix} from '../../packages/platform/math'

const tile=0x695295,pillar=0x9e8cda,stone=0xb7b1d4,gilt=0xffaf29
function arch(b:Clay){
 // Divided bays and gilded transverse ribs
 for(const s of [-1,1]){
  b.at(12.969*s,0,0,0,()=>{
   b.box(0,1.46,0,2.986,3.792,2.99,navy)
   b.drum(0,7.51,0,1.298,9.451,rise(pillar),12,.872,0,7,1,3)
   for(const h of [1.87,3.221,10.743,11.557])b.drum(0,h,0,1.616,.472,gold,12)
   b.drum(0,12.067,0,1.532,.613,0x9371bc,12,1.35)
   for(const v of [-1,1]){
    b.drum(-s*1.19,7,v*.708,.284,6.99,gilt,7)
    b.bulb(-s*1.19,10.522,v*.708,.418,.468,.419,cream,8,5)
   }
  })
 }
 for(const dz of [-.598,.598])b.grid(28,2,(u,v)=>[Math.sin((u-.5)*pi)*(12.264+.938*v),11.416+Math.cos((u-.5)*pi)*(6.25+v),dz],v=>v>.46?pillar:gold)
 b.grid(28,1,(u,v)=>[Math.sin((u-.5)*pi)*12.269,11.416+Math.cos((u-.5)*pi)*6.25,1.206*(v-.5)],stone)
 b.drum(0,16.2,0,.069,3.491,gold,8)
 b.crest(0,14.251,0,1.9,12)
}
function panes(b:Clay){
 const col=0x003164
 b.box(0,7.12,0,7.19,7.969,.449,col)
 b.disc(0,10.95,.25,3.59,col,0,24)
 b.ring(0,10.764,.421,3.661,.284,stone,20)
 b.wind=201
 b.disc(0,10.764,.483,3.45,white,9,32)
 b.wind=241
 b.disc(0,10.764,.543,3.45,white,9,32)
 b.wind=201
 b.glow(0,10.76,1.07,0x7ee0ff,7.821,.397)
 b.glow(0,5.98,.97,0xffc453,5.373,.245)
 for(let i=-1;i<=1;i++){
  b.face(2.18*i,5.98,.276,1.95,4.776,i?white:0xffda47,i?11:0)
  if(i===0)for(let row=0;row<6;row++)for(const side of [-1,1]){
   const y=4.121+row*.759
   b.disc(side*.472,y,.283,.374,0xffab21,0,4)
   b.disc(side*.472,y,.286,.079,cream,0,7)
  }
  b.wind=241
  b.face(2.18*i,5.98,.322,1.95,4.776,i?white:0xffbd41,i?11:0)
  b.wind=201
  b.face(2.18*i,5.98,.343,.163,4.745,gold)
  for(let j=0;j<3;j++)b.face(2.18*i,3.7+j*1.587,.345,2.02,.103,0xc18727)
 }
 b.wind=0
 for(const s of [-1,1]){
  b.drum(s*3.722,6.6,.159,.308,9.442,stone,8)
  b.drum(s*3.722,10.826,.159,.415,.425,gold,9)
 }
 b.box(0,3.152,.386,8.916,.473,1.54,pillar)
}
function torch(b:Clay){
 b.drum(0,1.94,0,.133,4.21,gilt,7)
 b.drum(0,4.004,0,.236,.676,cream,8,2.19)
 b.wind=201
 b.bulb(0,4.863,0,.527,.807,.527,0xff9241,8,7,[0,0,-.19])
 b.bulb(.109,4.79,.212,.338,.659,.338,0xfff6b5,8,6,[0,0,-.23])
 b.glow(0,4.863,0,0xff841b,3.16,.64)
 b.glow(.11,4.867,.37,0xffe889,1.41,.88)
 b.wind=0
}
function hound(b:Clay){
 b.box(0,.6,0,3.4,2.7,3.4,navy)
 b.box(0,1.783,0,3.71,.461,3.71,gilt)
 b.bulb(0,3.899,0,1.744,2.45,1.6,rise(0xe79620),10,7)
 b.at(0,6.995,.56,0,()=>corgi(b,0xfbad33,0xffdc74,1),[2.249,2.274,2.233])
 for(const x of [-.818,.818])b.bulb(x,3.223,1.113,.635,1.422,.704,gilt,9,6)
 b.drum(0,5.263,0,1.83,.41,red,12)
 b.crest(0,4.928,1.562,.649,10)
 crown(b,0,8.423,.59,1.004)
}
export function gallery(w:Diorama){
 const c=w.course,start=636,end=908
 const rib=w.part('arch',arch),light=w.part('torch',torch),window=w.part('vitrail',panes)
 const regal=w.part('statue',hound)
 const cloth=w.part('standard',b=>banner(b,0,11,0,3.542,7.94,red))
 const total=16
 // The gallery bends with the road, not an axis-aligned tunnel. Its
 // clerestory stays high enough for the chase boom on a banked turn.
 for(let j=0;j<total;j++){
  const span=(end-start)/total,a=start+span*j,z=a+span/2
  const p=c.at(z)
  const open=(j>=1&&j<=4)||(j>=11&&j<=14)
  const wall=w.part('nave'+j,b=>{
   const pt=(d:number,h:number,f:number):V=>{
    const k=c.at(a+span*f)
    return [k.x+Math.cos(k.yaw)*d,k.y+h,k.z+Math.sin(k.yaw)*d]
   }
   b.grid(22,10,(u,v)=>pt(14.84*Math.sin((u-.5)*pi),11.1+8.474*Math.cos((u-.5)*pi),v),0x332a68,7,[6,3,0],true)
   for(const side of [-1,1]){
    if(side>0&&open)continue
    b.grid(10,10,(u,v)=>pt(side*14.79,mix(-3,12,u),v),u=>tint(0x2d2960,tile,u),6,[1.85,2,0],side<0)
    for(const y of [1.436,2.021,11.32])b.grid(1,10,(u,v)=>pt(side*14.61,y+u*.237,v),shade(gilt,.963),0,[1,1,0],side<0)
    b.grid(1,10,(u,v)=>pt(side*(14.841+.1*u),11.85,v),0x342352)
   }
  })
  w.place(wall,0,0,0,0,1,0)
  if(!open)w.at(rib,a,0,0,0,1,1)
  for(const s of [-1,1]){
   if(s>0&&open)continue
   const yaw=pi*-.5*s
   const d=s*13.664,y=-Math.tan(p.bank)*d
   w.at(window,z,d,y,yaw,[1-p.curve*d*.83,1,1],1)
   if(j%3===0)w.at(regal,z,s*12.38,.07,yaw*.78,.834,2)
   else{
    w.at(cloth,a,11.203*s,.124,yaw*.938,.927,1)
    w.at(light,a+4.741,s*(p.width+1.372),.168,yaw,1,2)
   }
  }
 }
}
