import { createHash } from 'node:crypto'
import { readFile, readdir, writeFile } from 'node:fs/promises'
import { resolve, relative } from 'node:path'
const root = resolve('public/arcade')
const files = await readdir(root, {recursive:true, withFileTypes:true})
const records = []
function sentinelOrigin(name){
  if(name.endsWith('/mark.svg'))return 'Original hand-lettered Cell Sentinels title mark'
  if(name.endsWith('/cover.webp'))return 'Original Capillary Crossing poster composition using supplied character illustrations, tools/cell-art.mjs'
  return 'UI portraits compiled from the supplied Sentinels and Invaders art sheets, tools/cell-art.mjs'
}
function racingOrigin(name){
  if(name.endsWith('/crown/coast-road.mp3'))return 'Coast Road, original instrumental from an Eleven Music v2 session. Edited and mastered locally. See QA/OPENING.md'
  if(name.endsWith('/crown/button-box.mp3'))return 'Ten locally designed arcade switch sounds with original ElevenLabs foley. See QA/OPENING.md'
  if(name.endsWith('/crown/roll-call.mp3'))return 'Seven original driver greetings performed with ElevenLabs v4. See QA/OPENING.md'
  if(name.endsWith('/crown/prizes.webp'))return 'Eight enamel item models rendered in Three.js via tools/crown/prizes.mjs'
  if(name.endsWith('.mp3'))return 'Special Delivery, instrumental performances generated with Eleven Music v2. Unlayered recording with local trims and fades. See QA/CROWNPAW-AUDIO.md'
  if(name.endsWith('/crown/reflections.webp'))return 'Eight original environment panoramas captured inside the game using tools/crown/reflections.mjs'
  if(name.endsWith('/crown/sky.webp'))return 'Original two-layer cloud and cirrus atlas from tools/crown/clouds.mjs'
  if(name.endsWith('/gliders.glbz'))return 'Seven original articulated gliders, tools/crown-models.mjs. See QA/SIGNATURES.md'
  if(/\/(kage|orbit|dingding|shortcake)\.glbz$/.test(name))return 'Original custom vehicle mesh, tools/crown-models.mjs. See QA/SIGNATURES.md and QA/PERFORMANCES.md'
  if(name.endsWith('.glbz'))return /\/(bramble|firefly|colomba)\.glbz$/.test(name)?
    'Original Blender vehicle, reduced and packed locally with tools/crown-models.mjs. See QA/PERFORMANCES.md for the grip refit':
    'Original Pocket Racers skinned character, tools/crown-models.mjs. See QA/POCKET.md, QA/SIGNATURES.md and QA/PERFORMANCES.md for the original designs and rig revisions'
  if(name.endsWith('crew.webp'))return 'Original UV face art from Pocket Racers vector masters, tools/crown-models.mjs'
  if(name.endsWith('.pack'))return 'Original Crownpaw Kingdom meshes, lighting and placements from tools/crown/build.ts'
  if(name.includes('/crown/crests/'))return 'Original enamel course badges and die. See tools/crown/crests.mjs'
  if(/\/crown\/title(-h264)?\.(webp|mp4)$/.test(name))return 'Silent 19.2 second race film and first frame. In-engine Crownpaw footage from tools/crown/title-film.mjs'
  if(name.endsWith('/crown/rides.webp'))return 'In-engine vehicle cutouts via tools/crown/showroom.mjs'
  if(/\/crown\/(postcard.webp|route.svg)$/.test(name))return 'Sky Falls race photograph and circuit plan via tools/crown/postcard.mjs'
  if(name.endsWith('royal-mark.svg'))return 'Original racing logotype from tools/crown/mark.mjs'
  if(name.endsWith('guide.webp'))return 'Original in-game demonstration frames from tools/crown/guide.mjs'
  if(name.endsWith('pilots.webp'))return 'In-engine portraits from tools/crown/portraits.mjs'
  if(name.endsWith('/crown/tiles.webp'))return 'Original hand-designed procedural surface atlas, tools/crown/surfaces.mjs'
  if(name.includes('/crown/'))return 'Original UV paint and environment textures, see Long-Dog-Grand-Prix/CROWNPAW.md'
  if(name.endsWith('/cover.webp'))return 'Original in-engine cover, tools/cover.mjs'
  if(name.includes('/preview.'))return 'Captured gameplay with Special Delivery, tools/movie.mjs and hand-timed captions. See QA/CROWNPAW-AUDIO.md'
  throw Error('Unregistered racing artwork '+name)
}
for (const file of files.filter(f => f.isFile())) {
  const filename = resolve(file.parentPath, file.name)
  const name = relative(root, filename).replaceAll('\\','/')
  const data = await readFile(filename)
  const font = name.startsWith('fonts/')
  const plate = /\.webp$/.test(name)
  records.push({
    name, bytes:data.byteLength, sha256:createHash('sha256').update(data).digest('hex'),
    origin:font?'Fontsource, see bundled licence':name.startsWith('links/')?'Cover art and title layouts, see tools/posters.mjs':
      name.startsWith('cell-sentinels/')?sentinelOrigin(name):name.startsWith('long-dog-grand-prix/')?racingOrigin(name):
      plate?'Imagegen, see Studies/prompts.md':name.endsWith('.glb')?'Original Blender model, see tools':'Original Arcade production',
    rights:font?'SIL OFL 1.1':
      name.endsWith('/crown/button-box.mp3')?'Original local layers and ElevenLabs sound effects. Verify plan before release':
      name.endsWith('/crown/roll-call.mp3')?'Original lines with ElevenLabs library voices. Verify voice rights and plan before release':
      name.startsWith('long-dog-grand-prix/')&&/(\.mp3|\/preview\.mp4)$/.test(name)?'ElevenLabs Music Terms, local review. Verify plan before release':'Portfolio game release',
  })
}
const json = JSON.stringify(records.sort((a,b)=>a.name.localeCompare(b.name)),null,2)+'\n'
const manifest='arcade/docs/ASSET-REGISTER.json'
if(process.argv.includes('--check')){
  if(await readFile(manifest,'utf8')!==json)throw Error('Run npm run arcade:assets to reconcile assets')
}else await writeFile(manifest,json)
console.log(records.length,'assets,',records.reduce((n,r)=>n+r.bytes,0),'bytes')
