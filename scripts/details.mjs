/** Photograph annotations. Capture the credited originals together with the model. */
import {launchBrowser,localOnly,base} from './browser.mjs'
import {mkdirSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const label=process.argv[2]||'details'
if(!/^[a-zA-Z0-9_-]+$/.test(label))throw Error('invalid label')
const folder=label==='final'?'docs/screenshots/details':'.work/'+label
const origin=process.argv.includes('preview')?'http://127.0.0.1:4173':base
const details=JSON.parse(readFileSync('data/details.json','utf8'))
const browser=await launchBrowser()
mkdirSync(folder,{recursive:true})
try{
 for(const mobile of process.argv.includes('both')?[false,true]:[process.argv.includes('mobile')]){
  const viewport=mobile?{width:390,height:844}:{width:1440,height:900}
  const p=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,serviceWorkers:'block',locale:'ko-KR'})
  const errors=await localOnly(p,origin)
  p.setDefaultTimeout(60000)
  await p.goto(origin+'/?qa')
  await p.waitForFunction(()=>window.exhibitQA)
  const click=async s=>p.locator(s).first().click()
  if(process.argv.includes('high')){
    await click('[data-action=settings]')
    await click('[data-quality=high]')
  }
  await click('nav [data-action=time]')
  await click('[data-era="1"]')
  for(const [i,id] of ['alley','avenue','end','roof'].entries()){
    if(i)await click('[data-action="photo-next"]')
    for(const d of details.filter(d=>d.photo===id)){
      const slot=`[data-detail="${d.id}"]`
      const filter=process.argv.find(a=>a.startsWith('--only='))
      if(filter&&!filter.slice(7).split(',').includes(d.id.slice(7)))continue
      if(mobile&&!filter&&i>0)continue
      const frame=await p.evaluate(()=>window.exhibitQA.snapshot().frame)
      await click(slot)
      await p.waitForFunction(([id,f])=>{
        const s=window.exhibitQA.snapshot()
        return s.viewpoint===id&&s.frame>f&&!s.moving&&!!document.querySelector('.photo-point:not([hidden])')
      },[d.id,frame])
      const stats=await p.evaluate(async()=>{
        await document.querySelector('figure img').decode()
        await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
        return window.exhibitQA.snapshot()
      })
      assert.equal(stats.detail,d.id)
      if(d.geometry.host)assert(stats.closeShells.split('/').includes(d.geometry.host),d.id+' subject not detailed')
      console.log(d.id,stats.photoObject,stats.calls,stats.triangles,stats.closeShells)
      await p.screenshot({path:folder+'/'+(mobile?'mobile-':'')+d.id+'.png'})
    }
  }
  if(errors.length)process.exitCode=1
  await p.close()
 }
}finally{await browser.close()}
