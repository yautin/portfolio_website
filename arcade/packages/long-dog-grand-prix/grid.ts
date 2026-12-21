export const cups=['Coast','Wild','Toybox','Dream']
export const dogs=[
 ['Biscuit','Dachshund','#b75a2b','#51283a','#ffb865','#ff334d'],
 ['Mochi','Corgi','#ff923a','#f67725','#fff4d4','#009adb'],
 ['Tofu','Shiba Inu','#ec6c2d','#9d3825','#fff1cc','#28bb81'],
 ['Pepper','Border Collie','#343140','#111326','#fffcf1','#f59429'],
 ['Boba','Pug','#dca970','#442e36','#503438','#f85f9c'],
 ['Marshmallow','Samoyed','#fff6e2','#e5caa9','#fffced','#6764d9'],
 ['Truffle','Poodle','#a6624e','#683539','#e6a87d','#58c891'],
 ['Nugget','Golden Retriever','#ffc055','#de7829','#ffe493','#296de0'],
 ['Bean','Chihuahua','#da733b','#9d3d26','#ffdbb5','#a44ae6'],
 ['Bao','French Bulldog','#576383','#242843','#fff5e0','#0aabb0'],
 ['Oreo','Dalmatian','#fff8ea','#222039','#fff5d8','#f33f4e'],
 ['Tank','English Bulldog','#e7ac69','#863d2c','#fff1d7','#5b59dc'],
]
export const tracks=[
 ['sunset-bay','Sunset Bay','Drift past the villas and split around the lighthouse.'],
 ['blossom-pass','Blossom Pass','Cut inside the mountain gates and dodge the moving lanterns.'],
 ['northlight','Northlight Ridge','Hold a long slide on the frozen alpine lake.'],
 ['midnight-munchies','Midnight Munchies','Dodge the red lantern under the market lights.'],
 ['coyote-mesa','Coyote Mesa','Thread the red canyon. The dust slows wide exits.'],
 ['glacier-run','Glacier Run','Pick a clean line through the moving ice floes.'],
 ['canopy-rush','Canopy Rush','Chase the ramps high above the jungle.'],
 ['ember-crater','Ember Crater','Steer clear of the moving lava vent.'],
 ['cloud-nine','Cloud Nine','Take the long way through the air.'],
 ['wind-up-wonderland','Wind-Up Wonderland','Avoid the clockwork sweep at the factory gates.'],
 ['sprinkle-summit','Sprinkle Summit','Use the shortcut past the giant sundaes.'],
 ['block-party','Block Party','Weave past the rolling blocks on the expressway.'],
 ['lantern-grove','Lantern Grove','Ride autumn crosswinds through the forest.'],
 ['moon-cheese-madness','Moon Cheese Madness','Float over the crater bends in low gravity.'],
 ['electric-quay','Electric Quay','Follow the moving turbo strips under the city lights.'],
 ['infinite-dog-park','The Infinite Dog Park','Four districts and a new obstacle every lap.']
]
export const count=tracks.length
export const lengthOf=(i:number)=>1120+((i*17)%5)*40
export const target=(i:number)=>Math.ceil(lengthOf(i)*3/32.8)
export const medal=(place:number)=>place===1?3:place<=3?2:1
export const trialMedal=(level:number,t:number)=>t<=target(level)?3:t<=target(level)*1.12?2:1
export const awards=[10,7,5,3,2,1]
export type Standing={id:number;points:number;wins:number;elapsed:number;last:number}
export function standings(a:Standing,b:Standing){
 return b.points-a.points||b.wins-a.wins||a.elapsed-b.elapsed||a.last-b.last||a.id-b.id
}
