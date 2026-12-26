import {launchBrowser,localOnly,base} from './browser.mjs'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const label=process.argv[2]||'comparison'
if(!/^[a-zA-Z0-9_-]+$/.test(label))throw Error('invalid label')
const folder=label==='final'?'docs/screenshots/comparison':'.work/'+label
const origin=process.argv.includes('preview')?'http://127.0.0.1:4173':base
mkdirSync(folder,{recursive:true})
const browser=await launchBrowser()
try{
 const p=await browser.newPage({viewport:{width:1440,height:900},serviceWorkers:'block',locale:'ko-KR'})
 const errors=await localOnly(p,origin)
 p.setDefaultTimeout(45000)
 await p.goto(origin+'/?qa')
 await p.waitForFunction(()=>window.exhibitQA)
 const click=async s=>p.locator(s).first().click()
 await click('nav [data-action=time]')
 await click('[data-era="1"]')
 for(const [index,id] of ['alley','avenue','end','roof','site'].entries()){
   if(index===4)await click('[data-era="2"]')
   else if(index)await click('[data-action="photo-next"]')
   await click(`[data-viewpoint="look-${id}"]`)
   await p.waitForFunction(i=>window.exhibitQA.snapshot().viewpoint==='look-'+i,id)
   const stats=await p.evaluate(async()=>{
     await document.querySelector('figure img').decode()
     await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
     return window.exhibitQA.snapshot()
   })
   console.log(id,stats.x,stats.y,stats.z,stats.lens)
   await p.screenshot({path:folder+'/'+id+'.png'})
   if(index<4){
     await click('[data-stand]')
     await p.waitForFunction(()=>{const f=window.exhibitQA.snapshot();return !f.moving&&f.mode==='walk'})
     const fps=await p.evaluate(()=>window.exhibitQA.snapshot())
     assert.equal(fps.y,1.6)
     assert.equal(fps.blocked,false)
     assert(Math.abs(Math.cos(fps.yaw-stats.yaw)-1)<.00001)
     await p.screenshot({path:folder+'/'+id+'-ground.png'})
     if(index===1||index===3){
       await click('.sight-plan summary')
       await p.locator('.sight-plan').evaluate(e=>e.scrollIntoView({block:'end'}))
       await p.screenshot({path:folder+'/'+id+'-direction.png'})
     }
   }
 }
 if(errors.length)process.exitCode=1
}finally{await browser.close()}
