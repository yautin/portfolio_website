import {Clay,Diorama,cream,navy,white,red,pi,gold,rise,wood} from './clay'
import {cannons} from '../../packages/long-dog-grand-prix/crown/course'
import {corgi,lathe} from './pageant'
import {seal} from './royal'

const brass=0xc26622,lemon=0xffdc58,enamel=0x163369,scarlet=0xf32747

// The steward leans out from the timekeeper's box. The flag is one sheet
// with a painted check, so the fabric can wave all the way to the seam.
function steward(b:Clay){
 lathe(b,24,[[-1.934,1.614,navy],[.792,1.558,0x2569a2],[.87,1.608,brass],
  [1.016,1.658,gold],[1.078,1.587,lemon],[1.113,1.575,enamel],[1.475,1.571,enamel],[1.531,1.775,brass],
  [1.616,1.826,lemon],[1.668,1.828,cream],[1.772,1.818,cream],[1.8,1.808,scarlet],
  [1.937,1.772,scarlet],[1.988,1.567,0x1962a7],[2.971,1.543,0x124482],
  [3.047,1.569,navy],[3.113,1.638,brass],[3.199,1.682,lemon],[3.243,1.653,enamel],
  [3.354,1.757,navy],[3.429,1.826,brass],[3.514,1.856,lemon],[3.625,1.813,cream],
  [3.664,1.716,cream],[3.617,1.412,cream],[3.558,1.357,navy],[3.136,1.238,navy],[3.125,0,navy]])
 seal(b,0,2.542,1.581,.514)
 for(const s of [-1,1])for(let i=1;i<=3;i++){
  b.at(0,2.548,0,s*(.219+i*.296),()=>{
   b.disc(0,0,1.574,i===2?.174:.121,gold,0,4)
   b.disc(0,0,1.588,i===2?.081:.051,cream,0,4)
  })
 }
 b.bulb(0,3.84,.229,1.043,1.332,.947,rise(red),14,8)
 b.drum(0,4.356,.205,.99,.323,cream,12,.871)
 for(const s of [-1,1])b.bulb(s*.205,4.172,1.22,.216,.147,.101,enamel,9,5,[0,0,s*.147])
 b.bulb(0,4.172,1.31,.116,.118,.074,gold,8,5)
 b.bulb(0,3.822,1.179,.071,.074,.051,gold,8,4)
 b.at(.058,5.204,.462,[.018,-.162,.062],()=>corgi(b,0xf6a338,0xfff6d8,1),[1.317,1.297,1.316])
 b.at(0,6.131,.475,[-.131,0,.081],()=>{
  lathe(b,20,[[-.155,.719,brass],[-.124,.821,lemon],[-.048,.837,gold],[-.019,.856,enamel],
   [.289,.971,navy],[.347,.979,lemon],[.389,.917,scarlet],[.516,.66,0xc81239],[.539,0,red]])
  b.bulb(0,-.112,.751,.864,.097,.633,navy,18,6)
  seal(b,0,.233,.99,.258)
 })
 b.bulb(.683,3.773,1.087,.334,.464,.49,white,12,7,[-.475,0,0])
 b.strut([-.699,3.897,.503],[-1.552,4.429,1.34],.303,rise(0xe82329),10)
 b.strut([-1.216,4.219,1.019],[-1.349,4.302,1.149],.312,rise(gold),10)
 b.at(-1.521,4.451,1.39,[.161,-.062,.162],()=>{
  b.drum(0,1.296,0,.091,3.964,wood,10)
  for(const h of [-.617,1.096,3.042])b.drum(0,h,0,.134,.151,gold)
  b.bulb(0,3.232,0,.149,.205,.149,gold)
  b.bulb(0,0,0,.337,.372,.383,white,12,7)
  b.wind=213
  b.grid(16,6,(u,v)=>[-3.115*u,1.112+1.912*v-.186*u*u,.181*Math.sin(8*u)*u],cream)
  b.wind=0
 })
}

function cannon(b:Clay){
 // Tilt about the same trunnion as the launch effect. A rolled, hollow
 // brass bell catches the sun along its lip, with a dark recess inside.
 lathe(b,12,[[-1.512,.831,0x912245],[.92,.737,0xcd1132],[1.123,.765,red],
  [1.191,.902,brass],[1.388,.926,gold],[1.467,.888,lemon],[1.501,.787,cream],
  [1.563,.772,scarlet],[1.636,.709,scarlet],[1.671,.634,navy],[1.676,0,navy]])
 b.at(0,2.114,0,[.016,0,.381],()=>{
  lathe(b,14,[[-.669,.342,navy],[-.532,.531,0x152445],[-.398,.654,navy],
   [-.17,.751,enamel],[.048,.771,0x234882],[.338,.698,navy],[.523,.571,0x17274e],
   [.554,.589,brass],[.646,.575,gold],[.69,.541,lemon],[.724,.446,brass],
   [.901,.458,0xff9b17],[1.236,.581,gold],[1.32,.649,lemon],[1.36,.688,scarlet],
   [1.506,.694,0xc80a3d],[1.544,.736,brass],[1.672,.768,lemon],[1.732,.733,cream],
   [1.751,.557,cream],[1.691,.513,brass],[1.581,.497,0x562339],[1.178,.376,0x13142f],
   [1.151,0,0x080d22]])
  for(const s of [-1,1])b.at(0,0,0,s<0?pi:0,()=>{
   b.drum(0,0,.734,.346,.167,gold,10,.898,[pi*.5,0,0])
   b.disc(0,0,.824,.226,scarlet,0,12)
   b.disc(0,0,.833,.135,cream,0,4)
  })
 })
}

export function officials(w:Diorama){
 const marshal=w.part('timekeeper',steward)
 w.at(marshal,-7.294,12.109,1.078,-.443,1,8)
 const whistle=w.part('cannon',cannon)
 for(const {side,depth,d} of cannons(w.course)){
  w.at(whistle,-depth,d,0,side>0?0:pi,1,8)
 }
}
