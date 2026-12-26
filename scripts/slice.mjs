import {launchBrowser,localOnly,base} from './browser.mjs'
import {writeFileSync,mkdirSync} from 'node:fs'
const id=process.argv[2]||'current'
if(!/^[a-z0-9_-]+$/.test(id))throw Error('invalid label')
const browser=await launchBrowser()
const dir='docs/iterations/'+id
mkdirSync(dir,{recursive:true})
mkdirSync('.work',{recursive:true})
try{
  const p=await browser.newPage({viewport:{width:1440,height:810},deviceScaleFactor:1,serviceWorkers:'block'})
  const errors=await localOnly(p)
  await p.goto(base+'/scripts/slice.html')
  await p.waitForFunction(()=>window.slice,undefined,{timeout:45000})
  const stats=await p.evaluate(()=>({base:window.slice.stats,load:window.slice.readyMs}))
  writeFileSync('.work/slice.json',await p.evaluate(()=>JSON.stringify(window.slice.data)))
  console.log('base',stats)
  await p.screenshot({path:dir+'/street.png',timeout:30000})
  for(const preset of process.argv.slice(3)){
    if(!['agx','front','rear','dusk','flat','moving'].includes(preset))throw Error('invalid preset')
    stats[preset]=await p.evaluate(v=>window.slice.render(v),preset)
    await p.screenshot({path:dir+'/'+preset+'.png'})
  }
  console.log(stats)
  writeFileSync(dir+'/stats.json',JSON.stringify({browser:browser.version(),stats,errors},null,2)+'\n')
  if(errors.length||stats.base.gl)process.exitCode=1
}finally{await browser.close()}
