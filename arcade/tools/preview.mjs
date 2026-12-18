// Loopback-only production preview. Reuse the public response headers from
// the hosting configuration and refuse private routes on this static server.
import { readFile } from 'node:fs/promises'
import { preview } from 'vite'

const config = JSON.parse(await readFile('vercel.json','utf8'))
const publicRoute = config.headers.find(rule => rule.source === '/(.*)')
const headers = Object.fromEntries(publicRoute.headers.map(({key,value})=>[key,value]))
const server = await preview({
  preview: { host: '127.0.0.1', port: Number(process.env.ARCADE_PORT || 4212), strictPort: true, headers },
  plugins: [{
    name: 'static-arcade-preview',
    configurePreviewServer(server) {
      server.middlewares.use((req,res,next)=>{
        if (/^\/(api|medical-portfolio)([/?]|$)/.test(req.url || '')) {
          res.statusCode=404
          res.end()
          return
        }
        next()
      })
    }
  }]
})
server.printUrls()
