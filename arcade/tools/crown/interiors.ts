import {Clay,cream,white,navy,turn,pi,shade,tint,rise} from './clay'

const rose=0xff6480,brass=0xffce62,oak=0x783c37
const fruit=[0xff8756,rose,0x61d3ba,0xff649c,0xffb623,0xf9ad53]

// The street sees the actual shelf, jambs, pendants and shutters through these
// sheets. Leave the full UV square for the front surface of the glass.
function pane(b:Clay,w:number,h:number,z:number,upper:boolean){
 b.wind=upper?238:237
 b.face(0,0,z,w,h,white)
 b.wind=0
}

// A single stepped strip per window makes a solid reveal with a bright inner
// bevel. Narrow slats and mullions do not need the six faces of a box.
function reveal(b:Clay,w:number,h:number,z:number,depth:number,trim:number,colour:number){
 b.grid(4,3,(u,v)=>{
  const x=u===0||u>=.75?-1:1,y=u===.5||u===.75?1:-1
  const lip=v>.5?trim:0
  return [x*(w*.5+lip),y*(h*.5+lip),z+(v===0||v===1?-depth:v>.5?.038:0)]
 },(_,v)=>v===0?shade(colour,.37):v<.5?shade(colour,.78):colour,0,[1,1,0],true)
}

export function casement(b:Clay,x:number,y:number,z:number,side=false){
 const w=side?2.83:1.333,h=side?3.18:1.936
 b.at(x,y,z,0,()=>{
  const depth=side?.166:.214
  const blind=side?0x4285ac:0x456f9a
  const gap=side?.31:.14
  b.wind=207
  b.face(0,0,.006,w+.06,h+.06,(_,v)=>tint(blind,0x13284e,.2+.79*v))
  // Gather each curtain behind the stiles, leaving the centre clear.
  for(const s of [-1,1]){
   b.grid(1,2,(u,v)=>[s*w*(.509-(.054+gap*v*v)*u),h*(v-.5),.046+.018*u],
    u=>u>.44?0xffce82:0xca795e)
  }
  b.wind=0
  reveal(b,w,h,depth,depth,side?.08:.116,side?brass:cream)
  pane(b,w+.014,h+.014,depth-.035,true)
  b.face(0,0,depth+.002,side?.103:.056,h,navy)
  b.face(0,h*.088,depth+.007,w,side?.116:.079,navy)
 })
}

// A broad studio gleam in the diffuse paint keeps the small objects readable
// inside their shaded bays. The window itself has a separate reflective layer.
const spun=(colour:number)=>(u:number,v:number)=>shade(colour,.761+.376*Math.cos(turn*(u-.073))+.108*v)
function pastry(b:Clay,kind:number){
 const icing=kind===0?0xff4688:fruit[kind]
 // Three dainties share one cake stand. The middle gâteau has a cherry
 // and a piped scallop that reads from the other side of the street.
 for(const s of [-1,0,1]){
  const x=s*.818,y=s?.35:.642,width=s?.276:.463,h=s?.47:.746
  const glaze=s===0?icing:s<0?cream:fruit[(kind+2)%6]
  b.drum(x,y*.5,0,.143,y,spun(brass),6,.56,0,0,1,1,true)
  b.drum(x,y-.042,0,width+.054,.097,spun(cream),9)
  b.drum(x,y+h*.5,0,width,h,spun(kind%2?0x82321f:0xb84f21),10,1,0,0,1,1,true)
  b.drum(x,y+h*.457,0,width+.012,.115,spun(cream),10,1,0,0,1,1,true)
  b.grid(12,2,(u,v)=>{
   const a=turn*u,r=v===1?0:width+.023
   return [x+r*Math.sin(a),y+h+(v===0?-.109-.054*Math.cos(a*6):.047),r*Math.cos(a)]
  },spun(glaze))
  b.bulb(x,y+h+.144,0,s?.103:.164,s?.126:.183,s?.11:.16,spun(0xff1645),6,4)
 }
}

function sherbet(b:Clay,i:number){
 b.drum(0,.113,0,.51,.215,spun(brass),11,.55)
 b.drum(0,.643,0,.203,.921,spun(0xf48336),10,2.66)
 b.drum(0,1.074,0,.573,.167,spun(brass),10)
 for(const s of [-1,1]){
  b.bulb(.278*s,1.331,0,.401,.371,.414,spun(s<0?cream:fruit[(i+2)%6]),10,7)
 }
 b.bulb(0,1.712,-.093,.435,.397,.408,spun(fruit[i]),10,7)
 b.bulb(.118,2.138,-.097,.145,.137,.145,spun(0xff2444),7,5)
 b.box(-.452,1.692,-.167,.223,.871,.136,brass,[0,0,.51])
 for(let j=-1;j<=1;j++){
  b.face(-.541-j*.093,1.861+j*.164,-.089,.216,.061,oak,0,[0,0,.51])
 }
}

