import type {Build} from '../content'
import {both,pi,type Part} from './sculpt'
import {beat,cheek,chest,diamond,eye,flat,gold,honey,impulse,ink,ivory,jewel,mint,navy,petrol,smile,spin,teal,toe,white} from './features'

const gum=0xff789e, melon=0xffaeae, raspberry=0xe22a68, cherry=0xa82459, coral=0xff7890
const moss=0x287578, brass=0xca591d

function gills(head:Part,s:number){
  const g=head.joint('gills'+s,[13*s,1,-4],(o,p)=>{
    o.rotation.z+=s*(beat(p,4,s)*.065+impulse(p)*.18)
    o.rotation.y+=s*impulse(p)*.26
  },[-.59,0,0])
  for(const [i,d] of [-1,0,1].entries()){
    const lobe=g.frame([0,d*5.85,0],[0,s*.33,s*d*.56])
    const stretch=i===1?2:0
    lobe.tube(cherry,[[0,0,0,2.3],[s*9,0,-1,4],[s*(15+stretch),3,-1,4],[s*(17+stretch),8,0,.2]])
    lobe.tube(raspberry,[[s*1,.1,.56,1.9],[s*8,1,.6,4.2],[s*(14+stretch),4,.8,4.35],[s*(17+stretch),8.2,.15,.2]],.35)
    lobe.tube(coral,[[s*1,-.61,2.2,.3],[s*8,-.2,4.4,1.12],[s*(13+stretch),3,4.9,.89],[s*(16+stretch),6.3,3.3,.2]],0)
  }
}

