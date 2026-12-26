/** Local-only benchmark. 'readPixels' is used only for the first presented image.
 * Animation timings come from consecutive draws observed on requestAnimationFrame.
 * Chromium can queue commands, so also record settles and actual camera displacement. */
import {launchBrowser,localOnly,base} from './browser.mjs'
import {writeFileSync,mkdirSync} from 'node:fs'
import {cpus,platform,arch} from 'node:os'

const preview=process.argv.includes('preview'),origin=preview?'http://127.0.0.1:4173':base
const id=process.argv[2]||'final'
if(!/^[0-9A-Za-z_-]+$/.test(id))throw Error('invalid label')
const folder=id==='final'?'docs/bench':id.startsWith('qa')?'docs/iterations/'+id:'.work/'+id
mkdirSync(folder,{recursive:true})
const browser=await launchBrowser()
const output={version:browser.version(),build:preview?'production':'dev',cpu:cpus()[0].model,os:platform()+' '+arch(),node:process.version,runs:[],errors:[]}
try{
for(const mobile of [false,true]){
  if(process.argv.includes('desktop')&&mobile)continue
  if(process.argv.includes('mobile')&&!mobile)continue
  const viewport=mobile?{width:390,height:844}:{width:1440,height:900}
  const p=await browser.newPage({viewport,deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,locale:'ko-KR',serviceWorkers:'block'})
  p.setDefaultTimeout(60000)
  const errors=await localOnly(p,origin)
  await p.goto(origin+'/?qa')
  await p.waitForFunction(()=>window.exhibitQA)
  const initial=await p.evaluate(()=>{
    const f=window.exhibitQA.snapshot()
    const assets=performance.getEntriesByType('resource')
    return {marks:performance.getEntriesByType('mark').filter(m=>m.name.startsWith('seoul-')).map(m=>[m.name,Math.round(m.startTime)]),renderer:f.name,software:f.software,first:f.first.time,error:f.first.error,quality:f.quality,
      calls:f.calls,triangles:f.triangles,buffer:[f.width,f.height],fcp:performance.getEntriesByName('first-contentful-paint')[0]?.startTime,
      requests:assets.length,size:assets.reduce((n,e)=>n+e.encodedBodySize,0)}
  })
  const record={viewport,...initial}
  console.log('initial',record)
  async function settle(minFrame){
    await p.waitForFunction(n=>{const q=window.exhibitQA.snapshot();return !q.moving&&q.frame>n},minFrame)
    return await p.evaluate(async()=>{
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
      const q=window.exhibitQA.snapshot()
      return {time:performance.now(),calls:q.calls,triangles:q.triangles,width:q.width,height:q.height}
    })
  }
  async function run(key,ms=4000){
    await p.evaluate(()=>{
      const frames=window.perfFrames=[]
      window.running=true
      let frame=window.exhibitQA.snapshot().frame
      function loop(t){
        const q=window.exhibitQA.snapshot()
        if(frame!==q.frame){frames.push([q.frame,t,q.calls,q.triangles,q.moving,q.width,q.height,q.x,q.z,q.yaw]);frame=q.frame}
        if(window.running)requestAnimationFrame(loop)
      }
      requestAnimationFrame(loop)
    })
    const start=await p.evaluate(()=>({t:performance.now(),pos:window.exhibitQA.snapshot()}))
    await p.keyboard.down(key)
    await p.waitForTimeout(ms)
    await p.keyboard.up(key)
    const end=await p.evaluate(()=>{window.running=false;return {t:performance.now(),pos:window.exhibitQA.snapshot(),frames:window.perfFrames}})
    const stable=await settle(end.pos.frame-1)
    const frames=end.frames.filter(f=>f[4])
    if(!frames.length)throw Error('no active frames')
    const steady=frames.filter(f=>f[1]>start.t+500)
    const gaps=steady.slice(1).map((f,i)=>f[1]-steady[i][1]).sort((a,b)=>a-b)
    const avg=frames.slice(1).reduce((n,f,i)=>n+(f[1]-frames[i][1]),0)/Math.max(1,frames.length-1)
    const data={key,frames:frames.length,elapsed:end.t-start.t,firstMotion:frames[0][1]-start.t,
      fps:avg>0?1000/avg:0,wholeFps:frames.length*1000/(end.t-start.t),frameMedian:gaps[Math.floor(gaps.length/2)],frameP95:gaps[Math.floor(gaps.length*.95)],
      calls:frames.at(-1)[2],triangles:frames.at(-1)[3],buffer:frames.at(-1).slice(5,7),distance:Math.hypot(start.pos.x-end.pos.x,start.pos.z-end.pos.z),
      buffers:[...new Set(frames.map(a=>a[5]+'×'+a[6]))],yawDelta:end.pos.yaw-start.pos.yaw,settledAfterRelease:stable.time-end.t,settled:stable}
    console.log('motion',data)
    return data
  }
  record.aerial=await run('ArrowRight',3000)
  const before=await p.evaluate(()=>({t:performance.now(),frame:window.exhibitQA.snapshot().frame}))
  await p.locator('[data-action="walk"]').click()
  const still=await settle(before.frame)
  record.walk={...still,switchTime:still.time-before.t}
  console.log('walk',record.walk)
  record.walkMotion=await run('w',4000)
  record.warmMotion=await run('w',3500)
  output.errors.push(...errors)
  output.runs.push(record)
  await p.close()
}
}finally{
  writeFileSync(folder+'/performance.json',JSON.stringify(output,null,2)+'\n')
  await browser.close()
}
if(output.errors.length)process.exitCode=1

