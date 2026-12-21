import {build} from 'vite'
import react from '@vitejs/plugin-react'
import {resolve} from 'node:path'
import {cp,mkdir} from 'node:fs/promises'

// Separate review export. Never copy the portfolio's public directory.
const name=process.argv[2]||'racing'
if(!['racing','keeper'].includes(name))throw Error('Unknown studio export')
const outDir=resolve('../Arcade-Studio/Exports',name)
await mkdir(outDir,{recursive:true})
await build({
  root:resolve('arcade/apps/playground'),publicDir:false,configFile:false,
  plugins:[react()],build:{target:'es2022',outDir,emptyOutDir:false}
})
for(const asset of ['fonts','long-dog-grand-prix',...(name==='keeper'?['last-lantern']:[])]){
  await cp(resolve('public/arcade',asset),resolve(outDir,'arcade',asset),{recursive:true})
}
