/** Browser-only exercise of the public tour controls. */
import {launchBrowser,localOnly,base} from './browser.mjs'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const label=process.argv[2]||'guides'
if(!/^[a-zA-Z0-9_-]+$/.test(label))throw Error('invalid label')
const folder=label==='final'?'docs/screenshots':'.work/'+label
const origin=process.argv.includes('preview')?'http://127.0.0.1:4173':base
const browser=await launchBrowser()
mkdirSync(folder,{recursive:true})
try{
  for(const [width,height,prefix] of [[1440,900,''],[390,844,'mobile-'],[640,360,'landscape-']]){
    const mobile=width<900
    const p=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,serviceWorkers:'block',locale:'ko-KR'})
    const errors=await localOnly(p,origin)
    p.setDefaultTimeout(70000)
    const click=s=>p.locator(s).first().click()
    const act=key=>click(`[data-action="${key}"]:visible`)
    const done=async()=>{
      await p.waitForFunction(()=>!window.exhibitQA.snapshot().moving)
      await p.evaluate(async()=>{
        await document.fonts.ready
        await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
      })
    }
    const save=async name=>p.screenshot({path:folder+'/'+prefix+name+'.png',animations:'disabled'})
    await p.goto(origin+'/?qa')
    await p.waitForFunction(()=>window.exhibitQA)
    await act('routes')
    await click('.course-menu [data-route=center]')
    await done()
    await act('play')
    await p.waitForFunction(()=>window.exhibitQA.snapshot().progress>.355)
    await act('play')
    await done()
    await save('guide')
    const overlaps=await p.evaluate(()=>{
      const r=document.querySelector('#guide-caption').getBoundingClientRect()
      const others=[...document.querySelectorAll('.tour,.dock,.daylight,.miniature,.corner,.joystick')]
      return others.filter(el=>{
        const b=el.getBoundingClientRect()
        return b.height>0&&b.width>0&&b.left<r.right&&b.right>r.left&&b.bottom>r.top&&b.top<r.bottom
      }).map(el=>el.className)
    })
    console.log({width,height,overlaps,cue:await p.locator('#guide-caption').textContent()})
    if(overlaps.length)process.exitCode=1
    assert.match(await p.locator('#guide-caption').textContent(),/공중목욕탕/)
    await click('#guide-caption')
    await save('guide-reading')
    assert.equal(await p.locator('.tour-notes li').count(),3)
    await act('dialog-close')
    if(mobile&&height>width){
      await act('time')
      await click('[data-era="1"]')
      await click('[data-detail="detail-antenna"]')
      await done()
      await save('photo-note')
      await act('magnify')
      await done()
      await save('photo-note-large')
    }
    assert.deepEqual(errors,[])
    await p.close()
  }
}finally{await browser.close()}
