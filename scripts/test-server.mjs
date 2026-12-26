// Keep the test server in this process so the test runner can close it cleanly.
import {preview} from 'vite'
const server=await preview({preview:{host:'127.0.0.1',port:4173,strictPort:true,open:false}})
for(const signal of ['SIGINT','SIGTERM'])process.once(signal,async()=>{
  await server.close()
  process.exit(0)
})
