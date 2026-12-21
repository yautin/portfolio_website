import {mix,smooth} from '../../platform/math'

// Seconds from the first sample in each one-second cell of roll-call.
// Positive keys form a consonant, negative keys release the jaw. The
// expression, tongue and lip corners remain on the original curved muzzle.
const lines=[
 // Wings up!
 [[-.05,0],[.033,.77],[.151,-.47],[.295,.22],[.359,.78],[.475,-.95],[.608,.7],[.76,0]],
 // Drop the beat!
 [[-.05,0],[.021,.53],[.16,-1],[.304,.87],[.411,-.65],[.503,.81],[.643,-.55],[.736,-.38],[.818,.7],[.91,0]],
 // Lift off!
 [[-.04,0],[.04,.45],[.179,-.67],[.334,.72],[.411,.7],[.535,-1],[.662,-.82],[.774,.68],[.915,0]],
 // All aboard!
 [[-.05,0],[.07,-.92],[.193,.23],[.262,-.51],[.348,.93],[.464,-1],[.56,-.69],[.683,.64],[.78,0]],
 // Hi-yah!
 [[-.03,0],[.055,.61],[.141,-.79],[.299,.6],[.435,-1],[.551,-.8],[.72,.1],[.8,0]],
 // Sweet!
 [[-.035,0],[.103,.79],[.189,.44],[.334,-.42],[.479,-.2],[.628,.7],[.85,0]],
 // Ahoy!
 [[-.05,0],[.086,-.98],[.161,.33],[.267,-1],[.382,-.78],[.523,.38],[.66,.5],[.79,0]]
]
export const durations=lines.map(line=>line.at(-1)![0])

export function articulation(id:number,age?:number){
 const track=lines[id]
 if(age==null||!track||age<track[0][0])return 0
 for(let i=1;i<track.length;i++){
  const [b,to]=track[i]
  if(age<=b){
   const [a,from]=track[i-1]
   return mix(from,to,smooth(a,b,age))
  }
 }
 return 0
}