function gauntlet(body:Part,s:number,[a,b]:Build){
  const arm=body.joint(s<0?'handL':'handR',[s*10,0,6],(o,f)=>{
    const reach=impulse(f)
    o.rotation.x+=.1*beat(f,3.3,s)-reach*.31
    o.rotation.y-=s*reach*.32
    o.position.z+=reach*5.3
    o.position.y+=reach*2.5
  })
  arm.rod(gum,[0,0,0],[s*8,1,11],5.5,4.5)
  arm.oval(petrol,[s*6,1.7,9],[7,7,5],[-.25,s*.4,0])
  arm.oval(ivory,[s*7,1.9,11],[7.5,7.7,4],[-.25,s*.4,0])
  const hand=arm.joint(s>0?'attackOrigin':'tool',[s*9.55,3,18.6],(o,f)=>{
    o.rotation.z+=s*(.16*impulse(f)+beat(f,2.3)*.05)
    o.scale.multiplyScalar(1+.075*impulse(f))
    if(b===5)o.position.x-=s*impulse(f)*8
  },[-.85,s*.25,0])
  hand.oval(ivory,[0,0,0],[7.4,7.4,4.8])
  hand.oval(petrol,[0,0,2.6],[5.53,5.53,2.6])
  hand.oval(teal,[0,0,4.46],[4.38,4.38,2.5])
  hand.dot(mint,[-1.2,1.65,6.15],1.2,0)
  for(const d of [-1,0,1]){
    const finger=hand.frame([s*(d*4.83+1),6.4-1.55*d*d,1.68],[.44,0,-s*.48*d])
    finger.oval(ivory,[0,0,0],[2.6,3.48,2.73],undefined,.6)
    finger.dot(white,[0,1.4,1],1.3,0)
  }
  hand.dot(ivory,[-s*6.25,1,2.7],3,.6)
  // A deep shield would hide Devourer hardware behind its face.
  // The same actuator and ampoule bolt onto the outer rail instead.
  const rail=b>=3?hand.frame([s*4.82,0,7.71]):hand
  if(a>=1){
    rail.rod(brass,[s*5,0,0],[s*9,1,4.15],2.6)
    rail.dot(gold,[s*10.1,1.86,4.65],3.7)
    rail.oval(ivory,[s*8,4.3,5.3],[1.65,2.56,2.43],[0,0,.48*s])
  }
  if(a>=2){
    rail.rod(petrol,[s*8,-6,-3],[s*8,-6,3],3.38)
    rail.oval(0xc1ed3b,[s*8,-6,1.62],[3.38,3.27,5.43])
    rail.dot(white,[s*7.23,-5.54,6.45],1.16,0)
    rail.ring(gold,[s*8,-6,2.58],3.46,1.09)
  }
  if(b>=1) {
    const brace=body.frame([s*13.3,7,-9],[0,-s*.32,-s*.49])
    brace.oval(moss,[0,0,0],[6.8,5,8.2])
    brace.oval(honey,[0,2.7,0],[6.95,4.2,7.4])
    brace.oval(navy,[0,4.6,-.54],[4.72,3.13,5.91])
    brace.rod(ivory,[0,6.1,3],[0,6.3,-4],1.4,1.56,.45)
  }
  if(b>=2)for(const d of [-1,0,1]){
    const knuckle=a>=3?hand.frame([s*6.73,-4.76,5.31],[0,0,s*.42]):hand
    knuckle.oval(navy,[d*5,-6,1.94],[3,3.7,3],undefined,.55)
    knuckle.oval(honey,[d*5,-6.68,3.36],[2.32,3,2.77],undefined,.32)
  }
  if(a>=3){
    hand.oval(navy,[0,0,5],[9,9,4])
    hand.ring(honey,[0,0,8],8,1.6)
    hand.ring(teal,[0,0,7],5.8,1.92)
    if(a>=4)for(const d of [-1,1]){
      hand.rod(brass,[d*7,0,7],[d*9,0,11],2.1)
      hand.rod(gold,[d*9,0,11],[d*6,0,13],2.45)
    }
    if(a===5){
      hand.oval(ink,[0,0,11],[11.35,11.35,2.89])
      hand.ring(honey,[0,0,12],10.97,1.5)
      const blades=hand.joint('turbine'+s,[0,0,14],(o,p)=>{
        o.rotation.z=s*(spin(p,1.45)+impulse(p)*2.4)
      })
      for(let i=0;i<6;i++)blades.frame([0,0,0],[0,0,i*pi/3])
        .plate(i%2?teal:mint,[[0,1],[3,2],[4.75,7],[2.5,8.3],[-.8,8.55],[2,6],[-1,2]],.75,.26,0)
      blades.dot(navy,[0,0,0],2.55)
    }
  }
  if(b>=3){
    const shield=hand.frame([0,-1.2,7],[0,0,s*.16])
    shield.plate(petrol,[[-9,6],[0,9],[9,6],[10,-3],[0,-12],[-10,-3]],3)
    shield.frame([0,0,1.92]).plate(gold,[[-8,5],[0,8],[8,5],[8,-2],[0,-10],[-8,-2]],1)
    diamond(shield,navy,4,6,3.63)
    if(b>=4){
      for(const d of both){
        shield.rod(moss,[d*9,7,1],[d*9,-7,1],2.34)
        shield.dot(ivory,[d*9,7,2],2.72)
      }
    }
    if(b===5){
      const panel=shield.joint('hinge'+s,[0,0,5.7],(o,p)=>{
        o.rotation.y+=s*(.21+impulse(p)*-.34)
      })
      panel.plate(navy,[[-12,10],[0,13],[12,10],[12,-7],[0,-14],[-12,-7]],3.2)
      panel.frame([0,0,2]).plate(teal,[[-10,8],[0,10],[10,8],[10,-6],[0,-11],[-10,-6]],1.4)
      panel.frame([0,0,3]).plate(moss,[[-7,5],[0,7],[7,5],[7,-3],[0,-9],[-7,-3]],1.45)
      diamond(panel,gold,4.5,6,4.6)
      for(const d of both)panel.oval(honey,[-s*11,6*d+s*1.47,1.4],[4,3.47,2.9])
    }
  }
}

