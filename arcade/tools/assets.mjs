import { createHash } from 'node:crypto'
import { readFile, readdir, writeFile } from 'node:fs/promises'
import { resolve, relative } from 'node:path'
const root = resolve('public/arcade')
const files = await readdir(root, {recursive:true, withFileTypes:true})
const records = []
for (const file of files.filter(f => f.isFile())) {
  const filename = resolve(file.parentPath, file.name)
  const name = relative(root, filename).replaceAll('\\','/')
  const data = await readFile(filename)
  const font = name.startsWith('fonts/')
  const plate = /\.webp$/.test(name)
  records.push({
    name, bytes:data.byteLength, sha256:createHash('sha256').update(data).digest('hex'),
    origin:font?'Fontsource, see bundled licence':plate?'Imagegen, see Studies/prompts.md':name.endsWith('.glb')?'Original Blender model, see tools':'Original Arcade production',
    rights:font?'SIL OFL 1.1':'Portfolio game release',
  })
}
const json = JSON.stringify(records.sort((a,b)=>a.name.localeCompare(b.name)),null,2)+'\n'
const manifest='arcade/docs/ASSET-REGISTER.json'
if(process.argv.includes('--check')){
  if(await readFile(manifest,'utf8')!==json)throw Error('Run npm run arcade:assets to reconcile assets')
}else await writeFile(manifest,json)
console.log(records.length,'assets,',records.reduce((n,r)=>n+r.bytes,0),'bytes')
