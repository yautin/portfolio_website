import {Clay,Diorama,cream,navy,white,red,pi,gold,rise,wood} from './clay'
import {cannons} from '../../packages/long-dog-grand-prix/crown/course'
import {corgi} from './pageant'

// The steward leans out from the timekeeper's box. The flag is one sheet
// with a painted check, so the fabric can wave all the way to the seam.
function steward(b:Clay){
 b.drum(0,.869,0,1.644,5.593,rise(0x1e6397),12,.928)
 for(const [h,r,c] of [[1.687,1.798,cream],[1.926,1.812,red],[3.188,1.625,gold],[3.358,1.725,navy],[3.508,1.84,cream]]){
  b.drum(0,h,0,r,.286,c,12)
 }
 b.crest(0,2.537,1.607,.636)
 b.bulb(0,3.84,.229,1.043,1.332,.947,rise(red),14,8)
 b.drum(0,4.409,.205,.99,.396,cream,11,.871)
 b.at(.058,5.204,.462,[.018,-.162,.062],()=>corgi(b,0xf6a338,0xfff6d8,1),[1.317,1.297,1.316])
 b.at(0,6.131,.475,[-.131,0,.081],()=>{
  b.drum(0,.074,0,.778,.474,navy,16,1.222)
  b.drum(0,-.082,0,.826,.159,gold,16)
  b.bulb(0,-.111,.751,.864,.097,.633,navy,15,6)
  b.bulb(0,.321,0,.917,.246,.911,0xb41434,16,6)
  b.crest(0,.204,.911,.274)
 })
 b.bulb(.683,3.723,1.06,.336,.472,.517,white,10,6,[-.475,0,0])
 b.strut([-.699,3.897,.503],[-1.552,4.429,1.34],.303,rise(0xe82329),10)
 b.at(-1.521,4.451,1.39,[.161,-.062,.241],()=>{
  b.drum(0,1.296,0,.097,4.243,wood,9)
  b.drum(0,-.671,0,.147,.164,gold)
  b.bulb(0,3.421,0,.161,.23,.161,gold)
  b.bulb(0,0,0,.337,.372,.383,white,10,6)
  b.wind=213
  b.grid(16,8,(u,v)=>[-3.769*u,1.065+2.206*v-.275*u*u,.186*Math.sin(8*u)*u],cream)
  b.wind=0
 })
}

export function officials(w:Diorama){
 const marshal=w.part('timekeeper',steward)
 w.at(marshal,-7.294,11.804,1.078,-.473,1,8)
 const whistle=w.part('cannon',b=>{
  b.drum(0,.294,0,.815,3.611,rise(0xd42843),10,.81)
  b.drum(0,1.394,0,.886,.31,gold,12)
  b.bulb(0,2.143,0,.762,.834,.77,rise(navy),12,7)
  b.at(0,2.114,0,[.016,0,.381],()=>{
   b.drum(0,.773,0,.37,1.788,rise(0xff9e18),14,1.579)
   b.drum(0,1.485,0,.619,.175,red,14)
   b.drum(0,1.66,0,.689,.169,cream,14)
   b.drum(0,1.749,0,.493,.029,0x0d2145,14)
  })
 })
 for(const {side,depth,d} of cannons(w.course)){
  w.at(whistle,-depth,d,0,side>0?0:pi,1,8)
 }
}