function marshal(back:Part,c:number) {
  if(!c)return
  back.oval(petrol,[0,6,-2],[8,5,7])
  jewel(back.frame([0,10,-3],flat),[0,0,0],4.2)
  if(c>=2){
    back.rod(navy,[0,6,-8],[0,16,-16],1.84)
    back.dot(honey,[0,16,-16],3.25)
  }
  if(c>=3){
    const scanner=back.joint('scanner',[0,10,-2],(o,f)=>{
      o.rotation.y+=.38*beat(f,3.15)
    },[-1,0,0])
    scanner.oval(moss,[0,0,0],[17,7,3])
    scanner.oval(gold,[0,0,.85],[16,6,2.65])
    scanner.oval(navy,[0,0,2.07],[14.64,4.83,2.4])
    for(const s of [-1,0,1])scanner.dot(mint,[s*8,0,4.21],2.75)
  }
  for(const s of both){
    if(c>=4){
      back.tube(petrol,[[s*5,6,0,4],[s*13,7,-7,4.5],[s*19,9,-10,3.8]])
      back.dot(honey,[s*19,9,-10],4.25)
    }
    if(c===5){
      const drone=back.joint('drone'+s,[s*26,17,-12],(o,f)=>{
        o.position.x+=s*beat(f,2.1)*4.55
        o.position.z+=s*beat(f,2.1,pi*.5)*2+impulse(f)*6
        o.position.y+=beat(f,3,s)*2
      },[-.78,0,0])
      drone.oval(ivory,[0,0,0],[6.34,6.27,6])
      jewel(drone,[0,0,4.77],3.86,teal,navy)
      drone.ring(honey,[0,0,0],7.85,1.29,[0,.62,0])
    }
  }
}

export function gulp(base:Part,build:Build) {
  const body=chest(base,10,-3,1.07,1.3)
  const tail=body.joint('tail',[0,-3,-10],(o,f)=>{o.rotation.y+=beat(f,3.2)*.27})
  tail.tube(gum,[[0,0,2,6],[-2,0,-6,5.7],[-5,1,-14,3.78],[1,2,-18,2.89],[5,2,-15,.22]])
  tail.tube(melon,[[-3,4,-3,2.2],[-5,4,-11,1.87],[-2,5,-16,1],[1,4,-17,.12]],0)
  body.oval(gum,[0,1,-3],[14.7,11.5,16.5])
  body.oval(melon,[0,-2,6],[12.5,9.65,10.65])
  for(const s of both){
    toe(body,gum,[s*11,-6,-9],s)
    for(let i=0;i<3;i++)body.oval(raspberry,[s*(3+i*1.13),10.7,-11+i*3.3],[1.65,.95,2],[0,s*.46,.1],0)
    gauntlet(body,s,build)
  }
  const head=body.joint('head',[0,10,7],(o,f)=>{
    o.rotation.x+=impulse(f)*.13
    o.rotation.z+=beat(f,2.8)*.035
    o.scale.multiplyScalar(1+impulse(f)*.065)
  },[-.71,0,0])
  head.oval(gum,[0,0,0],[17.45,14.38,14.5])
  head.oval(melon,[0,-3.54,1],[16.6,11.2,14])
  head.oval(0xffccb4,[0,-5.88,1.62],[14.36,8.62,13.22])
  for(const s of both){
    gills(head,s)
    eye(head.frame([s*8,1.43,12.28],[0,s*.31,0]),0x742352,2.83,3.9,'glad',s)
    cheek(head,[s*11.3,-1.2,10.67],s,0xfb677f)
    head.tube(cherry,[[s*6.23,5.71,12.68,.22],[s*8,6.44,11.82,.63],[s*10,5.97,10.36,.19]],0)
    head.dot(raspberry,[s*10.41,-.88,11.99],.91,0)
    head.dot(raspberry,[s*12.16,-.41,10.92],.63,0)
    head.oval(raspberry,[s*4.6,10.23,-9.81],[2.07,1.48,2],[.59,0,s*.35],0)
  }
  const mouth=head.joint('bite',[0,-3.8,14.1],(o,p)=>{o.scale.y=1+.5*impulse(p)})
  smile(mouth,6.61,5.13,true)
  marshal(body.joint('back',[0,6,-10]),build[2])
}