function buoy(b:Clay){
 for(const s of [-1,1]){
  b.box(.396*s,.154,0,.121,.308,.197,brass)
  b.box(.396*s,.028,0,.32,.055,.376,oak)
 }
 for(let k=0;k<8;k++)b.grid(3,4,(u,v)=>{
  const a=turn*((k+u)/8-.0625),c=pi*v,r=.761+.228*Math.cos(c)
  return [Math.sin(a)*r,1.098+Math.cos(a)*r,.229*Math.sin(c)]
 },(_,v)=>shade(k%2?0xff2b16:cream,.472+.582*Math.sin(pi*v)))
}

function yacht(b:Clay,i:number){
 const colour=[0x1ac4c9,0xff7546,0xff3448,0x35b2ff,0xffc936][i]
 b.box(0,.12,0,1.23,.24,.39,brass)
 b.grid(16,2,(u,v)=>{
  const a=turn*u
  return [Math.sin(a)*(.68+v*.4),.218+v*.4,Math.cos(a)*(.204+v*.117)]
 },(_,v)=>v===1?cream:colour)
 b.box(0,.684,0,2.139,.124,.288,cream)
 b.box(-.144,1.41,0,.069,1.653,.087,brass)
 b.grid(1,1,(u,v)=>[-.127+.58*u,2.21-.184*v*(1-u),.043],0xff4042)
 for(const s of [-1,1]){
  b.grid(3,4,(u,v)=>[-.141+s*(.088+.78*u*(1-v*.95)),.817+v*(s<0?1.228:1.05),
   .218*Math.sin(pi*u)*(1-v)],(_,v)=>v===.75?colour:cream)
  b.disc(s*.493,.522,.318,.068,navy,0,7)
 }
}

function furnish(b:Clay,index:number,s:number,wharf:boolean){
 const x=s*.82
 b.wind=207
 // Amber cake shops and teal shipwrights. The light pool on the back
 // wall stays behind the pendants when the viewing angle changes.
 b.grid(4,4,(u,v)=>[(u-.5)*2.89,(v-.5)*3.526,-1.391],(u,v)=>{
  const falloff=Math.hypot((u-.5)*1.48-s*.235,v-.64)
  return tint(wharf?0x0b2144:0x361f39,wharf?0x4b729a:0xa85d43,1-falloff*1.424)
 })
 // The frame buries the outsides of the cabinet. Keep only the
 // inward-facing returns, brass counter, lip and kick board.
 for(const j of [-1,1]){
  b.face(j*1.346,0,-.687,1.451,3.317,wharf?0x244863:oak,0,[0,-j*pi*.5,0])
 }
 b.face(0,-1.384,.021,2.743,.547,wharf?0x083e62:oak)
 b.face(0,-1.067,-.677,2.697,1.405,brass,0,[-pi*.5,0,0])
 b.face(0,-1.093,.026,2.697,.052,brass)
 b.face(0,-1.251,.028,2.702,.042,brass)
 b.at(0,-1.067,-.685,[0,wharf?s*.174:s*.137,0],()=>{
  if(wharf){
   if(s<0)buoy(b)
   else yacht(b,index)
  }else if((s>0)===(index%2===0))pastry(b,index)
  else sherbet(b,index)
 })
 b.box(x,1.436,-.648,.048,.525,.05,brass)
 b.grid(8,2,(u,v)=>{
  const a=turn*u,r=v===0?0:v===.5?.291:.09
  return [x+Math.sin(a)*r,v===1?1.307:1.015,-.648+Math.cos(a)*r]
 },spun(wharf?0xf3624a:brass))
 b.wind=203
 b.bulb(x,1.009,-.648,.172,.158,.174,0xffeca2,6,4)
 b.glow(x,1.009,-.648,0xffbd5e,.9,.232)
 b.wind=0
}

// The two patisserie displays have their own reusable casting. Place both
// at the building's origin so the packer can batch them in the same cell.
export function patisserie(b:Clay,index:number){
 for(const s of [-1,1])b.at(s*2.786,2.251,.263,0,()=>furnish(b,index,s,false))
}

// The main wall stops behind the showcases. Keeping the returns, floor and
// lintel opaque prevents light leaks from adjoining shops on bends.
export function storefront(b:Clay,h:number,wall:number,frame:number,index:number,wharf:boolean){
 b.box(0,(h-6)*.5,-4.596,8.87,h+6,6.808,rise(wall,.21))
 b.box(0,(h+4.362)*.5,-.609,8.87,h-4.362,1.218,rise(wall,.089))
 b.box(0,-2.748,-.609,8.87,6.504,1.218,frame)
 b.box(0,.318,-.471,8.78,.643,1.496,frame)
 b.box(0,4.239,-.471,8.78,.749,1.496,frame)
 b.box(0,2.139,-.471,2.855,3.819,1.496,frame)
 for(const s of [-1,1]){
  b.box(4.302*s,2.16,-.468,.263,4.609,1.487,frame)
  b.at(s*2.786,2.251,.263,0,()=>{
   if(wharf)furnish(b,index,s,true)
   reveal(b,2.664,3.18,.054,.133,.096,wharf?cream:brass)
   pane(b,2.682,3.193,.016,false)
   b.box(0,.939,.058,2.7,.085,.074,frame)
   b.box(0,1.251,.058,.071,.619,.073,frame)
   b.box(0,-1.633,.082,2.887,.148,.362,cream)
  })
 }
}
