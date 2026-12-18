/** Public chapter index. No runtime or level art is imported on the title screen. */
export const provinces=['Rain District','Drowned Theatre','Bell Sanctuary']
export const chapters=[
  {name:'The first ember',goal:'Cross the tiled roofs. Bring the light back through each violet knot.',memory:'A shopkeeper hides a match in her sleeve. In the rain, a hundred windows go dark.',par:77},
  {name:'Thread the needles',goal:'Jump the broken causeway. Dash in the air to cross the widest gaps.',memory:'After the last ferry, we raced across the water on a line of laundry.',par:81},
  {name:'The city on strings',goal:'Set the lantern on a gold cradle. Its light will hold a bridge.',memory:'The seamstress mended the city with a single spool of thread.',par:95},
  {name:'Heron at the ford',goal:'Find the keeper of the ford. Parry with a strike just before impact.',memory:'At low tide a white heron ate from my hand. I never told a soul.',par:103},
  {name:'The empty stalls',goal:'Follow the stage lifts over the flood. Listen for the turning of the ropes.',memory:'One seat in the front row was always kept for the river.',par:95},
  {name:'The paper sea',goal:'Cross the sinking boards. Keep moving until you reach solid ground.',memory:'When the orchestra stopped, the rain took up the tune.',par:98},
  {name:'Arrows in the dark',goal:'Turn arrows back with a timed strike. Pass the veils of the upper stage.',memory:'A child in the gallery whistled. Someone behind the curtain answered.',par:112},
  {name:'Curtain call',goal:'Reach the drowned stage. Return its dancer to the surface.',memory:'We came back the next day and applauded an empty stage.',par:116},
  {name:'The updraft',goal:'Leap from the singing vents to reach the high bridges.',memory:'Three thousand names, cut in the bronze. Each one a different note.',par:115},
  {name:'A span of silk',goal:'Dash as the flame returns to renew your leap. Climb the torn span.',memory:'My mother tied a strip of red silk around my neck. So I could always find you, she said.',par:135},
  {name:'Above the bells',goal:'Rise through the wind. Unbind the gates of the sanctuary.',memory:'All night the keeper rang the small bells, one by one, until her hands bled.',par:125},
  {name:'Morning, unbound',goal:'Carry the ember to the great bell. Survive the guardian’s three vows.',memory:'The first sound of morning was the splash of an oar.',par:155}
]
export const artwork=['rain','loom','ferry','ford','theatre','boats','gallery','curtain','updraft','silk','sanctuary','lion']
export const areaOf=(stage:number)=>Math.floor(stage/4)
export const portrait=(stage:number)=>'/arcade/last-lantern/'+artwork[stage]+'.webp'
