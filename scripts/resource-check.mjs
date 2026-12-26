/** Exercise renderer resource lifetimes. Counts come from THREE.WebGLRenderer,
 * exclude browser-process memory, and are sampled after the settled draw. */
import {launchBrowser,base,localOnly} from './browser.mjs'
import {writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const preview=process.argv.includes('preview')
const origin=preview?'http://127.0.0.1:4173':base
const viewport={width:800,height:540}
const b=await launchBrowser()
const p=await b.newPage({viewport,deviceScaleFactor:1,locale:'ko-KR',serviceWorkers:'block'})
p.setDefaultTimeout(85000)
const errors=await localOnly(p,origin)
const click=s=>p.locator(s).first().click()
const action=k=>click(`[data-action="${k}"]:visible`)
const samples=[]
async function measure(stage){
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
  await p.waitForFunction(()=>!window.exhibitQA.snapshot().moving)
  const data=await p.evaluate(()=>{
    const {frame,width,height,quality,triangles,dusk,mode,memory,route,blocked}=window.exhibitQA.snapshot()
    const {error}=window.exhibitQA.read()
    return {frame,width,height,quality,dusk,mode,route,triangles,blocked,error,memory}
  })
  assert.equal(data.error,0)
  assert(data.triangles>0)
  if(data.mode==='walk')assert(!data.blocked)
  return {stage,...data}
}
async function quality(q){
  await action('settings')
  await click('[data-quality="'+q+'"]')
  await action('settings')
}
try{
  await p.goto(origin+'/?qa')
  await p.waitForFunction(()=>window.exhibitQA)
  for(let pass=0;pass<4;pass++){
    const snapshots=[]
    samples.push(snapshots)
    for(const id of ['lane','gate','center','shops','long','garden']){
      if(id==='center')await quality('low')
      await action('routes')
      await click(`.course-menu [data-route=${id}]`)
      const state=await measure(id)
      assert.equal(state.route,id)
      snapshots.push(state)
      if(id==='shops'){
        await action('dusk')
        snapshots.push(await measure('dusk'))
        await action('day')
        await quality('balanced')
      }
    }
    await action('home')
    await action('time')
    await click('[data-era="1"]')
    for(const clue of ['detail-antenna','detail-balcony']){
      await click(`[data-detail="${clue}"]`)
      snapshots.push(await measure(clue))
    }
    await action('close')
    await action('home')
    const end=await measure('return')
    console.log(pass,'settled',end.frame,end.memory,'peak geometries',Math.max(...snapshots.map(s=>s.memory.geometries)))
    snapshots.push(end)
  }
  assert.deepEqual(errors,[])
  for(const [i,s] of samples.at(-1).entries()){
    assert.deepEqual(s.memory,samples.at(-2)[i].memory,'unexpected resource growth at '+s.stage)
  }
}finally{
  const dir=preview?'docs/bench':'.work'
  mkdirSync(dir,{recursive:true})
  writeFileSync(dir+'/resources.json',JSON.stringify({browser:b.version(),viewport,origin,samples,errors},null,2)+'\n')
  await b.close()
}
