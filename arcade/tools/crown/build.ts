import {inspect} from './inspect'
import {Diorama} from './clay'
import {post} from './post'
import {packet} from './packet'
import {fountain} from './fountain'
import {belfry} from './belfry'
import {arcades} from './arcades'
import {road} from './road'

import {palace} from './royal'
import {terrain} from './land'
import {pageant} from './pageant'
import {market} from './market'
import {officials} from './marshal'
import {woodland} from './wild'
import {gallery} from './hall'
import {harbour} from './port'
const world=new Diorama()
road(world)
palace(world)
terrain(world)
pageant(world)
officials(world)
market(world)
woodland(world)
post(world)
gallery(world)
harbour(world)
packet(world)
belfry(world)
arcades(world)
fountain(world)
if(process.argv.includes('--inspect')){
 const bad=inspect(world)
 if(bad.length)process.exitCode=1
}else{
 // Isolate art studies from the playable course until the composition is approved.
 const output=process.argv.find(arg=>arg.startsWith('--out='))?.slice(6)
 // Installing to the site always uses the verified, offline release encoder.
 const site='public/arcade/long-dog-grand-prix/crown/kingdom.pack'
 world.write(output||site,!output||output===site||process.argv.includes('--release'))
}
